"""Build a local-only static distribution using Python's standard library."""
from pathlib import Path
import argparse
import shutil
from pwa import GENERATED, REGISTRATION, generate

ROOT = Path(__file__).resolve().parents[1]
PRIVACY = "privacy.html"
ASSETS = (
    "index.html", "app.mjs", "mode.mjs", "engine.mjs", "question-bank.mjs",
    "progress.mjs", "visual.mjs", "reasoning.mjs", "dashboard.mjs", "dashboard-ui.mjs",
    "wellness.mjs", "wellness-ui.mjs", "lock-ui.mjs", "local-store.mjs", "backup.mjs", PRIVACY, REGISTRATION,
)
CSP = ("default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; "
       "img-src 'self' data:; font-src 'self'; connect-src 'none'; "
       "form-action 'none'; base-uri 'none'; object-src 'none'; "
       "worker-src 'self'; manifest-src 'self'")

# Shown by pwa-register.mjs on iPhone and iPad browsers only.
INSTALL_TIP = ('<section id="installTip" data-view="practice" hidden><h2>Keep your journal safe</h2>'
               '<p>Browsers on iPhone and iPad can delete this journal if you use the browser for 7 days without opening this app. '
               'The Home Screen version avoids that: tap Share, then Add to Home Screen.</p>'
               '<p><strong>It starts with an empty journal.</strong> If you already have records here, save an encrypted backup '
               'under Settings first, then restore it in the Home Screen app.</p>'
               '<button id="installTipClose" type="button" class="secondary">Got it</button></section>')

def secure(html):
    return html.replace("<head>", '<head><meta http-equiv="Content-Security-Policy" content="' + CSP + '">', 1)

def build(output):
    output = Path(output).resolve()
    if output == ROOT or ROOT.is_relative_to(output):
        raise ValueError("Output must not overwrite the repository or its ancestors.")
    if output.exists() and any(output.iterdir()):
        raise ValueError("Use an empty output directory to avoid shipping unrelated files.")
    output.mkdir(parents=True, exist_ok=True)
    for name in ASSETS:
        if name not in ("index.html", PRIVACY):
            shutil.copyfile(ROOT / name, output / name)
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    if 'data-account-enabled="false"' not in html:
        raise ValueError("Offline mode must be the default.")
    start = html.index('<p id="accountLinks"')
    end = html.index('</p>', start) + len('</p>')
    html = html[:start] + '<p id="accountLinks" hidden></p>' + html[end:]
    html = secure(html)
    html = html.replace("</head>", '<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icon-192.png"><meta name="theme-color" content="#164e63"></head>')
    if '<div id="journalContent"' not in html:
        raise ValueError("Expected the journal content")
    html = html.replace('<div id="journalContent"', INSTALL_TIP + '<div id="journalContent"', 1)
    html = html.replace("</main>", '<section data-view="settings" hidden><h2>Offline installation</h2><p id="pwaStatus" role="status">Preparing offline files…</p><p id="storageStatus"></p><button id="installApp" hidden>Install app</button><p><a href="./privacy.html">Privacy policy: what is saved and where</a></p></section></main>')
    html = html.replace("</body>", '<script type="module" src="./pwa-register.mjs"></script></body>')
    (output / "index.html").write_text(html, encoding="utf-8")
    (output / PRIVACY).write_text(secure((ROOT / PRIVACY).read_text(encoding="utf-8")), encoding="utf-8")
    generate(output, ASSETS)
    return output

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist" / "offline")
    args = parser.parse_args()
    print(build(args.output))
