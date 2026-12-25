from datetime import date
import re
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.core import mail
from django.db import connection
from django.test import Client, RequestFactory, SimpleTestCase, TestCase, TransactionTestCase, override_settings, skipUnlessDBFeature
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from . import mailer, throttle
from .models import AttemptCounter, Checkin

# A fast hasher keeps the many deliberate failed logins cheap.
@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
                   PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class AccountTests(TestCase):
    password = "Tr4il-forest!93-moon"

    def setUp(self):
        # Deliver in the test's own thread and transaction.
        patcher = patch.object(mailer, "enqueue", mailer.run)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_email_first_registration(self):
        r = self.client.post("/accounts/register/", {"email": "NEW@example.com"})
        self.assertEqual(r.status_code, 200)
        self.assertFalse(get_user_model().objects.exists())
        self.assertEqual(len(mail.outbox), 1)
        url = re.search(r"https?://[^/]+(/accounts/register/confirm/[^\s]+)", mail.outbox[0].body).group(1)
        self.assertEqual(self.client.get(url).status_code, 200)
        r = self.client.post(url, {"password1": self.password, "password2": self.password, "email": "attacker@example.com"})
        self.assertRedirects(r, "/accounts/login/")
        user = get_user_model().objects.get()
        self.assertEqual(user.email, "new@example.com")
        self.assertEqual(user.username, "new@example.com")
        self.assertTrue(user.check_password(self.password))
        self.assertEqual(self.client.get(url).status_code, 400)

    def test_invalid_registration_token(self):
        self.assertEqual(self.client.get("/accounts/register/confirm/invalid/").status_code, 400)

    def test_registration_csrf(self):
        self.assertEqual(Client(enforce_csrf_checks=True).post("/accounts/register/", {"email": "a@example.com"}).status_code, 403)

    def test_reset_email_and_unknown_address(self):
        get_user_model().objects.create_user(username="a@example.com", email="a@example.com", password=self.password)
        r = self.client.post("/accounts/password-reset/", {"email": "a@example.com"})
        self.assertRedirects(r, "/accounts/password-reset/done/")
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/accounts/reset/", mail.outbox[0].body)
        self.assertRedirects(self.client.post("/accounts/password-reset/", {"email": "missing@example.com"}), "/accounts/password-reset/done/")
        self.assertEqual(len(mail.outbox), 1)

    def test_password_change_and_account_deletion(self):
        user = get_user_model().objects.create_user(username="a", password=self.password)
        other = get_user_model().objects.create_user(username="b", password=self.password)
        Checkin.objects.create(owner=user, date=date.today(), mood=3)
        Checkin.objects.create(owner=other, date=date.today(), mood=4)
        self.client.force_login(user)
        new = "N3w-forest!93-moon"
        self.assertRedirects(self.client.post("/accounts/change-password/", {"old_password": self.password, "new_password1": new, "new_password2": new}), "/account/")
        self.client.post("/accounts/delete/", {"password": "wrong", "confirm": "on"})
        self.assertTrue(get_user_model().objects.filter(pk=user.pk).exists())
        self.assertRedirects(self.client.post("/accounts/delete/", {"password": new, "confirm": "on"}), "/")
        self.assertFalse(get_user_model().objects.filter(pk=user.pk).exists())
        self.assertEqual(list(Checkin.objects.values_list("owner_id", flat=True)), [other.pk])
        self.assertEqual(self.client.get("/api/v1/me/").status_code, 401)

    def test_referrer_policy_keeps_origin_on_form_posts(self):
        # Browsers send "Origin: null" under "no-referrer", which CSRF validation rejects.
        self.assertEqual(self.client.get("/accounts/login/")["Referrer-Policy"], "same-origin")

    @override_settings(SECURE_SSL_REDIRECT=True, SECURE_PROXY_SSL_HEADER=("HTTP_X_FORWARDED_PROTO", "https"))
    def test_trusted_proxy_https_does_not_redirect(self):
        self.assertEqual(self.client.get("/accounts/login/").status_code, 301)
        self.assertEqual(self.client.get("/accounts/login/", HTTP_X_FORWARDED_PROTO="https").status_code, 200)

    def login(self, username="a", password="wrong", **extra):
        return self.client.post("/accounts/login/", {"username": username, "password": password}, **extra)

    def test_login_attempts_are_limited_for_known_and_unknown_accounts(self):
        get_user_model().objects.create_user(username="a", password=self.password)
        for name in ("a", "missing"):
            for _ in range(10):
                self.assertEqual(self.login(name).status_code, 200)
            # Case and padding variants share the allowance, and the right password no longer helps.
            r = self.login(" " + name.upper(), self.password)
            self.assertContains(r, "Too many attempts", status_code=429)
        self.assertEqual(self.login("a", self.password).status_code, 429)
        self.assertRedirects(self.login("a", self.password, REMOTE_ADDR="192.0.2.9"), "/account/")

    def test_login_limit_expires_and_successful_login_clears_it(self):
        get_user_model().objects.create_user(username="a", password=self.password)
        for _ in range(9):
            self.login()
        self.assertRedirects(self.login(password=self.password), "/account/")
        self.client.logout()
        for _ in range(10):
            self.assertEqual(self.login().status_code, 200)
        self.assertEqual(self.login().status_code, 429)
        AttemptCounter.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assertRedirects(self.login(password=self.password), "/account/")

    def test_login_limits_per_address_and_per_account(self):
        for n in range(50):
            self.assertEqual(self.login(f"user{n}").status_code, 200)
        self.assertEqual(self.login("another").status_code, 429)
        for n in range(100):
            self.assertEqual(self.login("target", REMOTE_ADDR=f"198.51.100.{n}").status_code, 200)
        self.assertEqual(self.login("target", REMOTE_ADDR="203.0.113.1").status_code, 429)

    def test_email_requests_are_limited(self):
        for url in ("/accounts/register/", "/accounts/password-reset/"):
            for _ in range(3):
                self.assertNotEqual(self.client.post(url, {"email": "a@example.com"}).status_code, 429)
            self.assertContains(self.client.post(url, {"email": "A@example.com"}), "Too many attempts", status_code=429)
            for n in range(6):
                self.assertNotEqual(self.client.post(url, {"email": f"b{n}@example.com"}).status_code, 429)
            self.assertEqual(self.client.post(url, {"email": "c@example.com"}).status_code, 429)

    def test_registration_does_the_same_request_work_for_existing_accounts(self):
        get_user_model().objects.create_user(username="old@example.com", email="old@example.com", password=self.password)
        for url in ("/accounts/register/", "/accounts/password-reset/"):
            seen = []
            for email in ("old@example.com", "new@example.com"):
                AttemptCounter.objects.all().delete()
                with patch.object(mailer, "enqueue") as enqueue, CaptureQueriesContext(connection) as queries:
                    r = self.client.post(url, {"email": email})
                self.assertEqual(enqueue.call_count, 1)
                seen.append((r.status_code, len(queries)))
            self.assertEqual(seen[0], seen[1])

    def test_password_checks_are_limited(self):
        user = get_user_model().objects.create_user(username="a", password=self.password)
        self.client.force_login(user)
        for _ in range(5):
            self.client.post("/accounts/delete/", {"password": "wrong", "confirm": "on"})
            self.client.post("/accounts/change-password/", {"old_password": "wrong", "new_password1": "x", "new_password2": "x"})
        self.assertEqual(self.client.post("/accounts/delete/", {"password": self.password, "confirm": "on"}).status_code, 429)
        self.assertEqual(self.client.post("/accounts/change-password/", {"old_password": self.password}).status_code, 429)
        self.assertTrue(get_user_model().objects.filter(pk=user.pk).exists())

    def test_counters_hold_no_identifiers_and_expired_ones_are_removed(self):
        AttemptCounter.objects.create(key="old", count=1, expires_at=timezone.now() - timedelta(days=1))
        self.login("someone@example.com", REMOTE_ADDR="192.0.2.77")
        self.assertEqual(AttemptCounter.objects.count(), 3)
        for key in AttemptCounter.objects.values_list("key", flat=True):
            self.assertRegex(key, r"^[0-9a-f]{64}$")

    def test_content_security_policy(self):
        login = self.client.get("/accounts/login/")["Content-Security-Policy"]
        self.assertIn("default-src 'none'", login)
        self.assertIn("frame-ancestors 'none'", login)
        self.assertIn("style-src 'self';", login)
        home = self.client.get("/")["Content-Security-Policy"]
        self.assertRegex(home, r"style-src 'sha256-[^']+'")
        self.assertNotIn("unsafe-inline", login + home)

    def test_account_pages_share_the_journal_stylesheet(self):
        css = self.client.get("/styles.css")
        self.assertEqual(css["Content-Type"], "text/css; charset=utf-8")
        self.assertIn("<style>" + css.content.decode() + "</style>", self.client.get("/").content.decode())
        pages = ["/accounts/login/", "/accounts/register/", "/accounts/password-reset/", "/accounts/password-reset/done/",
                 "/accounts/reset/done/", "/accounts/reset/x/y/", "/accounts/register/confirm/x/"]
        user = get_user_model().objects.create_user("styled", password="correct horse battery staple")
        for page in pages + ["/account/", "/accounts/change-password/", "/accounts/delete/"]:
            if page == "/account/":
                self.client.force_login(user)
            with self.subTest(page=page):
                self.assertContains(self.client.get(page), '<link rel="stylesheet" href="/styles.css">',
                                    status_code=400 if "confirm" in page else 200)

    @override_settings(SECURE_HSTS_SECONDS=2592000)
    def test_hsts_is_sent_only_over_https(self):
        self.assertNotIn("Strict-Transport-Security", self.client.get("/accounts/login/"))
        self.assertEqual(self.client.get("/accounts/login/", secure=True)["Strict-Transport-Security"], "max-age=2592000")

class ClientAddressTests(SimpleTestCase):
    def ip(self, remote="10.0.0.1", forwarded=None):
        extra = {"HTTP_X_FORWARDED_FOR": forwarded} if forwarded else {}
        return throttle.client_ip(RequestFactory().get("/", REMOTE_ADDR=remote, **extra))

    def test_forwarded_header_is_ignored_unless_proxies_are_trusted(self):
        self.assertEqual(self.ip(forwarded="203.0.113.5"), "10.0.0.1")
        with override_settings(TRUSTED_PROXY_COUNT=1):
            self.assertEqual(self.ip(forwarded="1.1.1.1, 203.0.113.5"), "203.0.113.5")
            self.assertEqual(self.ip(), "10.0.0.1")
        with override_settings(TRUSTED_PROXY_COUNT=2):
            self.assertEqual(self.ip(forwarded="1.1.1.1, 203.0.113.5, 10.0.0.2"), "203.0.113.5")
            self.assertEqual(self.ip(forwarded="1.1.1.1"), "10.0.0.1")

    def test_ipv6_is_grouped_by_network(self):
        self.assertEqual(self.ip("2001:db8::1"), self.ip("2001:db8::2"))
        self.assertEqual(self.ip("::ffff:192.0.2.1"), "192.0.2.1")

class MailerTests(SimpleTestCase):
    def test_delivery_runs_off_the_request_thread_and_survives_failures(self):
        release, done, names = threading.Event(), threading.Event(), []
        def fail():
            raise OSError("smtp down")
        def job():
            release.wait(5)
            names.append(threading.current_thread().name)
            done.set()
        with self.assertLogs("journal.mailer", "WARNING"):
            mailer.enqueue(fail)
            mailer.enqueue(job)
            self.assertEqual(names, [])
            release.set()
            self.assertTrue(done.wait(5))
        self.assertTrue(names[0].startswith("account-mail"))

    def test_full_queue_drops_mail_instead_of_growing(self):
        with patch.object(mailer, "_slots", threading.BoundedSemaphore(1)) as slots, self.assertLogs("journal.mailer", "WARNING"):
            slots.acquire()
            mailer.enqueue(lambda: self.fail("must not run"))

class ConcurrentLimitTests(TransactionTestCase):
    @skipUnlessDBFeature("has_select_for_update")
    def test_parallel_attempts_cannot_exceed_the_limit(self):
        def attempt(_):
            try:
                return throttle.allow(throttle.Limit("test", "same", 5, 60))
            finally:
                connection.close()
        with ThreadPoolExecutor(8) as pool:
            self.assertEqual(sum(pool.map(attempt, range(24))), 5)
