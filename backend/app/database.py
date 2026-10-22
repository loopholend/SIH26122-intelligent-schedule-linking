import sqlite3
import os
from pathlib import Path

DB_FILE = Path(__file__).resolve().parent.parent / "construction_layer.db"

def get_db_connection():
    conn = sqlite3.connect(DB_FILE, timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Projects & Organizations
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS organizations (
        org_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        org_type TEXT NOT NULL -- CLIENT, MAIN_CONTRACTOR, SUBCONTRACTOR, CONSULTANT
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS projects (
        project_id TEXT PRIMARY KEY,
        org_id TEXT REFERENCES organizations(org_id),
        name TEXT NOT NULL,
        code TEXT UNIQUE NOT NULL,
        client_name TEXT NOT NULL,
        start_date TEXT NOT NULL,
        target_finish_date TEXT NOT NULL,
        total_budget REAL NOT NULL,
        currency TEXT DEFAULT 'INR',
        status TEXT DEFAULT 'ACTIVE',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 2. Users & Dynamic Project Memberships
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        user_id TEXT PRIMARY KEY,
        org_id TEXT REFERENCES organizations(org_id),
        name TEXT NOT NULL,
        email TEXT UNIQUE,
        phone TEXT,
        designation TEXT
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS project_memberships (
        membership_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        user_id TEXT REFERENCES users(user_id),
        role TEXT NOT NULL, -- EXECUTIVE_CLIENT, PROJECT_MANAGER, PLANNING_ENGINEER, DESIGN_ENGINEER, SAFETY_OFFICER, SITE_SUPERVISOR, GANG_LEADER
        department TEXT,   -- Civil, Substructure, Superstructure, HSE, Quality
        work_package_scope TEXT,
        custom_permissions TEXT, -- JSON array of extra/restricted permissions
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # Default capability mappings for roles
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS role_permissions (
        role TEXT NOT NULL,
        permission TEXT NOT NULL,
        PRIMARY KEY (role, permission)
    );
    """)

    # 3. Planning & Schedule (WBS, Activities, Baseline & Git Commits)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS wbs_nodes (
        node_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        parent_id TEXT REFERENCES wbs_nodes(node_id),
        wbs_code TEXT NOT NULL,
        level INTEGER CHECK (level BETWEEN 1 AND 6),
        title TEXT NOT NULL,
        spatial_tag TEXT,
        weightage_percent REAL DEFAULT 1.0
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS activities (
        activity_id TEXT PRIMARY KEY,
        wbs_node_id TEXT REFERENCES wbs_nodes(node_id),
        code TEXT NOT NULL,
        title TEXT NOT NULL,
        planned_start TEXT NOT NULL,
        planned_finish TEXT NOT NULL,
        planned_duration_days REAL NOT NULL,
        is_critical_path INTEGER DEFAULT 0,
        measurement_method TEXT NOT NULL CHECK(measurement_method IN ('PERCENTAGE', 'QUANTITY', 'MILESTONE')),
        planned_quantity REAL DEFAULT 100.0,
        quantity_unit TEXT DEFAULT '%',
        actual_quantity_completed REAL DEFAULT 0.0,
        actual_progress_percentage REAL DEFAULT 0.0,
        actual_start TEXT,
        actual_finish TEXT,
        status TEXT DEFAULT 'NOT_STARTED', -- NOT_STARTED, IN_PROGRESS, COMPLETED, DELAYED
        dependencies TEXT DEFAULT '[]'     -- JSON list of predecessor IDs
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS baselines (
        baseline_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        version_name TEXT NOT NULL,
        created_by TEXT REFERENCES users(user_id),
        is_frozen INTEGER DEFAULT 0,
        frozen_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS schedule_commits (
        commit_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        baseline_id TEXT REFERENCES baselines(baseline_id),
        author_id TEXT REFERENCES users(user_id),
        author_name TEXT NOT NULL,
        commit_message TEXT NOT NULL,
        reason TEXT NOT NULL,
        variation_order_ref TEXT,
        committed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS schedule_commit_diffs (
        diff_id TEXT PRIMARY KEY,
        commit_id TEXT REFERENCES schedule_commits(commit_id),
        activity_id TEXT REFERENCES activities(activity_id),
        activity_title TEXT,
        field_name TEXT NOT NULL,
        old_value TEXT,
        new_value TEXT
    );
    """)

    # 4. Field Execution & AI Extraction Logs
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS field_execution_logs (
        log_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        activity_id TEXT REFERENCES activities(activity_id),
        logged_by TEXT REFERENCES users(user_id),
        raw_input_text TEXT NOT NULL,
        audio_url TEXT,
        extracted_entities TEXT, -- JSON: location, activity, status, time, hindrance, quantity
        matched_wbs_node_id TEXT,
        confidence_score REAL,
        verification_status TEXT DEFAULT 'PENDING_PLANNER', -- SUGGESTED, PENDING_PLANNER, APPROVED, REJECTED
        verified_by TEXT REFERENCES users(user_id),
        verified_at TIMESTAMP,
        progress_reported_percent REAL,
        quantity_reported REAL,
        spatial_reference TEXT,
        photo_evidence_url TEXT,
        hindrance_note TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 5. Materials & Transactions
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS project_materials (
        material_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        code TEXT NOT NULL,
        name TEXT NOT NULL,
        unit_of_measure TEXT NOT NULL,
        planned_quantity REAL NOT NULL,
        minimum_threshold REAL NOT NULL,
        reorder_quantity REAL NOT NULL,
        unit_rate REAL NOT NULL
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS material_transactions (
        transaction_id TEXT PRIMARY KEY,
        material_id TEXT REFERENCES project_materials(material_id),
        project_id TEXT REFERENCES projects(project_id),
        activity_id TEXT REFERENCES activities(activity_id),
        transaction_type TEXT NOT NULL CHECK(transaction_type IN ('OPENING_STOCK', 'RECEIPT', 'CONSUMPTION', 'ADJUSTMENT', 'REJECTION', 'RESTOCK')),
        quantity REAL NOT NULL,
        recorded_by TEXT REFERENCES users(user_id),
        transaction_date TEXT NOT NULL,
        reason_or_reference TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS purchase_requests (
        request_id TEXT PRIMARY KEY,
        material_id TEXT REFERENCES project_materials(material_id),
        project_id TEXT REFERENCES projects(project_id),
        requested_quantity REAL NOT NULL,
        estimated_cost REAL NOT NULL,
        trigger_reason TEXT NOT NULL,
        status TEXT DEFAULT 'PENDING_PM_APPROVAL', -- PENDING_PM_APPROVAL, APPROVED_BY_PM, REJECTED_BY_PM, SUPPLIER_NOTIFIED, DELIVERED
        approved_by TEXT REFERENCES users(user_id),
        approval_date TIMESTAMP,
        pm_notes TEXT,
        supplier_notification_sent INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 6. Labour Gang Muster & Wage Calculations
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS labour_wage_rates (
        rate_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        skill_category TEXT NOT NULL CHECK(skill_category IN ('UNSKILLED', 'SEMI_SKILLED', 'SKILLED')),
        daily_wage_rate REAL NOT NULL,
        effective_date TEXT NOT NULL,
        UNIQUE (project_id, skill_category)
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS gang_musters (
        muster_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        gang_leader_id TEXT REFERENCES users(user_id),
        gang_name TEXT NOT NULL,
        wbs_node_id TEXT REFERENCES wbs_nodes(node_id),
        muster_date TEXT NOT NULL,
        unskilled_count INTEGER NOT NULL DEFAULT 0,
        semi_skilled_count INTEGER NOT NULL DEFAULT 0,
        skilled_count INTEGER NOT NULL DEFAULT 0,
        unskilled_rate REAL NOT NULL,
        semi_skilled_rate REAL NOT NULL,
        skilled_rate REAL NOT NULL,
        total_wage_amount REAL NOT NULL,
        status TEXT DEFAULT 'PENDING_VERIFICATION', -- PENDING_VERIFICATION, VERIFIED_BY_SUPERVISOR, APPROVED_FOR_PAYMENT, REJECTED
        verified_by TEXT REFERENCES users(user_id),
        approved_by TEXT REFERENCES users(user_id),
        approval_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 7. Safety Alerts & Statutory Hindrance Register
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS safety_alerts (
        alert_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        safety_officer_id TEXT REFERENCES users(user_id),
        wbs_node_id TEXT REFERENCES wbs_nodes(node_id),
        location_tag TEXT,
        photo_evidence_url TEXT,
        description TEXT NOT NULL,
        severity TEXT NOT NULL CHECK(severity IN ('LOW', 'MEDIUM', 'CRITICAL_STOP_WORK')),
        status TEXT DEFAULT 'SENT_TO_SUPERVISOR', -- SENT_TO_SUPERVISOR, RESOLVED_LOCALLY, ESCALATED_TO_PLANNER
        supervisor_response TEXT,
        supervisor_id TEXT REFERENCES users(user_id),
        resolved_or_escalated_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS hindrance_records (
        hindrance_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        activity_id TEXT REFERENCES activities(activity_id),
        source_safety_alert_id TEXT REFERENCES safety_alerts(alert_id),
        start_datetime TEXT NOT NULL,
        end_datetime TEXT,
        reason TEXT NOT NULL, -- Safety stop, Rain, Equipment breakdown, Material shortage, Site obstruction
        description TEXT NOT NULL,
        reported_by TEXT REFERENCES users(user_id),
        affected_location TEXT NOT NULL,
        estimated_delay_days REAL DEFAULT 0.0,
        evidence_url TEXT,
        status TEXT DEFAULT 'OPEN', -- OPEN, MITIGATED, RESOLVED
        schedule_impact_summary TEXT,
        mitigation_action TEXT,
        responsibility_classification TEXT DEFAULT 'UNASSIGNED', -- UNASSIGNED, CONTRACTOR, CLIENT, FORCE_MAJEURE
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    conn.commit()
    conn.close()
