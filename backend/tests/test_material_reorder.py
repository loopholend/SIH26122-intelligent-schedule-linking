import pytest
from backend.app.database import init_db, get_db_connection
from backend.app.seed_data import seed_project_data
from backend.app.services.material_service import (
    list_project_materials, record_material_transaction,
    get_material_stock, approve_purchase_request, record_material_restock, list_purchase_requests
)


def test_material_ledger_and_reorder_workflow():
    project_id = "proj-nh48-bridge"
    materials = list_project_materials(project_id)
    cement = next(m for m in materials if m["code"] == "MAT-CEM-OPC53")

    # Initial opening stock was seeded at 62 MT, min threshold is 50 MT
    assert cement["current_stock"] == 62.0
    assert cement["minimum_threshold"] == 50.0

    # 1. Site Supervisor records 15 MT consumption
    tx_res = record_material_transaction(
        material_id=cement["material_id"],
        project_id=project_id,
        transaction_type="CONSUMPTION",
        quantity=15.0,
        recorded_by="SS-001",
        reason_or_reference="Pier 14 Shuttering prep"
    )

    # Derived stock: 62 - 15 = 47 MT
    assert tx_res["new_stock"] == 47.0
    # Because 47 MT <= 50 MT, automated Purchase Request was triggered
    assert tx_res["purchase_request_triggered"] is not None
    pr_id = tx_res["purchase_request_triggered"]["request_id"]
    assert tx_res["purchase_request_triggered"]["requested_quantity"] == 100.0 # Reorder quantity

    # 2. Project Manager approves the Purchase Request
    approval_res = approve_purchase_request(
        request_id=pr_id,
        approved_by="PM-001",
        approved=True,
        pm_notes="Approved under civil envelope"
    )
    assert approval_res["status"] == "APPROVED_BY_PM"
    assert approval_res["supplier_notification_dispatched"] is True

    # 3. Delivery arrives: Site Supervisor records Restock
    restock_res = record_material_restock(
        material_id=cement["material_id"],
        project_id=project_id,
        quantity=100.0,
        challan_no="CH-ULTRATECH-9921",
        supplier_name="UltraTech Cement Bulk Depot",
        supervisor_id="SS-001"
    )

    # New stock: 47 + 100 = 147 MT
    assert restock_res["new_stock"] == 147.0

    # Purchase request status changed to DELIVERED
    prs = list_purchase_requests(project_id)
    pr_obj = next(p for p in prs if p["request_id"] == pr_id)
    assert pr_obj["status"] == "DELIVERED"
