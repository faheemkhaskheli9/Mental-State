import tempfile
import unittest
from pathlib import Path
from build_offline import ASSETS, build
from pwa import GENERATED
from serve_offline import make_server
from unittest.mock import patch
from urllib.request import urlopen
import json
import mimetypes
import struct
import threading

class OfflineBuildTests(unittest.TestCase):
    def test_bundle_has_only_runtime_assets(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = build(Path(tmp) / "offline")
            self.assertEqual({p.name for p in out.iterdir()}, set(ASSETS) | set(GENERATED))
            html = (out / "index.html").read_text()
            self.assertIn("connect-src 'none'", html)
            self.assertIn("form-action 'none'", html)
            self.assertIn('data-account-enabled="false"', html)
            self.assertNotIn("/accounts/login/", html)
            self.assertNotIn("/?mode=account", html)
            self.assertIn('href="./privacy.html"', html)
            self.assertIn("connect-src 'none'", (out / "privacy.html").read_text(encoding="utf-8"))
            self.assertFalse((out / "sync.mjs").exists())
            self.assertTrue((out / "local-store.mjs").exists())
            self.assertTrue((out / "backup.mjs").exists())

    def test_pwa_manifest_icons_and_cache_version(self):
        with tempfile.TemporaryDirectory() as tmp:
            a = build(Path(tmp) / "a")
            b = build(Path(tmp) / "b")
            manifest = json.loads((a / "manifest.webmanifest").read_text())
            self.assertEqual(manifest["start_url"], "./")
            self.assertEqual(manifest["scope"], "./")
            self.assertEqual(manifest["display"], "standalone")
            for size in (192, 512):
                data = (a / f"icon-{size}.png").read_bytes()
                self.assertEqual(struct.unpack(">II", data[16:24]), (size,size))
            worker = (a / "sw.js").read_text()
            self.assertEqual(worker, (b / "sw.js").read_text())
            self.assertNotIn('"sync.mjs"', worker)
            self.assertNotIn('"sw.js"', worker)
            self.assertNotIn("__VERSION__", worker)
            self.assertIn("worker-src 'self'", (a / "index.html").read_text())

    def test_nonempty_output_refused(self):
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "private.txt").write_text("do not ship")
            with self.assertRaises(ValueError):
                build(tmp)

    def test_scripts_run_despite_wrong_system_file_types(self):
        # Same effect as a Windows registry that lists scripts as plain text.
        mimetypes.init()  # Otherwise the first lookup replaces the patched table.
        wrong = {".mjs": "text/plain", ".js": "text/plain"}
        with tempfile.TemporaryDirectory() as tmp, patch.dict(mimetypes.types_map, wrong):
            self.assertEqual(mimetypes.guess_type("app.mjs")[0], "text/plain")
            out = build(Path(tmp) / "offline")
            with make_server(0, out) as server:
                threading.Thread(target=server.serve_forever, daemon=True).start()
                try:
                    for name in ("app.mjs", "sw.js"):
                        with urlopen(f"http://127.0.0.1:{server.server_port}/{name}") as response:
                            self.assertEqual(response.headers["Content-Type"], "text/javascript")
                finally:
                    server.shutdown()

if __name__ == "__main__":
    unittest.main()
