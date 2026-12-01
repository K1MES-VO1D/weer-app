#!/usr/bin/env python3
"""Statische server voor www/ zonder caching, zodat updates direct zichtbaar zijn."""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "www"))
ThreadingHTTPServer(("127.0.0.1", port), NoCache).serve_forever()
