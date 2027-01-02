"""Package the local journal UI as Android WebView assets (no HTTP server)."""
from pathlib import Path
import argparse
import shutil
from build_offline import ROOT, ASSETS, CSP, PRIVACY
from pwa import REGISTRATION

def build(output):
    output = Path(output).resolve()
    if output == ROOT or ROOT.is_relative_to(output):
        raise ValueError("Unsafe output path")
    if output.exists() and any(output.iterdir()):
        raise ValueError("Use an empty output directory")
    output.mkdir(parents=True, exist_ok=True)
    for name in ASSETS:
        if name not in ("index.html", "app.mjs", "local-store.mjs", PRIVACY, REGISTRATION):
            shutil.copyfile(ROOT / name, output / name)
    shutil.copyfile(ROOT / "android" / "native-store.mjs", output / "local-store.mjs")
    app = (ROOT / "app.mjs").read_text(encoding="utf-8")
    app = app.replace("Local mode: IndexedDB storage.", "Local mode: on-device SQLite storage.")
    (output / "app.mjs").write_text(app, encoding="utf-8")
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    if 'data-account-enabled="false"' not in html:
        raise ValueError("Expected local-only frontend")
    start = html.index('<p id="accountLinks"')
    end = html.index("</p>", start) + 4
    html = html[:start] + '<p id="accountLinks" hidden></p>' + html[end:]
    storage = "Local entries are encrypted in this browser. Without a journal passphrase, anyone using this browser profile can open them."
    if storage not in html:
        raise ValueError("Expected browser storage notice")
    html = html.replace(storage, "Local entries are encrypted in the app's private storage with a key held by the Android Keystore.")
    # Google Play wants the privacy policy inside the app too, and this WebView opens no other page.
    policy = (ROOT / PRIVACY).read_text(encoding="utf-8")
    start = policy.index('<section id="android">')
    policy = policy[start:policy.index("</section>", start) + len("</section>")]
    html = html.replace("</main>", policy.replace("<section ", '<section data-view="settings" hidden ', 1) + "</main>", 1)
    html = html.replace("<head>", '<head><meta http-equiv="Content-Security-Policy" content="' + CSP + '">', 1)
    (output / "index.html").write_text(html, encoding="utf-8")
    return output

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "android" / "app" / "build" / "generated" / "journalAssets")
    print(build(parser.parse_args().output))
