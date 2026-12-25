from django import forms
from django.conf import settings
from django.contrib.auth import get_user_model, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth import views as auth
from django.contrib.auth.forms import UserCreationForm
from django.core import signing
from django.core.mail import send_mail
from django.db import IntegrityError, transaction
from django.http import Http404
from django.shortcuts import redirect, render
from django.urls import reverse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods
from . import mailer, throttle

SALT = "mental-state.email-registration.v1"
MAX_AGE = 1800

class EmailForm(forms.Form):
    email = forms.EmailField(max_length=150)

class RegistrationForm(UserCreationForm):
    # The verified, normalized email is the username; never accept it from POST.
    class Meta(UserCreationForm.Meta):
        model = get_user_model()
        fields = ()

    def __init__(self, *args, email, **kwargs):
        super().__init__(*args, **kwargs)
        self.instance.username = email
        self.instance.email = email

class DeleteForm(forms.Form):
    password = forms.CharField(widget=forms.PasswordInput, strip=False)
    confirm = forms.BooleanField(label="Permanently delete my account and all server journal records")

def email_enabled():
    if not settings.PUBLIC_ACCOUNT_EMAIL:
        raise Http404

class ThrottledMixin:
    def throttled(self):
        # An unbound form: nothing submitted is checked or echoed back.
        kwargs = {k: v for k, v in self.get_form_kwargs().items() if k not in ("data", "files")}
        return self.render_to_response(
            self.get_context_data(form=self.get_form_class()(**kwargs), throttled=True), status=429)

class LoginView(ThrottledMixin, auth.LoginView):
    def post(self, request, *args, **kwargs):
        # Count before authenticating, so parallel guesses cannot pass the limit together.
        self.limits = throttle.login_limits(request, request.POST.get("username", ""))
        if not throttle.allow(*self.limits):
            return self.throttled()
        return super().post(request, *args, **kwargs)

    def form_valid(self, form):
        self.limits[0].clear()
        for limit in self.limits[1:]:
            limit.refund()
        return super().form_valid(form)

class PasswordChangeView(ThrottledMixin, auth.PasswordChangeView):
    def post(self, request, *args, **kwargs):
        self.limit = throttle.password_limit(request.user)
        if not throttle.allow(self.limit):
            return self.throttled()
        return super().post(request, *args, **kwargs)

    def form_valid(self, form):
        self.limit.clear()
        return super().form_valid(form)

class PasswordResetView(ThrottledMixin, auth.PasswordResetView):
    def form_valid(self, form):
        if not throttle.allow(*throttle.email_limits(self.request, "reset", form.cleaned_data["email"])):
            return self.throttled()
        # The account lookup also happens in the job, so known and unknown addresses take the same path.
        options = {"use_https": self.request.is_secure(), "domain_override": self.request.get_host()}
        mailer.enqueue(lambda: form.save(**options))
        return redirect(self.get_success_url())

def send_registration(email, base):
    if get_user_model().objects.filter(username__iexact=email).exists():
        return
    url = base + reverse("confirm_registration", args=[signing.dumps(email, salt=SALT)])
    send_mail("Create your Mental State account",
              "If you requested an account, open this link to choose your password: " + url +
              "\nThe link expires in 30 minutes. Ignore this message if you did not request it.",
              settings.DEFAULT_FROM_EMAIL, [email])

@never_cache
@require_http_methods(["GET", "POST"])
def register(request):
    email_enabled()
    if request.user.is_authenticated:
        return redirect("/account/")
    form = EmailForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        email = form.cleaned_data["email"].lower()
        if not throttle.allow(*throttle.email_limits(request, "register", email)):
            return render(request, "registration/register.html", {"form": form, "throttled": True}, status=429)
        # The response is the same, and takes the same time, whether or not an account exists.
        base = request.build_absolute_uri("/").rstrip("/")
        mailer.enqueue(lambda: send_registration(email, base))
        return render(request, "registration/register_sent.html")
    return render(request, "registration/register.html", {"form": form})

@never_cache
@require_http_methods(["GET", "POST"])
def confirm_registration(request, token):
    email_enabled()
    if request.user.is_authenticated:
        return redirect("/account/")
    try:
        email = signing.loads(token, salt=SALT, max_age=MAX_AGE)
    except signing.BadSignature:
        return render(request, "registration/invalid_link.html", status=400)
    if not isinstance(email, str) or get_user_model().objects.filter(username__iexact=email).exists():
        return render(request, "registration/invalid_link.html", status=400)
    form = RegistrationForm(request.POST or None, email=email)
    if request.method == "POST" and form.is_valid():
        try:
            with transaction.atomic():
                form.save()
        except IntegrityError:
            return render(request, "registration/invalid_link.html", status=400)
        return redirect("/accounts/login/")
    return render(request, "registration/register_confirm.html", {"form": form, "email": email})

@login_required
@never_cache
@require_http_methods(["GET", "POST"])
def delete_account(request):
    form = DeleteForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        limit = throttle.password_limit(request.user)
        if not throttle.allow(limit):
            return render(request, "registration/delete_account.html", {"form": form, "throttled": True}, status=429)
        if not request.user.check_password(form.cleaned_data["password"]):
            form.add_error("password", "Incorrect password.")
        else:
            with transaction.atomic():
                user = get_user_model().objects.select_for_update().get(pk=request.user.pk)
                if not user.check_password(form.cleaned_data["password"]):
                    form.add_error("password", "Incorrect password.")
                else:
                    limit.clear()
                    user.delete()
                    logout(request)
                    return redirect("/")
    return render(request, "registration/delete_account.html", {"form": form})
