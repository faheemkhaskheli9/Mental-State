from datetime import date
import re
from django.contrib.auth import get_user_model
from django.core import mail, signing
from django.test import TestCase, override_settings, Client
from django.urls import reverse
from .accounts import SALT
from .models import Checkin

@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class AccountTests(TestCase):
    password = "Tr4il-forest!93-moon"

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
