"""Sanguomap local preview. Queue short bursts of assets from multiple tabs."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys

class AtlasServer(ThreadingHTTPServer):
    request_queue_size = 128

class StaticFiles(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv)>1 else 8788
    files = partial(StaticFiles, directory=str(Path(__file__).resolve().parent / "site"))
    with AtlasServer(("127.0.0.1",port), files) as server:
        print(f"http://127.0.0.1:{port}/", flush=True)
        server.serve_forever()
