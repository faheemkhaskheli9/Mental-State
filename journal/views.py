import base64
import hashlib
import json
import re
from functools import wraps
from django.conf import settings
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import FileResponse, Http404, HttpResponse, JsonResponse
from django.shortcuts import render
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET
from . import validation as v
from .middleware import policy
from .models import SessionResult, Checkin, CustomQuestion

ASSETS = frozenset(("index.html", "app.mjs", "engine.mjs", "question-bank.mjs", "progress.mjs",
                    "visual.mjs", "reasoning.mjs", "dashboard.mjs", "dashboard-ui.mjs", "wellness.mjs", "wellness-ui.mjs", "sync.mjs", "mode.mjs", "lock-ui.mjs", "local-store.mjs", "backup.mjs"))

STYLE = re.compile(r"<style>(.*?)</style>", re.S)

@require_GET
def stylesheet(request):
    """The journal's own styles, so the account pages always match it."""
    css = "".join(STYLE.findall((settings.BASE_DIR / "index.html").read_text(encoding="utf-8")))
    return HttpResponse(css, content_type="text/css; charset=utf-8")

@require_GET
def frontend(request, name):
    if name not in ASSETS:
        raise Http404
    if name == "index.html":
        html = (settings.BASE_DIR / name).read_text(encoding="utf-8")
        html = html.replace('data-account-enabled="false"', 'data-account-enabled="true"', 1)
        html = html.replace("Local data stays on this device.", "Local data stays on this device; optional account mode stores records on the server.")
        html = html.replace("Local entries are encrypted in this browser.", "Local entries are encrypted in this browser; account entries are stored on the server.")
        response = HttpResponse(html, content_type="text/html; charset=utf-8")
        hashes = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(css.encode()).digest()).decode() + "'"
                          for css in STYLE.findall(html))
        response["Content-Security-Policy"] = policy(style_src=hashes or "'none'")
        return response
    return FileResponse((settings.BASE_DIR / name).open("rb"),
                        content_type="text/html; charset=utf-8" if name.endswith(".html") else "text/javascript; charset=utf-8")

@login_required
@never_cache
def account(request):
    return render(request, "account.html")

def api(methods):
    def decorator(fn):
        @wraps(fn)
        @never_cache
        def wrapped(request, *args, **kwargs):
            if not request.user.is_authenticated:
                return JsonResponse({"error": "Authentication required."}, status=401)
            expected_owner = request.headers.get("X-Journal-Owner")
            if expected_owner is not None and expected_owner != str(request.user.pk):
                return JsonResponse({"error": "Account changed."}, status=409)
            if request.method not in methods:
                response = JsonResponse({"error": "Method not allowed."}, status=405)
                response["Allow"] = ", ".join(methods)
                return response
            try:
                return fn(request, *args, **kwargs)
            except (ValueError, KeyError, TypeError, OverflowError, RecursionError):
                return JsonResponse({"error": "Invalid request data."}, status=400)
        return wrapped
    return decorator

def body(request):
    if request.content_type != "application/json":
        raise ValueError("JSON required.")
    result = json.loads(request.body)
    if not isinstance(result, dict):
        raise ValueError("Object required.")
    return result

def encode(obj, fields):
    result = {key: getattr(obj, key) for key in fields}
    if "sleep" in result and result["sleep"] is not None:
        result["sleep"] = float(result["sleep"])
    return result

SESSION_FIELDS = ("record_id", "date", "category", "difficulty", "answer_format", "task_version", "total", "scored", "correct", "skipped", "seconds", "reaction")
CHECKIN_FIELDS = ("date", "sleep", "mood", "stress", "fatigue")
QUESTION_FIELDS = ("record_id", "prompt", "difficulty", "kind", "answer", "options", "aliases")

def collection(request, model, fields, validator, identity):
    qs = model.objects.filter(owner=request.user)
    if request.method == "GET":
        offset = v.integer(int(request.GET.get("offset", "0")), 0, 10000000)
        limit = v.integer(int(request.GET.get("limit", "100")), 1, 200)
        records = list(qs[offset:offset+limit+1])
        return JsonResponse({"items": [encode(o, fields) for o in records[:limit]],
                             "next_offset": offset+limit if len(records)>limit else None})
    raw = body(request)
    values = validator(raw)
    lookup = {"owner": request.user}
    if identity == "date":
        lookup["date"] = values.pop("date")
    else:
        lookup["record_id"] = v.identifier(raw)
    obj, created = model.objects.update_or_create(**lookup, defaults=values)
    return JsonResponse(encode(obj, fields), status=201 if created else 200)

def remove(request, model, **lookup):
    count, _ = model.objects.filter(owner=request.user, **lookup).delete()
    return JsonResponse({"deleted": bool(count)}, status=200 if count else 404)

@api(("GET",))
@ensure_csrf_cookie
def me(request):
    return JsonResponse({"username": request.user.get_username(), "owner_id": request.user.pk})

@api(("GET", "POST"))
def sessions(request):
    return collection(request, SessionResult, SESSION_FIELDS, v.session, "record_id")

@api(("GET", "POST"))
def checkins(request):
    return collection(request, Checkin, CHECKIN_FIELDS, v.checkin, "date")

@api(("GET", "POST"))
def questions(request):
    return collection(request, CustomQuestion, QUESTION_FIELDS, v.question, "record_id")

@api(("DELETE",))
def session_detail(request, record_id):
    return remove(request, SessionResult, record_id=record_id)

@api(("DELETE",))
def question_detail(request, record_id):
    return remove(request, CustomQuestion, record_id=record_id)

@api(("DELETE",))
def checkin_detail(request, date):
    return remove(request, Checkin, date=v.date_value(date))

@api(("DELETE",))
@transaction.atomic
def erase_data(request):
    for model in (SessionResult, Checkin, CustomQuestion):
        model.objects.filter(owner=request.user).delete()
    return JsonResponse({"deleted": True})
