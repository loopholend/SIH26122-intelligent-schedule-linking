import pytest
from backend.app.database import get_db_connection, init_db
from backend.app.seed_data import seed_project_data

@pytest.fixture(autouse=True)
def reset_db_state():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("PRAGMA foreign_keys = OFF;")
    tables = [
        "hindrance_records", "safety_alerts", "gang_musters",
        "purchase_requests", "material_transactions", "field_execution_logs",
        "schedule_commit_diffs", "schedule_commits", "baselines",
        "activities", "wbs_nodes", "project_memberships", "projects", "project_materials"
    ]
    for t in tables:
        cur.execute(f"DELETE FROM {t}")
    cur.execute("PRAGMA foreign_keys = ON;")
    conn.commit()
    conn.close()

    init_db()
    seed_project_data()
    yield
