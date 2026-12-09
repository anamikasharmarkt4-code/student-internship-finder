"""HTTP server + REST API backed by SQLite for Student Internship Finder."""

from __future__ import annotations

import json
import os
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

import db

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


class InternshipFinderHandler(SimpleHTTPRequestHandler):
    """Serves static frontend assets and SQLite-backed JSON API endpoints."""

    server_version = "StudentInternshipFinder/1.0"

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        self.db_path = getattr(kwargs.pop("server_db_path", None), "value", None) or getattr(
            self, "db_path", db.DEFAULT_DB_PATH
        )
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    @property
    def active_db_path(self) -> str:
        return getattr(self.server, "db_path", db.DEFAULT_DB_PATH)

    def _get_user_id(self) -> str:
        header_uid = (self.headers.get("X-User-Id") or "").strip()
        if header_uid:
            return header_uid
        return db.DEFAULT_USER_ID

    def _send_json(self, status: int, payload: Any) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict[str, Any]:
        raw_len = self.headers.get("Content-Length")
        if not raw_len:
            return {}
        try:
            length = int(raw_len)
        except ValueError as exc:
            raise db.ValidationError("Invalid Content-Length header.") from exc
        if length <= 0:
            return {}
        if length > 1_000_000:
            raise db.ValidationError("Request payload too large.")
        raw = self.rfile.read(length)
        try:
            parsed = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise db.ValidationError("Invalid JSON request body.") from exc
        if not isinstance(parsed, dict):
            raise db.ValidationError("JSON body must be an object.")
        return parsed

    def _handle_exception(self, exc: Exception) -> None:
        if isinstance(exc, db.ValidationError):
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
        elif isinstance(exc, db.ConflictError):
            self._send_json(HTTPStatus.CONFLICT, {"error": str(exc)})
        elif isinstance(exc, db.NotFoundError):
            self._send_json(HTTPStatus.NOT_FOUND, {"error": str(exc)})
        else:
            self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "Internal server error."})

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console output clean during automated tests while logging requests in server runs
        if getattr(self.server, "quiet", False):
            return
        super().log_message(format, *args)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if not path.startswith("/api/"):
            super().do_GET()
            return

        user_id = self._get_user_id()
        try:
            if path == "/api/health":
                self._send_json(HTTPStatus.OK, {"ok": True, "storage": "sqlite"})
                return

            if path == "/api/bootstrap":
                self._send_json(HTTPStatus.OK, db.get_user_bootstrap(user_id, self.active_db_path))
                return

            if path == "/api/internships":
                self._send_json(
                    HTTPStatus.OK,
                    {
                        "internships": db.list_internships(self.active_db_path),
                        "permissions": "read-only",
                    },
                )
                return

            if path.startswith("/api/internships/"):
                internship_id = unquote(path.removeprefix("/api/internships/")).strip("/")
                self._send_json(HTTPStatus.OK, db.get_internship(internship_id, self.active_db_path))
                return

            if path == "/api/profile":
                self._send_json(HTTPStatus.OK, db.get_or_create_profile(user_id, self.active_db_path))
                return

            if path == "/api/saved":
                self._send_json(HTTPStatus.OK, {"savedIds": db.list_saved_ids(user_id, self.active_db_path)})
                return

            if path == "/api/applications":
                self._send_json(
                    HTTPStatus.OK,
                    {"applications": db.list_applications(user_id, self.active_db_path)},
                )
                return

            if path == "/api/ai-fit":
                qs = parse_qs(parsed.query)
                internship_id = (qs.get("internship_id") or [""])[0].strip()
                if not internship_id:
                    raise db.ValidationError("Query parameter 'internship_id' is required.")
                internship = db.get_internship(internship_id, self.active_db_path)
                profile = db.get_or_create_profile(user_id, self.active_db_path)
                self._send_json(HTTPStatus.OK, db.evaluate_ai_beginner_fit(internship, profile))
                return

            self._send_json(HTTPStatus.NOT_FOUND, {"error": "API endpoint not found."})
        except Exception as exc:  # noqa: BLE001
            self._handle_exception(exc)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path.startswith("/api/internships"):
            self._send_json(
                HTTPStatus.FORBIDDEN,
                {"error": "Curated internships are read-only for students."},
            )
            return

        user_id = self._get_user_id()
        try:
            body = self._read_json_body()

            if path == "/api/saved":
                created = db.save_role(
                    user_id,
                    body.get("internship_id") or body.get("internshipId") or "",
                    self.active_db_path,
                )
                self._send_json(HTTPStatus.CREATED, created)
                return

            if path == "/api/applications":
                created = db.create_application(user_id, body, self.active_db_path)
                self._send_json(HTTPStatus.CREATED, created)
                return

            if path == "/api/ai-fit":
                internship_id = str(body.get("internship_id") or body.get("internshipId") or "").strip()
                if not internship_id:
                    raise db.ValidationError("internship_id is required.")
                internship = db.get_internship(internship_id, self.active_db_path)
                profile = db.get_or_create_profile(user_id, self.active_db_path)
                self._send_json(HTTPStatus.OK, db.evaluate_ai_beginner_fit(internship, profile))
                return

            if path == "/api/reset-demo":
                boot = db.reset_user_demo_data(user_id, self.active_db_path)
                self._send_json(HTTPStatus.OK, boot)
                return

            self._send_json(HTTPStatus.NOT_FOUND, {"error": "API endpoint not found."})
        except Exception as exc:  # noqa: BLE001
            self._handle_exception(exc)

    def do_PUT(self) -> None:
        path = urlparse(self.path).path

        if path.startswith("/api/internships"):
            self._send_json(
                HTTPStatus.FORBIDDEN,
                {"error": "Curated internships are read-only for students."},
            )
            return

        user_id = self._get_user_id()
        try:
            body = self._read_json_body()
            if path == "/api/profile":
                updated = db.update_profile(user_id, body, self.active_db_path)
                self._send_json(HTTPStatus.OK, updated)
                return

            self._send_json(HTTPStatus.NOT_FOUND, {"error": "API endpoint not found."})
        except Exception as exc:  # noqa: BLE001
            self._handle_exception(exc)

    def do_PATCH(self) -> None:
        path = urlparse(self.path).path

        if path.startswith("/api/internships"):
            self._send_json(
                HTTPStatus.FORBIDDEN,
                {"error": "Curated internships are read-only for students."},
            )
            return

        user_id = self._get_user_id()
        try:
            body = self._read_json_body()
            if path.startswith("/api/applications/"):
                app_id = unquote(path.removeprefix("/api/applications/")).strip("/")
                updated = db.update_application_status(
                    user_id,
                    app_id,
                    body.get("status", ""),
                    self.active_db_path,
                )
                self._send_json(HTTPStatus.OK, updated)
                return

            self._send_json(HTTPStatus.NOT_FOUND, {"error": "API endpoint not found."})
        except Exception as exc:  # noqa: BLE001
            self._handle_exception(exc)

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path

        if path.startswith("/api/internships"):
            self._send_json(
                HTTPStatus.FORBIDDEN,
                {"error": "Curated internships are read-only for students."},
            )
            return

        user_id = self._get_user_id()
        try:
            if path.startswith("/api/saved/"):
                internship_id = unquote(path.removeprefix("/api/saved/")).strip("/")
                db.remove_saved_role(user_id, internship_id, self.active_db_path)
                self._send_json(HTTPStatus.OK, {"deleted": True, "internship_id": internship_id})
                return

            if path.startswith("/api/applications/"):
                app_id = unquote(path.removeprefix("/api/applications/")).strip("/")
                db.delete_application(user_id, app_id, self.active_db_path)
                self._send_json(HTTPStatus.OK, {"deleted": True, "id": app_id})
                return

            self._send_json(HTTPStatus.NOT_FOUND, {"error": "API endpoint not found."})
        except Exception as exc:  # noqa: BLE001
            self._handle_exception(exc)


def create_server(
    host: str = "127.0.0.1",
    port: int = 8000,
    db_path: str = db.DEFAULT_DB_PATH,
    quiet: bool = False,
) -> ThreadingHTTPServer:
    db.init_db(db_path)
    httpd = ThreadingHTTPServer((host, port), InternshipFinderHandler)
    httpd.db_path = db_path  # type: ignore[attr-defined]
    httpd.quiet = quiet  # type: ignore[attr-defined]
    return httpd


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    default_host = "0.0.0.0" if ("PORT" in os.environ or "RENDER" in os.environ) else "127.0.0.1"
    host = os.environ.get("HOST", default_host)
    server = create_server(host=host, port=port, db_path=db.DEFAULT_DB_PATH, quiet=False)
    print(f"Student Internship Finder server running at http://{host}:{port} (SQLite: {db.DEFAULT_DB_PATH})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        server.shutdown()
