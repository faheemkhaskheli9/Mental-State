# Mental State
Mobile-first cognitive practice and reflection MVP. Not a medical device or diagnostic tool. No clinical scoring, normative data, or health inference. Professional knowledge questions measure knowledge, not cognition. Memory tasks are practice only and can be repeated. 
## Run
Serve this directory with `python -m http.server 8000`, then open http://localhost:8000. Run unit tests with Node 20+: `node --test *.test.mjs`.
## Privacy
Local browser storage holds custom questions and aggregate session results. Reflection responses are not persisted. No account, server or external API. Local storage is not encrypted. Delete data using the in-app control.
## Limitations
Logic and professional banks contain five questions per level (80 total across four banks); sessions are capped to available questions. Generated arithmetic, pattern, attention and memory exercises may repeat. No validated psychometrics or longitudinal clinical interpretation. Native Android, PWA installation, larger reviewed question banks, accessibility testing and charts are next steps.

## Practice progress
Difficulty suggestions are optional and use three recent matching completed sessions of at least five scored tasks. Baselines report medians of up to ten prior comparable sessions, excluding skips, personal questions and legacy results. These thresholds are product heuristics, not validated measures of mental state. Repeated questions can create practice effects.

## Visual challenges
Visual odd-one-out grids increase from 3×3 to 6×6. Spatial rotation uses arrows and named directions. Reaction trials use a random 1–3.5 second wait and one to four response choices. Early/wrong responses are excluded from median reaction time; hidden-page reaction sessions are cancelled. Browser scheduling, display, accessibility aids and input hardware affect timing; reaction difficulty stays manual. No clinical interpretation is supported.
