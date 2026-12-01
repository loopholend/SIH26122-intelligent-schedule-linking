import pytest
from backend.app.database import init_db
from backend.app.seed_data import seed_project_data
from backend.app.services.ai_extractor_service import extract_entities_from_text, rank_wbs_candidates
from backend.app.services.schedule_service import (
    get_all_activities,
    list_drawings,
    create_drawing,
    inspect_drawing,
    list_rfis,
    create_rfi,
    respond_rfi,
)
from backend.app.services.progress_service import (
    submit_field_execution_log,
    verify_field_execution_log,
    get_project_progress_summary,
    get_field_logs,
)
from backend.app.services.material_service import (
    list_project_materials,
    record_material_transaction,
    pe_review_purchase_request,
    approve_purchase_request,
)
from backend.app.services.labour_service import get_department_budgets
from backend.app.services.notification_service import get_notifications


def test_vernacular_hinglish_extraction():
    raw_text = "Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua."
    extracted = extract_entities_from_text(raw_text)

    assert extracted["location"] == "Pier 14"
    assert extracted["activity"] == "Shuttering"
    assert extracted["status"] == "COMPLETED"
    assert extracted["time"] == "16:00"
    assert extracted["hindrance"] == "Rain"
    assert extracted["next_activity"] == "Concrete"

def test_candidate_ranking_and_confidence():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)

    raw_text = "Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua."
    extracted = extract_entities_from_text(raw_text)

    candidates = rank_wbs_candidates(extracted, activities)
    assert len(candidates) >= 2

    top = candidates[0]
    # Pier 14 Shuttering should be top candidate
    assert "Pier 14" in top["spatial_tag"] or "P14" in top["spatial_tag"]
    assert "Shuttering" in top["title"]
    assert top["confidence_score"] >= 0.85 # High confidence!

    # Candidate 2 (e.g. Pier 15 Shuttering) should have significantly lower confidence
    candidate_2 = candidates[1]
    assert candidate_2["confidence_score"] < top["confidence_score"]

def test_planner_verification_and_measurement_methods():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)

    # 1. Test QUANTITY measurement method update
    # P1 Tremie Concrete Pour (Planned: 55.0 m³, method: QUANTITY)
    p1_conc = next(a for a in activities if a["code"] == "ACT-003")
    log_res = submit_field_execution_log(
        project_id=project_id,
        raw_input_text="Pile P1 tremie concrete pouring 40 m3 complete ho gaya",
        logged_by="SS-001"
    )

    verify_res = verify_field_execution_log(
        log_id=log_res["log_id"],
        verified_by="PE-001",
        approved=True,
        override_activity_id=p1_conc["activity_id"],
        quantity_reported=40.0
    )

    assert verify_res["verification_status"] == "APPROVED"
    assert verify_res["new_quantity_completed"] == 40.0
    # 40 / 55 = 72.73%
    assert verify_res["new_progress_percentage"] == 72.73
    assert verify_res["activity_status"] == "IN_PROGRESS"


def test_nlp_auto_complete_explicit_code_updates_overall_and_dept_progress():
    project_id = "proj-nh48-bridge"

    # Baseline check: 100 tasks totaling 100.0% weight across 4 departments
    baseline_summary = get_project_progress_summary(project_id)
    assert baseline_summary["total_activities"] == 100
    assert baseline_summary["overall_progress_percent"] == 0.0
    assert baseline_summary["project"]["target_finish_date"] == "2027-12-31"
    dept_weights = {d["department"]: d["total_weight"] for d in baseline_summary["departmental_breakdown"]}
    assert dept_weights == {"Civil": 65.0, "Electrical": 15.0, "Structural": 12.0, "HSE": 8.0}

    # Exact user prompt: "ACT-001: P1 Bored Piling Rig Drilling completed"
    res = submit_field_execution_log(
        project_id=project_id,
        raw_input_text="ACT-001: P1 Bored Piling Rig Drilling completed",
        logged_by="SS-001",
    )

    assert res["matched_activity"] is not None
    assert res["matched_activity"]["code"] == "ACT-001"
    assert res["confidence_score"] >= 0.80
    assert res["auto_completed"] is True
    assert res["routing_status"] == "AUTO_VERIFIED_NLP"
    assert res["new_activity_progress_percent"] == 100.0
    assert res["new_overall_progress_percent"] == 1.0

    # Verify activity state & log persisted in DB
    acts = get_all_activities(project_id)
    act001 = next(a for a in acts if a["code"] == "ACT-001")
    assert act001["status"] == "COMPLETED"
    assert act001["actual_progress_percentage"] == 100.0

    logs = get_field_logs(project_id)
    matching_log = next(l for l in logs if l["log_id"] == res["log_id"])
    assert matching_log["verification_status"] == "AUTO_VERIFIED_NLP"
    assert matching_log["spatial_reference"] == "Pier 1"

    # Verify Civil dept progress = 1 / 65 = 1.54% & Foundation L2 section = 1 / 25 = 4.0%
    summary = get_project_progress_summary(project_id)
    civil = next(d for d in summary["departmental_breakdown"] if d["department"] == "Civil")
    assert civil["completed_count"] == 1
    assert civil["progress_percent"] == 1.54
    foundation_l2 = next(s for s in summary["section_breakdown"] if s["wbs_code"] == "WBS-1.1")
    assert foundation_l2["completed_count"] == 1
    assert foundation_l2["progress_percent"] == 4.0

    # Upper authority notifications created
    pe_notes = get_notifications(project_id, role="SCHEDULE_CONTROLLER")
    pm_notes = get_notifications(project_id, role="PROJECT_ADMIN")
    assert any("ACT-001" in n["title"] for n in pe_notes)
    assert any("ACT-001" in n["title"] for n in pm_notes)


def test_nlp_non_civil_departments_rollup():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)

    samples = []
    for dept_name in ("Electrical", "Structural", "HSE"):
        task = next(a for a in activities if a["department"] == dept_name)
        samples.append((dept_name, task))

    expected_overall = 0.0
    for dept_name, task in samples:
        res = submit_field_execution_log(
            project_id=project_id,
            raw_input_text=f"{task['code']}: {task['title']} completed",
            logged_by="SS-001",
        )
        assert res["auto_completed"] is True
        assert res["matched_activity"]["code"] == task["code"]
        expected_overall = round(expected_overall + float(task["weight_percentage"]), 2)
        assert res["new_overall_progress_percent"] == expected_overall

    summary = get_project_progress_summary(project_id)
    for dept_name, _ in samples:
        d = next(row for row in summary["departmental_breakdown"] if row["department"] == dept_name)
        assert d["completed_count"] == 1
        assert d["progress_percent"] > 0.0


def test_po_approval_deducts_civil_budget_and_enforces_zero_floor():
    project_id = "proj-nh48-bridge"
    mats = list_project_materials(project_id)
    mat = mats[0]

    budgets_before = {b["department"]: b for b in get_department_budgets(project_id)}
    civil_before = budgets_before["CIVIL"]["remaining_amount"]

    # Drop stock below minimum threshold to trigger PENDING_PE_REVIEW Purchase Request
    consume_qty = max(1.0, float(mat["current_stock"]) - float(mat["minimum_threshold"]) + 5.0)
    tx = record_material_transaction(
        material_id=mat["material_id"],
        project_id=project_id,
        transaction_type="CONSUMPTION",
        quantity=consume_qty,
        recorded_by="SS-001",
        reason_or_reference="Pier 14 batch pour",
    )
    pr = tx["purchase_request_triggered"]
    assert pr is not None

    review_res = pe_review_purchase_request(
        request_id=pr["request_id"],
        planning_engineer_id="PE-001",
        adjusted_quantity=100.0,
        pe_notes="Verified within Civil envelope",
    )
    est_cost = review_res["estimated_cost"]

    po_res = approve_purchase_request(pr["request_id"], approved_by="PM-001", approved=True)
    assert po_res["status"] == "APPROVED_BY_PM"

    budgets_after = {b["department"]: b for b in get_department_budgets(project_id)}
    assert budgets_after["CIVIL"]["spent_amount"] == est_cost
    assert budgets_after["CIVIL"]["remaining_amount"] == civil_before - est_cost

    # Test zero-floor guard on CIVIL budget with huge second PO
    mat2 = mats[1]
    consume2 = max(1.0, float(mat2["current_stock"]) - float(mat2["minimum_threshold"]) + 5.0)
    tx2 = record_material_transaction(
        material_id=mat2["material_id"],
        project_id=project_id,
        transaction_type="CONSUMPTION",
        quantity=consume2,
        recorded_by="SS-001",
        reason_or_reference="Excessive order check",
    )
    pr2 = tx2["purchase_request_triggered"]
    assert pr2 is not None

    pe_review_purchase_request(
        request_id=pr2["request_id"],
        planning_engineer_id="PE-001",
        adjusted_quantity=100000000.0,
    )
    blocked = approve_purchase_request(pr2["request_id"], approved_by="PM-001", approved=True)
    assert "error" in blocked


def test_drawings_and_rfis_db_persistence():
    project_id = "proj-nh48-bridge"
    drawings = list_drawings(project_id)
    assert len(drawings) >= 3

    created_dwg = create_drawing(
        project_id=project_id,
        code="STR-P20-CAP-01",
        title="Pier 20 Pier Cap Rebar",
        revision="Rev 1",
        discipline="Structural",
        spatial_tag="Pier-20",
        uploaded_by="DE-001",
    )
    assert created_dwg["code"] == "STR-P20-CAP-01"

    inspected = inspect_drawing(created_dwg["drawing_id"], "CERTIFIED_COMPLIANT", "Clear cover verified")
    assert inspected["inspection_status"] == "CERTIFIED_COMPLIANT"

    rfis = list_rfis(project_id)
    assert len(rfis) >= 2
    created_rfi = create_rfi(project_id, "Anchor bolt spacing query", "Amit Verma", "SS-001")
    assert created_rfi["status"] == "OPEN"
    answered = respond_rfi(created_rfi["rfi_id"], "Maintain 250mm center spacing", "DE-001")
    assert answered["status"] == "ANSWERED"
    assert "250mm" in answered["response_text"]
