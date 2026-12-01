import pytest
from backend.app.database import get_db_connection
from backend.app.seed_data import seed_project_data
from backend.app.services.schedule_service import get_all_activities
from backend.app.services.progress_service import get_project_progress_summary, verify_field_execution_log
from backend.app.services.material_service import (
    record_material_transaction,
    list_project_materials,
    get_low_stock_materials,
    pe_review_purchase_request,
    approve_purchase_request,
    list_purchase_requests
)
from backend.app.services.labour_service import (
    submit_gang_muster,
    verify_gang_muster,
    create_custom_labor_category,
    get_custom_labor_categories,
    get_department_budgets,
    allocate_department_budget
)
from backend.app.services.notification_service import (
    create_notification,
    get_notifications,
    mark_notification_read,
    mark_all_notifications_read
)


@pytest.fixture(autouse=True)
def ensure_seed():
    seed_project_data()


def test_100_task_weighted_bridge_wbs():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)

    # Exactly 100 activities
    assert len(activities) == 100, f"Expected exactly 100 activities, got {len(activities)}"

    # Sum of weight_percentage strictly equals 100.0%
    total_weight = sum(a.get("weight_percentage") or 1.0 for a in activities)
    assert round(total_weight, 2) == 100.0, f"Expected weight sum 100.0, got {total_weight}"

    # Department breakdown
    depts = {}
    for a in activities:
        d = a.get("department") or "Civil"
        depts[d] = depts.get(d, 0) + 1

    assert depts["Civil"] == 65
    assert depts["Electrical"] == 15
    assert depts["Structural"] == 12
    assert depts["HSE"] == 8

    # Rollup verification
    summary = get_project_progress_summary(project_id)
    assert summary["total_activities"] == 100
    assert "departmental_breakdown" in summary
    assert len(summary["departmental_breakdown"]) >= 4

    civil_dept = next(d for d in summary["departmental_breakdown"] if d["department"] == "Civil")
    assert civil_dept["activity_count"] == 65
    assert civil_dept["total_weight"] == 65.0


def test_non_negative_validation_guards():
    project_id = "proj-nh48-bridge"
    materials = list_project_materials(project_id)
    assert len(materials) > 0
    mat_id = materials[0]["material_id"]

    # Negative consumption must raise ValueError
    with pytest.raises(ValueError):
        record_material_transaction(
            project_id=project_id,
            material_id=mat_id,
            transaction_type="CONSUMPTION",
            quantity=-25.0,
            recorded_by="SS-001"
        )

    # Negative restock must raise ValueError
    with pytest.raises(ValueError):
        record_material_transaction(
            project_id=project_id,
            material_id=mat_id,
            transaction_type="RECEIPT",
            quantity=-100.0,
            recorded_by="SS-001"
        )

    # Negative progress percentage must raise ValueError
    with pytest.raises(ValueError):
        verify_field_execution_log(
            log_id="log-001",
            verified_by="PE-001",
            approved=True,
            progress_reported_percent=-5.0
        )

    # Negative progress quantity must raise ValueError
    with pytest.raises(ValueError):
        verify_field_execution_log(
            log_id="log-001",
            verified_by="PE-001",
            approved=True,
            quantity_reported=-15.0
        )

    # Deducting more than available stock must raise ValueError (stock cannot go negative)
    avail = materials[0]["current_stock"]
    with pytest.raises(ValueError):
        record_material_transaction(
            project_id=project_id,
            material_id=mat_id,
            transaction_type="CONSUMPTION",
            quantity=avail + 50.0,
            recorded_by="SS-001"
        )
    after_mats = list_project_materials(project_id)
    assert next(m for m in after_mats if m["material_id"] == mat_id)["current_stock"] == avail

    # Re-running seed_project_data must be idempotent and never duplicate materials
    count_before = len(after_mats)
    seed_project_data()
    assert len(list_project_materials(project_id)) == count_before


def test_custom_labor_types_and_dynamic_muster():
    project_id = "proj-nh48-bridge"

    # Create custom trade
    cat = create_custom_labor_category(
        project_id=project_id,
        gang_leader_id="GL-001",
        trade_name="Underwater Piling Diver",
        daily_wage_rate=1800.0
    )
    assert cat["trade_name"] == "Underwater Piling Diver"
    assert cat["daily_wage_rate"] == 1800.0

    cats = get_custom_labor_categories(project_id, "GL-001")
    assert any(c["trade_name"] == "Underwater Piling Diver" for c in cats)

    # Submit muster with 5 unskilled (650), 2 semi-skilled (850), 1 skilled (1200), 2 custom (1800)
    # Expected wage = (5*650) + (2*850) + (1*1200) + (2*1800) = 3250 + 1700 + 1200 + 3600 = 9750
    # Expected workers = 5 + 2 + 1 + 2 = 10
    muster = submit_gang_muster(
        project_id=project_id,
        gang_leader_id="GL-001",
        gang_name="Marine Foundation Gang",
        muster_date="2026-11-21",
        unskilled_count=5,
        semi_skilled_count=2,
        skilled_count=1,
        custom_workers=[{
            "category_id": cat["category_id"],
            "trade_name": "Underwater Piling Diver",
            "count": 2,
            "daily_wage_rate": 1800.0
        }]
    )

    assert muster["total_workers"] == 10
    assert muster["calculated_total_wage"] == 9750.0
    assert muster["status"] == "PENDING_VERIFICATION"


def test_labor_budget_auto_deduction_and_zero_floor():
    project_id = "proj-nh48-bridge"

    # Allocate a small controlled budget to LABOUR to test exhaustion
    allocate_department_budget(project_id, "LABOUR", 5000.0)
    budgets = get_department_budgets(project_id)
    labour_b = next(b for b in budgets if b["department"] == "LABOUR")
    initial_remaining = labour_b["remaining_amount"]

    # Submit muster for 1 unskilled = 650.0
    muster = submit_gang_muster(
        project_id=project_id,
        gang_leader_id="GL-001",
        gang_name="Test Gang",
        muster_date="2026-11-21",
        unskilled_count=1,
        semi_skilled_count=0,
        skilled_count=0
    )

    # Approve payout
    v_res = verify_gang_muster(muster["muster_id"], "PE-001", approved=True)
    assert v_res["status"] == "APPROVED_FOR_PAYMENT"

    # Verify deduction from budget
    budgets_after = get_department_budgets(project_id)
    labour_after = next(b for b in budgets_after if b["department"] == "LABOUR")
    assert labour_after["remaining_amount"] == initial_remaining - 650.0

    # Exhaust remaining budget by setting it to 100.0
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
    UPDATE department_budgets SET remaining_amount = 100.0 WHERE project_id = ? AND department = 'LABOUR'
    """, (project_id,))
    conn.commit()
    conn.close()

    # Now submit another muster with wage 650.0 (exceeds remaining 100.0)
    muster2 = submit_gang_muster(
        project_id=project_id,
        gang_leader_id="GL-001",
        gang_name="Exhaustion Test Gang",
        muster_date="2026-11-21",
        unskilled_count=1,
        semi_skilled_count=0,
        skilled_count=0
    )

    # Zero-floor guard must block payment and return error
    res2 = verify_gang_muster(muster2["muster_id"], "PE-001", approved=True)
    assert "error" in res2
    assert "Labor Department budget" in res2["error"]

    # Verify high-priority notification was dispatched to PROJECT_ADMIN
    pm_notifs = get_notifications(project_id, role="PROJECT_ADMIN", unread_only=True)
    assert any("Labor Budget Exhaustion" in n["title"] or "DEPLETION" in n.get("notification_type", "") for n in pm_notifs)


def test_two_stage_material_reorder_workflow():
    project_id = "proj-nh48-bridge"
    materials = list_project_materials(project_id)
    mat = next(m for m in materials if m["code"] == "MAT-CEM-OPC53")

    # Force stock below threshold by consuming 450 bags
    record_material_transaction(
        material_id=mat["material_id"],
        project_id=project_id,
        transaction_type="CONSUMPTION",
        quantity=mat["current_stock"] - (mat["minimum_threshold"] - 20),
        recorded_by="SS-001"
    )

    # Verify PR created in Stage 1: PENDING_PE_REVIEW
    prs = list_purchase_requests(project_id)
    pending_pe = [p for p in prs if p["material_id"] == mat["material_id"] and p["status"] == "PENDING_PE_REVIEW"]
    assert len(pending_pe) > 0
    req_id = pending_pe[0]["request_id"]

    # Verify Planning Engineer received notification
    pe_notifs = get_notifications(project_id, role="SCHEDULE_CONTROLLER", unread_only=True)
    assert any("Low-Stock" in n["title"] or "Threshold" in n["title"] for n in pe_notifs)

    # Planning Engineer intercepts and adjusts quantity from 500 to 650
    pe_review = pe_review_purchase_request(
        request_id=req_id,
        planning_engineer_id="PE-001",
        adjusted_quantity=650.0,
        pe_notes="Adjusted upward due to upcoming 300m3 pier cap pour next week."
    )
    assert pe_review["status"] == "PENDING_PM_APPROVAL"
    assert pe_review["pe_adjusted_quantity"] == 650.0

    # Verify Project Manager received notification for Stage 2
    pm_notifs = get_notifications(project_id, role="PROJECT_ADMIN", unread_only=True)
    assert any("Purchase Request" in n["title"] or "Forwarded" in n["title"] for n in pm_notifs)

    # Project Manager authorizes 1-Click PO
    po_res = approve_purchase_request(
        request_id=req_id,
        approved_by="PM-001",
        approved=True,
        pm_notes="Approved with PE adjustment."
    )
    assert po_res["status"] == "APPROVED_BY_PM"
    assert po_res["supplier_notification_dispatched"] is True


def test_notifications_lifecycle():
    project_id = "proj-nh48-bridge"
    user_id = "SS-001"

    notif = create_notification(
        project_id=project_id,
        recipient_user_id=user_id,
        title="Test Alert",
        message="Non-negative validation test message.",
        notification_type="VALIDATION",
        severity="WARNING"
    )
    assert notif["notification_id"] is not None
    assert not notif["is_read"]

    # Fetch
    notifs = get_notifications(project_id, user_id=user_id, unread_only=True)
    assert any(n["notification_id"] == notif["notification_id"] for n in notifs)

    # Mark as read
    res = mark_notification_read(notif["notification_id"])
    assert res["is_read"]

    # Ensure unread list no longer contains it
    notifs_after = get_notifications(project_id, user_id=user_id, unread_only=True)
    assert not any(n["notification_id"] == notif["notification_id"] for n in notifs_after)
