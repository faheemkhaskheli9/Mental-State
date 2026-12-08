import tempfile
import unittest
from pathlib import Path
from build_offline import ASSETS, build

class OfflineBuildTests(unittest.TestCase):
    def test_bundle_has_only_runtime_assets(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = build(Path(tmp) / "offline")
            self.assertEqual({p.name for p in out.iterdir()}, set(ASSETS))
            html = (out / "index.html").read_text()
            self.assertIn("connect-src 'none'", html)
            self.assertIn("form-action 'none'", html)
            self.assertIn('data-account-enabled="false"', html)
            self.assertNotIn("/accounts/login/", html)
            self.assertNotIn("/?mode=account", html)
            self.assertFalse((out / "sync.mjs").exists())
            self.assertTrue((out / "local-store.mjs").exists())

    def test_nonempty_output_refused(self):
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "private.txt").write_text("do not ship")
            with self.assertRaises(ValueError):
                build(tmp)

if __name__ == "__main__":
    unittest.main()
