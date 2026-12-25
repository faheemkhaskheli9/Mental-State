"""Database-backed attempt limits, shared by every server process."""
import ipaddress
import unicodedata
from datetime import timedelta
from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from django.utils.crypto import salted_hmac
from .models import AttemptCounter

MINUTE = 60
HOUR = 60 * MINUTE

def client_ip(request):
    """Return the client address, using X-Forwarded-For only for a configured number of trusted proxies."""
    address = request.META.get("REMOTE_ADDR", "")
    proxies = settings.TRUSTED_PROXY_COUNT
    if proxies:
        chain = [part.strip() for part in request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")]
        if len(chain) >= proxies:
            address = chain[-proxies]
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return request.META.get("REMOTE_ADDR", "")
    if ip.version == 6:
        if ip.ipv4_mapped:
            return str(ip.ipv4_mapped)
        # One IPv6 customer normally controls a whole /64.
        return str(ipaddress.ip_network((ip, 64), strict=False))
    return str(ip)

def identity(value):
    return unicodedata.normalize("NFKC", value or "").strip().lower()

class Limit:
    def __init__(self, scope, value, maximum, seconds):
        self.key = salted_hmac("journal.throttle." + scope, value, algorithm="sha256").hexdigest()
        self.maximum, self.seconds = maximum, seconds

    def hit(self):
        """Count one attempt atomically. Return False once the window's allowance is used."""
        now = timezone.now()
        with transaction.atomic():
            row, _ = AttemptCounter.objects.select_for_update().get_or_create(
                key=self.key, defaults={"expires_at": now + timedelta(seconds=self.seconds)})
            if row.expires_at <= now:
                row.count, row.expires_at = 0, now + timedelta(seconds=self.seconds)
            if row.count >= self.maximum:
                return False
            row.count += 1
            row.save()
            return True

    def refund(self):
        AttemptCounter.objects.filter(key=self.key, count__gt=0).update(count=F("count") - 1)

    def clear(self):
        AttemptCounter.objects.filter(key=self.key).delete()

def allow(*limits):
    """Count an attempt against each limit in order, stopping at the first that is exhausted."""
    remove_expired()
    return all(limit.hit() for limit in limits)

def remove_expired(batch=100):
    with transaction.atomic():
        expired = AttemptCounter.objects.select_for_update(skip_locked=True).filter(expires_at__lte=timezone.now())
        ids = list(expired.values_list("pk", flat=True)[:batch])
        if ids:
            AttemptCounter.objects.filter(pk__in=ids).delete()

def login_limits(request, username):
    ip, name = client_ip(request), identity(username)
    # The narrowest limit comes first, so one blocked client cannot use up the account-wide allowance.
    return (Limit("login-account-ip", name + "\0" + ip, 10, 15 * MINUTE),
            Limit("login-ip", ip, 50, 15 * MINUTE),
            Limit("login-account", name, 100, HOUR))

def email_limits(request, action, email):
    return (Limit(action + "-ip", client_ip(request), 10, HOUR),
            Limit(action + "-email", identity(email), 3, HOUR))

def password_limit(user):
    return Limit("password-check", str(user.pk), 10, 15 * MINUTE)
