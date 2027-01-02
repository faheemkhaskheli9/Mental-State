import os
import subprocess
import sys
import uuid
from datetime import date
from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import Client, SimpleTestCase, TestCase

class ApiTests(TestCase):
    def setUp(self):
        self.a = get_user_model().objects.create_user(username="alice", password="example-password-a")
        self.b = get_user_model().objects.create_user(username="bob", password="example-password-b")
        self.client.force_login(self.a)
        self.record = {"record_id": str(uuid.uuid4()), "date": date.today().isoformat(), "category": "AI", "difficulty": "easy",
                       "total": 5, "scored": 5, "correct": 4, "seconds": 10, "skipped": 0}

    def post(self, path, data):
        return self.client.post(path, data, content_type="application/json")

    def test_auth_and_csrf(self):
        c = Client(enforce_csrf_checks=True)
        self.assertEqual(c.get("/api/v1/me/").status_code, 401)
        c.force_login(self.a)
        self.assertEqual(c.post("/api/v1/sessions/", self.record, content_type="application/json").status_code, 403)
        token = c.get("/api/v1/me/").cookies["csrftoken"].value
        self.assertEqual(c.post("/api/v1/sessions/", self.record, content_type="application/json", HTTP_X_CSRFTOKEN=token).status_code, 201)

    def test_sessions_idempotent_and_isolated(self):
        url = "/api/v1/sessions/"
        self.assertEqual(self.post(url, self.record).status_code, 201)
        self.assertEqual(self.post(url, self.record).status_code, 200)
        self.assertEqual(len(self.client.get(url).json()["items"]), 1)
        self.client.force_login(self.b)
        self.assertEqual(self.client.get(url).json()["items"], [])
        self.assertEqual(self.client.delete(url+self.record["record_id"]+"/").status_code, 404)
        self.assertEqual(self.post(url, self.record).status_code, 201)
        self.client.delete("/api/v1/data/")
        self.client.force_login(self.a)
        self.assertEqual(len(self.client.get(url).json()["items"]), 1)

    def test_validation(self):
        self.assertEqual(self.post("/api/v1/sessions/", {**self.record, "correct": 6}).status_code, 400)
        self.assertEqual(self.post("/api/v1/checkins/", {"date": self.record["date"], "sleep": 25}).status_code, 400)
        self.assertEqual(self.post("/api/v1/questions/", {"record_id": self.record["record_id"], "kind": "choice", "prompt": "x", "difficulty": "easy", "answer": "y", "options": ["a", "b"]}).status_code, 400)

    def test_task_version_is_kept_and_checked(self):
        url = "/api/v1/sessions/"
        self.assertEqual(self.post(url, self.record).json()["task_version"], 1)
        written = {**self.record, "category": "Deduction", "answer_format": "written", "task_version": 2}
        self.assertEqual(self.post(url, written).json()["task_version"], 2)
        self.assertEqual(self.client.get(url).json()["items"][0]["task_version"], 2)
        for bad in (0, 101, "2", None):
            self.assertEqual(self.post(url, {**self.record, "task_version": bad}).status_code, 400)

    def test_checkins_and_questions(self):
        checkin = {"date": self.record["date"], "sleep": 0, "mood": 3}
        self.assertEqual(self.post("/api/v1/checkins/", checkin).status_code, 201)
        self.assertEqual(self.post("/api/v1/checkins/", {**checkin, "mood": 4}).json()["sleep"], 0)
        q = {"record_id": self.record["record_id"], "prompt": "Private question", "kind": "reflection", "difficulty": "easy", "answer": "discard"}
        self.assertIsNone(self.post("/api/v1/questions/", q).json()["answer"])
        self.client.force_login(self.b)
        self.assertEqual(self.client.get("/api/v1/checkins/").json()["items"], [])
        self.assertEqual(self.client.get("/api/v1/questions/").json()["items"], [])
        self.assertEqual(self.client.delete("/api/v1/checkins/"+checkin["date"]+"/").status_code, 404)
        self.assertEqual(self.client.delete("/api/v1/questions/"+q["record_id"]+"/").status_code, 404)

    def test_frontend_allowlist_and_pagination(self):
        self.assertEqual(self.client.get("/").status_code, 200)
        self.assertEqual(self.client.get("/app.mjs").status_code, 200)
        self.assertEqual(self.client.get("/assets/settings.py").status_code, 404)
        for _ in range(2):
            self.post("/api/v1/sessions/", {**self.record, "record_id": str(uuid.uuid4())})
        page = self.client.get("/api/v1/sessions/?limit=1").json()
        self.assertEqual(page["next_offset"], 1)
        self.assertEqual(len(page["items"]), 1)
        self.assertIsNone(self.client.get("/api/v1/sessions/?limit=1&offset=1").json()["next_offset"])

    def test_account_identity_header(self):
        me = self.client.get("/api/v1/me/").json()
        self.assertEqual(me["owner_id"], self.a.pk)
        self.assertEqual(self.client.get("/api/v1/sessions/", HTTP_X_JOURNAL_OWNER=str(self.a.pk)).status_code, 200)
        self.client.force_login(self.b)
        self.assertEqual(self.client.get("/api/v1/sessions/", HTTP_X_JOURNAL_OWNER=str(self.a.pk)).status_code, 409)
        self.assertEqual(self.client.post("/api/v1/sessions/", self.record, content_type="application/json", HTTP_X_JOURNAL_OWNER=str(self.a.pk)).status_code, 409)

    def test_optional_server_frontend_capability(self):
        self.assertContains(self.client.get("/"), 'data-account-enabled="true"')
        self.assertEqual(self.client.get("/mode.mjs").status_code, 200)

    def test_local_database_module_is_served(self):
        self.assertEqual(self.client.get("/local-store.mjs").status_code, 200)

    def test_session_answer_format_roundtrip_and_validation(self):
        url = "/api/v1/sessions/"
        self.assertEqual(self.post(url, self.record).json()["answer_format"], "standard")
        written = {**self.record, "record_id": str(uuid.uuid4()), "answer_format": "written"}
        self.assertEqual(self.post(url, written).status_code, 201)
        self.assertEqual({r["answer_format"] for r in self.client.get(url).json()["items"]}, {"standard", "written"})
        self.assertEqual(self.post(url, {**written, "answer_format": "invalid"}).status_code, 400)
        self.assertEqual(self.post(url, {**written, "category": "Reaction"}).status_code, 400)

    def test_custom_question_aliases_roundtrip_and_validation(self):
        url = "/api/v1/questions/"
        q = {"record_id": self.record["record_id"], "prompt": "Traversal?", "kind": "choice", "difficulty": "easy", "answer": "BFS", "options": ["BFS", "DFS"]}
        self.assertEqual(self.post(url, q).json()["aliases"], [])
        valid = {**q, "aliases": [" Breadth-first search "]}
        self.assertEqual(self.post(url, valid).json()["aliases"], ["Breadth-first search"])
        self.assertEqual(self.client.get(url).json()["items"][0]["aliases"], ["Breadth-first search"])
        for aliases in (["bfs"], ["dfs"], ["x", "X"], [""], ["a"*501], ["x"]*11, "alias", [1]):
            self.assertEqual(self.post(url, {**q, "aliases": aliases}).status_code, 400)
        self.assertEqual(self.post(url, {**q, "kind": "reflection", "aliases": ["x"]}).status_code, 400)
        self.assertEqual(self.client.get(url).json()["items"][0]["aliases"], ["Breadth-first search"])
        self.client.force_login(self.b)
        self.assertEqual(self.client.get(url).json()["items"], [])

    def test_nul_text_is_rejected(self):
        question = {"record_id": str(uuid.uuid4()), "prompt": "a\x00b", "difficulty": "easy", "kind": "text", "answer": "x"}
        self.assertEqual(self.post("/api/v1/questions/", question).status_code, 400)

    def test_deeply_nested_json_is_rejected(self):
        nested = '{"record_id":' + "[" * 32000 + "]" * 32000 + "}"
        response = self.client.post("/api/v1/sessions/", nested, content_type="application/json")
        self.assertEqual(response.status_code, 400)

    def test_option_case_rules_match_the_browser(self):
        question = {"record_id": str(uuid.uuid4()), "difficulty": "easy", "prompt": "Pick", "kind": "choice", "answer": "straße",
                    "options": ["straße", "STRASSE"]}
        self.assertEqual(self.post("/api/v1/questions/", question).status_code, 201)
        for same in (["Yes", "YES"], ["caf\u00e9", "cafe\u0301"]):
            self.assertEqual(self.post("/api/v1/questions/", {**question, "options": same, "answer": same[0]}).status_code, 400)

class SettingsTests(SimpleTestCase):
    def test_allowed_hosts_may_be_separated_by_spaces(self):
        env = {**os.environ, "DJANGO_DEBUG": "1", "DJANGO_ALLOWED_HOSTS": "a.example, b.example,"}
        out = subprocess.run([sys.executable, "-c", "from config.settings import ALLOWED_HOSTS; print(ALLOWED_HOSTS)"],
                             env=env, cwd=settings.BASE_DIR, capture_output=True, text=True, check=True).stdout
        self.assertEqual(out.strip(), "['a.example', 'b.example']")
