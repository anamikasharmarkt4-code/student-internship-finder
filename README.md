# Student Internship Finder

A beginner-friendly internship discovery and application tracking web application built for **first-year college students** and **campus placement volunteers**, powered by a lightweight **Python + SQLite** backend (`server.py`, `db.py`) and a responsive vanilla HTML/CSS/JS frontend (`index.html`, `styles.css`, `js/`).

> **Important Disclaimer — No Guaranteed Selection:**  
> Curated listings, profile skill highlights, and fit evaluations are provided solely to help students discover opportunities and prepare stronger applications. **Applying, meeting eligibility criteria, or receiving a high fit score does not guarantee an interview, callback, or selection.** Final hiring decisions rest exclusively with the host organizations.

---

## Key Features

1. **Find Internships:** Search by keyword and filter by Remote/Hybrid/On-site mode, Location, Eligible Year (`1st Year`–`Final Year`), Beginner-Friendly roles, and Required Skills.
2. **Internship Details + AI Beginner Fit & Application Helper:** Complete role details, official source URL, Save Role, Mark as Applied, and an inline **AI Beginner Fit & Application Helper** showing year eligibility, matched/missing skills, and starter prep tips.
3. **Saved Roles:** Manage bookmarked roles with **View Details**, **Move to Applied**, and **Remove** actions persisted to SQLite.
4. **Application Tracker:** Summary counts (`Applied`, `In Review`, `Interview`, `Offer`, `Rejected`), interactive status dropdowns, and a validated **Log / Validate Application** form for external applications.
5. **Student Profile Modal:** Set Display Name, Year of Study (`1st Year`–`Final Year`), Viewing As (`Student` / `Volunteer`), and starter/custom skills—persisted to SQLite across page reloads.

---

## Setup, Server Start & Seed Data Instructions

### Prerequisites
- **Python 3.10+** (verified with Python 3.14; uses only Python's standard library: `sqlite3`, `http.server`, `json`, `unittest`—no `pip install` or Node.js required).

### Start the Application Server
1. Open a terminal in the project folder:
   ```powershell
   cd "C:\Users\anami\.gemini\antigravity\scratch\student-internship-finder"
   ```
2. Start the backend server:
   ```powershell
   python server.py
   ```
   *(Optionally pass a custom port via `$env:PORT=8080; python server.py`.)*
3. Open your browser at:
   **http://localhost:8000**

### Seed Data Behavior
- On first startup, `db.init_db()` automatically creates `internship_finder.db` in the project directory and seeds:
  - **10 curated internships** (including 1st-Year and beginner-friendly opportunities).
  - Default student profile (`student-1`, `1st Year`, starter skills `HTML/CSS`, `Python`, `Communication`).
  - **2 initial saved roles** (`int-101`, `int-105`) and **2 initial tracked applications** (`app-1`, `app-2`).
- To restore the default student profile, saved roles, and tracked applications while keeping the curated catalog intact, click **Reset Demo Data** in the app footer (calls `POST /api/reset-demo`).
- If `index.html` is opened offline via `file://` without running `server.py`, the frontend automatically falls back to `localStorage` so the UI remains testable.

---

## Persistent Database Schema & Permissions

All persistent state is stored in `internship_finder.db` across four SQLite tables defined in `db.py`:

| Table | Core Schema Columns | Purpose |
| :--- | :--- | :--- |
| `internships` | `id`, `title`, `company`, `location`, `remote`, `eligible_years`, `required_skills`, `deadline`, `source_url` *(plus display metadata)* | Volunteer-curated internship catalog |
| `profiles` | `user_id`, `year`, `skills` *(plus `name`, `role_mode`)* | Student/volunteer profile & starter skills |
| `saved_roles` | `user_id`, `internship_id` *(composite PK)* | User-bookmarked internships |
| `applications` | `id`, `user_id`, `internship_id`, `status`, `applied_on` *(plus `title`, `company`, `work_mode`, `location`, `source_url`, `notes`)* | Tracked curated & external applications |

### Read/Write Permissions & Validation Rules
- **Curated `internships` (Read-Only for Students):**
  - `GET /api/internships` and `GET /api/internships/<id>` return curated records (`200 OK`).
  - Any student write attempt (`POST`, `PUT`, `PATCH`, `DELETE` on `/api/internships*`) is rejected with **`403 Forbidden`** (`"Curated internships are read-only for students."`).
- **User Records (`profiles`, `saved_roles`, `applications`) (User-Editable):**
  - Scoped to `user_id` (via `X-User-Id` header, defaulting to `student-1`).
  - **Validation & Integrity Checks:**
    - `PUT /api/profile`: Validates `year` against `1st Year`–`Final Year`, `roleMode` against `Student`/`Volunteer`, and skill lengths (`2–32` chars).
    - `POST /api/saved`: Verifies `internship_id` exists (`404` if missing) and blocks duplicate saves (`409 Conflict`).
    - `POST /api/applications`: Rejects empty `title`/`company` (`400`), rejects invalid non-`http(s)://` URLs (`400`), rejects future `applied_on` dates (`400`), enforces valid status values, and blocks duplicate curated or manual `(title, company)` entries (`409 Conflict`).
    - `PATCH /api/applications/<id>` & `DELETE /api/applications/<id>`: Enforce valid status transitions and record ownership by `user_id`.

---

## AI-Assisted Feature: Implementation Mode

The **AI Beginner Fit & Application Helper** inside the **Internship Details** view (`GET /api/ai-fit?internship_id=...` / `evaluate_ai_beginner_fit()` in `db.py`) currently runs as a **Labelled Mock Assistant** (`isLiveAi: false`):
- **No external AI API key is required**—it works offline and deterministically compares the user's SQLite profile (`year` and `skills`) against the role's `eligible_years` and `required_skills`.
- The UI displays a prominent **`Labelled Mock Assistant`** badge on the helper card so students and reviewers always know whether results come from a deterministic mock or a live LLM API.

---

## Functional Test Suite & Results (6 / 6 PASS)

Automated end-to-end HTTP + SQLite integration tests live in `test_app.py`.

Run all tests with:
```powershell
python test_app.py -v
```

Latest observed run (`Ran 6 tests in 3.717s — OK`):

| # | Test Case | Inputs | Expected Output | Result |
| :---: | :--- | :--- | :--- | :---: |
| 1 | `test_01_curated_internships_seeded_and_read_only` | `GET /api/internships`, `POST /api/internships` (`{"title": "Fake Role"}`), `DELETE /api/internships/int-101` | Returns `200` with 10 seeded roles containing required schema fields and `permissions: "read-only"`; write attempts return `403 Forbidden`. | **PASS** |
| 2 | `test_02_student_profile_persistence_and_validation` | `PUT /api/profile` with `year: "2nd Year"`, `skills: ["Python", "SQL", "Git"]`, followed by `GET /api/profile`; then `PUT /api/profile` with `year: "5th Year"` | Valid update persists (`200`) and survives fresh `GET`; invalid year returns `400 Bad Request`. | **PASS** |
| 3 | `test_03_save_role_duplicate_prevention_and_remove` | `POST /api/saved` (`int-103`), duplicate `POST /api/saved` (`int-103`), `DELETE /api/saved/int-103`, `GET /api/saved` | First save returns `201`; duplicate returns `409 Conflict`; delete returns `200` and removes `int-103`. | **PASS** |
| 4 | `test_04_move_saved_role_to_applied_and_prevent_duplicate_apply` | `POST /api/applications` with `internship_id: "int-101"`, `removeFromSaved: true`; then duplicate `POST /api/applications` (`int-101`) | Creates `"Applied"` application (`201`), removes `int-101` from `saved_roles`, and blocks duplicate curated apply (`409 Conflict`). | **PASS** |
| 5 | `test_05_status_dropdown_update_and_external_application_validation` | `PATCH /api/applications/app-2` (`Interview`), `POST` invalid URL (`"notaurl"`), `POST` future date, `POST` valid external app, `GET /api/applications` | Status update persists (`200`); invalid URL & future date return `400`; valid external entry persists (`201`). | **PASS** |
| 6 | `test_06_ai_beginner_fit_labelled_mock_assistant` | `GET /api/ai-fit?internship_id=int-110` using seeded `1st Year` profile | Returns `200` with `mode: "Labelled Mock Assistant"`, `isLiveAi: false`, `yearEligible: true`, matched `["HTML/CSS", "Communication"]`, missing `["Data Entry"]`, prep tips, and non-guarantee disclaimer. | **PASS** |
