import os
import re
import sqlite3
from pathlib import Path
from typing import Any, List, Optional

try:
    import psycopg
    from psycopg.rows import dict_row
    HAS_PSYCOPG = True
except ImportError:
    HAS_PSYCOPG = False

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL and os.getenv("POSTGRES_HOST"):
    user = os.getenv("POSTGRES_USER", "postgres")
    password = os.getenv("POSTGRES_PASSWORD", "")
    host = os.getenv("POSTGRES_HOST", "db")
    port = os.getenv("POSTGRES_PORT", "5432")
    dbname = os.getenv("POSTGRES_DB", "construction_layer_db")
    DATABASE_URL = f"postgresql://{user}:{password}@{host}:{port}/{dbname}"

DB_FILE = Path(__file__).resolve().parent.parent / "construction_layer.db"


def is_postgres() -> bool:
    return bool(DATABASE_URL and (DATABASE_URL.startswith("postgresql://") or DATABASE_URL.startswith("postgres://")))


def pg_translate_query(sql: str) -> Optional[str]:
    s = sql.strip()
    if s.upper().startswith("PRAGMA"):
        return None

    # Handle INSERT OR IGNORE INTO
    if re.search(r"INSERT\s+OR\s+IGNORE\s+INTO", s, re.IGNORECASE):
        s = re.sub(r"INSERT\s+OR\s+IGNORE\s+INTO", "INSERT INTO", s, flags=re.IGNORECASE)
        if not re.search(r"ON\s+CONFLICT", s, re.IGNORECASE):
            s = s.rstrip(";\n ") + " ON CONFLICT DO NOTHING;"

    # Replace parameter marker ? with %s outside single/double quoted literals
    parts = []
    in_quote = None
    for char in s:
        if char in ("'", '"'):
            if in_quote == char:
                in_quote = None
            elif in_quote is None:
                in_quote = char
            parts.append(char)
        elif char == '?' and in_quote is None:
            parts.append('%s')
        else:
            parts.append(char)
    return ''.join(parts)


class PostgresCursor:
    def __init__(self, raw_cursor):
        self._cursor = raw_cursor

    def execute(self, query: str, params: Any = None):
        translated = pg_translate_query(query)
        if translated is None:
            return self
        if params is not None:
            if isinstance(params, (list, tuple)):
                self._cursor.execute(translated, params)
            else:
                self._cursor.execute(translated, (params,))
        else:
            self._cursor.execute(translated)
        return self

    def executemany(self, query: str, params_seq):
        translated = pg_translate_query(query)
        if translated is None:
            return self
        self._cursor.executemany(translated, params_seq)
        return self

    def fetchone(self):
        return self._cursor.fetchone()

    def fetchall(self):
        return self._cursor.fetchall()

    def fetchmany(self, size=None):
        return self._cursor.fetchmany(size) if size else self._cursor.fetchmany()

    @property
    def rowcount(self):
        return self._cursor.rowcount

    @property
    def description(self):
        return self._cursor.description

    def close(self):
        self._cursor.close()

    def __iter__(self):
        return iter(self._cursor)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()


class PostgresConnection:
    def __init__(self, raw_conn):
        self._conn = raw_conn

    def cursor(self):
        return PostgresCursor(self._conn.cursor())

    def execute(self, query: str, params: Any = None):
        cur = self.cursor()
        return cur.execute(query, params)

    def commit(self):
        self._conn.commit()

    def rollback(self):
        self._conn.rollback()

    def close(self):
        self._conn.close()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        if exc_type is not None:
            self.rollback()
        else:
            self.commit()
        self.close()


def get_db_connection():
    if is_postgres():
        if not HAS_PSYCOPG:
            raise RuntimeError(
                "psycopg package is required to connect to PostgreSQL. "
                "Install via: pip install psycopg[binary]"
            )
        raw_conn = psycopg.connect(DATABASE_URL, row_factory=dict_row)
        return PostgresConnection(raw_conn)
    else:
        conn = sqlite3.connect(DB_FILE, timeout=30.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("PRAGMA foreign_keys = ON;")
        return conn


def reset_database_tables():
    """
    Safely resets all transactional and master tables across PostgreSQL or SQLite.
    """
    init_db()
    conn = get_db_connection()
    tables = [
        "site_rfis", "construction_drawings",
        "auth_sessions", "notifications", "custom_labor_categories", "department_budgets",
        "hindrance_records", "safety_alerts", "gang_musters",
        "purchase_requests", "material_transactions", "field_execution_logs",
        "schedule_commit_diffs", "schedule_commits", "baselines",
        "activities", "wbs_nodes", "project_memberships", "projects", "project_materials",
        "users", "organizations", "role_permissions", "labour_wage_rates"
    ]
    cur = conn.cursor()
    if is_postgres():
        cur.execute(f"TRUNCATE TABLE {', '.join(tables)} CASCADE;")
        conn.commit()
    else:
        existing_rows = cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        existing = {r[0] for r in existing_rows}
        cur.execute("PRAGMA foreign_keys = OFF;")
        for t in tables:
            if t in existing:
                cur.execute(f"DELETE FROM {t};")
        cur.execute("PRAGMA foreign_keys = ON;")
        conn.commit()
    conn.close()


def add_column_if_not_exists(cursor, table: str, column: str, col_def: str):
    try:
        if is_postgres():
            cursor.execute(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {column} {col_def};")
        else:
            cols = [r[1] for r in cursor.execute(f"PRAGMA table_info({table})").fetchall()]
            if column not in cols:
                cursor.execute(f"ALTER TABLE {table} ADD COLUMN {column} {col_def};")
    except Exception:
        pass


def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Projects & Organizations
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS organizations (
        org_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        org_type TEXT NOT NULL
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
        role TEXT NOT NULL,
        department TEXT,
        work_package_scope TEXT,
        custom_permissions TEXT,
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
        status TEXT DEFAULT 'NOT_STARTED',
        dependencies TEXT DEFAULT '[]'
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
        extracted_entities TEXT,
        matched_wbs_node_id TEXT,
        confidence_score REAL,
        verification_status TEXT DEFAULT 'PENDING_PLANNER',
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
        status TEXT DEFAULT 'PENDING_PM_APPROVAL',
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
        status TEXT DEFAULT 'PENDING_VERIFICATION',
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
        status TEXT DEFAULT 'SENT_TO_SUPERVISOR',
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
        reason TEXT NOT NULL,
        description TEXT NOT NULL,
        reported_by TEXT REFERENCES users(user_id),
        affected_location TEXT NOT NULL,
        estimated_delay_days REAL DEFAULT 0.0,
        evidence_url TEXT,
        status TEXT DEFAULT 'OPEN',
        schedule_impact_summary TEXT,
        mitigation_action TEXT,
        responsibility_classification TEXT DEFAULT 'UNASSIGNED',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 8. Department Budgets & Allocation Envelopes
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS department_budgets (
        budget_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        department TEXT NOT NULL,
        allocated_amount REAL DEFAULT 0.0,
        spent_amount REAL DEFAULT 0.0,
        remaining_amount REAL DEFAULT 0.0,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (project_id, department)
    );
    """)

    # 9. Custom Labour Categories
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS custom_labor_categories (
        category_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        gang_leader_id TEXT REFERENCES users(user_id),
        trade_name TEXT NOT NULL,
        daily_wage_rate REAL NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (project_id, gang_leader_id, trade_name)
    );
    """)

    # 10. System Notifications & Priority Alerts
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS notifications (
        notification_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        recipient_user_id TEXT REFERENCES users(user_id),
        recipient_role TEXT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        notification_type TEXT NOT NULL,
        severity TEXT DEFAULT 'INFO',
        is_read INTEGER DEFAULT 0,
        metadata TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 11. Cryptographic Server-Side Session Tracking
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS auth_sessions (
        session_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        role TEXT NOT NULL,
        project_id TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 12. Construction Drawings & Photo Inspection Compliance
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS construction_drawings (
        drawing_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        code TEXT NOT NULL,
        title TEXT NOT NULL,
        revision TEXT DEFAULT 'Rev 1',
        discipline TEXT DEFAULT 'Structural',
        spatial_tag TEXT DEFAULT 'Site-Wide',
        status TEXT DEFAULT 'ISSUED_FOR_CONSTRUCTION',
        inspection_status TEXT DEFAULT 'PENDING_REVIEW',
        inspection_notes TEXT,
        uploaded_by TEXT REFERENCES users(user_id),
        issue_date TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 13. Site RFIs (Requests For Information)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS site_rfis (
        rfi_id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(project_id),
        subject TEXT NOT NULL,
        raised_by_name TEXT,
        raised_by_user_id TEXT REFERENCES users(user_id),
        raised_date TEXT,
        status TEXT DEFAULT 'OPEN',
        response_text TEXT,
        responded_by TEXT REFERENCES users(user_id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # Safe column migrations for existing databases
    add_column_if_not_exists(cursor, "activities", "department", "TEXT DEFAULT 'Civil'")
    add_column_if_not_exists(cursor, "activities", "weight_percentage", "REAL DEFAULT 1.0")
    add_column_if_not_exists(cursor, "purchase_requests", "planning_engineer_id", "TEXT")
    add_column_if_not_exists(cursor, "purchase_requests", "pe_adjusted_quantity", "REAL")
    add_column_if_not_exists(cursor, "purchase_requests", "pe_notes", "TEXT")
    add_column_if_not_exists(cursor, "gang_musters", "custom_breakdown", "TEXT")

    conn.commit()
    conn.close()
