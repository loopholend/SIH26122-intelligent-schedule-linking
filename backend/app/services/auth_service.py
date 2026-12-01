import uuid
import json
from ..database import get_db_connection

DEFAULT_ROLE_PERMISSIONS = {
    "PROJECT_MANAGER": [
        "VIEW_PROJECT", "VIEW_ALL_PROGRESS", "ALLOCATE_BUDGET",
        "APPROVE_MATERIAL_REQUEST", "VIEW_MATERIALS", "VIEW_LABOUR",
        "VIEW_SAFETY", "VIEW_SCHEDULE", "APPROVE_SCHEDULE_CHANGE"
    ],
    "PLANNING_ENGINEER": [
        "CREATE_BASELINE", "VIEW_WBS", "REVIEW_AI_MATCH",
        "APPROVE_FIELD_PROGRESS", "VIEW_LABOUR_REQUEST",
        "APPROVE_LABOUR_REQUEST", "CREATE_SCHEDULE_REVISION",
        "VIEW_SCHEDULE", "RECORD_HINDRANCE", "VIEW_MATERIALS"
    ],
    "SITE_SUPERVISOR": [
        "SUBMIT_FIELD_UPDATE", "START_ACTIVITY", "COMPLETE_ACTIVITY",
        "REPORT_QUANTITY", "REPORT_MATERIAL_USAGE", "REQUEST_RESTOCK",
        "RECEIVE_SAFETY_ALERT", "ESCALATE_HINDRANCE", "VIEW_ASSIGNED_WORK"
    ],
    "GANG_LEADER": [
        "SUBMIT_MUSTER", "VIEW_ASSIGNED_WORK", "SUBMIT_PAYMENT_REQUEST"
    ],
    "SAFETY_OFFICER": [
        "CREATE_SAFETY_ALERT", "INSPECT_SAFETY", "VIEW_SAFETY"
    ],
    "EXECUTIVE_CLIENT": [
        "VIEW_PROJECT", "VIEW_ALL_PROGRESS", "VIEW_SCHEDULE", "VIEW_SAFETY"
    ],
    "DESIGN_ENGINEER": [
        "VIEW_PROJECT", "VIEW_WBS", "VIEW_SCHEDULE", "VIEW_ALL_PROGRESS"
    ]
}

def seed_role_permissions():
    conn = get_db_connection()
    cur = conn.cursor()
    for role, perms in DEFAULT_ROLE_PERMISSIONS.items():
        for p in perms:
            cur.execute("""
            INSERT INTO role_permissions (role, permission)
            VALUES (?, ?)
            ON CONFLICT (role, permission) DO NOTHING
            """, (role, p))
    conn.commit()
    conn.close()

def create_project(name: str, code: str, client_name: str, start_date: str, target_finish_date: str, total_budget: float, org_id: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    proj_id = str(uuid.uuid4())[:8]
    cur.execute("""
    INSERT INTO projects (project_id, org_id, name, code, client_name, start_date, target_finish_date, total_budget)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (proj_id, org_id, name, code, client_name, start_date, target_finish_date, total_budget))
    conn.commit()
    conn.close()
    return {"project_id": proj_id, "name": name, "code": code}

def list_projects():
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("SELECT * FROM projects ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_project(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM projects WHERE project_id = ?", (project_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

def create_user(user_id: str, name: str, email: str = None, phone: str = None, designation: str = None, org_id: str = None):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
    INSERT INTO users (user_id, org_id, name, email, phone, designation)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (user_id) DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        phone = EXCLUDED.phone,
        designation = EXCLUDED.designation,
        org_id = EXCLUDED.org_id
    """, (user_id, org_id, name, email, phone, designation))
    conn.commit()
    conn.close()
    return {"user_id": user_id, "name": name}

def list_users():
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("SELECT * FROM users").fetchall()
    conn.close()
    return [dict(r) for r in rows]

def add_project_membership(project_id: str, user_id: str, role: str, department: str = None, work_package_scope: str = None, custom_permissions: list = None):
    conn = get_db_connection()
    cur = conn.cursor()
    mem_id = str(uuid.uuid4())[:8]
    custom_json = json.dumps(custom_permissions) if custom_permissions else None
    cur.execute("""
    INSERT INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope, custom_permissions)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (mem_id, project_id, user_id, role, department, work_package_scope, custom_json))
    conn.commit()
    conn.close()
    return {"membership_id": mem_id, "project_id": project_id, "user_id": user_id, "role": role}

def get_project_memberships(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT m.*, u.name as user_name, u.email, u.phone, u.designation
    FROM project_memberships m
    JOIN users u ON m.user_id = u.user_id
    WHERE m.project_id = ?
    """, (project_id,)).fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        d['custom_permissions'] = json.loads(d['custom_permissions']) if d.get('custom_permissions') else []
        result.append(d)
    return result

def check_capability(project_id: str, user_id: str, required_permission: str, department: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    memberships = cur.execute("""
    SELECT role, department, work_package_scope, custom_permissions
    FROM project_memberships
    WHERE project_id = ? AND user_id = ?
    """, (project_id, user_id)).fetchall()

    if not memberships:
        conn.close()
        return {
            "authorized": False,
            "reason": f"User '{user_id}' has no membership in project '{project_id}'"
        }

    for m in memberships:
        role = m['role']
        # check default role permissions
        perm_row = cur.execute("""
        SELECT 1 FROM role_permissions WHERE role = ? AND permission = ?
        """, (role, required_permission)).fetchone()

        has_perm = perm_row is not None

        # check custom permissions override
        if m['custom_permissions']:
            custom = json.loads(m['custom_permissions'])
            if required_permission in custom:
                has_perm = True
            elif f"-{required_permission}" in custom:
                has_perm = False

        if has_perm:
            # check department scope if relevant
            if department and m['department'] and m['department'] != department and m['department'] != 'ALL':
                continue # department scope mismatch, check other memberships
            conn.close()
            return {
                "authorized": True,
                "role": role,
                "department": m['department'],
                "permission": required_permission
            }

    conn.close()
    return {
        "authorized": False,
        "reason": f"User '{user_id}' lacks permission '{required_permission}' for this scope."
    }
