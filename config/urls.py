from django.urls import path
from django.contrib.auth import views as auth
from journal import views
urlpatterns = [
    path("", views.frontend, {"name": "index.html"}),
    path("assets/<str:name>", views.frontend),
    path("accounts/login/", auth.LoginView.as_view()),
    path("accounts/logout/", auth.LogoutView.as_view()),
    path("account/", views.account),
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
