import uuid
import json
import csv
import io
from datetime import datetime
from ..database import get_db_connection

def create_wbs_node(project_id: str, parent_id: str, wbs_code: str, level: int, title: str, spatial_tag: str = None, weightage_percent: float = 1.0) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    node_id = str(uuid.uuid4())[:8]
    cur.execute("""
    INSERT INTO wbs_nodes (node_id, project_id, parent_id, wbs_code, level, title, spatial_tag, weightage_percent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (node_id, project_id, parent_id, wbs_code, level, title, spatial_tag, weightage_percent))
    conn.commit()
    conn.close()
    return {"node_id": node_id, "wbs_code": wbs_code, "title": title, "level": level}

def create_activity(wbs_node_id: str, code: str, title: str, planned_start: str, planned_finish: str, planned_duration_days: float, is_critical_path: bool = False, measurement_method: str = "PERCENTAGE", planned_quantity: float = 100.0, quantity_unit: str = "%", dependencies: list = None, department: str = "Civil", weight_percentage: float = 1.0) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    act_id = str(uuid.uuid4())[:8]
    dep_json = json.dumps(dependencies or [])
    cur.execute("""
    INSERT INTO activities (activity_id, wbs_node_id, code, title, planned_start, planned_finish, planned_duration_days, is_critical_path, measurement_method, planned_quantity, quantity_unit, dependencies, department, weight_percentage)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (act_id, wbs_node_id, code, title, planned_start, planned_finish, planned_duration_days, 1 if is_critical_path else 0, measurement_method, planned_quantity, quantity_unit, dep_json, department, weight_percentage))
    conn.commit()
    conn.close()
    return {"activity_id": act_id, "code": code, "title": title}

def get_wbs_tree(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    nodes = cur.execute("""
    SELECT * FROM wbs_nodes WHERE project_id = ? ORDER BY wbs_code ASC
    """, (project_id,)).fetchall()

    activities = cur.execute("""
    SELECT a.*, w.spatial_tag
    FROM activities a
    JOIN wbs_nodes w ON a.wbs_node_id = w.node_id
    WHERE w.project_id = ?
    ORDER BY a.planned_start ASC
    """, (project_id,)).fetchall()
    conn.close()

    # Index activities by wbs_node_id
    act_map = {}
    for a in activities:
        d = dict(a)
        d['dependencies'] = json.loads(d.get('dependencies') or '[]')
        d['is_critical_path'] = bool(d.get('is_critical_path'))
        w_id = d['wbs_node_id']
        if w_id not in act_map:
            act_map[w_id] = []
        act_map[w_id].append(d)

    # Build node map
    node_map = {}
    for n in nodes:
        d = dict(n)
        d['activities'] = act_map.get(d['node_id'], [])
        d['children'] = []
        node_map[d['node_id']] = d

    root_nodes = []
    for n_id, node in node_map.items():
        if node['parent_id'] and node['parent_id'] in node_map:
            node_map[node['parent_id']]['children'].append(node)
        else:
            root_nodes.append(node)

    # Compute rolled-up progress recursively
    def calc_node_progress(node):
        total_weight = 0.0
        weighted_progress = 0.0

        # Progress from direct activities
        if node['activities']:
            for act in node['activities']:
                total_weight += 1.0
                weighted_progress += act['actual_progress_percentage']

        # Progress from child nodes
        for child in node['children']:
            child_prog = calc_node_progress(child)
            w = child.get('weightage_percent', 1.0)
            total_weight += w
            weighted_progress += child_prog * w

        node_prog = (weighted_progress / total_weight) if total_weight > 0 else 0.0
        node['aggregated_progress_percent'] = round(node_prog, 2)
        return node_prog

    for r in root_nodes:
        calc_node_progress(r)

    return root_nodes

def get_all_activities(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT a.*, w.title as wbs_title, w.spatial_tag, w.wbs_code, w.level as wbs_level
    FROM activities a
    JOIN wbs_nodes w ON a.wbs_node_id = w.node_id
    WHERE w.project_id = ?
    ORDER BY a.planned_start ASC
    """, (project_id,)).fetchall()
    conn.close()
    res = []
    for r in rows:
        d = dict(r)
        d['dependencies'] = json.loads(d.get('dependencies') or '[]')
        d['is_critical_path'] = bool(d.get('is_critical_path'))
        res.append(d)
    return res

# Baseline & Git-Style Schedule Version Control
def freeze_baseline(project_id: str, version_name: str, created_by: str) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    # Check if active baseline already frozen
    existing = cur.execute("""
    SELECT * FROM baselines WHERE project_id = ? AND is_frozen = 1
    """, (project_id,)).fetchone()

    base_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    cur.execute("""
    INSERT INTO baselines (baseline_id, project_id, version_name, created_by, is_frozen, frozen_at)
    VALUES (?, ?, ?, ?, 1, ?)
    """, (base_id, project_id, version_name, created_by, now))

    # Also record the initial baseline commit
    commit_id = "c0-" + str(uuid.uuid4())[:6]
    cur.execute("""
    INSERT INTO schedule_commits (commit_id, project_id, baseline_id, author_id, author_name, commit_message, reason, variation_order_ref)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (commit_id, project_id, base_id, created_by, "Planning Engineer", f"Initial Frozen Baseline: {version_name}", "Initial project baseline freeze", "INITIAL_BASELINE"))

    conn.commit()
    conn.close()
    return {"baseline_id": base_id, "version_name": version_name, "is_frozen": True, "frozen_at": now}

def get_baselines(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT b.*, u.name as creator_name
    FROM baselines b
    LEFT JOIN users u ON b.created_by = u.user_id
    WHERE b.project_id = ?
    ORDER BY b.created_at DESC
    """, (project_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def create_schedule_commit(project_id: str, baseline_id: str, author_id: str, author_name: str, commit_message: str, reason: str, variation_order_ref: str, changes: list) -> dict:
    """
    Git-style schedule revision:
    Preserves: WHO, WHEN, WHAT CHANGED, OLD VALUE, NEW VALUE, WHY, REFERENCE
    Never silently mutates historical records.
    """
    conn = get_db_connection()
    cur = conn.cursor()
    commit_id = "rev-" + str(uuid.uuid4())[:6]
    cur.execute("""
    INSERT INTO schedule_commits (commit_id, project_id, baseline_id, author_id, author_name, commit_message, reason, variation_order_ref)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (commit_id, project_id, baseline_id, author_id, author_name, commit_message, reason, variation_order_ref))

    diffs_created = []
    for ch in changes:
        act_id = ch['activity_id']
        field = ch['field']
        new_val = str(ch['new_value'])

        act = cur.execute("SELECT * FROM activities WHERE activity_id = ?", (act_id,)).fetchone()
        if not act:
            continue
        old_val = str(act[field]) if act[field] is not None else ""

        # Update activity with revision
        cur.execute(f"UPDATE activities SET {field} = ? WHERE activity_id = ?", (new_val, act_id))

        diff_id = str(uuid.uuid4())[:8]
        cur.execute("""
        INSERT INTO schedule_commit_diffs (diff_id, commit_id, activity_id, activity_title, field_name, old_value, new_value)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (diff_id, commit_id, act_id, act['title'], field, old_val, new_val))

        diffs_created.append({
            "activity_id": act_id,
            "activity_title": act['title'],
            "field": field,
            "old_value": old_val,
            "new_value": new_val
        })

    conn.commit()
    conn.close()
    return {
        "commit_id": commit_id,
        "author": author_name,
        "message": commit_message,
        "reason": reason,
        "diff_count": len(diffs_created),
        "diffs": diffs_created
    }

def get_schedule_commits(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT c.*,
           (SELECT COUNT(*) FROM schedule_commit_diffs d WHERE d.commit_id = c.commit_id) as diff_count
    FROM schedule_commits c
    WHERE c.project_id = ?
    ORDER BY c.committed_at DESC
    """, (project_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_commit_diff(commit_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    commit = cur.execute("SELECT * FROM schedule_commits WHERE commit_id = ?", (commit_id,)).fetchone()
    diffs = cur.execute("SELECT * FROM schedule_commit_diffs WHERE commit_id = ?", (commit_id,)).fetchall()
    conn.close()
    return {
        "commit": dict(commit) if commit else None,
        "diffs": [dict(d) for d in diffs]
    }

def get_activity_blame(activity_id: str):
    """
    Git Blame view for an activity:
    Full chronological list of all commits that touched this activity.
    """
    conn = get_db_connection()
    cur = conn.cursor()
    act = cur.execute("SELECT * FROM activities WHERE activity_id = ?", (activity_id,)).fetchone()
    rows = cur.execute("""
    SELECT d.field_name, d.old_value, d.new_value,
           c.commit_id, c.author_name, c.commit_message, c.reason, c.variation_order_ref, c.committed_at
    FROM schedule_commit_diffs d
    JOIN schedule_commits c ON d.commit_id = c.commit_id
    WHERE d.activity_id = ?
    ORDER BY c.committed_at DESC
    """, (activity_id,)).fetchall()
    conn.close()
    return {
        "activity": dict(act) if act else None,
        "blame_history": [dict(r) for r in rows]
    }

def get_activity_traceability(activity_id: str):
    """
    Section 33 Central Data Relationship (Activity 360° Traceability):
    Connects: Planned WBS -> Execution Logs -> Material Depletion -> Hindrances -> Git Revisions
    Answers:
    - What was planned?
    - What actually happened?
    - Who reported it?
    - What materials were consumed?
    - Was there a stoppage / hindrance?
    - Did the schedule change? Who approved the change?
    """
    conn = get_db_connection()
    cur = conn.cursor()

    act = cur.execute("""
    SELECT a.*, w.title as wbs_title, w.wbs_code, w.spatial_tag, p.name as project_name
    FROM activities a
    JOIN wbs_nodes w ON a.wbs_node_id = w.node_id
    JOIN projects p ON w.project_id = p.project_id
    WHERE a.activity_id = ?
    """, (activity_id,)).fetchone()

    if not act:
        conn.close()
        return None

    # Field execution logs
    logs = cur.execute("""
    SELECT l.*, u.name as logged_by_name, v.name as verified_by_name
    FROM field_execution_logs l
    LEFT JOIN users u ON l.logged_by = u.user_id
    LEFT JOIN users v ON l.verified_by = v.user_id
    WHERE l.activity_id = ?
    ORDER BY l.created_at DESC
    """, (activity_id,)).fetchall()

    # Materials consumed
    mats = cur.execute("""
    SELECT t.*, m.name as material_name, m.unit_of_measure, u.name as recorded_by_name
    FROM material_transactions t
    JOIN project_materials m ON t.material_id = m.material_id
    LEFT JOIN users u ON t.recorded_by = u.user_id
    WHERE t.activity_id = ?
    ORDER BY t.created_at DESC
    """, (activity_id,)).fetchall()

    # Hindrances / Stoppages
    hins = cur.execute("""
    SELECT h.*, u.name as reported_by_name
    FROM hindrance_records h
    LEFT JOIN users u ON h.reported_by = u.user_id
    WHERE h.activity_id = ?
    ORDER BY h.created_at DESC
    """, (activity_id,)).fetchall()

    # Schedule Git revisions / Blame
    commits = cur.execute("""
    SELECT d.field_name, d.old_value, d.new_value,
           c.commit_id, c.author_name, c.commit_message, c.reason, c.variation_order_ref, c.committed_at
    FROM schedule_commit_diffs d
    JOIN schedule_commits c ON d.commit_id = c.commit_id
    WHERE d.activity_id = ?
    ORDER BY c.committed_at DESC
    """, (activity_id,)).fetchall()

    conn.close()

    act_dict = dict(act)
    act_dict['dependencies'] = json.loads(act_dict.get('dependencies') or '[]')

    return {
        "activity": act_dict,
        "planned_summary": {
            "planned_start": act_dict["planned_start"],
            "planned_finish": act_dict["planned_finish"],
            "planned_duration_days": act_dict["planned_duration_days"],
            "measurement_method": act_dict["measurement_method"],
            "planned_quantity": act_dict["planned_quantity"],
            "quantity_unit": act_dict["quantity_unit"],
            "is_critical_path": bool(act_dict["is_critical_path"])
        },
        "actual_summary": {
            "actual_progress_percentage": act_dict["actual_progress_percentage"],
            "actual_quantity_completed": act_dict["actual_quantity_completed"],
            "actual_start": act_dict["actual_start"],
            "actual_finish": act_dict["actual_finish"],
            "status": act_dict["status"]
        },
        "field_execution_logs": [dict(l) for l in logs],
        "material_consumptions": [dict(m) for m in mats],
        "hindrance_records": [dict(h) for h in hins],
        "schedule_git_revisions": [dict(c) for c in commits]
    }

# Schedule Importers (P6 XER, MS Project, CSV/Excel)
def import_schedule_from_csv(project_id: str, csv_content: str):
    """
    Imports CSV with columns:
    wbs_code, level, wbs_title, activity_code, activity_title, planned_start, planned_finish, duration_days, critical_path, measurement_method, planned_qty, unit, spatial_tag
    """
    reader = csv.DictReader(io.StringIO(csv_content))
    wbs_cache = {}
    created_activities = 0

    for row in reader:
        wbs_code = row.get('wbs_code', '1.0').strip()
        level = int(row.get('level', 1))
        wbs_title = row.get('wbs_title', 'General Works').strip()
        spatial_tag = row.get('spatial_tag', '').strip() or None

        if wbs_code not in wbs_cache:
            # find parent if any
            parent_code = '.'.join(wbs_code.split('.')[:-1]) if '.' in wbs_code else None
            parent_id = wbs_cache.get(parent_code)
            node = create_wbs_node(project_id, parent_id, wbs_code, level, wbs_title, spatial_tag)
            wbs_cache[wbs_code] = node['node_id']

        wbs_node_id = wbs_cache[wbs_code]
        act_code = row.get('activity_code', '').strip()
        act_title = row.get('activity_title', '').strip()
        if act_code and act_title:
            p_start = row.get('planned_start', '2026-10-01').strip()
            p_finish = row.get('planned_finish', '2026-10-15').strip()
            dur = float(row.get('duration_days', 10.0))
            is_crit = str(row.get('critical_path', '0')).lower() in ('1', 'true', 'yes')
            method = row.get('measurement_method', 'PERCENTAGE').strip().upper()
            if method not in ('PERCENTAGE', 'QUANTITY', 'MILESTONE'):
                method = 'PERCENTAGE'
            qty = float(row.get('planned_qty', 100.0))
            unit = row.get('unit', '%').strip()

            create_activity(wbs_node_id, act_code, act_title, p_start, p_finish, dur, is_crit, method, qty, unit)
            created_activities += 1

    return {"status": "success", "imported_nodes": len(wbs_cache), "imported_activities": created_activities}

def import_schedule_from_xer(project_id: str, xer_text: str):
    """
    Lightweight Primavera P6 .XER table parser (%T PROJWBS and %T TASK)
    Extracts WBS hierarchy and activity tasks into internal schedule model.
    """
    lines = xer_text.splitlines()
    current_table = None
    headers = []
    wbs_records = []
    task_records = []

    for line in lines:
        parts = line.strip().split('\t')
        if not parts or not parts[0]:
            continue
        if parts[0] == '%T':
            current_table = parts[1]
            headers = []
        elif parts[0] == '%F' and current_table:
            headers = parts[1:]
        elif parts[0] == '%R' and current_table:
            row_dict = dict(zip(headers, parts[1:]))
            if current_table == 'PROJWBS':
                wbs_records.append(row_dict)
            elif current_table == 'TASK':
                task_records.append(row_dict)

    # Process WBS nodes
    wbs_map = {} # wbs_id -> internal node_id
    for w in wbs_records:
        wbs_id = w.get('wbs_id', '')
        parent_wbs_id = w.get('parent_wbs_id', '')
        wbs_name = w.get('wbs_name', 'Phase')
        wbs_code = w.get('wbs_short_name', wbs_name)
        level = 1 if not parent_wbs_id else 2

        parent_node_id = wbs_map.get(parent_wbs_id)
        node = create_wbs_node(project_id, parent_node_id, wbs_code, level, wbs_name, wbs_name)
        wbs_map[wbs_id] = node['node_id']

    # Process Tasks
    created_tasks = 0
    for t in task_records:
        wbs_id = t.get('wbs_id', '')
        wbs_node_id = wbs_map.get(wbs_id)
        if not wbs_node_id and wbs_map:
            wbs_node_id = list(wbs_map.values())[0]

        task_code = t.get('task_code', f"TASK-{created_tasks+1}")
        task_name = t.get('task_name', 'P6 Activity')
        target_start = t.get('target_start_date', '2026-10-01').split(' ')[0]
        target_end = t.get('target_end_date', '2026-10-15').split(' ')[0]
        dur = float(t.get('target_drtn_hr_cnt', 80)) / 8.0 # hours to days

        if wbs_node_id:
            create_activity(wbs_node_id, task_code, task_name, target_start, target_end, dur, False, 'PERCENTAGE', 100.0, '%')
            created_tasks += 1

    return {"status": "success", "imported_wbs": len(wbs_map), "imported_tasks": created_tasks}


def list_drawings(project_id: str) -> list:
    conn = get_db_connection()
    rows = conn.cursor().execute(
        "SELECT * FROM construction_drawings WHERE project_id = ? ORDER BY created_at DESC",
        (project_id,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def create_drawing(project_id: str, code: str, title: str, revision: str, discipline: str, spatial_tag: str, uploaded_by: str) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    dwg_id = "DWG-" + str(uuid.uuid4())[:6]
    today = datetime.now().strftime("%Y-%m-%d")
    cur.execute(
        """
        INSERT INTO construction_drawings (drawing_id, project_id, code, title, revision, discipline, spatial_tag, status, inspection_status, uploaded_by, issue_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'ISSUED_FOR_CONSTRUCTION', 'PENDING_REVIEW', ?, ?)
        """,
        (dwg_id, project_id, code.strip(), title.strip(), revision, discipline, spatial_tag, uploaded_by, today),
    )
    conn.commit()
    row = cur.execute("SELECT * FROM construction_drawings WHERE drawing_id = ?", (dwg_id,)).fetchone()
    conn.close()
    return dict(row)


def inspect_drawing(drawing_id: str, inspection_status: str, inspection_notes: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE construction_drawings SET inspection_status = ?, inspection_notes = ? WHERE drawing_id = ?",
        (inspection_status, inspection_notes or "", drawing_id),
    )
    conn.commit()
    row = cur.execute("SELECT * FROM construction_drawings WHERE drawing_id = ?", (drawing_id,)).fetchone()
    conn.close()
    return dict(row) if row else None


def list_rfis(project_id: str) -> list:
    conn = get_db_connection()
    rows = conn.cursor().execute(
        "SELECT * FROM site_rfis WHERE project_id = ? ORDER BY created_at DESC",
        (project_id,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def create_rfi(project_id: str, subject: str, raised_by_name: str, raised_by_user_id: str) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    rfi_id = "RFI-" + str(uuid.uuid4())[:5].upper()
    today = datetime.now().strftime("%Y-%m-%d")
    cur.execute(
        """
        INSERT INTO site_rfis (rfi_id, project_id, subject, raised_by_name, raised_by_user_id, raised_date, status)
        VALUES (?, ?, ?, ?, ?, ?, 'OPEN')
        """,
        (rfi_id, project_id, subject.strip(), raised_by_name, raised_by_user_id, today),
    )
    conn.commit()
    row = cur.execute("SELECT * FROM site_rfis WHERE rfi_id = ?", (rfi_id,)).fetchone()
    conn.close()
    return dict(row)


def respond_rfi(rfi_id: str, response_text: str, responded_by: str) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE site_rfis SET status = 'ANSWERED', response_text = ?, responded_by = ? WHERE rfi_id = ?",
        (response_text.strip(), responded_by, rfi_id),
    )
    conn.commit()
    row = cur.execute("SELECT * FROM site_rfis WHERE rfi_id = ?", (rfi_id,)).fetchone()
    conn.close()
    return dict(row) if row else None
