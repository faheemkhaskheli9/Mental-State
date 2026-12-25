from django.urls import path
from django.contrib.auth import views as auth
from journal import views, accounts
from django.conf import settings
urlpatterns = [
    path("", views.frontend, {"name": "index.html"}),
    path("styles.css", views.stylesheet),
    path("assets/<str:name>", views.frontend),
    path("accounts/login/", accounts.LoginView.as_view()),
    path("accounts/logout/", auth.LogoutView.as_view()),
    path("account/", views.account),
    path("accounts/change-password/", accounts.PasswordChangeView.as_view(success_url="/account/"), name="password_change"),
    path("accounts/delete/", accounts.delete_account, name="delete_account"),
    *([
        path("accounts/register/", accounts.register, name="register"),
        path("accounts/register/confirm/<str:token>/", accounts.confirm_registration, name="confirm_registration"),
        path("accounts/password-reset/", accounts.PasswordResetView.as_view(), name="password_reset"),
        path("accounts/password-reset/done/", auth.PasswordResetDoneView.as_view(), name="password_reset_done"),
        path("accounts/reset/<uidb64>/<token>/", auth.PasswordResetConfirmView.as_view(), name="password_reset_confirm"),
        path("accounts/reset/done/", auth.PasswordResetCompleteView.as_view(), name="password_reset_complete"),
    ] if settings.PUBLIC_ACCOUNT_EMAIL else []),
    path("api/v1/me/", views.me),
    path("api/v1/sessions/", views.sessions),
    path("api/v1/sessions/<uuid:record_id>/", views.session_detail),
    path("api/v1/checkins/", views.checkins),
    path("api/v1/checkins/<str:date>/", views.checkin_detail),
    path("api/v1/questions/", views.questions),
    path("api/v1/questions/<uuid:record_id>/", views.question_detail),
    path("api/v1/data/", views.erase_data),
    # Explicitly allow only frontend runtime assets at their original relative URLs.
    *[path(name, views.frontend, {"name": name}) for name in views.ASSETS if name != "index.html"],
]
