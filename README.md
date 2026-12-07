# Mental State
Mobile-first cognitive practice and reflection MVP. Not a medical device or diagnostic tool. No clinical scoring, normative data, or health inference. Professional knowledge questions measure knowledge, not cognition. Memory tasks are practice only and can be repeated. 
## Run
Serve this directory with `python -m http.server 8000`, then open http://localhost:8000. Run unit tests with Node 20+: `node --test *.test.mjs`.
## Privacy
Local browser storage holds custom questions and aggregate session results. Reflection responses are not persisted. No account, server or external API. Local storage is not encrypted. Delete data using the in-app control. History is no longer capped at 200 sessions; persistence is limited by browser storage capacity, and previously discarded sessions cannot be recovered.
## Limitations
Logic and professional banks contain five questions per level (80 total across four banks); sessions are capped to available questions. Generated arithmetic, pattern, attention and memory exercises may repeat. No validated psychometrics or longitudinal clinical interpretation. Native Android, PWA installation, larger reviewed question banks, and accessibility testing are next steps.

## Practice progress
Difficulty suggestions are optional and use three recent matching completed sessions of at least five scored tasks. Baselines report medians of up to ten prior comparable sessions, excluding skips, personal questions and legacy results. These thresholds are product heuristics, not validated measures of mental state. Repeated questions can create practice effects.

## Visual challenges
Visual odd-one-out grids increase from 3×3 to 6×6. Spatial rotation uses arrows and named directions. Reaction trials use a random 1–3.5 second wait and one to four response choices. Early/wrong responses are excluded from median reaction time; hidden-page reaction sessions are cancelled. Browser scheduling, display, accessibility aids and input hardware affect timing; reaction difficulty stays manual. No clinical interpretation is supported.

## Historical dashboard
Filter by last 7/30/90/365 days, lifetime or inclusive custom local dates, category, difficulty and task count. Scores are per-session percentages (unscored reflections excluded); min/max/mean weight sessions equally. Daily plots use daily means with exact values in a table. Reaction medians are separate from ordinary time per task; the latter excludes personal, skipped, incomplete and legacy sessions. New records use local calendar dates; older UTC dates remain unchanged. Mixed categories and difficulties are descriptive only, not comparable clinical measures. Lifetime means all retained local history, not synced or previously deleted data.

## Optional wellness check-ins
One editable entry per local date, including previous-night sleep duration and optional 1–5 mood, stress and fatigue ratings. No fields are required individually; at least one is required to save. Missing fields are not scored. Independent 7/30/90/365-day and lifetime summaries do not change task results, infer diagnoses, or establish causation. Entries can be edited or deleted individually or in bulk. They are sensitive data stored unencrypted in browser local storage; avoid shared devices. No network transmission or free-text wellness notes.

## Django backend (development)
Create a virtual environment, install with `pip install -r requirements.txt`, set `DJANGO_DEBUG=1` and run `python manage.py migrate`, `python manage.py createsuperuser` and `python manage.py runserver`. Sign in at /accounts/login/. Accounts are operator-provisioned; self-registration and password reset are not implemented. SQLite is available only in debug mode. Set POSTGRES_HOST, POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD and optionally POSTGRES_PORT/POSTGRES_SSLMODE for PostgreSQL. TLS is required by default for PostgreSQL; production also requires DJANGO_SECRET_KEY, explicit allowed hosts and HTTPS termination. Do not deploy until security and privacy review, rate limiting and operational safeguards are complete.

Authenticated JSON API: GET /api/v1/me/ sets the CSRF cookie; include X-CSRFToken on POST/DELETE. GET and POST /api/v1/sessions/, /api/v1/questions/ and /api/v1/checkins/ list (offset/limit) or upsert records scoped to the signed-in user. Sessions and questions use caller-generated record_id UUIDs; check-ins use dates. DELETE individual records at the corresponding collection/id/ (or date/) URL; DELETE /api/v1/data/ removes all server journal records for that account. Browser-local records are separate and are not automatically uploaded. No clinical claims, no server-side scoring verification. Run `python manage.py test` in the development environment. Server database encryption, backup retention, abuse protection and browser synchronization remain deployment prerequisites.

## Account mode
Sign in and open `/?mode=account`. Journal data is read and written directly through the authenticated API. No local account cache, automatic guest upload or offline queue. Refresh to see changes from another device. Concurrent edits use last-write-wins; failed or ambiguous writes require refresh. Account mode requires HTTPS or localhost for UUID generation. Bulk wellness-only deletion is guest-only; individual server check-ins and all journal data can be deleted. Production encryption and deployment remain pending.
