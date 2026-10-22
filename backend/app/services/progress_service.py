import uuid
import json
from datetime import datetime
from ..database import get_db_connection
from .schedule_service import get_all_activities
from .ai_extractor_service import extract_entities_from_text, rank_wbs_candidates

def submit_field_execution_log(project_id: str, raw_input_text: str, logged_by: str, audio_url: str = None, photo_evidence_url: str = None, spatial_reference: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()

    # 1. AI Extraction
    extracted = extract_entities_from_text(raw_input_text)

    # 2. Candidate Matching against WBS
    activities = get_all_activities(project_id)
    candidates = rank_wbs_candidates(extracted, activities)

    top_candidate = candidates[0] if candidates else None
    confidence = top_candidate['confidence_score'] if top_candidate else 0.0
    matched_act_id = top_candidate['activity_id'] if top_candidate else None

    # Routing rule:
    # >= 0.85 -> SUGGESTED (ready for 1-click confirmation)
    # 0.50 - 0.84 -> PENDING_PLANNER (needs review)
    # < 0.50 -> LOW_CONFIDENCE
    if confidence >= 0.85:
        routing_status = "SUGGESTED"
    elif confidence >= 0.50:
        routing_status = "PENDING_PLANNER"
    else:
        routing_status = "LOW_CONFIDENCE"

    log_id = str(uuid.uuid4())[:8]
    cur.execute("""
    INSERT INTO field_execution_logs (
        log_id, project_id, activity_id, logged_by, raw_input_text, audio_url,
        extracted_entities, matched_wbs_node_id, confidence_score, verification_status,
        spatial_reference, photo_evidence_url, hindrance_note, quantity_reported
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        log_id, project_id, matched_act_id, logged_by, raw_input_text, audio_url,
        json.dumps(extracted), top_candidate.get('wbs_node_id') if top_candidate else None,
        confidence, routing_status, spatial_reference or extracted.get('location'),
        photo_evidence_url, extracted.get('hindrance'), extracted.get('quantity')
    ))

    conn.commit()
    conn.close()

    return {
        "log_id": log_id,
        "extracted_entities": extracted,
        "matched_activity": top_candidate,
        "confidence_score": confidence,
        "routing_status": routing_status,
        "all_candidates": candidates[:4]
    }

def verify_field_execution_log(log_id: str, verified_by: str, approved: bool, override_activity_id: str = None, progress_reported_percent: float = None, quantity_reported: float = None, planner_notes: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()

    log = cur.execute("SELECT * FROM field_execution_logs WHERE log_id = ?", (log_id,)).fetchone()
    if not log:
        conn.close()
        return {"error": "Field log not found"}

    now = datetime.now().isoformat()
    target_act_id = override_activity_id or log['activity_id']

    if not approved:
        cur.execute("""
        UPDATE field_execution_logs
        SET verification_status = 'REJECTED', verified_by = ?, verified_at = ?
        WHERE log_id = ?
        """, (verified_by, now, log_id))
        conn.commit()
        conn.close()
        return {"log_id": log_id, "verification_status": "REJECTED"}

    if not target_act_id:
        conn.close()
        return {"error": "Cannot approve field log without linked activity"}

    # Fetch activity to update based on measurement method
    act = cur.execute("SELECT * FROM activities WHERE activity_id = ?", (target_act_id,)).fetchone()
    if not act:
        conn.close()
        return {"error": "Target activity not found"}

    measurement_method = act['measurement_method']
    current_qty = act['actual_quantity_completed'] or 0.0
    planned_qty = act['planned_quantity'] or 100.0
    current_prog = act['actual_progress_percentage'] or 0.0

    new_qty = current_qty
    new_prog = current_prog
    extracted = json.loads(log['extracted_entities'] or '{}')

    if measurement_method == 'QUANTITY':
        qty_add = quantity_reported if quantity_reported is not None else (extracted.get('quantity') or 0.0)
        new_qty = round(current_qty + qty_add, 2)
        new_prog = min(100.0, round((new_qty / planned_qty) * 100.0, 2)) if planned_qty > 0 else 100.0
    elif measurement_method == 'PERCENTAGE':
        if progress_reported_percent is not None:
            new_prog = float(progress_reported_percent)
        elif extracted.get('status') == 'COMPLETED':
            new_prog = 100.0
        elif extracted.get('quantity') and extracted.get('unit') == '%':
            new_prog = float(extracted['quantity'])
        else:
            new_prog = min(100.0, current_prog + 50.0)
    elif measurement_method == 'MILESTONE':
        new_prog = 100.0 if (extracted.get('status') == 'COMPLETED') else 50.0

    new_status = 'COMPLETED' if new_prog >= 100.0 else ('IN_PROGRESS' if new_prog > 0 else 'NOT_STARTED')
    finish_date = now.split('T')[0] if new_status == 'COMPLETED' else None
    start_date = act['actual_start'] or (now.split('T')[0] if new_prog > 0 else None)

    # Update activity
    cur.execute("""
    UPDATE activities
    SET actual_progress_percentage = ?,
        actual_quantity_completed = ?,
        status = ?,
        actual_start = COALESCE(actual_start, ?),
        actual_finish = ?
    WHERE activity_id = ?
    """, (new_prog, new_qty, new_status, start_date, finish_date, target_act_id))

    # Update field log
    cur.execute("""
    UPDATE field_execution_logs
    SET activity_id = ?,
        verification_status = 'APPROVED',
        verified_by = ?,
        verified_at = ?,
        progress_reported_percent = ?,
        quantity_reported = ?
    WHERE log_id = ?
    """, (target_act_id, verified_by, now, new_prog, new_qty, log_id))

    conn.commit()
    conn.close()

    return {
        "log_id": log_id,
        "activity_id": target_act_id,
        "verification_status": "APPROVED",
        "new_progress_percentage": new_prog,
        "new_quantity_completed": new_qty,
        "activity_status": new_status
    }

def get_field_logs(project_id: str, status_filter: str = None):
    conn = get_db_connection()
    cur = conn.cursor()
    query = """
    SELECT l.*, a.title as activity_title, a.code as activity_code, a.measurement_method, u.name as logged_by_name
    FROM field_execution_logs l
    LEFT JOIN activities a ON l.activity_id = a.activity_id
    LEFT JOIN users u ON l.logged_by = u.user_id
    WHERE l.project_id = ?
    """
    params = [project_id]
    if status_filter:
        query += " AND l.verification_status = ?"
        params.append(status_filter)

    query += " ORDER BY l.created_at DESC"
    rows = cur.execute(query, params).fetchall()
    conn.close()

    result = []
    for r in rows:
        d = dict(r)
        d['extracted_entities'] = json.loads(d['extracted_entities'] or '{}')
        result.append(d)
    return result

def get_project_progress_summary(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    total_acts = cur.execute("""
    SELECT COUNT(*) as cnt,
           AVG(a.actual_progress_percentage) as overall_pct,
           SUM(CASE WHEN a.status = 'COMPLETED' THEN 1 ELSE 0 END) as completed_cnt,
           SUM(CASE WHEN a.status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as in_progress_cnt
    FROM activities a
    JOIN wbs_nodes w ON a.wbs_node_id = w.node_id
    WHERE w.project_id = ?
    """, (project_id,)).fetchone()

    # Rollups by L2 WBS (e.g. Foundation, Substructure, Superstructure)
    l2_nodes = cur.execute("""
    SELECT w.node_id, w.title, w.wbs_code
    FROM wbs_nodes w
    WHERE w.project_id = ? AND w.level = 2
    ORDER BY w.wbs_code ASC
    """, (project_id,)).fetchall()

    breakdowns = []
    for l2 in l2_nodes:
        # Find all activities under this L2 node (including recursive descendants)
        stats = cur.execute("""
        WITH RECURSIVE subnodes AS (
            SELECT node_id FROM wbs_nodes WHERE node_id = ?
            UNION ALL
            SELECT w.node_id FROM wbs_nodes w JOIN subnodes s ON w.parent_id = s.node_id
        )
        SELECT AVG(a.actual_progress_percentage) as avg_prog, COUNT(a.activity_id) as act_count
        FROM activities a
        WHERE a.wbs_node_id IN (SELECT node_id FROM subnodes)
        """, (l2['node_id'],)).fetchone()

        avg_p = stats['avg_prog'] if stats and stats['avg_prog'] is not None else 0.0
        breakdowns.append({
            "section_title": l2['title'],
            "wbs_code": l2['wbs_code'],
            "progress_percent": round(avg_p, 2),
            "activity_count": stats['act_count'] if stats else 0
        })

    conn.close()
    return {
        "overall_progress_percent": round(total_acts['overall_pct'] or 0.0, 2),
        "total_activities": total_acts['cnt'] or 0,
        "completed_activities": total_acts['completed_cnt'] or 0,
        "in_progress_activities": total_acts['in_progress_cnt'] or 0,
        "section_breakdown": breakdowns
    }
