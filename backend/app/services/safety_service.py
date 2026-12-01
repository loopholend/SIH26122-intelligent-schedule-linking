import uuid
from datetime import datetime
from ..database import get_db_connection
from .notification_service import create_notification

def create_safety_alert(project_id: str, safety_officer_id: str, description: str, severity: str, location_tag: str = None, photo_evidence_url: str = None, wbs_node_id: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    alert_id = "SAF-" + str(uuid.uuid4())[:6]

    cur.execute("""
    INSERT INTO safety_alerts (alert_id, project_id, safety_officer_id, wbs_node_id, location_tag, photo_evidence_url, description, severity, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SENT_TO_SUPERVISOR')
    """, (alert_id, project_id, safety_officer_id, wbs_node_id, location_tag, photo_evidence_url, description, severity))

    conn.commit()
    conn.close()

    # If critical stop-work alert, trigger high-priority notification to supervisor and PM
    if severity == "CRITICAL_STOP_WORK":
        create_notification(
            project_id=project_id,
            title=f"CRITICAL STOP-WORK ALERT: {location_tag or 'Site'}",
            message=description,
            notification_type="SAFETY_STOP_WORK",
            severity="CRITICAL",
            recipient_role="FIELD_REPORTER",
            metadata={"alert_id": alert_id, "location_tag": location_tag, "severity": severity}
        )
        create_notification(
            project_id=project_id,
            title=f"Safety Stop-Work Issued: {location_tag or 'Site'}",
            message=description,
            notification_type="SAFETY_STOP_WORK",
            severity="CRITICAL",
            recipient_role="PROJECT_ADMIN",
            metadata={"alert_id": alert_id, "location_tag": location_tag}
        )

    return {
        "alert_id": alert_id,
        "severity": severity,
        "status": "SENT_TO_SUPERVISOR"
    }

def respond_to_safety_alert(alert_id: str, supervisor_id: str, action: str, supervisor_notes: str) -> dict:
    """
    Supervisor can:
    1. RESOLVE_LOCALLY (replaces PPE / resolves hazard on site)
    2. ESCALATE_TO_PLANNER (triggers hindrance delay evaluation)
    """
    conn = get_db_connection()
    cur = conn.cursor()

    now = datetime.now().isoformat()
    is_resolve = action in ("RESOLVE_LOCALLY", "RESOLVED")
    new_status = "RESOLVED_LOCALLY" if is_resolve else "ESCALATED_TO_PLANNER"

    cur.execute("""
    UPDATE safety_alerts
    SET status = ?, supervisor_response = ?, supervisor_id = ?, resolved_or_escalated_at = ?
    WHERE alert_id = ?
    """, (new_status, supervisor_notes, supervisor_id, now, alert_id))

    conn.commit()

    alert = cur.execute("SELECT * FROM safety_alerts WHERE alert_id = ?", (alert_id,)).fetchone()
    conn.close()

    return {
        "alert_id": alert_id,
        "action": action,
        "status": new_status,
        "escalated": (action == "ESCALATE_TO_PLANNER")
    }

def record_hindrance(project_id: str, activity_id: str, start_datetime: str, reason: str, description: str, reported_by: str, affected_location: str, estimated_delay_days: float = 1.0, source_safety_alert_id: str = None, end_datetime: str = None, evidence_url: str = None, mitigation_action: str = None, responsibility: str = "UNASSIGNED") -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    hindrance_id = "HIN-" + str(uuid.uuid4())[:6]

    # Calculate schedule impact summary
    act = cur.execute("SELECT * FROM activities WHERE activity_id = ?", (activity_id,)).fetchone()
    act_title = act['title'] if act else 'General Work'
    is_crit = bool(act['is_critical_path']) if act else False

    impact_summary = f"{estimated_delay_days} day(s) projected slippage on {act_title}"
    if is_crit:
        impact_summary += " (CRITICAL PATH IMPACT - Master Project Milestone at risk)"

    cur.execute("""
    INSERT INTO hindrance_records (
        hindrance_id, project_id, activity_id, source_safety_alert_id, start_datetime,
        end_datetime, reason, description, reported_by, affected_location,
        estimated_delay_days, evidence_url, status, schedule_impact_summary,
        mitigation_action, responsibility_classification
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, ?)
    """, (
        hindrance_id, project_id, activity_id, source_safety_alert_id, start_datetime,
        end_datetime, reason, description, reported_by, affected_location,
        estimated_delay_days, evidence_url, impact_summary, mitigation_action, responsibility
    ))

    # Also mark activity as DELAYED
    if act and act['status'] != 'COMPLETED':
        cur.execute("UPDATE activities SET status = 'DELAYED' WHERE activity_id = ?", (activity_id,))

    conn.commit()
    conn.close()

    return {
        "hindrance_id": hindrance_id,
        "activity_title": act_title,
        "reason": reason,
        "estimated_delay_days": estimated_delay_days,
        "schedule_impact_summary": impact_summary,
        "status": "OPEN"
    }

def list_safety_alerts(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT s.*, u.name as safety_officer_name, sup.name as supervisor_name, w.title as section_title
    FROM safety_alerts s
    LEFT JOIN users u ON s.safety_officer_id = u.user_id
    LEFT JOIN users sup ON s.supervisor_id = sup.user_id
    LEFT JOIN wbs_nodes w ON s.wbs_node_id = w.node_id
    WHERE s.project_id = ?
    ORDER BY s.created_at DESC
    """, (project_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def list_hindrances(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT h.*, a.title as activity_title, a.code as activity_code, a.is_critical_path, u.name as reported_by_name
    FROM hindrance_records h
    LEFT JOIN activities a ON h.activity_id = a.activity_id
    LEFT JOIN users u ON h.reported_by = u.user_id
    WHERE h.project_id = ?
    ORDER BY h.created_at DESC
    """, (project_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]
