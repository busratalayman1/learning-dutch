#!/usr/bin/env python3
"""
Spreek in Actie — Local development server.
Serves the zero-dependency vanilla web app over http://127.0.0.1 so ES modules
and Web Speech / Microphone APIs run in a secure localhost context.
"""

from __future__ import annotations

import argparse
import functools
import http.server
import mimetypes
import os
import socketserver
import sys
import webbrowser
from pathlib import Path


def ensure_mime_types() -> None:
    mimetypes.init()
    mimetypes.add_type("application/javascript; charset=utf-8", ".js")
    mimetypes.add_type("application/javascript; charset=utf-8", ".mjs")
    mimetypes.add_type("text/css; charset=utf-8", ".css")
    mimetypes.add_type("text/html; charset=utf-8", ".html")
    mimetypes.add_type("image/svg+xml", ".svg")
    mimetypes.add_type("application/json; charset=utf-8", ".json")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def guess_type(self, path: str) -> str:
        ext = os.path.splitext(path)[1].lower()
        if ext in (".js", ".mjs"):
            return "application/javascript; charset=utf-8"
        if ext == ".css":
            return "text/css; charset=utf-8"
        if ext == ".html":
            return "text/html; charset=utf-8"
        if ext == ".json":
            return "application/json; charset=utf-8"
        if ext == ".svg":
            return "image/svg+xml"
        return super().guess_type(path)

    def log_message(self, format: str, *args: object) -> None:
        # Keep terminal output clean; only log errors or startup info.
        if args and str(args[1]).startswith(("4", "5")):
            super().log_message(format, *args)


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


def start_server(preferred_port: int = 8080, open_browser: bool = True) -> None:
    ensure_mime_types()
    root_dir = Path(__file__).resolve().parent
    handler = functools.partial(QuietHandler, directory=str(root_dir))

    httpd = None
    bound_port = preferred_port
    for port in range(preferred_port, preferred_port + 11):
        try:
            httpd = ReusableTCPServer(("127.0.0.1", port), handler)
            bound_port = port
            break
        except OSError:
            continue

    if httpd is None:
        print(
            f"Could not bind any port between {preferred_port} and {preferred_port + 10}.",
            file=sys.stderr,
        )
        sys.exit(1)

    url = f"http://127.0.0.1:{bound_port}"
    print(f"Spreek in Actie draait op {url}")
    print("Druk op Ctrl+C om de server te stoppen.")

    if open_browser:
        try:
            webbrowser.open(url)
        except Exception:
            pass

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServer gestopt. Tot de volgende oefensessie!")
    finally:
        httpd.server_close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Start the Spreek in Actie local app server.")
    parser.add_argument("--port", type=int, default=8080, help="Preferred port (default: 8080)")
    parser.add_argument("--no-browser", action="store_true", help="Do not open a browser tab automatically")
    args = parser.parse_args()
    start_server(preferred_port=args.port, open_browser=not args.no_browser)


if __name__ == "__main__":
    main()
