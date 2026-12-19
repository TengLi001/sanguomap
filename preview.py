"""Sanguomap local preview. Queue short bursts of assets from multiple tabs."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from io import BytesIO
import atlas_preview

class AtlasServer(ThreadingHTTPServer):
    request_queue_size = 128

class StaticFiles(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def send_head(self):
        path, _, query = self.path.partition("?")
        if path not in atlas_preview.ROUTES or (path == "/atlas.html" and query == "source"):
            return super().send_head()
        try:
            tag, data = atlas_preview.resource(self.directory, path)
        except (OSError, ValueError):
            if path == "/atlas.html":
                return super().send_head()
            self.send_error(404)
            return None
        encodings = self.headers.get("Accept-Encoding", "").lower().split(",")
        zipped = any(part.strip() == "gzip" for part in encodings)
        etag = '"' + tag + ("-gz" if zipped else "") + '"'
        cached = self.headers.get("If-None-Match") == etag
        self.send_response(304 if cached else 200)
        self.send_header("Vary", "Accept-Encoding")
        self.send_header("ETag", etag)
        if cached:
            self.end_headers()
            return None
        if zipped:
            data = atlas_preview.compressed(data)
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Type", self.guess_type(path) + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        return BytesIO(data)

    def end_headers(self):
        # Revalidate entry pages so their versioned asset references stay current.
        if self.path.split("?", 1)[0].endswith(("/", ".html", ".json")):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv)>1 else 8788
    files = partial(StaticFiles, directory=str(Path(__file__).resolve().parent / "site"))
    with AtlasServer(("127.0.0.1",port), files) as server:
        print(f"http://127.0.0.1:{port}/", flush=True)
        server.serve_forever()
