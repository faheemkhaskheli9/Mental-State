"""Serve the built offline app on this computer only.

Use this instead of `python -m http.server`: on Windows that command takes file
types from the registry, where other programs can set .mjs or .js to text/plain.
Browsers then refuse to run the app and the page stays empty.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse

ROOT = Path(__file__).resolve().parents[1]

class Handler(SimpleHTTPRequestHandler):
    # Checked before the registry.
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".mjs": "text/javascript", ".js": "text/javascript"}

def make_server(port, directory):
    return ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(directory)))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("port", nargs="?", type=int, default=8000)
    parser.add_argument("--directory", type=Path, default=ROOT / "dist" / "offline")
    args = parser.parse_args()
    if not args.directory.is_dir():
        parser.error(f"{args.directory} not found. Run scripts/build_offline.py first.")
    with make_server(args.port, args.directory) as server:
        # VS Code's launch configuration waits for "Serving HTTP on".
        print(f"Serving HTTP on http://localhost:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
