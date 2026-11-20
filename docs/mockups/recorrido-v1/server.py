"""Loopback preview. Only exposes this prototype and Leaflet's distribution."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        route = unquote(urlparse(path).path)
        base = HERE
        if route.startswith("/leaflet/"):
            base = ROOT / "frontend/node_modules/leaflet/dist"
            route = route.removeprefix("/leaflet/")
        elif route.startswith("/documentos/"):
            base = ROOT / "docs/maquetas-2026-11"
            route = route.removeprefix("/documentos/")
        elif route.startswith("/specs/"):
            base = ROOT / "specs"
            route = route.removeprefix("/specs/")
        candidate = (base / route.lstrip("/")).resolve()
        if not candidate.is_relative_to(base.resolve()):
            return str(HERE / "__not_found__")
        return str(candidate)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    print("Maquetas JujuyGo: http://127.0.0.1:55810", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 55810), Handler).serve_forever()
