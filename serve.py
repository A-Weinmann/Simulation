"""Local-only web server for the offline SIM dashboard."""
from __future__ import annotations

import threading
import webbrowser
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8765


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt: str, *args: object) -> None:
        print("[SIM] " + (fmt % args))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--no-browser", action="store_true", help="serve without opening a browser")
    args = parser.parse_args()
    handler = partial(QuietHandler, directory=str(ROOT))
    url = f"http://{HOST}:{PORT}/app/"
    try:
        server = ThreadingHTTPServer((HOST, PORT), handler)
    except OSError as exc:
        raise SystemExit(f"Could not start the local SIM server at {url}: {exc}") from exc
    if not args.no_browser:
        threading.Timer(0.7, lambda: webbrowser.open(url)).start()
    print(f"SIM Building Performance Platform: {url}")
    print("This server listens on this computer only. Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping local server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
