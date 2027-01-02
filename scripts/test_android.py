import tempfile
import unittest
from pathlib import Path
from build_android import build

class AndroidBuildTests(unittest.TestCase):
    def test_android_is_native_only(self):
        with tempfile.TemporaryDirectory() as d:
            out=build(Path(d)/"assets")
            self.assertIn("JournalNative",(out/"local-store.mjs").read_text(encoding="utf-8"))
            self.assertIn("saveBackupFile",(out/"local-store.mjs").read_text(encoding="utf-8"))
            self.assertIn("SQLite",(out/"app.mjs").read_text(encoding="utf-8"))
            self.assertTrue((out/"backup.mjs").exists())
            self.assertTrue((out/"lock-ui.mjs").exists())
            html=(out/"index.html").read_text(encoding="utf-8")
            self.assertIn("encrypted in the app's private storage",html)
            self.assertNotIn("encrypted in this browser",html)
            self.assertIn("connect-src 'none'",html)
            self.assertNotIn("/accounts/login/",html)
            self.assertIn('<section data-view="settings" hidden id="android">\n<h2>Privacy policy: Android app</h2>',html)
            self.assertTrue(html.rstrip().endswith("</html>"))
            for name in ("sync.mjs","sw.js","pwa-register.mjs","manifest.webmanifest","privacy.html"):
                self.assertFalse((out/name).exists())

if __name__=="__main__":
    unittest.main()
