import uuid
import json
from datetime import datetime
from ..database import get_db_connection
from .schedule_service import get_all_activities
from .ai_extractor_service import extract_entities_from_text, rank_wbs_candidates
from .notification_service import create_notification


def submit_field_execution_log(
    project_id: str,
    raw_input_text: str,
    logged_by: str,
    audio_url: str = None,
    photo_evidence_url: str = None,
    spatial_reference: str = None,
) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()

    # 1. AI Entity Extraction
    extracted = extract_entities_from_text(raw_input_text)

    # 2. Candidate Matching against all 100 WBS tasks
    activities = get_all_activities(project_id)
    candidates = rank_wbs_candidates(extracted, activities)

    top_candidate = candidates[0] if candidates else None
    confidence = top_candidate['confidence_score'] if top_candidate else 0.0
    matched_act_id = top_candidate['activity_id'] if top_candidate else None
    matched_wbs_id = top_candidate.get('wbs_node_id') if top_candidate else None
    resolved_spatial = extracted.get('location') or (top_candidate.get('spatial_tag') if top_candidate else None) or spatial_reference

    # Check if report explicitly declares full task completion with high NLP confidence
    ext_unit = extracted.get('unit')
    ext_qty = extracted.get('quantity')
    planned_qty = float(top_candidate.get('planned_quantity') or 100.0) if top_candidate else 100.0
    is_partial_physical_qty = (
        ext_unit is not None
        and ext_unit != '%'
        and ext_qty is not None
        and float(ext_qty) < planned_qty
    )
    auto_completed = bool(
        top_candidate
        and confidence >= 0.80
        and extracted.get('status') == 'COMPLETED'
        and not is_partial_physical_qty
    )

    now = datetime.now().isoformat()
    today_date = now.split('T')[0]

    try:
        if auto_completed:
            routing_status = "AUTO_VERIFIED_NLP"
            # Immediately update matched activity to 100% COMPLETED in DB
            cur.execute(
                """
                UPDATE activities
                SET actual_progress_percentage = 100.0,
                    actual_quantity_completed = ?,
                    status = 'COMPLETED',
                    actual_start = COALESCE(actual_start, ?),
                    actual_finish = ?
                WHERE activity_id = ?
                """,
                (planned_qty, today_date, today_date, matched_act_id),
            )
            prog_pct = 100.0
            qty_saved = planned_qty
            verified_by = None
            verified_at = now
        else:
            if confidence >= 0.85:
                routing_status = "SUGGESTED"
            elif confidence >= 0.50:
                routing_status = "PENDING_PLANNER"
            else:
                routing_status = "LOW_CONFIDENCE"
            prog_pct = None
            qty_saved = ext_qty
            verified_by = None
            verified_at = None

        log_id = str(uuid.uuid4())[:8]
        cur.execute(
            """
            INSERT INTO field_execution_logs (
                log_id, project_id, activity_id, logged_by, raw_input_text, audio_url,
                extracted_entities, matched_wbs_node_id, confidence_score, verification_status,
                verified_by, verified_at, progress_reported_percent,
                spatial_reference, photo_evidence_url, hindrance_note, quantity_reported
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                log_id,
                project_id,
                matched_act_id,
                logged_by,
                raw_input_text,
                audio_url,
                json.dumps(extracted),
                matched_wbs_id,
                confidence,
                routing_status,
                verified_by,
                verified_at,
                prog_pct,
                resolved_spatial,
                photo_evidence_url,
                extracted.get('hindrance'),
                qty_saved,
            ),
        )

        conn.commit()
    finally:
        conn.close()

    summary = get_project_progress_summary(project_id)

    # Notify Planning Engineer & PM of progress impact or review item
    if auto_completed and top_candidate:
        dept = top_candidate.get('department', 'Civil')
        weight = top_candidate.get('weight_percentage', 1.0)
        msg = (
            f"Site Supervisor marked {top_candidate['code']} ({top_candidate['title']}) COMPLETE "
            f"[{dept}, +{weight}% weight]. Master Bridge Progress updated to {summary['overall_progress_percent']}%."
        )
        for target_role in ("SCHEDULE_CONTROLLER", "PROJECT_ADMIN"):
            create_notification(
                project_id=project_id,
                recipient_role=target_role,
                title=f"NLP Progress Update: {top_candidate['code']} Completed (100%)",
                message=msg,
                notification_type="PROGRESS_UPDATE",
                severity="INFO",
                metadata={
                    "log_id": log_id,
                    "activity_id": matched_act_id,
                    "code": top_candidate['code'],
                    "overall_progress_percent": summary['overall_progress_percent'],
                },
            )
    elif top_candidate:
        create_notification(
            project_id=project_id,
            recipient_role="SCHEDULE_CONTROLLER",
            title=f"Field Report Queued: {top_candidate['code']}",
            message=f"DPR '{raw_input_text[:80]}' matched {top_candidate['code']} ({int(confidence * 100)}%). Ready for review in AI Inbox.",
            notification_type="PROGRESS_REVIEW",
            severity="INFO",
            metadata={"log_id": log_id, "activity_id": matched_act_id},
        )

    return {
        "log_id": log_id,
        "extracted_entities": extracted,
        "matched_activity": top_candidate,
        "confidence_score": confidence,
        "routing_status": routing_status,
        "auto_completed": auto_completed,
        "new_activity_progress_percent": 100.0 if auto_completed else (top_candidate.get('current_progress', 0.0) if top_candidate else 0.0),
        "new_overall_progress_percent": summary["overall_progress_percent"],
        "departmental_breakdown": summary["departmental_breakdown"],
        "all_candidates": candidates[:4],
    }


def verify_field_execution_log(
    log_id: str,
    verified_by: str,
    approved: bool,
    override_activity_id: str = None,
    progress_reported_percent: float = None,
    quantity_reported: float = None,
    planner_notes: str = None,
) -> dict:
    if progress_reported_percent is not None and progress_reported_percent < 0:
        raise ValueError("Progress percentage cannot be negative")
    if quantity_reported is not None and quantity_reported < 0:
        raise ValueError("Reported quantity cannot be negative")

    conn = get_db_connection()
    cur = conn.cursor()

    log = cur.execute("SELECT * FROM field_execution_logs WHERE log_id = ?", (log_id,)).fetchone()
    if not log:
        conn.close()
        return {"error": "Field log not found"}

    now = datetime.now().isoformat()
    target_act_id = override_activity_id or log['activity_id']
    was_auto_verified = log['verification_status'] == 'AUTO_VERIFIED_NLP'

    if not approved:
        # If previously auto-completed via NLP and rejected by PE, revert activity back to 0%
        if was_auto_verified and log['activity_id']:
            cur.execute(
                """
                UPDATE activities
                SET actual_progress_percentage = 0.0,
                    actual_quantity_completed = 0.0,
                    status = 'NOT_STARTED',
                    actual_finish = NULL
                WHERE activity_id = ?
                """,
                (log['activity_id'],),
            )
        cur.execute(
            """
            UPDATE field_execution_logs
            SET verification_status = 'REJECTED', verified_by = ?, verified_at = ?
            WHERE log_id = ?
            """,
            (verified_by, now, log_id),
        )
        conn.commit()
        conn.close()
        return {"log_id": log_id, "verification_status": "REJECTED"}

    if not target_act_id:
        conn.close()
        return {"error": "Cannot approve field log without linked activity"}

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

    if was_auto_verified and override_activity_id is None and quantity_reported is None and progress_reported_percent is None:
        # Idempotent PE audit sign-off of already auto-completed task
        new_prog = float(act['actual_progress_percentage'] or 100.0)
        new_qty = float(act['actual_quantity_completed'] or planned_qty)
    elif measurement_method == 'QUANTITY':
        if quantity_reported is not None:
            qty_add = float(quantity_reported)
            new_qty = round(current_qty + qty_add, 2)
            new_prog = min(100.0, round((new_qty / planned_qty) * 100.0, 2)) if planned_qty > 0 else 100.0
        elif extracted.get('status') == 'COMPLETED' and extracted.get('unit') in (None, '%'):
            new_qty = planned_qty
            new_prog = 100.0
        else:
            qty_add = float(extracted.get('quantity') or 0.0)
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

    cur.execute(
        """
        UPDATE activities
        SET actual_progress_percentage = ?,
            actual_quantity_completed = ?,
            status = ?,
            actual_start = COALESCE(actual_start, ?),
            actual_finish = ?
        WHERE activity_id = ?
        """,
        (new_prog, new_qty, new_status, start_date, finish_date, target_act_id),
    )

    cur.execute(
        """
        UPDATE field_execution_logs
        SET activity_id = ?,
            verification_status = 'APPROVED',
            verified_by = ?,
            verified_at = ?,
            progress_reported_percent = ?,
            quantity_reported = ?
        WHERE log_id = ?
        """,
        (target_act_id, verified_by, now, new_prog, new_qty, log_id),
    )

    conn.commit()
    conn.close()

    summary = get_project_progress_summary(log['project_id'])
    return {
        "log_id": log_id,
        "activity_id": target_act_id,
        "verification_status": "APPROVED",
        "new_progress_percentage": new_prog,
        "new_quantity_completed": new_qty,
        "activity_status": new_status,
        "new_overall_progress_percent": summary["overall_progress_percent"],
    }


def get_field_logs(project_id: str, status_filter: str = None):
    conn = get_db_connection()
    cur = conn.cursor()
    query = """
    SELECT l.*, a.title as activity_title, a.code as activity_code, a.measurement_method,
           a.department as activity_department, a.weight_percentage as activity_weight,
           a.actual_progress_percentage as activity_progress, a.status as activity_status,
           u.name as logged_by_name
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

    proj_row = cur.execute(
        "SELECT project_id, name, code, start_date, target_finish_date, total_budget FROM projects WHERE project_id = ?",
        (project_id,),
    ).fetchone()

    hind_row = cur.execute(
        "SELECT COUNT(*) as cnt, COALESCE(SUM(estimated_delay_days), 0.0) as total_days FROM hindrance_records WHERE project_id = ?",
        (project_id,),
    ).fetchone()

    total_acts = cur.execute(
        """
        SELECT COUNT(*) as cnt,
               SUM(a.actual_progress_percentage * COALESCE(a.weight_percentage, 1.0)) / NULLIF(SUM(COALESCE(a.weight_percentage, 1.0)), 0) as weighted_overall_pct,
               AVG(a.actual_progress_percentage) as overall_pct,
               SUM(CASE WHEN a.status = 'COMPLETED' THEN 1 ELSE 0 END) as completed_cnt,
               SUM(CASE WHEN a.status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as in_progress_cnt
        FROM activities a
        JOIN wbs_nodes w ON a.wbs_node_id = w.node_id
        WHERE w.project_id = ?
        """,
        (project_id,),
    ).fetchone()

    # Departmental Progress Rollup (Civil 65%, Electrical 15%, Structural 12%, HSE 8%)
    dept_rows = cur.execute(
        """
        SELECT COALESCE(a.department, 'Civil') as dept_name,
               COUNT(a.activity_id) as act_count,
               SUM(COALESCE(a.weight_percentage, 1.0)) as total_weight,
               SUM(a.actual_progress_percentage * COALESCE(a.weight_percentage, 1.0)) / NULLIF(SUM(COALESCE(a.weight_percentage, 1.0)), 0) as dept_prog,
               SUM(CASE WHEN a.status = 'COMPLETED' THEN 1 ELSE 0 END) as completed_cnt,
               SUM(CASE WHEN a.status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as in_progress_cnt
        FROM activities a
        JOIN wbs_nodes w ON a.wbs_node_id = w.node_id
        WHERE w.project_id = ?
        GROUP BY COALESCE(a.department, 'Civil')
        ORDER BY total_weight DESC
        """,
        (project_id,),
    ).fetchall()

    dept_breakdown = []
    for d in dept_rows:
        dept_breakdown.append({
            "department": d['dept_name'],
            "progress_percent": round(d['dept_prog'] or 0.0, 2),
            "activity_count": d['act_count'] or 0,
            "total_weight": round(d['total_weight'] or 0.0, 2),
            "completed_count": d['completed_cnt'] or 0,
            "in_progress_count": d['in_progress_cnt'] or 0,
        })

    # Rollups by L2 WBS (weighted cleanly by activity weight_percentage)
    l2_nodes = cur.execute(
        """
        SELECT w.node_id, w.title, w.wbs_code
        FROM wbs_nodes w
        WHERE w.project_id = ? AND w.level = 2
        ORDER BY w.wbs_code ASC
        """,
        (project_id,),
    ).fetchall()

    breakdowns = []
    for l2 in l2_nodes:
        stats = cur.execute(
            """
            WITH RECURSIVE subnodes AS (
                SELECT node_id FROM wbs_nodes WHERE node_id = ?
                UNION ALL
                SELECT w.node_id FROM wbs_nodes w JOIN subnodes s ON w.parent_id = s.node_id
            )
            SELECT SUM(a.actual_progress_percentage * COALESCE(a.weight_percentage, 1.0)) / NULLIF(SUM(COALESCE(a.weight_percentage, 1.0)), 0) as weighted_prog,
                   COUNT(a.activity_id) as act_count,
                   SUM(CASE WHEN a.status = 'COMPLETED' THEN 1 ELSE 0 END) as completed_cnt,
                   SUM(COALESCE(a.weight_percentage, 1.0)) as weight_sum
            FROM activities a
            WHERE a.wbs_node_id IN (SELECT node_id FROM subnodes)
            """,
            (l2['node_id'],),
        ).fetchone()

        avg_p = stats['weighted_prog'] if stats and stats['weighted_prog'] is not None else 0.0
        breakdowns.append({
            "section_title": l2['title'],
            "wbs_code": l2['wbs_code'],
            "progress_percent": round(avg_p, 2),
            "activity_count": stats['act_count'] if stats else 0,
            "completed_count": stats['completed_cnt'] if stats else 0,
            "weight_percentage": round(stats['weight_sum'] or 0.0, 2) if stats else 0.0,
        })

    conn.close()
    overall_p = (
        total_acts['weighted_overall_pct']
        if (total_acts and total_acts['weighted_overall_pct'] is not None)
        else (total_acts['overall_pct'] if total_acts else 0.0)
    )
    return {
        "overall_progress_percent": round(overall_p or 0.0, 2),
        "total_activities": total_acts['cnt'] or 0 if total_acts else 0,
        "completed_activities": total_acts['completed_cnt'] or 0 if total_acts else 0,
        "in_progress_activities": total_acts['in_progress_cnt'] or 0 if total_acts else 0,
        "departmental_breakdown": dept_breakdown,
        "section_breakdown": breakdowns,
        "project": dict(proj_row) if proj_row else None,
        "hindrance_summary": {
            "active_count": hind_row['cnt'] if hind_row else 0,
            "total_delay_days": round(float(hind_row['total_days'] or 0.0), 1) if hind_row else 0.0,
        },
    }
