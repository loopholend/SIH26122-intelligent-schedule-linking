# SIH26122 - Intelligent Data Capture & Schedule-Linking Layer

> **The Planning-to-Execution Bridge for Infrastructure Project Management: Real-Time Actual Progress Tracking**

---

## 1. System Purpose & Core Dilemma

In large Indian infrastructure projects (bridges, elevated metro viaducts, highways, energy EPC), there is a persistent, costly disconnect between:
1. **The Planned Project**: Structured WBS, milestones, and master schedules (Primavera P6, MS Project, or Excel).
2. **The Field Execution**: Messy, real-time daily reports communicated via WhatsApp, Hinglish voice notes, or physical site diaries.

```text
PLANNED PROJECT
      ↓
WBS / Activities / Schedule
      ↓
FIELD EXECUTION
      ↓
MESSY FIELD REPORTS (Vernacular Hinglish text/voice)
      ↓
AI EXTRACTION (NLP: location, activity, status, hindrance, quantity)
      ↓
SCHEDULE LINKING (Semantic candidate ranking & confidence scoring)
      ↓
PLANNER VERIFICATION
      ↓
ACTUAL PROGRESS (Rolls up to master progress bars)
```

This project provides an **intelligent data capture and schedule-linking layer**. It is **not** an expanded construction ERP. It is strictly bounded to capture what is actually happening on site and connect it directly to the planned project structure.

---

## 2. Core Domain Boundaries (6 Major Workstreams)

The architecture is bounded to **exactly 6 operational entities**:

| Domain | Responsibility | Key Mechanics |
| :--- | :--- | :--- |
| **1. Project & Users / Authority** | Project creation, organizations, users, memberships, roles, permissions, department/work package scopes. | Capability-based authority (`ROLE` &rarr; `PERMISSIONS` &rarr; `SCOPE`). No hardcoded user counts or rigid hierarchies. |
| **2. Planning & Schedule** | WBS (L1–L6), activities, dependencies, baseline freezing, Git-style schedule versioning, and format importers. | One-time baseline freeze. Git commits (`hash`, `author`, `reason`, `diff`, `blame`). Supports Primavera XER, MS Project, CSV/Excel, and Manual Web Schedule. |
| **3. Field Execution & AI Linking** | Voice/text ingestion, AI entity extraction, semantic candidate matching, and planner verification. | NLP extracts location, activity, status, time, hindrance. Ranks WBS candidates with confidence scores. Progress calculated from verified data (`PERCENTAGE`, `QUANTITY`, `MILESTONE`). |
| **4. Materials** | Planned BOQ, inventory, consumption, restock, thresholds, purchase requests, PM sign-off. | Derived stock from immutable transaction ledger (`OPENING_STOCK`, `CONSUMPTION`, `RESTOCK`, etc.). Stock $\le$ threshold triggers auto Purchase Request &rarr; PM budget check & approval &rarr; supplier dispatch. |
| **5. Labour** | Gang/crew, daily muster, tiered skill counts, statutory wage formula, payment approvals. | Gang leader submits headcount (Unskilled, Semi-skilled, Skilled). Auto wage calc $(N_u \times W_u) + (N_{ss} \times W_{ss}) + (N_s \times W_s)$. Planner 1-click verification to `APPROVED_FOR_PAYMENT`. |
| **6. Safety & Hindrance** | Hazard alerts, stop-work notices, supervisor response, statutory hindrance register, critical path delay. | Safety Officer issues stop-work alert &rarr; Site supervisor resolves locally or escalates to planner &rarr; Planner logs statutory hindrance with schedule impact (fault kept unassigned without bias). |

### Explicitly Out of Scope
To maintain prototype focus, the following are strictly excluded from core tables and business logic:
- QA/QC concrete/soil/steel testing (cube testing, compression strength)
- Full RFI, BIM, and CAD management
- Fleet / heavy equipment telemetry
- Full procurement ERP / accounts payable / banking gateway / full payroll
- Contract / legal claims arbitration engines
- Drone computer vision detection

---

## 3. Supported Schedule Formats (India-Specific Context)

Indian projects range from mega-highways using Primavera P6 to mid-scale state viaducts using Excel or manual schedules:
- **Option 1**: Import Primavera P6 (`.XER` tables `%T PROJWBS` and `%T TASK`).
- **Option 2**: Import MS Project-compatible schedule data.
- **Option 3**: Import Excel / CSV tabular schedules.
- **Option 4**: Create WBS and activities manually inside the web interface.

All external inputs are normalized into the platform's unified schedule entity model.

---

## 4. Capability-Based Authority Matrix

Authority is dynamic and project-scoped, not a simple linear hierarchy.

```text
USER ──► PROJECT MEMBERSHIP ──► ROLE ──► PERMISSIONS ──► SCOPE
```

### Supported Core Roles
1. **Executive / Client** (`EXECUTIVE_CLIENT`): Strategic milestone progress bars, overall budget, macro read-only.
2. **Project Manager** (`PROJECT_MANAGER`): Operations, budget envelopes, 1-click purchase request approvals, inter-department coordination.
3. **Planning Engineer** (`PLANNING_ENGINEER`): Baseline freeze, WBS custodian, AI-link review inbox, muster wage sign-off, statutory hindrance recording.
4. **Structural / Design Engineer** (`DESIGN_ENGINEER`): WBS technical review and alignment drawings.
5. **Safety Officer** (`SAFETY_OFFICER`): Hazard photo inspection and digital Stop-Work alerts.
6. **Site Supervisor / Junior Engineer** (`SITE_SUPERVISOR`): Daily Hinglish voice/text updates, material consumption tally, Restock receipt entries, safety escalation.
7. **Subcontractor / Gang Leader** (`GANG_LEADER`): Daily muster submission by skill tier (Unskilled, Semi-skilled, Skilled) and payment request tracking.

---

## 5. Three Demonstrated End-to-End Workflows

### 🎬 Workflow 1: Field Data Capture, AI Linking, Progress Rollup & Material Reorder
1. Site Supervisor submits vernacular voice report:
   > *"Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua."*
2. AI extracts: `location: Pier 14`, `activity: Shuttering`, `status: COMPLETED`, `time: 16:00`, `hindrance: Rain`, `next_activity: Concrete`.
3. AI matches WBS activity: `ACT-P14-SHUT (Pier 14 Shuttering & Formwork Staging)` with **94% confidence**.
4. Planning Engineer confirms match in 1-click &rarr; Activity progress updates to 100% &rarr; Executive progress bar updates.
5. Supervisor records daily cement consumption (15 MT).
6. Derived stock drops to 47 MT ($\le$ 50 MT minimum threshold) &rarr; Automated Purchase Request generated.
7. Project Manager checks budget and approves &rarr; Supplier notified &rarr; Supervisor logs restock with delivery challan.

### ⚠️ Workflow 2: Safety Stop-Work Notice, Supervisor Escalation & Statutory Hindrance
1. Safety Officer spots defective staging scaffold rope at Pier 15 &rarr; Issues `CRITICAL_STOP_WORK` alert.
2. Site Supervisor inspects site &rarr; Chooses **Escalate to Planning Engineer** with a 48-hour delay warning.
3. Planning Engineer formally records the delay in the **Statutory Hindrance Register**, calculating downstream critical path slippage (fault kept unassigned).

### 👷 Workflow 3: Gang Leader Daily Muster & Automated Wage Calculation
1. Gang Leader logs daily headcount: **12 Unskilled**, **6 Semi-skilled**, **4 Skilled** (22 workers).
2. System calculates wages: $(12 \times 650) + (6 \times 850) + (4 \times 1200) = ₹17,700.00$.
3. Planning Engineer cross-checks output against verified physical progress and approves.
4. Status changes to **`APPROVED_FOR_PAYMENT`**.

---

## 6. Project Structure

```text
major/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI application entrypoint & static/SPA mounting
│   │   ├── database.py                 # SQLite schema with foreign keys & WAL mode (auto-initialized)
│   │   ├── models.py                   # Pydantic schema models for all 6 domains
│   │   ├── seed_data.py                # Demonstration dataset (NH-48 Elevated Viaduct)
│   │   ├── services/
│   │   │   ├── auth_service.py         # Domain 1: Capability RBAC & dynamic memberships
│   │   │   ├── schedule_service.py     # Domain 2: WBS, Baseline Freeze, Git commits/diff/blame
│   │   │   ├── ai_extractor_service.py # Domain 3: Vernacular Hinglish NLP & candidate ranking
│   │   │   ├── progress_service.py     # Domain 3: Verified progress updates & rollups
│   │   │   ├── material_service.py     # Domain 4: Transaction ledger, thresholds & restock
│   │   │   ├── labour_service.py       # Domain 5: Daily muster, wage formulas & sign-off
│   │   │   └── safety_service.py       # Domain 6: Stop-work alerts & statutory hindrances
│   │   └── routers/
│   │       ├── auth_router.py
│   │       ├── schedule_router.py
│   │       ├── progress_router.py
│   │       ├── material_router.py
│   │       ├── labour_router.py
│   │       ├── safety_router.py
│   │       └── demo_router.py          # 1-Click execution endpoints for Workflows 1, 2, 3
│   └── tests/
│       ├── conftest.py                 # Isolated test database fixture
│       ├── test_auth_capabilities.py   # RBAC & capability unit tests
│       ├── test_schedule_git.py        # WBS, Git commits, diff, blame, XER/CSV tests
│       ├── test_ai_matching.py         # Hinglish NLP & confidence matching tests
│       ├── test_material_reorder.py    # Ledger, threshold trigger & PR tests
│       ├── test_labour_muster.py       # Muster calculation & sign-off tests
│       ├── test_safety_hindrance.py    # Stop-work & statutory hindrance tests
│       └── test_full_chains.py         # End-to-end integration tests for all 3 demo flows
├── frontend/
│   ├── src/                            # Modern React 19 enterprise application
│   │   ├── components/                 # Single-task workspace, 3-bar drawer, modals, header
│   │   ├── constants/                  # Strict RBAC role configurations & authority matrix
│   │   ├── api/                        # Typed API client bridge
│   │   └── i18n.js                     # Bilingual localization (English & Hindi)
│   ├── index.html                      # Vite single-page application entry point
│   ├── package.json                    # React, Vite, Lucide icons dependencies
│   └── vite.config.js                  # Production build configuration
├── sample_data/
│   ├── schedule_bridge.csv             # Sample CSV schedule for Excel import
│   ├── schedule_primavera.xer          # Sample Primavera P6 XER export
│   └── daily_voice_notes.json          # Vernacular field audio transcripts
├── run.sh                              # Single-command environment initialization & launcher
└── README.md                           # Documentation
```

---

## 7. How to Run & Test

### Prerequisites
- Python 3.10+ (tested with Python 3.14)
- Node.js 18+ and npm (optional; only needed if rebuilding React frontend from source)
- Modern Web Browser (Desktop or Mobile)

### 1. Launch the Server
```bash
./run.sh
```
This automatically initializes the virtual environment, executes database migrations, seeds the demonstration dataset, and starts the server at **`http://localhost:8000`**.

### 2. Run the Automated Test Suite
```bash
source .venv/bin/activate
PYTHONPATH=. pytest backend/tests -v
```
All 14 unit and integration test cases across all 6 domains will execute and pass cleanly.

### 3. Interactive Web Dashboard
Open **`http://localhost:8000`** in your browser:
- Switch between all 7 roles at the top right to verify capability-based permissions.
- Click **"Tour 1: AI Field -> PR"**, **"Tour 2: Safety Stop"**, or **"Tour 3: Labour Muster"** to run full live interactive workflows.
- Explore the **Git Schedule Commits**, **Visual Diff Viewer**, and **Activity Blame** tabs.
- Test custom vernacular Hinglish field reports using the voice transcription input box.
