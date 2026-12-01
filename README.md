# SIH26122 — Intelligent Data Capture & Schedule-Linking Layer

> **Planning-to-Execution Bridge for Infrastructure Project Management: Real-Time Weighted Progress, Material Ledger & Labour Muster Control**

---

## 1. Overview & Architecture

In large civil infrastructure projects (viaducts, bridges, highways), master schedules live in Primavera P6 / MS Project / CSV WBS while ground progress arrives as daily Hinglish/text supervisor updates, goods-inward challans, safety alerts, and subcontractor gang musters.

This system bridges field execution directly to the master schedule across **7 Capability-Based Access Control (CBAC) roles**, backed by **HMAC-signed `HttpOnly` cookie sessions (`sih_session`)**, **SQLite (local dev)** or **PostgreSQL 16 (Docker)**, a **FastAPI** backend, and a **React 19 + Vite** frontend.

```text
Site Supervisor DPR (e.g. "ACT-001: P1 Bored Piling Rig Drilling completed" or Hinglish)
   │
   ▼
NLP Entity Extraction & 100-Task WBS Matching (backend/app/services/ai_extractor_service.py)
   ├── High-confidence full task completion ──► Auto-marks task 100% COMPLETED
   └── Partial physical quantity / low match ─► Queues in Planning Engineer AI Review Inbox
   │
   ▼
Live Database Rollup (backend/app/services/progress_service.py)
   ├── Overall Bridge Weighted Progress (0.0% → 100.0% across 100 weighted tasks)
   ├── 4-Department Progress: Civil (65%) · Electrical (15%) · Structural (12%) · HSE (8%)
   └── L2 WBS Section Rollups + Cross-Role Notifications & Traceability 360°
```

---

## 2. Core Features Implemented

* **Strict Cookie-Backed CBAC Across 7 Roles** ([session_service.py](backend/app/services/session_service.py), [roles.js](frontend/src/constants/roles.js)):
  * **Minister / Govt Client (`EXECUTIVE_AUDITOR`)**: Read-only macro L1/L2 progress, Graph view, live Budget Summary (`department_budgets`), and Delay & EoT Claims.
  * **Project Manager (`PROJECT_ADMIN`)**: Project Health & Critical Path dashboard, Department Budget allocation (`LABOUR`, `CIVIL`, `ELECTRICAL`, `HSE`), Stage-2 Material PO 1-click approvals (`CIVIL` budget zero-floor deducted), and project team management.
  * **Planning Engineer (`SCHEDULE_CONTROLLER`)**: 100-task WBS, Git-style schedule versioning (`schedule_commits`, diff, blame), Primavera `.XER` / CSV / MS Project importers, AI Progress Review Inbox & revert audit, Stage-1 Material Reorder Quantity review, Labour Wage Sign-off, and Hindrance Register.
  * **Design Authority (`DESIGN_AUTHORITY`)**: Database-persisted IFC Structural Drawings (`construction_drawings`), Tolerance Compliance Inspections, and Technical RFI Inbox (`site_rfis`).
  * **Safety Officer (`SAFETY_INSPECTOR`)**: Digital Stop-Work Hazard notices (`CRITICAL_STOP_WORK`) triggering sticky top safety alerts.
  * **Site Supervisor (`FIELD_REPORTER`)**: NLP Daily Progress submission + DB audit trail, Material Consumption with negative & insufficient-stock popup blockers, Gate Restock inward challans, and Safety Inbox resolution/escalation.
  * **Gang Leader (`CREW_LEAD`)**: Daily Attendance Muster + custom trade categories (`Plumber`, `Welder`, `Electrician`) with formula-based wage calculation and Planning Engineer approval tracking.
* **Two-Stage Material Reorder & Zero-Floor Guards** ([material_service.py](backend/app/services/material_service.py)):
  * Strictly blocks negative inputs **and** deductions exceeding available `current_stock` (`Invalid Operation — Insufficient Stock` modal on frontend + HTTP `400` zero-floor check on backend).
  * Drops below `minimum_threshold` automatically trigger Low-Stock Login Modals and route Purchase Requests **Site Supervisor → Planning Engineer (quantity edit) → Project Manager (PO approval & `CIVIL` budget deduction)**.
* **Labor Department Envelope & Exhaustion Protection** ([labour_service.py](backend/app/services/labour_service.py)):
  * Automatically deducts approved gang wages from `LABOUR` department balance; blocks payouts exceeding remaining balance and dispatches a `CRITICAL` notification to the Project Manager.

---

## 3. Project Structure

```text
major/
├── backend/
│   ├── Dockerfile                   # Slim Python 3.12-alpine backend image
│   ├── requirements.txt             # FastAPI, Uvicorn, Pydantic, psycopg, pytest
│   ├── app/
│   │   ├── main.py                  # FastAPI entrypoint, CORS, static SPA serving
│   │   ├── database.py              # Dual PostgreSQL 16 + SQLite schema & connection layer
│   │   ├── models.py                # Pydantic request/response schemas
│   │   ├── seed_data.py             # Idempotent NH-48 Bridge 100-task 4-dept WBS & seeds
│   │   ├── routers/                 # CBAC-protected FastAPI domain & session routers
│   │   └── services/                # Business logic, HMAC sessions, NLP matching, ledgers
│   └── tests/                       # Backend pytest unit & integration tests
├── frontend/
│   ├── Dockerfile                   # Multi-stage Node 20-alpine build -> Nginx alpine-slim
│   ├── nginx.conf                   # SPA fallback & /api reverse proxy to backend:8000
│   ├── package.json                 # React 19, Vite, Lucide icons
│   ├── vite.config.js               # Dev server & /api proxy to 127.0.0.1:8000
│   ├── scripts/                     # CBAC unit verifier & Playwright E2E role/button suite
│   └── src/                         # Components, modals, role matrix, API client
├── sample_data/                     # Sample Primavera .XER, CSV schedules, voice transcripts
├── .env.example                     # Template for environment variables (copy to .env)
├── docker-compose.yml               # Lightweight Alpine stack (db 128M, backend 160M, web 64M)
├── run.sh                           # Paste-safe & executable local multi-server launcher
└── README.md
```

---

## 4. Option A — Run with Docker (Recommended Production / Slim Alpine Stack)

Container stack uses memory-capped Alpine/slim images (`postgres:16-alpine` 128 MB, `python:3.12-alpine` 160 MB, `nginx:alpine-slim` 64 MB).

### Prerequisites
* Docker & Docker Compose v2 (on Docker Desktop Linux, ensure socket is exported if needed: `export DOCKER_HOST=unix://$HOME/.docker/desktop/docker.sock`)

### Steps
1. **Create `.env` from template and set strong secrets:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and replace `POSTGRES_PASSWORD` and `SESSION_SECRET` with random secret values (`.env` is gitignored and never committed). You can generate secure random secrets with:
   ```bash
   python3 -c "import secrets; print('POSTGRES_PASSWORD=' + secrets.token_urlsafe(18)); print('SESSION_SECRET=' + secrets.token_hex(32))"
   ```

2. **Build and start all containers:**
   ```bash
   docker compose up -d --build
   ```

3. **Verify running containers & open the app:**
   ```bash
   docker compose ps
   ```
   * **Web Application UI (Nginx + React SPA):** `http://localhost:3000`
   * **Backend API / Swagger Docs:** `http://localhost:8000/docs`
   * **PostgreSQL Host Port:** `localhost:5433`

4. **Stop containers when finished:**
   ```bash
   docker compose down
   ```
   *(Add `-v` only if you want to wipe the `postgres_data` database volume and re-seed from scratch.)*

---

## 5. Option B — Run Locally Without Docker (Fast Development Mode)

### Prerequisites
* Python 3.12+ (with virtual environment `.venv_py315` or `.venv`)
* Node.js 20+ and `npm`

### 1. First-Time Environment Setup (if `.venv` does not exist yet)
```bash
python3 -m venv .venv_py315
source .venv_py315/bin/activate
pip install -r backend/requirements.txt
cd frontend && npm install && npm run build && cd ..
```

### 2. Launch Local Servers
Run `./run.sh` (or paste its contents directly into an interactive Bash terminal):
```bash
./run.sh
```
This initializes/verifies the SQLite database (`backend/construction_layer.db`), starts **FastAPI (`127.0.0.1:8000`)** and **Vite (`localhost:3000`)**, and stops both cleanly on `Ctrl+C` without closing your terminal.

* **Live UI:** `http://localhost:3000`
* **Backend + Built UI:** `http://127.0.0.1:8000`

---

## 6. Running Tests & End-to-End Verification

Ensure you stop any conflicting Docker/host processes on `:3000`/`:8000` before running Playwright E2E against localhost, or run backend/frontend unit tests anytime:

```bash
# 1. Backend API, NLP, Ledger, Labour Budget & Session CBAC tests (28 tests)
PYTHONPATH=. .venv_py315/bin/pytest backend/tests/ -v

# 2. Frontend CBAC boundary, alias, safety dismissal & CSS stacking verifier (251 assertions)
node frontend/scripts/verify_cbac_and_ui.mjs

# 3. Full Playwright headless Chromium E2E role/cookie/workflow audit (with local :3000 & :8000 running)
NO_PROXY='*' no_proxy='*' .venv_py315/bin/python3 frontend/scripts/e2e_role_button_audit.py
```

---

## 7. Security Notes Before Pushing Changes

* `.env`, `*.db`, `.venv*`, `node_modules/`, `frontend/dist/`, and verification screenshots (`*.png`) are strictly excluded via `.gitignore` and `.dockerignore`.
* `SESSION_SECRET` and `POSTGRES_PASSWORD` are read from environment variables / `.env` at runtime — **never** commit real passwords, signing secrets, or `.db` files to GitHub.
