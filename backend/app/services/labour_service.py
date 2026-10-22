import uuid
from datetime import datetime
from ..database import get_db_connection

def set_wage_rate(project_id: str, skill_category: str, daily_wage_rate: float, effective_date: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    rate_id = str(uuid.uuid4())[:8]
    if not effective_date:
        effective_date = datetime.now().strftime("%Y-%m-%d")

    cur.execute("""
    INSERT INTO labour_wage_rates (rate_id, project_id, skill_category, daily_wage_rate, effective_date)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(project_id, skill_category) DO UPDATE SET
        daily_wage_rate = excluded.daily_wage_rate,
        effective_date = excluded.effective_date
    """, (rate_id, project_id, skill_category, daily_wage_rate, effective_date))

    conn.commit()
    conn.close()
    return {"skill_category": skill_category, "daily_wage_rate": daily_wage_rate}

def get_wage_rates(project_id: str) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT skill_category, daily_wage_rate FROM labour_wage_rates WHERE project_id = ?
    """, (project_id,)).fetchall()
    conn.close()

    # Defaults if not explicitly set
    rates = {
        "UNSKILLED": 650.0,
        "SEMI_SKILLED": 850.0,
        "SKILLED": 1200.0
    }
    for r in rows:
        rates[r['skill_category']] = r['daily_wage_rate']
    return rates

def submit_gang_muster(project_id: str, gang_leader_id: str, gang_name: str, muster_date: str, unskilled_count: int, semi_skilled_count: int, skilled_count: int, wbs_node_id: str = None) -> dict:
    rates = get_wage_rates(project_id)
    u_rate = rates.get("UNSKILLED", 650.0)
    ss_rate = rates.get("SEMI_SKILLED", 850.0)
    s_rate = rates.get("SKILLED", 1200.0)

    total_wage = round((unskilled_count * u_rate) + (semi_skilled_count * ss_rate) + (skilled_count * s_rate), 2)

    conn = get_db_connection()
    cur = conn.cursor()
    muster_id = "MUS-" + str(uuid.uuid4())[:6]

    cur.execute("""
    INSERT INTO gang_musters (
        muster_id, project_id, gang_leader_id, gang_name, wbs_node_id, muster_date,
        unskilled_count, semi_skilled_count, skilled_count,
        unskilled_rate, semi_skilled_rate, skilled_rate, total_wage_amount, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_VERIFICATION')
    """, (
        muster_id, project_id, gang_leader_id, gang_name, wbs_node_id, muster_date,
        unskilled_count, semi_skilled_count, skilled_count,
        u_rate, ss_rate, s_rate, total_wage
    ))
    conn.commit()
    conn.close()

    return {
        "muster_id": muster_id,
        "gang_name": gang_name,
        "total_workers": unskilled_count + semi_skilled_count + skilled_count,
        "calculated_total_wage": total_wage,
        "status": "PENDING_VERIFICATION"
    }

def verify_gang_muster(muster_id: str, verified_by: str, approved: bool) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    muster = cur.execute("SELECT * FROM gang_musters WHERE muster_id = ?", (muster_id,)).fetchone()
    if not muster:
        conn.close()
        return {"error": "Muster not found"}

    now = datetime.now().isoformat()
    if approved:
        new_status = "APPROVED_FOR_PAYMENT"
        cur.execute("""
        UPDATE gang_musters
        SET status = ?, approved_by = ?, approval_date = ?
        WHERE muster_id = ?
        """, (new_status, verified_by, now, muster_id))
    else:
        new_status = "REJECTED"
        cur.execute("""
        UPDATE gang_musters
        SET status = ?, approved_by = ?, approval_date = ?
        WHERE muster_id = ?
        """, (new_status, verified_by, now, muster_id))

    conn.commit()
    conn.close()
    return {
        "muster_id": muster_id,
        "status": new_status,
        "verified_by": verified_by,
        "total_wage_amount": muster['total_wage_amount']
    }

def list_gang_musters(project_id: str, status_filter: str = None):
    conn = get_db_connection()
    cur = conn.cursor()
    query = """
    SELECT m.*, u.name as gang_leader_name, w.title as section_title, app.name as approver_name
    FROM gang_musters m
    LEFT JOIN users u ON m.gang_leader_id = u.user_id
    LEFT JOIN wbs_nodes w ON m.wbs_node_id = w.node_id
    LEFT JOIN users app ON m.approved_by = app.user_id
    WHERE m.project_id = ?
    """
    params = [project_id]
    if status_filter:
        query += " AND m.status = ?"
        params.append(status_filter)

    query += " ORDER BY m.created_at DESC"
    rows = cur.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]
