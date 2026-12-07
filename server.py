"""Small standard-library HTTP API for the job feed."""

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from jobfeed.feed import load, search

BASE_DIR = Path(__file__).resolve().parent
JOBS = load(BASE_DIR / "data" / "jobs.json")


class JobFeedHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path != "/jobs":
            self.send_json(404, {"error": "Not found. Use GET /jobs."})
            return

        params = parse_qs(parsed.query)
        city = params.get("city", [None])[0]
        query = params.get("q", [None])[0]
        fresher_only = params.get("fresher_only", ["true"])[0].casefold() not in {
            "0", "false", "no"
        }

        results = search(
            JOBS,
            city=city,
            role_contains=query,
            fresher_only=fresher_only,
        )
        self.send_json(200, results)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format_string, *args):
        # Keep request logs concise while retaining the standard server output.
        super().log_message(format_string, *args)


if __name__ == "__main__":
    host, port = "127.0.0.1", 8000
    print(f"Job feed API running at http://{host}:{port}/jobs")
    ThreadingHTTPServer((host, port), JobFeedHandler).serve_forever()
