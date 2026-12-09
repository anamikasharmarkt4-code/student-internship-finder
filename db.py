"""SQLite persistence, seed data, validation, and labelled mock AI helper for Student Internship Finder."""

from __future__ import annotations

from contextlib import contextmanager
import json
import os
import sqlite3
import uuid
from datetime import date, datetime
from typing import Any, Iterator
from urllib.parse import urlparse

DEFAULT_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "internship_finder.db")
DEFAULT_USER_ID = "student-1"

VALID_YEARS = ("1st Year", "2nd Year", "3rd Year", "Final Year")
VALID_STATUSES = ("Applied", "In Review", "Interview", "Offer", "Rejected")
VALID_WORK_MODES = ("Remote", "Hybrid", "On-site")
VALID_ROLE_MODES = ("Student", "Volunteer")

SEED_INTERNSHIPS: list[dict[str, Any]] = [
    {
        "id": "int-101",
        "title": "Web Fundamentals & Docs Intern",
        "company": "OpenCampus Labs",
        "initials": "OC",
        "location": "Remote (India)",
        "remote": 1,
        "work_mode": "Remote",
        "eligible_years": ["1st Year", "2nd Year"],
        "beginner_friendly": 1,
        "required_skills": ["HTML/CSS", "Git", "Communication"],
        "deadline": "2026-12-20",
        "duration": "8 Weeks · Part-time (10 hrs/wk)",
        "compensation": "₹5,000/month stipend + Certificate",
        "source_url": "https://example.org/opencampus-web-docs-intern",
        "curated_by": "Campus Placement Volunteer · Verified Dec 7, 2026",
        "summary": "Help maintain beginner student guide pages, fix simple layout bugs, and test mobile responsiveness with mentor code reviews.",
        "responsibilities": [
            "Update static documentation pages using semantic HTML and clean CSS.",
            "Submit small pull requests using basic Git branches and commit messages.",
            "Document setup steps clearly for incoming first-year contributors.",
        ],
        "beginner_tips": "No prior internship required. Sharing a simple class project or GitHub page helps reviewers understand your comfort with HTML/CSS.",
    },
    {
        "id": "int-102",
        "title": "Python Automation & Campus Data Intern",
        "company": "CivicPulse Foundation",
        "initials": "CP",
        "location": "Remote (Pan-India)",
        "remote": 1,
        "work_mode": "Remote",
        "eligible_years": ["1st Year", "2nd Year"],
        "beginner_friendly": 1,
        "required_skills": ["Python", "Excel", "Data Entry"],
        "deadline": "2026-12-16",
        "duration": "6 Weeks · Flexible hours",
        "compensation": "₹4,500/month stipend",
        "source_url": "https://example.org/civicpulse-python-data",
        "curated_by": "Campus Placement Volunteer · Verified Dec 8, 2026",
        "summary": "Clean public education CSV datasets using introductory Python scripts and spreadsheet checks alongside a volunteer data mentor.",
        "responsibilities": [
            "Write small Python scripts to check missing values and format CSV columns.",
            "Cross-verify cleaned summary sheets in Excel or Google Sheets.",
            "Join a 30-minute weekly review call to learn basic data hygiene.",
        ],
        "beginner_tips": "Basic loops, lists, and dictionaries in Python are enough to apply—sample starter templates are provided after shortlisting.",
    },
    {
        "id": "int-103",
        "title": "Student Community & Visual Design Intern",
        "company": "LearnBridge EdTech",
        "initials": "LB",
        "location": "Bengaluru",
        "remote": 0,
        "work_mode": "Hybrid",
        "eligible_years": ["1st Year", "2nd Year", "3rd Year"],
        "beginner_friendly": 1,
        "required_skills": ["Canva", "Communication", "Content Writing"],
        "deadline": "2026-12-28",
        "duration": "2 Months · Hybrid (2 days/wk)",
        "compensation": "₹6,000/month stipend",
        "source_url": "https://example.org/learnbridge-community-design",
        "curated_by": "Campus Placement Volunteer · Verified Dec 5, 2026",
        "summary": "Create workshop posters, student newsletters, and beginner study carousels for college coding clubs.",
        "responsibilities": [
            "Design clean event flyers and social slides in Canva using brand templates.",
            "Draft clear, friendly announcements and recap emails for campus attendees.",
            "Collect feedback polls after beginner webinars.",
        ],
        "beginner_tips": "Include 2–3 college fest posters or slide decks you made—professional agency experience is not expected.",
    },
    {
        "id": "int-104",
        "title": "Junior QA & Bug Triage Intern",
        "company": "PocketLedger App",
        "initials": "PL",
        "location": "Pune",
        "remote": 0,
        "work_mode": "On-site",
        "eligible_years": ["1st Year", "2nd Year"],
        "beginner_friendly": 1,
        "required_skills": ["Communication", "Excel", "HTML/CSS"],
        "deadline": "2026-12-14",
        "duration": "8 Weeks · Winter Break Friendly",
        "compensation": "₹7,000/month stipend",
        "source_url": "https://example.org/pocketledger-qa-intern",
        "curated_by": "Campus Placement Volunteer · Verified Dec 6, 2026",
        "summary": "Test new student budgeting features on mobile & web, log reproducible bug steps, and verify fixes with the QA lead.",
        "responsibilities": [
            "Follow structured test checklists before weekly app releases.",
            "Write clear bug reports with screenshots and expected vs. actual behavior.",
            "Track verified test cases in a shared spreadsheet.",
        ],
        "beginner_tips": "Attention to detail matters far more than coding speed. Great entry point into software teams for 1st-year students.",
    },
    {
        "id": "int-105",
        "title": "Intro Frontend UI Trainee",
        "company": "PixelSprout Studio",
        "initials": "PS",
        "location": "Remote",
        "remote": 1,
        "work_mode": "Remote",
        "eligible_years": ["1st Year", "2nd Year"],
        "beginner_friendly": 1,
        "required_skills": ["HTML/CSS", "JavaScript", "Figma"],
        "deadline": "2027-01-05",
        "duration": "10 Weeks · Part-time",
        "compensation": "₹6,500/month stipend",
        "source_url": "https://example.org/pixelsprout-frontend-trainee",
        "curated_by": "Campus Placement Volunteer · Verified Dec 8, 2026",
        "summary": "Translate simple Figma component cards into accessible HTML, CSS, and vanilla JavaScript widgets.",
        "responsibilities": [
            "Build responsive landing page sections from annotated Figma frames.",
            "Add basic interactive states (modals, tabs, form feedback) in JavaScript.",
            "Run accessibility contrast and keyboard-navigation checks.",
        ],
        "beginner_tips": "No framework required. A clean static portfolio or even one small JavaScript mini-project is plenty.",
    },
    {
        "id": "int-106",
        "title": "Research & Technical Writing Intern",
        "company": "DevStart Digest",
        "initials": "DS",
        "location": "Remote",
        "remote": 1,
        "work_mode": "Remote",
        "eligible_years": ["1st Year", "2nd Year", "3rd Year"],
        "beginner_friendly": 1,
        "required_skills": ["Content Writing", "Python", "Communication"],
        "deadline": "2026-12-24",
        "duration": "6 Weeks · Remote",
        "compensation": "₹4,000/month stipend + Published Bylines",
        "source_url": "https://example.org/devstart-tech-writing",
        "curated_by": "Campus Placement Volunteer · Verified Dec 4, 2026",
        "summary": "Write clear, beginner-friendly walkthroughs explaining core programming concepts and starter tools for college freshmen.",
        "responsibilities": [
            "Draft 1–2 short tutorials per week aimed at absolute beginners.",
            "Test every code snippet in a fresh environment before publishing.",
            "Incorporate editorial feedback from senior student editors.",
        ],
        "beginner_tips": "Share a blog post, class notes, or README you wrote clearly—clarity beats jargon.",
    },
    {
        "id": "int-107",
        "title": "SQL & Operations Analytics Intern",
        "company": "GreenCart Logistics",
        "initials": "GC",
        "location": "Hyderabad",
        "remote": 0,
        "work_mode": "Hybrid",
        "eligible_years": ["2nd Year", "3rd Year"],
        "beginner_friendly": 0,
        "required_skills": ["SQL", "Excel", "Python"],
        "deadline": "2026-12-22",
        "duration": "3 Months · Hybrid",
        "compensation": "₹12,000/month stipend",
        "source_url": "https://example.org/greencart-ops-analytics",
        "curated_by": "Campus Placement Volunteer · Verified Dec 3, 2026",
        "summary": "Analyze delivery turnaround trends using SQL queries and build weekly operations dashboards for regional leads.",
        "responsibilities": [
            "Write multi-table SQL joins and aggregations on staging databases.",
            "Automate weekly KPI summaries in spreadsheets and Python notebooks.",
            "Present bottleneck observations in Friday ops standups.",
        ],
        "beginner_tips": "Recommended for students comfortable with intermediate SQL joins and basic data analysis.",
    },
    {
        "id": "int-108",
        "title": "React Product Engineering Intern",
        "company": "CloudKite Systems",
        "initials": "CK",
        "location": "Bengaluru",
        "remote": 0,
        "work_mode": "On-site",
        "eligible_years": ["2nd Year", "3rd Year", "Final Year"],
        "beginner_friendly": 0,
        "required_skills": ["React", "JavaScript", "Git"],
        "deadline": "2026-12-30",
        "duration": "4 Months · Full-time / Co-op",
        "compensation": "₹18,000/month stipend",
        "source_url": "https://example.org/cloudkite-react-intern",
        "curated_by": "Campus Placement Volunteer · Verified Dec 2, 2026",
        "summary": "Collaborate with product engineers to build reusable React dashboard views and integrate REST endpoints.",
        "responsibilities": [
            "Implement modular React components with clean state management.",
            "Write component unit tests and participate in peer code reviews.",
            "Debug API integration issues alongside backend engineers.",
        ],
        "beginner_tips": "Expect a short coding assignment in React and JavaScript during screening.",
    },
    {
        "id": "int-109",
        "title": "Campus Event & Outreach Coordinator Intern",
        "company": "SkillBridge India",
        "initials": "SB",
        "location": "Delhi NCR",
        "remote": 0,
        "work_mode": "Hybrid",
        "eligible_years": ["1st Year", "2nd Year"],
        "beginner_friendly": 1,
        "required_skills": ["Communication", "Excel", "Canva"],
        "deadline": "2027-01-10",
        "duration": "8 Weeks · Campus Flexible",
        "compensation": "₹5,500/month stipend",
        "source_url": "https://example.org/skillbridge-outreach",
        "curated_by": "Campus Placement Volunteer · Verified Dec 7, 2026",
        "summary": "Coordinate beginner career Q&A sessions with alumni mentors, manage registration sheets, and support student outreach.",
        "responsibilities": [
            "Maintain attendee registration and feedback trackers in Excel.",
            "Coordinate speaker reminders and Q&A moderation checklists.",
            "Create simple event recap summaries for campus clubs.",
        ],
        "beginner_tips": "Ideal if you enjoy organizing college club events and want structured exposure to campus operations.",
    },
    {
        "id": "int-110",
        "title": "Beginner Data Labeling & Accessibility Audit Intern",
        "company": "InclusiveWeb Initiative",
        "initials": "IW",
        "location": "Remote",
        "remote": 1,
        "work_mode": "Remote",
        "eligible_years": ["1st Year"],
        "beginner_friendly": 1,
        "required_skills": ["HTML/CSS", "Data Entry", "Communication"],
        "deadline": "2026-12-18",
        "duration": "5 Weeks · 1st-Year Exclusive Cohort",
        "compensation": "₹4,000/month stipend + Mentorship",
        "source_url": "https://example.org/inclusiveweb-1st-year-cohort",
        "curated_by": "Campus Placement Volunteer · Verified Dec 9, 2026",
        "summary": "Audit public educational websites for missing alt-text, heading order, and keyboard focus states with guided training.",
        "responsibilities": [
            "Review assigned pages using a structured web accessibility checklist.",
            "Log missing image descriptions and contrast issues accurately.",
            "Suggest clear, beginner-friendly alt-text improvements.",
        ],
        "beginner_tips": "Specifically designed for first-year students taking their very first step into tech—training is included in week 1.",
    },
]

SEED_PROFILE = {
    "user_id": DEFAULT_USER_ID,
    "name": "Aarav Sharma",
    "year": "1st Year",
    "role_mode": "Student",
    "skills": ["HTML/CSS", "Python", "Communication"],
}

SEED_SAVED_IDS = ["int-101", "int-105"]

SEED_APPLICATIONS = [
    {
        "id": "app-1",
        "user_id": DEFAULT_USER_ID,
        "internship_id": "int-110",
        "status": "In Review",
        "applied_on": "2026-12-06",
        "title": "Beginner Data Labeling & Accessibility Audit Intern",
        "company": "InclusiveWeb Initiative",
        "work_mode": "Remote",
        "location": "Remote",
        "source_url": "https://example.org/inclusiveweb-1st-year-cohort",
        "notes": "Submitted short accessibility checklist sample from college lab.",
    },
    {
        "id": "app-2",
        "user_id": DEFAULT_USER_ID,
        "internship_id": "int-102",
        "status": "Applied",
        "applied_on": "2026-12-03",
        "title": "Python Automation & Campus Data Intern",
        "company": "CivicPulse Foundation",
        "work_mode": "Remote",
        "location": "Remote (Pan-India)",
        "source_url": "https://example.org/civicpulse-python-data",
        "notes": "Used campus placement volunteer referral checklist before applying.",
    },
]

SKILL_PRACTICE_TIPS: dict[str, str] = {
    "HTML/CSS": "Build or polish a clean 1-page semantic HTML/CSS profile or landing section and push it to GitHub Pages.",
    "JavaScript": "Create one tiny interactive DOM widget (such as a form validator or filterable card list) in vanilla JS.",
    "Python": "Practice reading and cleaning a small CSV file using Python loops, dicts, or the built-in csv module.",
    "Excel": "Review basic spreadsheet sorting, filtering, COUNTIF/SUMIF formulas, and clean column formatting.",
    "Canva": "Put together 2–3 clean campus club posters or slide carousels in a shareable Canva view link.",
    "Git": "Practice `git clone`, `git checkout -b`, `git commit`, and opening a clean pull request with a short summary.",
    "SQL": "Review `SELECT`, `WHERE`, `GROUP BY`, and simple `INNER JOIN` queries on a sample student table.",
    "React": "Build a small 2-component React state exercise (like a searchable list) before taking any screening task.",
    "Communication": "Write clear, polite 4–5 sentence application notes explaining what you built and what you hope to learn.",
    "Content Writing": "Prepare a short, well-structured README or 300-word beginner explainer showing clear technical writing.",
    "Data Entry": "Double-check accuracy on a sample table and describe any club/volunteer spreadsheet tracking you did.",
    "Figma": "Share 1–2 tidy wireframe frames with consistent spacing and readable typography.",
}


class ValidationError(ValueError):
    """Raised when client input fails validation."""


class ConflictError(ValueError):
    """Raised when an operation violates a uniqueness rule (duplicate save/application)."""


class NotFoundError(LookupError):
    """Raised when a requested record does not exist."""


@contextmanager
def get_connection(db_path: str = DEFAULT_DB_PATH) -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
    finally:
        conn.close()


def init_db(db_path: str = DEFAULT_DB_PATH) -> None:
    """Create the 4 core tables and seed initial sample data if empty."""
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS internships (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                company TEXT NOT NULL,
                location TEXT NOT NULL,
                remote INTEGER NOT NULL DEFAULT 0,
                eligible_years TEXT NOT NULL,
                required_skills TEXT NOT NULL,
                deadline TEXT NOT NULL,
                source_url TEXT NOT NULL,
                initials TEXT NOT NULL DEFAULT 'IN',
                work_mode TEXT NOT NULL DEFAULT 'Remote',
                beginner_friendly INTEGER NOT NULL DEFAULT 1,
                duration TEXT NOT NULL DEFAULT '',
                compensation TEXT NOT NULL DEFAULT '',
                curated_by TEXT NOT NULL DEFAULT '',
                summary TEXT NOT NULL DEFAULT '',
                responsibilities TEXT NOT NULL DEFAULT '[]',
                beginner_tips TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS profiles (
                user_id TEXT PRIMARY KEY,
                year TEXT NOT NULL,
                skills TEXT NOT NULL,
                name TEXT NOT NULL DEFAULT '',
                role_mode TEXT NOT NULL DEFAULT 'Student'
            );

            CREATE TABLE IF NOT EXISTS saved_roles (
                user_id TEXT NOT NULL,
                internship_id TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                PRIMARY KEY (user_id, internship_id),
                FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS applications (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                internship_id TEXT,
                status TEXT NOT NULL,
                applied_on TEXT NOT NULL,
                title TEXT NOT NULL,
                company TEXT NOT NULL,
                work_mode TEXT NOT NULL DEFAULT 'Remote',
                location TEXT NOT NULL DEFAULT '',
                source_url TEXT NOT NULL DEFAULT '',
                notes TEXT NOT NULL DEFAULT '',
                FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE SET NULL
            );

            CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_user_internship
            ON applications(user_id, internship_id)
            WHERE internship_id IS NOT NULL;
            """
        )

        count = conn.execute("SELECT COUNT(*) FROM internships").fetchone()[0]
        if count == 0:
            for item in SEED_INTERNSHIPS:
                conn.execute(
                    """
                    INSERT INTO internships (
                        id, title, company, location, remote, eligible_years, required_skills,
                        deadline, source_url, initials, work_mode, beginner_friendly,
                        duration, compensation, curated_by, summary, responsibilities, beginner_tips
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item["id"],
                        item["title"],
                        item["company"],
                        item["location"],
                        item["remote"],
                        json.dumps(item["eligible_years"]),
                        json.dumps(item["required_skills"]),
                        item["deadline"],
                        item["source_url"],
                        item["initials"],
                        item["work_mode"],
                        item["beginner_friendly"],
                        item["duration"],
                        item["compensation"],
                        item["curated_by"],
                        item["summary"],
                        json.dumps(item["responsibilities"]),
                        item["beginner_tips"],
                    ),
                )

        prof_count = conn.execute(
            "SELECT COUNT(*) FROM profiles WHERE user_id = ?", (DEFAULT_USER_ID,)
        ).fetchone()[0]
        if prof_count == 0:
            _seed_user_state(conn, DEFAULT_USER_ID)

        conn.commit()


def _seed_user_state(conn: sqlite3.Connection, user_id: str) -> None:
    conn.execute(
        """
        INSERT OR REPLACE INTO profiles (user_id, year, skills, name, role_mode)
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            user_id,
            SEED_PROFILE["year"],
            json.dumps(SEED_PROFILE["skills"]),
            SEED_PROFILE["name"],
            SEED_PROFILE["role_mode"],
        ),
    )

    conn.execute("DELETE FROM saved_roles WHERE user_id = ?", (user_id,))
    for internship_id in SEED_SAVED_IDS:
        conn.execute(
            "INSERT INTO saved_roles (user_id, internship_id) VALUES (?, ?)",
            (user_id, internship_id),
        )

    conn.execute("DELETE FROM applications WHERE user_id = ?", (user_id,))
    for app in SEED_APPLICATIONS:
        conn.execute(
            """
            INSERT INTO applications (
                id, user_id, internship_id, status, applied_on,
                title, company, work_mode, location, source_url, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                app["id"],
                user_id,
                app["internship_id"],
                app["status"],
                app["applied_on"],
                app["title"],
                app["company"],
                app["work_mode"],
                app["location"],
                app["source_url"],
                app["notes"],
            ),
        )


def reset_user_demo_data(user_id: str = DEFAULT_USER_ID, db_path: str = DEFAULT_DB_PATH) -> dict[str, Any]:
    """Reset only user-owned records (profile, saved_roles, applications); curated internships remain intact."""
    with get_connection(db_path) as conn:
        _seed_user_state(conn, user_id)
        conn.commit()
    return get_user_bootstrap(user_id, db_path)


def _row_to_internship(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "company": row["company"],
        "location": row["location"],
        "remote": bool(row["remote"]),
        "workMode": row["work_mode"],
        "eligibleYears": json.loads(row["eligible_years"]),
        "eligible_years": json.loads(row["eligible_years"]),
        "requiredSkills": json.loads(row["required_skills"]),
        "required_skills": json.loads(row["required_skills"]),
        "deadline": row["deadline"],
        "sourceUrl": row["source_url"],
        "source_url": row["source_url"],
        "initials": row["initials"],
        "beginnerFriendly": bool(row["beginner_friendly"]),
        "duration": row["duration"],
        "compensation": row["compensation"],
        "curatedBy": row["curated_by"],
        "summary": row["summary"],
        "responsibilities": json.loads(row["responsibilities"]),
        "beginnerTips": row["beginner_tips"],
    }


def _row_to_profile(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "user_id": row["user_id"],
        "name": row["name"],
        "year": row["year"],
        "roleMode": row["role_mode"],
        "skills": json.loads(row["skills"]),
    }


def _row_to_application(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "internshipId": row["internship_id"],
        "internship_id": row["internship_id"],
        "status": row["status"],
        "appliedDate": row["applied_on"],
        "applied_on": row["applied_on"],
        "title": row["title"],
        "company": row["company"],
        "workMode": row["work_mode"],
        "location": row["location"],
        "sourceUrl": row["source_url"],
        "notes": row["notes"],
    }


def list_internships(db_path: str = DEFAULT_DB_PATH) -> list[dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute("SELECT * FROM internships ORDER BY deadline ASC, id ASC").fetchall()
        return [_row_to_internship(r) for r in rows]


def get_internship(internship_id: str, db_path: str = DEFAULT_DB_PATH) -> dict[str, Any]:
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM internships WHERE id = ?", (internship_id,)).fetchone()
        if not row:
            raise NotFoundError(f"Internship '{internship_id}' not found.")
        return _row_to_internship(row)


def get_or_create_profile(user_id: str = DEFAULT_USER_ID, db_path: str = DEFAULT_DB_PATH) -> dict[str, Any]:
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM profiles WHERE user_id = ?", (user_id,)).fetchone()
        if not row:
            conn.execute(
                "INSERT INTO profiles (user_id, year, skills, name, role_mode) VALUES (?, ?, ?, ?, ?)",
                (user_id, "1st Year", json.dumps([]), "", "Student"),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM profiles WHERE user_id = ?", (user_id,)).fetchone()
        return _row_to_profile(row)


def update_profile(user_id: str, payload: dict[str, Any], db_path: str = DEFAULT_DB_PATH) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    year = str(payload.get("year", "")).strip()
    if year not in VALID_YEARS:
        raise ValidationError(f"Year must be one of: {', '.join(VALID_YEARS)}.")

    role_mode = str(payload.get("roleMode", "Student")).strip()
    if role_mode not in VALID_ROLE_MODES:
        raise ValidationError("roleMode must be 'Student' or 'Volunteer'.")

    name = str(payload.get("name", "")).strip()
    if len(name) > 50:
        raise ValidationError("Display name must be 50 characters or fewer.")

    raw_skills = payload.get("skills", [])
    if not isinstance(raw_skills, list):
        raise ValidationError("Skills must be provided as a list.")

    cleaned_skills: list[str] = []
    seen_lower: set[str] = set()
    for s in raw_skills:
        skill = str(s).strip()
        if not skill:
            continue
        if len(skill) < 2 or len(skill) > 32:
            raise ValidationError(f"Skill '{skill}' must be between 2 and 32 characters.")
        if skill.lower() not in seen_lower:
            seen_lower.add(skill.lower())
            cleaned_skills.append(skill)

    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO profiles (user_id, year, skills, name, role_mode)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                year = excluded.year,
                skills = excluded.skills,
                name = excluded.name,
                role_mode = excluded.role_mode
            """,
            (user_id, year, json.dumps(cleaned_skills), name, role_mode),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM profiles WHERE user_id = ?", (user_id,)).fetchone()
        return _row_to_profile(row)


def list_saved_ids(user_id: str = DEFAULT_USER_ID, db_path: str = DEFAULT_DB_PATH) -> list[str]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT internship_id FROM saved_roles WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()
        return [r["internship_id"] for r in rows]


def save_role(user_id: str, internship_id: str, db_path: str = DEFAULT_DB_PATH) -> dict[str, Any]:
    internship_id = str(internship_id or "").strip()
    if not internship_id:
        raise ValidationError("internship_id is required.")

    with get_connection(db_path) as conn:
        exists = conn.execute("SELECT 1 FROM internships WHERE id = ?", (internship_id,)).fetchone()
        if not exists:
            raise NotFoundError(f"Internship '{internship_id}' does not exist.")

        already = conn.execute(
            "SELECT 1 FROM saved_roles WHERE user_id = ? AND internship_id = ?",
            (user_id, internship_id),
        ).fetchone()
        if already:
            raise ConflictError("Role is already in your Saved Roles.")

        conn.execute(
            "INSERT INTO saved_roles (user_id, internship_id) VALUES (?, ?)",
            (user_id, internship_id),
        )
        conn.commit()
        return {"user_id": user_id, "internship_id": internship_id}


def remove_saved_role(user_id: str, internship_id: str, db_path: str = DEFAULT_DB_PATH) -> None:
    with get_connection(db_path) as conn:
        cur = conn.execute(
            "DELETE FROM saved_roles WHERE user_id = ? AND internship_id = ?",
            (user_id, internship_id),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise NotFoundError("Saved role entry not found.")


def list_applications(user_id: str = DEFAULT_USER_ID, db_path: str = DEFAULT_DB_PATH) -> list[dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM applications WHERE user_id = ? ORDER BY applied_on DESC, rowid DESC",
            (user_id,),
        ).fetchall()
        return [_row_to_application(r) for r in rows]


def _validate_http_url(url_value: str) -> str:
    cleaned = url_value.strip()
    if not cleaned:
        return ""
    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValidationError("Source URL must be a valid http:// or https:// URL.")
    return cleaned


def _validate_applied_on(date_str: str) -> str:
    cleaned = str(date_str or "").strip()
    if not cleaned:
        raise ValidationError("Applied date is required.")
    try:
        parsed = datetime.strptime(cleaned, "%Y-%m-%d").date()
    except ValueError as exc:
        raise ValidationError("Applied date must be in YYYY-MM-DD format.") from exc
    if parsed > date.today():
        raise ValidationError("Applied date cannot be in the future.")
    return cleaned


def create_application(
    user_id: str,
    payload: dict[str, Any],
    db_path: str = DEFAULT_DB_PATH,
) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a JSON object.")

    internship_id = payload.get("internship_id") or payload.get("internshipId")
    internship_id = str(internship_id).strip() if internship_id else None

    status = str(payload.get("status", "Applied")).strip()
    if status not in VALID_STATUSES:
        raise ValidationError(f"Status must be one of: {', '.join(VALID_STATUSES)}.")

    applied_on = _validate_applied_on(payload.get("applied_on") or payload.get("appliedDate") or date.today().isoformat())
    notes = str(payload.get("notes", "")).strip()
    if len(notes) > 240:
        raise ValidationError("Notes must be 240 characters or fewer.")

    with get_connection(db_path) as conn:
        if internship_id:
            role = conn.execute("SELECT * FROM internships WHERE id = ?", (internship_id,)).fetchone()
            if not role:
                raise NotFoundError(f"Internship '{internship_id}' not found.")

            dup = conn.execute(
                "SELECT 1 FROM applications WHERE user_id = ? AND internship_id = ?",
                (user_id, internship_id),
            ).fetchone()
            if dup:
                raise ConflictError("You have already tracked an application for this internship.")

            title = role["title"]
            company = role["company"]
            work_mode = role["work_mode"]
            location = role["location"]
            source_url = role["source_url"]
            if not notes:
                notes = "Tracked directly from curated internship list."
        else:
            title = str(payload.get("title", "")).strip()
            company = str(payload.get("company", "")).strip()
            if len(title) < 2:
                raise ValidationError("Role title is required (at least 2 characters).")
            if len(company) < 2:
                raise ValidationError("Company / organization name is required (at least 2 characters).")

            dup_manual = conn.execute(
                """
                SELECT 1 FROM applications
                WHERE user_id = ? AND lower(title) = lower(?) AND lower(company) = lower(?)
                """,
                (user_id, title, company),
            ).fetchone()
            if dup_manual:
                raise ConflictError(f'An application for "{title}" at {company} is already logged.')

            work_mode = str(payload.get("workMode", "Remote")).strip()
            if work_mode not in VALID_WORK_MODES:
                raise ValidationError(f"workMode must be one of: {', '.join(VALID_WORK_MODES)}.")

            location = str(payload.get("location", "")).strip() or work_mode
            source_url = _validate_http_url(str(payload.get("sourceUrl") or payload.get("source_url") or ""))

        remove_from_saved = bool(payload.get("removeFromSaved", False))
        app_id = f"app-{uuid.uuid4().hex[:10]}"

        conn.execute(
            """
            INSERT INTO applications (
                id, user_id, internship_id, status, applied_on,
                title, company, work_mode, location, source_url, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                app_id,
                user_id,
                internship_id,
                status,
                applied_on,
                title,
                company,
                work_mode,
                location,
                source_url,
                notes,
            ),
        )
        if remove_from_saved and internship_id:
            conn.execute(
                "DELETE FROM saved_roles WHERE user_id = ? AND internship_id = ?",
                (user_id, internship_id),
            )
        conn.commit()
        created_row = conn.execute("SELECT * FROM applications WHERE id = ?", (app_id,)).fetchone()
        return _row_to_application(created_row)


def update_application_status(
    user_id: str,
    app_id: str,
    status: str,
    db_path: str = DEFAULT_DB_PATH,
) -> dict[str, Any]:
    cleaned_status = str(status or "").strip()
    if cleaned_status not in VALID_STATUSES:
        raise ValidationError(f"Status must be one of: {', '.join(VALID_STATUSES)}.")

    with get_connection(db_path) as conn:
        cur = conn.execute(
            "UPDATE applications SET status = ? WHERE id = ? AND user_id = ?",
            (cleaned_status, app_id, user_id),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise NotFoundError("Application record not found for this user.")
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (app_id,)).fetchone()
        return _row_to_application(row)


def delete_application(user_id: str, app_id: str, db_path: str = DEFAULT_DB_PATH) -> None:
    with get_connection(db_path) as conn:
        cur = conn.execute(
            "DELETE FROM applications WHERE id = ? AND user_id = ?",
            (app_id, user_id),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise NotFoundError("Application record not found for this user.")


def evaluate_ai_beginner_fit(
    internship: dict[str, Any],
    profile: dict[str, Any],
) -> dict[str, Any]:
    """Labelled Mock Assistant evaluating year eligibility, skill overlap, and starter prep tips."""
    profile_year = profile.get("year", "1st Year")
    profile_skills = profile.get("skills", [])
    profile_lower = {s.lower(): s for s in profile_skills}

    eligible_years = internship.get("eligibleYears") or internship.get("eligible_years") or []
    required_skills = internship.get("requiredSkills") or internship.get("required_skills") or []

    year_eligible = profile_year in eligible_years
    matched_skills = [s for s in required_skills if s.lower() in profile_lower]
    missing_skills = [s for s in required_skills if s.lower() not in profile_lower]

    skill_ratio = len(matched_skills) / len(required_skills) if required_skills else 1.0
    score_pct = int(round((skill_ratio * 70) + (30 if year_eligible else 0)))

    if year_eligible and skill_ratio >= 0.66:
        fit_label = "Strong Starter Fit"
        fit_tone = "strong"
    elif year_eligible and skill_ratio > 0:
        fit_label = "Good Stretch Fit (Upskill 1–2 Basics)"
        fit_tone = "moderate"
    elif year_eligible:
        fit_label = "Eligible Year — Starter Prep Needed"
        fit_tone = "moderate"
    else:
        fit_label = "Reach Role (Eligibility Year Mismatch)"
        fit_tone = "reach"

    if year_eligible:
        year_assessment = (
            f"Your profile year ({profile_year}) is explicitly eligible for this role "
            f"({', '.join(eligible_years)})."
        )
    else:
        year_assessment = (
            f"This listing targets {', '.join(eligible_years)}, whereas your profile is set to {profile_year}. "
            "You can still learn from the requirements or bookmark similar beginner roles."
        )

    prep_tips: list[str] = []
    for skill in missing_skills[:3]:
        prep_tips.append(
            SKILL_PRACTICE_TIPS.get(
                skill,
                f"Spend 1–2 hours reviewing foundational {skill} concepts and include a small sample in your application.",
            )
        )

    if not prep_tips:
        prep_tips.append(
            "You already list all core skills for this role—focus on linking one concrete class/club example per skill."
        )

    if internship.get("beginnerTips"):
        prep_tips.append(f"Role-specific tip: {internship['beginnerTips']}")

    return {
        "mode": "Labelled Mock Assistant",
        "isLiveAi": False,
        "fitLabel": fit_label,
        "fitTone": fit_tone,
        "scorePct": score_pct,
        "yearEligible": year_eligible,
        "yearAssessment": year_assessment,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "prepTips": prep_tips,
        "disclaimer": (
            "Generated by a deterministic Labelled Mock Assistant (no external AI API key used). "
            "A high fit score supports preparation only and never guarantees selection."
        ),
    }


def get_user_bootstrap(user_id: str = DEFAULT_USER_ID, db_path: str = DEFAULT_DB_PATH) -> dict[str, Any]:
    return {
        "userId": user_id,
        "internships": list_internships(db_path),
        "profile": get_or_create_profile(user_id, db_path),
        "savedIds": list_saved_ids(user_id, db_path),
        "applications": list_applications(user_id, db_path),
        "permissions": {
            "internships": "read-only",
            "profile": "user-editable",
            "saved_roles": "user-editable",
            "applications": "user-editable",
        },
    }
