"""Serve a folder of canvas boards on 127.0.0.1 with caching off, so an edited board is never served stale.

Usage: python3 -I serve.py <folder> <port>
"""

import functools
import http.server
import sys


class NoStoreHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main() -> None:
    folder, port = sys.argv[1], int(sys.argv[2])
    handler = functools.partial(NoStoreHandler, directory=folder)
    http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()


if __name__ == "__main__":
    main()
