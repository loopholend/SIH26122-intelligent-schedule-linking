# Project Blueprint & Implementation Plan: SIH26122
## Intelligent Data Capture & Schedule-Linking Layer for Infrastructure Project Management
### (The Planning-to-Execution Bridge)

---

## 1. Executive Summary & Problem Understanding

### 1.1 The Core Dilemma
In infrastructure projects across India (bridges, elevated metro viaducts, highways, energy EPC), there is a critical disconnect between the **Master Schedule** and **Site Reality**:
- **The Schedule (Head Office / Base Camp)**: Structured hierarchically from Level 1 (L1 macro milestones) down to Level 5/Level 6 (L5/L6 micro tasks) inside Oracle Primavera P6 or Microsoft Project.
- **The Execution (Ground Zero)**: Site engineers, gang leaders, and trade supervisors report progress through daily WhatsApp messages, voice notes in Hinglish, paper site diaries, and disparate Excel sheets.
- **The Gap**: Schedulers take days or weeks to manually cross-reference ambiguous field jargon (*"P-14 cap shuttering khol diya"*) with strict P6 activity codes (*`BR-PIER-CAP-SHUT-014`*). As a result:
  1. Master schedules lag field execution by 2 to 4 weeks.
  2. Critical path delays and cost slippages are noticed too late.
  3. Historical execution productivity data is lost on paper registers instead of training future project bids.

### 1.2 Pivot from Generic ERP to Intelligent Schedule-Linking Layer
**This software is NOT a generic ERP** (like SAP or traditional inventory software). It is an **adaptive intelligence layer** that:
1. Ingests messy, natural-language field updates (speech, WhatsApp text, photos, Excel).
2. Uses semantic search + LLMs to auto-link updates to exact L5/L6 schedule items with confidence scores.
3. Provides a "Git-for-Construction" plan version control engine (commit, diff, blame).
4. Automates operational workflows (daily material depletion tally & supervisor restock, tiered labor muster wage calculations, safety stop-work escalation chains).

---

## 2. Stakeholder Hierarchy, Roles & Authority Matrix

In accordance with project requirements, the system supports a dynamic, project-scoped Role-Based Access Control (RBAC) model. The role of the external store manager has been integrated into the **Site Supervisor** (for physical restock) and **Contractor/PM** (for procurement authorization).

```mermaid
flowchart TD
    M["1. Minister / Client\n(EXECUTIVE_AUDITOR)\nLevel 1: Strategic Read-Only"]
    PM["2. Project Manager / Contractor Head\n(PROJECT_ADMIN)\nLevel 2: Operational & Budget Envelopes"]
    PE["3. Planning Engineer\n(SCHEDULE_CONTROLLER)\nLevel 3A: Baseline, AI Inbox & Wage Sign-Off"]
    SE["4. Structural Engineer\n(DESIGN_AUTHORITY)\nLevel 3B: Drawings, Specs & Test Results"]
    SO["5. Safety Officer / Guard\n(SAFETY_INSPECTOR)\nLevel 4: Hazard Alert & Defect Proof"]
    SS["6. Site Supervisor / Junior Eng.\n(FIELD_REPORTER)\nLevel 5: Voice/Text Logs, Material Tally & Restock"]
    GL["7. Gang Leader / Subcontractor\n(CREW_LEAD)\nLevel 6: Muster Headcount by Skill Tier"]

    M -.->|Views Macro Rollups| PM
    PM -->|Allocates Department Budgets| PE
    PM -->|Approves Threshold Reorders| SS
    SO -->|1. Stop-Work Alert + Defect Photo| SS
    SS -->|2. Reviews & Escalates Schedule Risk| PE
    PE -->|Locks One-Time Baseline / Verifies AI Links| PM
    GL -->|Muster: Unskilled/Semi/Skilled| PE
    PE -->|Verifies Output & Approves Payment| PM
```

### Detailed Role Specifications

| Role | System Role ID | Authority Level | Primary Dashboard Views | Core System Functions (Allowed & Restricted) |
| :--- | :--- | :--- | :--- | :--- |
| **Minister / Govt Client** *(NHAI, MoRTH, Metro Board)* | `EXECUTIVE_AUDITOR` | **Tier 1** (Strategic) | Macro L1/L2 milestone progress bars, overall budget burn rate, projected completion date, delayed section map. | • **Allowed**: Read-only executive drill-down; filter by region/package.<br>• **Restricted**: Cannot view internal profit margins, unverified raw voice notes, or trade-level dispute logs. |
| **Project Manager** *(EPC Contractor Head)* | `PROJECT_ADMIN` | **Tier 2** (Executive Admin) | Full site health dashboard, critical path slippage, department budget allocations, cross-discipline delays. | • **Allowed**: Assign budget envelopes to each department (Civil, Piping, Logistics) so they procure essentials autonomously; 1-click approve threshold reorders; resolve inter-discipline conflicts.<br>• **Restricted**: None within their project scope. |
| **Planning Engineer** *(Schedule Custodian)* | `SCHEDULE_CONTROLLER` | **Tier 3A** (Technical / Schedule) | Full L1–L6 Gantt chart, Primavera P6 / MS Project baseline importer, AI-link confidence review inbox, labor wage release queue. | • **Allowed**: One-time write / baseline freeze (no un-tracked edits/deletions); defines initial BOQ materials & thresholds; accepts/remaps AI suggestions; reviews and accepts labor wage payout requests; receives escalated safety stop-work notices.<br>• **Restricted**: Commercial contractor billing margins and private client negotiations. |
| **Architect / Structural Eng.** | `DESIGN_AUTHORITY` | **Tier 3B** (Design / Quality) | Issued-for-Construction (IFC) 2D/3D drawings, concrete test certificates, RFI inbox, site photo inspection. | • **Allowed**: Upload revision drawings (Git-style drawing commits); approve cube compression test strength results (7-day / 28-day); answer RFIs.<br>• **Restricted**: Labor payroll, contractor financial ledgers, master schedule logic. |
| **Safety Officer / Guard** | `SAFETY_INSPECTOR` | **Tier 4** (Site Enforcement) | Digital safety checklist, hazard heatmaps, PPE replacement queue. | • **Allowed**: Upload photos of broken/defective safety equipment; trigger digital **"Stop Work" alerts directly to the Site Supervisor** with detailed notes.<br>• **Restricted**: Schedule editing, material pricing, labor billing. |
| **Site Supervisor / Junior Eng.** | `FIELD_REPORTER` | **Tier 5** (Field Coordination) | Assigned task package, daily material tally sheet, incoming safety alerts, restock module. | • **Allowed**: Submit updates via Hinglish voice note, WhatsApp, or text; log daily material consumed (date & quantity) to keep cumulative tally; perform **Restock action** (increments current capacity date-wise and quantity-wise); review Safety Officer alerts and decide whether to escalate to Planning Engineer with delay evaluation.<br>• **Restricted**: Modifying baseline schedule dates or changing BOQ unit rates. |
| **Subcontractor / Labor Gang Lead** | `CREW_LEAD` | **Tier 6** (Labor Execution) | Assigned task list for their crew, daily muster submission form, payment request tracker. | • **Allowed**: Log gang headcount categorized into **Unskilled**, **Semi-skilled**, and **Skilled** for specific piers/sections; auto-request wage payout.<br>• **Restricted**: Viewing other subcontractors' data, master schedule, overall project budget. |

---

## 3. Real-World Domain Anatomy: Bridge Construction & Indian Site Realities

### 3.1 The 3 Physical Tiers of Bridge Construction
A bridge is executed in three structural stages, each dependent on the prior:

```
                      [ Deck Slab & Bituminous Wearing Coat ]   <-- 3. SUPERSTRUCTURE
                      [ Precast Girders / Segmental Spans   ]
       ========================================================= Bearings (Elastomeric / Pot-PTFE)
                               [ Pier Cap ]
                                 [ Pier ]                       <-- 2. SUBSTRUCTURE
                               [ Pile Cap ]
       ========================================================= Ground Level
                        [ Bored Cast-in-Situ Piles ]            <-- 1. FOUNDATION (Bedrock)
```

1. **Foundation Level**:
   - *Bored Piles*: Deep cylindrical columns (1.2m–2.0m dia) drilled down to solid bedrock using piling rigs, bentonite slurry, rebar cages, and tremie concrete.
   - *Pile Cap*: Massive monolithic concrete footing binding a cluster of 4 to 12 piles at ground/water level.
2. **Substructure Level**:
   - *Pier (Column)*: Vertical reinforced concrete pillar cast vertically in staging/shuttering lifts.
   - *Pier Cap (Hammerhead)*: Heavy horizontal support cast on top of the pier to receive bridge girders.
   - *Pedestals & Bearings*: Neoprene or Pot-PTFE bearings installed to allow seismic and thermal expansion.
3. **Superstructure Level**:
   - *Girders*: Steel or pre-stressed concrete I-beams / box segments launched between pier caps.
   - *Deck Slab & Diaphragms*: Concrete driving slab cast across girders.
   - *Finishes*: Waterproofing membrane, asphalt wearing coat, expansion joints, and crash barriers.

### 3.2 Statutory Registers Computerized by Our Platform
1. **Daily Progress Report (DPR)**: Standard field document capturing labor muster, machinery hours, weather, and physical units executed.
2. **Hindrance Register**: A legally binding register mandated in Indian EPC contracts (NHAI/CPWD). Records downtime events beyond contractor control (land acquisition delay, rain, unshifted power lines). Essential to justify extension of time (EOT) and avoid liquidated damages.
3. **Joint Measurement Record (JMR) / Measurement Book (MB)**: Quantities signed off on site by both the junior engineer and authority engineer before milestone invoicing.

---

## 4. System Features & What We Are Going to Build

### Feature 1: Intelligent Multimodal Ingestion Layer ("Time Agent")
- **Vernacular Audio & WhatsApp Parser**: Accepts voice notes in Hinglish/Hindi/English (e.g., *"Pier 14 ka pier cap shuttering ho gaya 3 baje, rebar binding baarish ki wajah se 2 ghante ruka"*).
- **Audio Pipeline**: Whisper / Bhashini API $\rightarrow$ Text Transcription $\rightarrow$ LLM JSON Extraction.
- **Physical Document Parser**: Ingests tabular Excel daily diaries and scanned PDF/image DPRs.
- **Geofenced Photo Evidence**: EXIF metadata extraction (GPS lat/long, timestamp, camera compass) to verify that photos uploaded were taken at the exact pier or chainage.

### Feature 2: Semantic Schedule-Linking Engine (Core IP)
- **Terminology Normalizer**: Maps vernacular trade phrases to official WBS activity titles:
  - *Field Jargon*: "P14 cap shuttering removed"
  - *Primavera WBS*: `WBS-SUB-P14-STRIP-FORM (Activity ID: A1042)`
- **Vector Search + Reranker**: pgvector embeddings + Cross-Encoder scoring.
- **Confidence Scoring & Routing**:
  - `Confidence >= 90%`: Auto-links to L5/L6 node and marks actual start/finish.
  - `50% <= Confidence < 90%`: Pushed to Planning Engineer's **Planner Review Inbox** with recommended matches.
  - `Confidence < 50%`: Marked as "Unmapped Field Activity" requiring manual assignment.

### Feature 3: Git-Style Schedule Version Control ("Git for Construction")
- **Immutable Baseline**: Planning Engineer creates a baseline once. No silent updates or direct deletes.
- **Schedule Commits**: Any plan change (duration shift, logic change, date modification) creates a commit record containing:
  - Unique Commit Hash / UUID.
  - Author ID (Blame tracking: who changed it).
  - Variation Order / RFI Reference.
  - Commit Message & Change Rationale.
- **Visual Diff Viewer**: Side-by-side Gantt diff showing original vs. mutated critical path.

### Feature 4: Dynamic Material Tally, Threshold Alerts & Restock Workflow
- **Initial Setup**: Planning Engineer inputs baseline BOQ items, unit rates, and minimum safety thresholds into the database.
- **Daily Usage Tally**: Site Supervisor logs daily material consumed (date-wise and quantity-wise). System decrements warehouse stock and calculates cumulative usage tally.
- **Automated Reorder Trigger**: When stock drops $\le$ Minimum Threshold:
  - System generates an automated Purchase Request (PR).
  - Routes to **Project Manager / Contractor** for confirmation/budget sign-off.
  - Dispatches automated notification/order to the Material Supplier.
- **Supervisor Restock Action**: When the delivery truck arrives, the **Site Supervisor / Junior Engineer** logs a Restock Entry (specifying date, quantity received, challan number, and material grade) to increment current stock in the database.

### Feature 5: Labor Gang Muster & Automated Payroll Engine
- **Muster Categorization**: Subcontractor / Gang Leader submits daily worker headcount split into:
  - **Unskilled** (helpers, earthwork, loading)
  - **Semi-skilled** (curing helpers, scaffolders)
  - **Skilled** (bar benders, masons, crane operators)
- **Automated Wage Calculation**:
  $$\text{Total Daily Gang Payout} = (N_{\text{unskilled}} \times W_{\text{unskilled}}) + (N_{\text{semi}} \times W_{\text{semi}}) + (N_{\text{skilled}} \times W_{\text{skilled}})$$
- **Approval Workflow**: Gang Leader submits headcount and assigned section $\rightarrow$ Sent to Planning Engineer $\rightarrow$ Planning Engineer verifies output against physical progress $\rightarrow$ 1-click accepts payment request $\rightarrow$ Status changes to `APPROVED_FOR_DISBURSEMENT`.

### Feature 6: Safety Stop-Work Escalation & Hindrance Workflow
- **Safety Hazard Alert**: Safety Officer spots broken safety equipment (e.g., frayed safety harnesses, cracked helmets) or dangerous conditions.
- **Alert to Site Supervisor**: Safety Officer issues a digital "Stop Work" alert with photos and description directly to the **Site Supervisor**.
- **Supervisor Assessment & Escalation**:
  - The Site Supervisor assesses ground reality.
  - Option A: Resolve locally (replace harness, resume work).
  - Option B: **Escalate to Planning Engineer** with a message explaining the severity and expected schedule delay impact.
- **Hindrance Register Integration**: If escalated, the Planning Engineer formally logs the incident into the statutory Hindrance Register, linking it to the affected L5/L6 task node and recalculating downstream critical path delay.

### Feature 7: Hierarchical Multi-Level Progress Visualization
- **Multi-Part Bridge Decomposition**: Progress bar broken down into:
  - Overall Project (L1)
  - Foundation (Piles, Pile Caps) (L2/L3)
  - Substructure (Piers, Pier Caps, Bearings) (L3/L4)
  - Superstructure (Girders, Deck Slab, Bituminous Coat) (L4/L5)
- **Role-Appropriate Views**: High-level percentage meters for the Minister; detailed task-level drill-downs for engineers.

---

## 5. System Architecture & Tech Stack

```mermaid
graph TB
    subgraph Client Layer
        WA["WhatsApp Webhook / Speech Input"]
        PWA["Site Mobile PWA (Offline-first IndexedDB)"]
        WEB["Next.js Web Portal (Tailwind, D3, Frappe Gantt)"]
    end

    subgraph API & Microservices
        FASTAPI["FastAPI AI Engine (Python 3.11)\n• Whisper / Bhashini Audio\n• LlamaIndex / LangChain Entity Extractor\n• XER / MPP Parser"]
        SPRING["Core Enterprise Backend (FastAPI / Node / Spring)\n• RBAC Engine\n• Budget Envelopes\n• Git Versioning Core"]
    end

    subgraph Data & Async Layer
        PG[("PostgreSQL 16\n• Relational Tables\n• pgvector Semantic Embeddings")]
        REDIS[("Redis Cache & Celery Tasks\n• Voice Processing Queue\n• WebSocket Live Updates")]
    end

    WA -->|Audio / Text| FASTAPI
    PWA -->|Daily DPR / Restock / Muster| FASTAPI
    WEB -->|Gantt / Review Inbox / Approvals| SPRING

    FASTAPI -->|Vector Embeddings & Match| PG
    FASTAPI -->|Async Tasks| REDIS
    SPRING -->|Transactional Relational Ops| PG
    SPRING -->|Push Real-Time Events| REDIS
```

### Technology Selection Rationale
1. **FastAPI (Python 3.11)**: Native ecosystem for Whisper speech transcription, LangChain/LlamaIndex LLM extraction, and `.xer` / `.mpp` schedule parsing libraries.
2. **PostgreSQL 16 + `pgvector`**: Eliminates the operational overhead of a separate vector database. Relational WBS hierarchies and high-dimensional semantic embeddings live in the same transactional database.
3. **Next.js (React 19) + Tailwind CSS + Frappe Gantt**: Provides responsive, role-based dashboards with interactive Gantt schedules and visual Git-diff sliders.
4. **PWA with IndexedDB**: Enables field supervisors to log progress, photos, and restocks even when working in remote riverbeds with zero cellular signal, auto-syncing upon reconnection.

---

## 6. Comprehensive Database Schema (PostgreSQL DDL)

```sql
-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Projects & Budget Envelopes
CREATE TABLE projects (
    project_id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    client_name VARCHAR(128) NOT NULL,
    total_budget NUMERIC(15,2) NOT NULL,
    start_date DATE NOT NULL,
    target_finish_date DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE department_budgets (
    budget_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id VARCHAR(64) REFERENCES projects(project_id),
    department VARCHAR(64) NOT NULL, -- Civil, Piping, Electrical, HSE, Plant
    allocated_amount NUMERIC(14,2) NOT NULL,
    spent_amount NUMERIC(14,2) DEFAULT 0.00,
    assigned_by VARCHAR(64) NOT NULL, -- Project Manager ID
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Users & Role-Based Access Control
CREATE TABLE users (
    user_id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    email VARCHAR(128) UNIQUE,
    phone VARCHAR(32) UNIQUE NOT NULL,
    role VARCHAR(32) NOT NULL, -- EXECUTIVE_AUDITOR, PROJECT_ADMIN, SCHEDULE_CONTROLLER, DESIGN_AUTHORITY, SAFETY_INSPECTOR, FIELD_REPORTER, CREW_LEAD
    project_id VARCHAR(64) REFERENCES projects(project_id)
);

-- 4. Hierarchical WBS Nodes (L1 down to L6)
CREATE TABLE wbs_nodes (
    node_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) REFERENCES projects(project_id),
    parent_id VARCHAR(64) REFERENCES wbs_nodes(node_id),
    level INTEGER CHECK (level BETWEEN 1 AND 6),
    title VARCHAR(255) NOT NULL,
    discipline VARCHAR(32) NOT NULL, -- Civil, Mechanical, HSE, Electrical
    spatial_tag VARCHAR(64),          -- e.g. 'Pier-14', 'Ch 42+100'
    embedding vector(1536),           -- pgvector semantic representation of title & description
    weightage_percent NUMERIC(5,2) DEFAULT 1.00
);

-- 5. Git-Style Schedule Baseline Versioning
CREATE TABLE schedule_commits (
    commit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id VARCHAR(64) REFERENCES projects(project_id),
    author_id VARCHAR(64) REFERENCES users(user_id),
    variation_order_ref VARCHAR(128),
    commit_message TEXT NOT NULL,
    committed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE activity_baselines (
    baseline_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commit_id UUID REFERENCES schedule_commits(commit_id),
    activity_id VARCHAR(64) REFERENCES wbs_nodes(node_id),
    planned_start TIMESTAMP WITH TIME ZONE NOT NULL,
    planned_finish TIMESTAMP WITH TIME ZONE NOT NULL,
    planned_duration_days NUMERIC(8,2) NOT NULL,
    is_critical_path BOOLEAN DEFAULT FALSE
);

-- 6. Actual Field Execution Logs (AI-Linked)
CREATE TABLE field_execution_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    activity_id VARCHAR(64) REFERENCES wbs_nodes(node_id),
    logged_by VARCHAR(64) REFERENCES users(user_id),
    raw_input_text TEXT,
    audio_recording_url TEXT,
    actual_start TIMESTAMP WITH TIME ZONE,
    actual_finish TIMESTAMP WITH TIME ZONE,
    progress_percentage NUMERIC(5,2) CHECK (progress_percentage BETWEEN 0 AND 100),
    confidence_score NUMERIC(3,2), -- 0.00 to 1.00
    approval_status VARCHAR(32) DEFAULT 'PENDING', -- AUTO_LINKED, PENDING_REVIEW, APPROVED, REJECTED
    reviewed_by VARCHAR(64) REFERENCES users(user_id),
    geo_latitude NUMERIC(9,6),
    geo_longitude NUMERIC(9,6),
    photo_evidence_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Materials, Daily Consumption Tally & Restock
CREATE TABLE material_inventory (
    item_id VARCHAR(32) PRIMARY KEY,
    project_id VARCHAR(64) REFERENCES projects(project_id),
    name VARCHAR(128) NOT NULL, -- Cement OPC 53, TMT Rebar 25mm, Sand
    unit_of_measure VARCHAR(16) NOT NULL, -- MT, Bags, m3
    current_stock NUMERIC(12,2) NOT NULL,
    minimum_threshold NUMERIC(12,2) NOT NULL,
    reorder_quantity NUMERIC(12,2) NOT NULL,
    unit_rate NUMERIC(10,2) NOT NULL
);

-- Daily Consumption log (Site Supervisor updates daily)
CREATE TABLE daily_material_consumption (
    consumption_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id VARCHAR(32) REFERENCES material_inventory(item_id),
    activity_id VARCHAR(64) REFERENCES wbs_nodes(node_id),
    supervisor_id VARCHAR(64) REFERENCES users(user_id),
    quantity_used NUMERIC(12,2) NOT NULL,
    date_logged DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Restock log (Site Supervisor records incoming material)
CREATE TABLE material_restock_entries (
    restock_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id VARCHAR(32) REFERENCES material_inventory(item_id),
    supervisor_id VARCHAR(64) REFERENCES users(user_id),
    quantity_added NUMERIC(12,2) NOT NULL,
    restock_date DATE NOT NULL DEFAULT CURRENT_DATE,
    delivery_challan_no VARCHAR(64) NOT NULL,
    supplier_name VARCHAR(128),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Purchase Orders for Auto-Reorders
CREATE TABLE purchase_orders (
    po_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id VARCHAR(32) REFERENCES material_inventory(item_id),
    requested_quantity NUMERIC(12,2) NOT NULL,
    status VARCHAR(32) DEFAULT 'PENDING_APPROVAL', -- PENDING_APPROVAL, APPROVED_BY_PM, ORDERED, DELIVERED
    approved_by_pm VARCHAR(64) REFERENCES users(user_id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Labor Gang Muster & Wage Calculations
CREATE TABLE labor_wage_rates (
    rate_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id VARCHAR(64) REFERENCES projects(project_id),
    skill_category VARCHAR(32) NOT NULL, -- UNSKILLED, SEMI_SKILLED, SKILLED
    daily_wage_rate NUMERIC(8,2) NOT NULL,
    effective_from DATE NOT NULL
);

CREATE TABLE daily_gang_muster (
    muster_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gang_lead_id VARCHAR(64) REFERENCES users(user_id),
    section_id VARCHAR(64) REFERENCES wbs_nodes(node_id),
    muster_date DATE NOT NULL DEFAULT CURRENT_DATE,
    unskilled_count INTEGER DEFAULT 0,
    semi_skilled_count INTEGER DEFAULT 0,
    skilled_count INTEGER DEFAULT 0,
    calculated_total_wage NUMERIC(10,2) NOT NULL,
    approval_status VARCHAR(32) DEFAULT 'PENDING_PLANNER_ACCEPTANCE', -- PENDING_PLANNER_ACCEPTANCE, APPROVED, REJECTED
    approved_by_planner VARCHAR(64) REFERENCES users(user_id),
    payout_transferred_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. Safety Alerts & Escalated Hindrance Register
CREATE TABLE safety_alerts (
    alert_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    safety_officer_id VARCHAR(64) REFERENCES users(user_id),
    site_supervisor_id VARCHAR(64) REFERENCES users(user_id),
    section_id VARCHAR(64) REFERENCES wbs_nodes(node_id),
    defect_photo_url TEXT,
    alert_message TEXT NOT NULL,
    severity VARCHAR(16) NOT NULL, -- LOW, MEDIUM, CRITICAL_STOP_WORK
    status VARCHAR(32) DEFAULT 'SENT_TO_SUPERVISOR', -- SENT_TO_SUPERVISOR, RESOLVED_ON_SITE, ESCALATED_TO_PLANNER
    supervisor_notes TEXT,
    escalated_to_planner_id VARCHAR(64) REFERENCES users(user_id),
    escalated_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE hindrance_register (
    hindrance_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id VARCHAR(64) REFERENCES projects(project_id),
    activity_id VARCHAR(64) REFERENCES wbs_nodes(node_id),
    source_alert_id UUID REFERENCES safety_alerts(alert_id),
    category VARCHAR(64) NOT NULL, -- Safety_StopWork, Rain, Land_Acquisition, Utility_Shifting
    impact_start TIMESTAMP WITH TIME ZONE NOT NULL,
    impact_end TIMESTAMP WITH TIME ZONE,
    responsible_party VARCHAR(64), -- Client, Contractor, Force_Majeure
    schedule_delay_days NUMERIC(5,2),
    created_by_planner VARCHAR(64) REFERENCES users(user_id),
    mitigation_action TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## 7. Prototype Execution Plan: What We Are Going to Build

We will implement a complete, working, full-stack prototype in the workspace:

### Step 1: Project Setup & Core Scheduling Engine
- Initialize repository with clean modular structure:
  - `backend/`: FastAPI application with AI extraction, P6 parser, semantic matcher, and operational APIs.
  - `frontend/`: Next.js / React application with interactive role-specific dashboards.
  - `data/`: Sample synthetic files (Primavera P6 `.xer` export, Excel daily diary, Hinglish audio samples, sample photos).
- Build the **P6 .XER / Excel Schedule Parser**:
  - Extracts WBS hierarchy (L1 to L6), activity IDs, durations, and predecessor relationships.
  - Generates the initial Git baseline commit.

### Step 2: Semantic Linking & AI Time Agent Microservice
- Build the **Vernacular Hinglish Extractor**:
  - Ingests free-form supervisor voice/text notes (e.g., *"Pier 14 cap shuttering completed by 4 PM, steel binding delayed by rain"*).
  - Extracts structured attributes: Date, Spatial Tag (`Pier 14`), Activity (`shuttering`), Status (`completed`), Hindrance (`rain`).
- Build the **Vector Similarity Matcher**:
  - Matches extracted entities against P6 WBS task vectors.
  - Computes confidence scores: auto-links $\ge 90\%$, routes to Planner Review Inbox if $50\%-89\%$.

### Step 3: Operational Business Logic (User's Custom Workflows)
- **Material Tally & Restock Engine**:
  - Planning engineer sets initial BOQ & safety thresholds.
  - Daily consumption logger that deducts inventory date-wise.
  - Auto-reorder trigger alerting Contractor / PM for approval.
  - Supervisor **Restock** endpoint to increment stock date-wise and quantity-wise.
- **Labor Gang Muster & Wage Release**:
  - Daily headcount logging (Unskilled, Semi-skilled, Skilled).
  - Automatic payroll formula calculation.
  - Planner approval queue for wage release.
- **Safety Stop-Work Escalation Chain**:
  - Safety Officer $\rightarrow$ Stop Work Alert with photo $\rightarrow$ Site Supervisor.
  - Site Supervisor review $\rightarrow$ Escalate with delay message $\rightarrow$ Planning Engineer.
  - Planning Engineer logs statutory Hindrance Register entry.

### Step 4: Role-Based Interactive Dashboard (UI)
- **Minister View**: High-level L1/L2 macro progress bars (Foundation, Substructure, Superstructure), budget spend, and delayed sections.
- **Project Manager View**: Department budget allocation panel, site-wide critical path slippage, threshold reorder approval button.
- **Planning Engineer View**: Full L1–L6 Gantt chart, Git-style schedule baseline commit log (author, diff, blame), AI Review Inbox, Labor Payment Acceptance inbox.
- **Site Supervisor Mobile-Friendly View**: Quick Voice/Text log input, daily material consumption form, Restock entry form, and incoming Safety Alerts with escalation switch.
- **Safety Officer View**: Quick photo upload for defective gear and 1-click Stop Work alert generator.
- **Subcontractor View**: Simple muster counter (Unskilled, Semi, Skilled) and payment request status.

### Step 5: Verification & End-to-End Demo Flow
- Simulate 3 varied inputs:
  1. A Hinglish voice transcription update from Site Supervisor.
  2. A subcontractor Excel daily sheet.
  3. A Safety Officer broken harness stop-work alert.
- Show how the AI links updates to P6 tasks, auto-updates the progress bars, flags hindrances, triggers restocks, and calculates labor payments.
