"""Functional test suite (6 test cases) for Student Internship Finder."""

from __future__ import annotations

import json
import os
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from datetime import date, timedelta

import db
import server


class StudentInternshipFinderTests(unittest.TestCase):
    def setUp(self) -> None:
        fd, self.db_path = tempfile.mkstemp(prefix="test_internships_", suffix=".db")
        os.close(fd)
        self.httpd = server.create_server(host="127.0.0.1", port=0, db_path=self.db_path, quiet=True)
        self.port = self.httpd.server_address[1]
        self.base_url = f"http://127.0.0.1:{self.port}"
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()
        if os.path.exists(self.db_path):
            os.remove(self.db_path)

    def _request(self, method: str, path: str, body: dict | None = None, user_id: str = "student-1") -> tuple[int, dict]:
        url = f"{self.base_url}{path}"
        data = json.dumps(body).encode("utf-8") if body is not None else None
        headers = {"X-User-Id": user_id}
        if data is not None:
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req) as resp:
                return resp.status, json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            try:
                return err.code, json.loads(err.read().decode("utf-8"))
            finally:
                err.close()

    def test_01_curated_internships_seeded_and_read_only(self) -> None:
        status, data = self._request("GET", "/api/internships")
        self.assertEqual(status, 200)
        self.assertEqual(data["permissions"], "read-only")
        self.assertEqual(len(data["internships"]), 10)

        sample = data["internships"][0]
        for key in ("id", "title", "company", "location", "remote", "eligible_years", "required_skills", "deadline", "source_url"):
            self.assertIn(key, sample)

        # Students cannot create, update, or delete curated internships
        post_status, post_err = self._request("POST", "/api/internships", {"title": "Fake Role"})
        self.assertEqual(post_status, 403)
        self.assertIn("read-only", post_err["error"].lower())

        del_status, _ = self._request("DELETE", "/api/internships/int-101")
        self.assertEqual(del_status, 403)

    def test_02_student_profile_persistence_and_validation(self) -> None:
        # Update profile with valid 2nd Year + custom skills
        status, updated = self._request(
            "PUT",
            "/api/profile",
            {
                "name": "Meera Nair",
                "year": "2nd Year",
                "roleMode": "Student",
                "skills": ["Python", "SQL", "Git"],
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(updated["year"], "2nd Year")
        self.assertEqual(updated["skills"], ["Python", "SQL", "Git"])

        # Re-read from fresh GET to confirm SQLite persistence
        get_status, fetched = self._request("GET", "/api/profile")
        self.assertEqual(get_status, 200)
        self.assertEqual(fetched["name"], "Meera Nair")
        self.assertEqual(fetched["year"], "2nd Year")
        self.assertEqual(fetched["skills"], ["Python", "SQL", "Git"])

        # Invalid year must fail validation with 400
        bad_status, bad_err = self._request(
            "PUT",
            "/api/profile",
            {"name": "Meera", "year": "5th Year", "skills": ["Python"]},
        )
        self.assertEqual(bad_status, 400)
        self.assertIn("year", bad_err["error"].lower())

    def test_03_save_role_duplicate_prevention_and_remove(self) -> None:
        # int-103 is not in initial seed saved_roles (int-101, int-105)
        status, created = self._request("POST", "/api/saved", {"internship_id": "int-103"})
        self.assertEqual(status, 201)
        self.assertEqual(created["internship_id"], "int-103")

        # Duplicate save should return 409 Conflict
        dup_status, dup_err = self._request("POST", "/api/saved", {"internship_id": "int-103"})
        self.assertEqual(dup_status, 409)
        self.assertIn("already", dup_err["error"].lower())

        # Remove saved role
        del_status, _ = self._request("DELETE", "/api/saved/int-103")
        self.assertEqual(del_status, 200)

        _, saved_data = self._request("GET", "/api/saved")
        self.assertNotIn("int-103", saved_data["savedIds"])

    def test_04_move_saved_role_to_applied_and_prevent_duplicate_apply(self) -> None:
        # int-101 starts in saved_roles
        _, before_saved = self._request("GET", "/api/saved")
        self.assertIn("int-101", before_saved["savedIds"])

        today_iso = date.today().isoformat()
        status, app = self._request(
            "POST",
            "/api/applications",
            {
                "internship_id": "int-101",
                "status": "Applied",
                "applied_on": today_iso,
                "removeFromSaved": True,
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(app["internship_id"], "int-101")
        self.assertEqual(app["status"], "Applied")
        self.assertEqual(app["applied_on"], today_iso)

        # Confirm removed from saved_roles
        _, after_saved = self._request("GET", "/api/saved")
        self.assertNotIn("int-101", after_saved["savedIds"])

        # Confirm duplicate curated application is blocked
        dup_status, _ = self._request(
            "POST",
            "/api/applications",
            {"internship_id": "int-101", "status": "Applied", "applied_on": today_iso},
        )
        self.assertEqual(dup_status, 409)

    def test_05_status_dropdown_update_and_external_application_validation(self) -> None:
        # Update seeded app-2 from Applied -> Interview
        patch_status, updated = self._request("PATCH", "/api/applications/app-2", {"status": "Interview"})
        self.assertEqual(patch_status, 200)
        self.assertEqual(updated["status"], "Interview")

        # Invalid URL rejected with 400
        bad_url_status, bad_url_err = self._request(
            "POST",
            "/api/applications",
            {
                "title": "Campus Web Intern",
                "company": "LocalStartup",
                "applied_on": date.today().isoformat(),
                "status": "Applied",
                "sourceUrl": "notaurl",
            },
        )
        self.assertEqual(bad_url_status, 400)
        self.assertIn("url", bad_url_err["error"].lower())

        # Future applied date rejected with 400
        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        bad_date_status, bad_date_err = self._request(
            "POST",
            "/api/applications",
            {
                "title": "Campus Web Intern",
                "company": "LocalStartup",
                "applied_on": tomorrow,
                "status": "Applied",
            },
        )
        self.assertEqual(bad_date_status, 400)
        self.assertIn("future", bad_date_err["error"].lower())

        # Valid external application persists
        ok_status, ok_app = self._request(
            "POST",
            "/api/applications",
            {
                "title": "Campus Web Intern",
                "company": "LocalStartup",
                "applied_on": date.today().isoformat(),
                "status": "Applied",
                "sourceUrl": "https://localstartup.example.org/careers",
                "notes": "Referred by placement cell volunteer.",
            },
        )
        self.assertEqual(ok_status, 201)
        self.assertEqual(ok_app["title"], "Campus Web Intern")

        _, all_apps = self._request("GET", "/api/applications")
        statuses_by_title = {a["title"]: a["status"] for a in all_apps["applications"]}
        self.assertEqual(statuses_by_title["Python Automation & Campus Data Intern"], "Interview")
        self.assertEqual(statuses_by_title["Campus Web Intern"], "Applied")

    def test_06_ai_beginner_fit_labelled_mock_assistant(self) -> None:
        # Default seed profile: 1st Year, skills = [HTML/CSS, Python, Communication]
        # int-110 requires [HTML/CSS, Data Entry, Communication] and eligible_years = [1st Year]
        status, fit = self._request("GET", "/api/ai-fit?internship_id=int-110")
        self.assertEqual(status, 200)
        self.assertEqual(fit["mode"], "Labelled Mock Assistant")
        self.assertFalse(fit["isLiveAi"])
        self.assertTrue(fit["yearEligible"])
        self.assertEqual(fit["matchedSkills"], ["HTML/CSS", "Communication"])
        self.assertEqual(fit["missingSkills"], ["Data Entry"])
        self.assertGreaterEqual(len(fit["prepTips"]), 1)
        self.assertIn("never guarantee", fit["disclaimer"].lower())


if __name__ == "__main__":
    unittest.main(verbosity=2)
