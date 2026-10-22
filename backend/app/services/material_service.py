import uuid
from datetime import datetime
from ..database import get_db_connection

def create_project_material(project_id: str, code: str, name: str, unit_of_measure: str, planned_quantity: float, minimum_threshold: float, reorder_quantity: float, unit_rate: float, initial_stock: float = 0.0, recorded_by: str = "PE-001") -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    mat_id = str(uuid.uuid4())[:8]

    cur.execute("""
    INSERT INTO project_materials (material_id, project_id, code, name, unit_of_measure, planned_quantity, minimum_threshold, reorder_quantity, unit_rate)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (mat_id, project_id, code, name, unit_of_measure, planned_quantity, minimum_threshold, reorder_quantity, unit_rate))

    # Record opening stock transaction if any
    if initial_stock > 0:
        now_date = datetime.now().strftime("%Y-%m-%d")
        tx_id = str(uuid.uuid4())[:8]
        cur.execute("""
        INSERT INTO material_transactions (transaction_id, material_id, project_id, transaction_type, quantity, recorded_by, transaction_date, reason_or_reference)
        VALUES (?, ?, ?, 'OPENING_STOCK', ?, ?, ?, 'Initial Project Opening Inventory')
        """, (tx_id, mat_id, project_id, initial_stock, recorded_by, now_date))

    conn.commit()
    conn.close()
    return {"material_id": mat_id, "name": name, "code": code}

def get_material_stock(material_id: str) -> float:
    """
    Computes current stock derived strictly from the immutable transaction ledger:
    OPENING_STOCK, RECEIPT, RESTOCK (+)
    CONSUMPTION, REJECTION (-)
    ADJUSTMENT (+/-)
    """
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT transaction_type, SUM(quantity) as total_qty
    FROM material_transactions
    WHERE material_id = ?
    GROUP BY transaction_type
    """, (material_id,)).fetchall()
    conn.close()

    stock = 0.0
    for r in rows:
        t_type = r['transaction_type']
        qty = r['total_qty'] or 0.0
        if t_type in ('OPENING_STOCK', 'RECEIPT', 'RESTOCK'):
            stock += qty
        elif t_type in ('CONSUMPTION', 'REJECTION'):
            stock -= qty
        elif t_type == 'ADJUSTMENT':
            stock += qty

    return round(stock, 2)

def list_project_materials(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT * FROM project_materials WHERE project_id = ? ORDER BY code ASC
    """, (project_id,)).fetchall()
    conn.close()

    result = []
    for r in rows:
        d = dict(r)
        d['current_stock'] = get_material_stock(d['material_id'])
        d['is_below_threshold'] = d['current_stock'] <= d['minimum_threshold']
        result.append(d)
    return result

def record_material_transaction(material_id: str, project_id: str, transaction_type: str, quantity: float, activity_id: str = None, recorded_by: str = "SUPERVISOR", transaction_date: str = None, reason_or_reference: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()

    if not transaction_date:
        transaction_date = datetime.now().strftime("%Y-%m-%d")

    tx_id = str(uuid.uuid4())[:8]
    cur.execute("""
    INSERT INTO material_transactions (transaction_id, material_id, project_id, activity_id, transaction_type, quantity, recorded_by, transaction_date, reason_or_reference)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (tx_id, material_id, project_id, activity_id, transaction_type, quantity, recorded_by, transaction_date, reason_or_reference))
    conn.commit()

    # Calculate new derived stock
    new_stock = get_material_stock(material_id)

    # Check minimum threshold trigger
    mat = cur.execute("SELECT * FROM project_materials WHERE material_id = ?", (material_id,)).fetchone()
    pr_created = None

    if mat and new_stock <= mat['minimum_threshold']:
        # Check if pending PR already exists to avoid spamming
        existing_pr = cur.execute("""
        SELECT * FROM purchase_requests
        WHERE material_id = ? AND status = 'PENDING_PM_APPROVAL'
        """, (material_id,)).fetchone()

        if not existing_pr:
            pr_id = "PR-" + str(uuid.uuid4())[:6]
            req_qty = mat['reorder_quantity']
            est_cost = round(req_qty * mat['unit_rate'], 2)
            trigger_reason = f"Automated trigger: Current stock ({new_stock} {mat['unit_of_measure']}) reached or fell below threshold ({mat['minimum_threshold']} {mat['unit_of_measure']})"

            cur.execute("""
            INSERT INTO purchase_requests (request_id, material_id, project_id, requested_quantity, estimated_cost, trigger_reason, status)
            VALUES (?, ?, ?, ?, ?, ?, 'PENDING_PM_APPROVAL')
            """, (pr_id, material_id, project_id, req_qty, est_cost, trigger_reason))
            conn.commit()

            pr_created = {
                "request_id": pr_id,
                "material_name": mat['name'],
                "requested_quantity": req_qty,
                "estimated_cost": est_cost,
                "trigger_reason": trigger_reason
            }

    conn.close()
    return {
        "transaction_id": tx_id,
        "material_id": material_id,
        "transaction_type": transaction_type,
        "quantity": quantity,
        "new_stock": new_stock,
        "purchase_request_triggered": pr_created
    }

def approve_purchase_request(request_id: str, approved_by: str, approved: bool, pm_notes: str = None) -> dict:
    conn = get_db_connection()
    cur = conn.cursor()
    pr = cur.execute("SELECT pr.*, m.name as material_name, m.unit_of_measure, m.project_id FROM purchase_requests pr JOIN project_materials m ON pr.material_id = m.material_id WHERE pr.request_id = ?", (request_id,)).fetchone()
    if not pr:
        conn.close()
        return {"error": "Purchase request not found"}

    now = datetime.now().isoformat()
    if approved:
        new_status = 'APPROVED_BY_PM'
        # Simulating automated supplier notification
        cur.execute("""
        UPDATE purchase_requests
        SET status = ?, approved_by = ?, approval_date = ?, pm_notes = ?, supplier_notification_sent = 1
        WHERE request_id = ?
        """, (new_status, approved_by, now, pm_notes or "Approved within department budget envelope", request_id))
    else:
        new_status = 'REJECTED_BY_PM'
        cur.execute("""
        UPDATE purchase_requests
        SET status = ?, approved_by = ?, approval_date = ?, pm_notes = ?
        WHERE request_id = ?
        """, (new_status, approved_by, now, pm_notes or "Rejected by PM", request_id))

    conn.commit()
    conn.close()
    return {
        "request_id": request_id,
        "status": new_status,
        "supplier_notification_dispatched": approved
    }

def record_material_restock(material_id: str, project_id: str, quantity: float, challan_no: str, supplier_name: str, supervisor_id: str = "SS-001", restock_date: str = None) -> dict:
    """
    Called when supplier delivers material to site. Site supervisor records receipt/restock.
    Increments inventory ledger via RESTOCK transaction.
    """
    ref = f"Delivery Challan #{challan_no} from {supplier_name}"
    res = record_material_transaction(
        material_id=material_id,
        project_id=project_id,
        transaction_type="RESTOCK",
        quantity=quantity,
        recorded_by=supervisor_id,
        transaction_date=restock_date or datetime.now().strftime("%Y-%m-%d"),
        reason_or_reference=ref
    )

    # If there was an approved PR, update it to DELIVERED
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
    UPDATE purchase_requests
    SET status = 'DELIVERED'
    WHERE material_id = ? AND status = 'APPROVED_BY_PM'
    """, (material_id,))
    conn.commit()
    conn.close()

    return res

def list_material_transactions(project_id: str, material_id: str = None):
    conn = get_db_connection()
    cur = conn.cursor()
    query = """
    SELECT t.*, m.name as material_name, m.unit_of_measure, u.name as recorded_by_name, a.title as activity_title
    FROM material_transactions t
    JOIN project_materials m ON t.material_id = m.material_id
    LEFT JOIN users u ON t.recorded_by = u.user_id
    LEFT JOIN activities a ON t.activity_id = a.activity_id
    WHERE t.project_id = ?
    """
    params = [project_id]
    if material_id:
        query += " AND t.material_id = ?"
        params.append(material_id)

    query += " ORDER BY t.created_at DESC"
    rows = cur.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def list_purchase_requests(project_id: str):
    conn = get_db_connection()
    cur = conn.cursor()
    rows = cur.execute("""
    SELECT pr.*, m.name as material_name, m.code as material_code, m.unit_of_measure, m.unit_rate, u.name as approver_name
    FROM purchase_requests pr
    JOIN project_materials m ON pr.material_id = m.material_id
    LEFT JOIN users u ON pr.approved_by = u.user_id
    WHERE pr.project_id = ?
    ORDER BY pr.created_at DESC
    """, (project_id,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]
