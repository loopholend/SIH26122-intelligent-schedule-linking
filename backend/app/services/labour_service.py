import uuid
import json
from datetime import datetime
from typing import Optional, List, Dict, Any
from ..database import get_db_connection
from .notification_service import create_notification

def set_wage_rate(project_id: str, skill_category: str, daily_wage_rate: float, effective_date: str = None) -> dict:
    if daily_wage_rate < 0:
        raise ValueError("Wage rate cannot be negative")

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

    rates = {
        "UNSKILLED": 650.0,
        "SEMI_SKILLED": 850.0,
        "SKILLED": 1200.0
    }
    for r in rows:
        rates[r['skill_category']] = r['daily_wage_rate']
    return rates

# Custom Labor Categories CRUD
def create_custom_labor_category(project_id: str, gang_leader_id: str, trade_name: str, daily_wage_rate: float) -> dict:
    if daily_wage_rate < 0:
        raise ValueError("Wage rate cannot be negative")

    conn = get_db_connection()
    cur = conn.cursor()
    category_id = "CAT-" + str(uuid.uuid4())[:6]

    cur.execute("""
    INSERT INTO custom_labor_categories (category_id, project_id, gang_leader_id, trade_name, daily_wage_rate)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(project_id, gang_leader_id, trade_name) DO UPDATE SET
        daily_wage_rate = excluded.daily_wage_rate
    """, (category_id, project_id, gang_leader_id, trade_name.strip(), daily_wage_rate))

    conn.commit()
    conn.close()

    return {
        "category_id": category_id,
        "project_id": project_id,
        "gang_leader_id": gang_leader_id,
        "trade_name": trade_name.strip(),
        "daily_wage_rate": daily_wage_rate
    }

def get_custom_labor_categories(project_id: str, gang_leader_id: Optional[str] = None) -> List[dict]:
    conn = get_db_connection()
    cur = conn.cursor()
    if gang_leader_id:
        rows = cur.execute("""
        SELECT * FROM custom_labor_categories
        WHERE project_id = ? AND (gang_leader_id = ? OR gang_leader_id = 'GLOBAL')
        ORDER BY trade_name ASC
        """, (project_id, gang_leader_id)).fetchall()
    else:
        rows = cur.execute("""
        SELECT * FROM custom_labor_categories
        WHERE project_id = ?
        ORDER BY trade_name ASC
        """, (project_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

# Department Budgets Management
def get_department_budgets(project_id: str) -> List[dict]:
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT * FROM department_budgets WHERE project_id = ? ORDER BY department ASC
    """, (project_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def allocate_department_budget(project_id: str, department: str, amount: float) -> dict:
    if amount < 0:
        raise ValueError("Allocated amount cannot be negative")

    conn = get_db_connection()
    cur = conn.cursor()
    b_id = f"budg-{department.lower()}-{project_id}"

    existing = cur.execute("""
    SELECT * FROM department_budgets WHERE project_id = ? AND department = ?
    """, (project_id, department)).fetchone()

    if existing:
        new_allocated = existing['allocated_amount'] + amount
        new_remaining = existing['remaining_amount'] + amount
        cur.execute("""
        UPDATE department_budgets
        SET allocated_amount = ?, remaining_amount = ?, last_updated = CURRENT_TIMESTAMP
        WHERE project_id = ? AND department = ?
        """, (new_allocated, new_remaining, project_id, department))
    else:
        new_allocated = amount
        new_remaining = amount
        cur.execute("""
        INSERT INTO department_budgets (budget_id, project_id, department, allocated_amount, spent_amount, remaining_amount)
        VALUES (?, ?, ?, ?, 0.0, ?)
        """, (b_id, project_id, department, new_allocated, new_remaining))

    conn.commit()
    conn.close()
    return {
        "project_id": project_id,
        "department": department,
        "allocated_amount": new_allocated,
        "remaining_amount": new_remaining
    }

def submit_gang_muster(
    project_id: str,
    gang_leader_id: str,
    gang_name: str,
    muster_date: str,
    unskilled_count: int,
    semi_skilled_count: int,
    skilled_count: int,
    wbs_node_id: str = None,
    custom_workers: list = None
) -> dict:
    if unskilled_count < 0 or semi_skilled_count < 0 or skilled_count < 0:
        raise ValueError("Worker counts cannot be negative")

    rates = get_wage_rates(project_id)
    u_rate = rates.get("UNSKILLED", 650.0)
    ss_rate = rates.get("SEMI_SKILLED", 850.0)
    s_rate = rates.get("SKILLED", 1200.0)

    standard_wage = (unskilled_count * u_rate) + (semi_skilled_count * ss_rate) + (skilled_count * s_rate)
    custom_wage = 0.0
    custom_count = 0
    clean_custom_list = []

    if custom_workers:
        for c in custom_workers:
            c_cnt = int(c.get("count", 0))
            c_rate = float(c.get("daily_wage_rate", 0.0))
            if c_cnt < 0 or c_rate < 0:
                raise ValueError("Custom worker count and wage rate must be non-negative")
            if c_cnt > 0:
                custom_count += c_cnt
                custom_wage += (c_cnt * c_rate)
                clean_custom_list.append({
                    "trade_name": c.get("trade_name", "Specialist"),
                    "count": c_cnt,
                    "daily_wage_rate": c_rate,
                    "subtotal": round(c_cnt * c_rate, 2)
                })

    total_wage = round(standard_wage + custom_wage, 2)
    total_workers = unskilled_count + semi_skilled_count + skilled_count + custom_count

    conn = get_db_connection()
    cur = conn.cursor()
    muster_id = "MUS-" + str(uuid.uuid4())[:6]

    cur.execute("""
    INSERT INTO gang_musters (
        muster_id, project_id, gang_leader_id, gang_name, wbs_node_id, muster_date,
        unskilled_count, semi_skilled_count, skilled_count,
        unskilled_rate, semi_skilled_rate, skilled_rate, total_wage_amount, status, custom_breakdown
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_VERIFICATION', ?)
    """, (
        muster_id, project_id, gang_leader_id, gang_name, wbs_node_id, muster_date,
        unskilled_count, semi_skilled_count, skilled_count,
        u_rate, ss_rate, s_rate, total_wage, json.dumps(clean_custom_list)
    ))
    conn.commit()
    conn.close()

    return {
        "muster_id": muster_id,
        "gang_name": gang_name,
        "total_workers": total_workers,
        "calculated_total_wage": total_wage,
        "custom_breakdown": clean_custom_list,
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
    project_id = muster['project_id']
    total_wage = float(muster['total_wage_amount'])

    if approved:
        # Check Labor Department budget envelope
        labour_budget = cur.execute("""
        SELECT * FROM department_budgets WHERE project_id = ? AND department = 'LABOUR'
        """, (project_id,)).fetchone()

        if labour_budget:
            remaining = float(labour_budget['remaining_amount'])
            # Zero-Floor Guard
            if remaining < total_wage:
                conn.close()
                # Trigger high priority notification to Project Manager
                create_notification(
                    project_id=project_id,
                    recipient_role="PROJECT_ADMIN",
                    title="Labor Budget Exhaustion Alert",
                    message=f"Wage approval of ₹{total_wage:,.2f} for muster {muster_id} ({muster['gang_name']}) was blocked! Remaining Labor Budget is only ₹{remaining:,.2f}. Please allocate additional budget envelope.",
                    notification_type="BUDGET_DEPLETION",
                    severity="CRITICAL",
                    metadata={"muster_id": muster_id, "required_amount": total_wage, "remaining_budget": remaining}
                )
                return {
                    "error": f"Wage payout of ₹{total_wage:,.2f} exceeds remaining Labor Department budget (₹{remaining:,.2f}). Sign-off blocked until Project Manager allocates additional budget envelope."
                }

            # Deduct payout from budget
            new_spent = float(labour_budget['spent_amount']) + total_wage
            new_remaining = remaining - total_wage
            cur.execute("""
            UPDATE department_budgets
            SET spent_amount = ?, remaining_amount = ?, last_updated = CURRENT_TIMESTAMP
            WHERE project_id = ? AND department = 'LABOUR'
            """, (new_spent, new_remaining, project_id))

            if new_remaining <= 0:
                create_notification(
                    project_id=project_id,
                    recipient_role="PROJECT_ADMIN",
                    title="Labor Department Budget Depleted",
                    message="The Labor Department budget has reached ₹0.00! Any subsequent wage approvals will be blocked.",
                    notification_type="BUDGET_DEPLETION",
                    severity="WARNING"
                )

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
        "total_wage_amount": total_wage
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

    res = []
    for r in rows:
        d = dict(r)
        if d.get('custom_breakdown'):
            try:
                d['custom_breakdown'] = json.loads(d['custom_breakdown'])
            except Exception:
                d['custom_breakdown'] = []
        else:
            d['custom_breakdown'] = []
        res.append(d)
    return res
