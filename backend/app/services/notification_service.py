import uuid
import json
from datetime import datetime
from typing import Optional, List, Dict, Any
from ..database import get_db_connection
from .session_service import role_aliases

def create_notification(
    project_id: str,
    title: str,
    message: str,
    notification_type: str,
    severity: str = "INFO",
    recipient_user_id: Optional[str] = None,
    recipient_role: Optional[str] = None,
    metadata: Optional[Any] = None
) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    notif_id = "NOTIF-" + str(uuid.uuid4())[:8]
    meta_str = json.dumps(metadata) if isinstance(metadata, (dict, list)) else (str(metadata) if metadata else None)

    cur.execute("""
    INSERT INTO notifications (
        notification_id, project_id, recipient_user_id, recipient_role,
        title, message, notification_type, severity, is_read, metadata
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
    """, (
        notif_id, project_id, recipient_user_id, recipient_role,
        title, message, notification_type, severity, meta_str
    ))
    conn.commit()
    conn.close()

    return {
        "notification_id": notif_id,
        "project_id": project_id,
        "recipient_user_id": recipient_user_id,
        "recipient_role": recipient_role,
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "severity": severity,
        "is_read": False,
        "metadata": meta_str
    }

def get_notifications(
    project_id: str,
    user_id: Optional[str] = None,
    role: Optional[str] = None,
    unread_only: bool = False,
    limit: int = 50
) -> List[dict]:
    conn = get_db_connection()
    cur = conn.cursor()

    conditions = ["project_id = ?"]
    params = [project_id]

    aliases = sorted(role_aliases(role)) if role else []
    if user_id and aliases:
        placeholders = ", ".join(["?"] * len(aliases))
        conditions.append(
            f"(recipient_user_id = ? OR recipient_role IN ({placeholders}) OR (recipient_user_id IS NULL AND recipient_role IS NULL))"
        )
        params.append(user_id)
        params.extend(aliases)
    elif user_id:
        conditions.append("(recipient_user_id = ? OR recipient_user_id IS NULL)")
        params.append(user_id)
    elif aliases:
        placeholders = ", ".join(["?"] * len(aliases))
        conditions.append(f"(recipient_role IN ({placeholders}) OR recipient_role IS NULL)")
        params.extend(aliases)

    if unread_only:
        conditions.append("is_read = 0")

    where_clause = " AND ".join(conditions)
    query = f"""
    SELECT notification_id, project_id, recipient_user_id, recipient_role,
           title, message, notification_type, severity, is_read, metadata, created_at
    FROM notifications
    WHERE {where_clause}
    ORDER BY created_at DESC
    LIMIT ?
    """
    params.append(limit)

    rows = cur.execute(query, tuple(params)).fetchall()
    conn.close()

    result = []
    for r in rows:
        d = dict(r)
        d['is_read'] = bool(d.get('is_read'))
        result.append(d)
    return result

def mark_notification_read(notification_id: str, user_id: Optional[str] = None, role: Optional[str] = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    if user_id or role:
        row = cur.execute(
            "SELECT recipient_user_id, recipient_role FROM notifications WHERE notification_id = ?",
            (notification_id,),
        ).fetchone()
        if row:
            r_uid = row["recipient_user_id"]
            r_role = row["recipient_role"]
            allowed_roles = role_aliases(role) if role else set()
            is_owner = (
                (r_uid is None and r_role is None)
                or (user_id and r_uid == user_id)
                or (r_role and r_role in allowed_roles)
            )
            if not is_owner:
                conn.close()
                return {"notification_id": notification_id, "error": "Not authorized to modify this notification"}
    cur.execute("UPDATE notifications SET is_read = 1 WHERE notification_id = ?", (notification_id,))
    conn.commit()
    conn.close()
    return {"notification_id": notification_id, "is_read": True}

def mark_all_notifications_read(project_id: str, user_id: Optional[str] = None, role: Optional[str] = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    aliases = sorted(role_aliases(role)) if role else []
    if user_id and aliases:
        placeholders = ", ".join(["?"] * len(aliases))
        cur.execute(
            f"UPDATE notifications SET is_read = 1 WHERE project_id = ? AND (recipient_user_id = ? OR recipient_role IN ({placeholders}) OR (recipient_user_id IS NULL AND recipient_role IS NULL))",
            tuple([project_id, user_id] + aliases),
        )
    elif aliases:
        placeholders = ", ".join(["?"] * len(aliases))
        cur.execute(
            f"UPDATE notifications SET is_read = 1 WHERE project_id = ? AND (recipient_role IN ({placeholders}) OR recipient_role IS NULL)",
            tuple([project_id] + aliases),
        )
    elif user_id:
        cur.execute("UPDATE notifications SET is_read = 1 WHERE project_id = ? AND (recipient_user_id = ? OR recipient_user_id IS NULL)", (project_id, user_id))
    else:
        cur.execute("UPDATE notifications SET is_read = 1 WHERE project_id = ?", (project_id,))
    conn.commit()
    conn.close()
    return {"project_id": project_id, "marked_all_read": True}
