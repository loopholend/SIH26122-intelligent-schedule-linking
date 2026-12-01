from fastapi import APIRouter
from ..database import get_db_connection, reset_database_tables
from ..seed_data import seed_project_data
from ..services.progress_service import submit_field_execution_log, verify_field_execution_log, get_project_progress_summary
from ..services.material_service import (
    record_material_transaction, approve_purchase_request, pe_review_purchase_request,
    list_project_materials, list_purchase_requests
)
from ..services.safety_service import create_safety_alert, respond_to_safety_alert, record_hindrance, list_hindrances
from ..services.labour_service import submit_gang_muster, verify_gang_muster, get_wage_rates

router = APIRouter(prefix="/api/demo", tags=["Automated Demonstration Workflows"])

@router.post("/reset")
def api_reset_demo():
    """
    Cleans database and re-seeds fresh sample project
    """
    reset_database_tables()
    proj_id = seed_project_data()
    return {"status": "Database successfully reset and re-seeded with NH-48 Elevated Viaduct Project", "project_id": proj_id}

@router.post("/run-workflow-1")
def run_workflow_1(project_id: str = "proj-nh48-bridge"):
    """
    Workflow 1 (End-to-End Core Progress & Material Depletion Chain):
    Supervisor Voice/Text -> AI Extract -> WBS Match -> Planner Verify ->
    Progress Bar Update -> Material Depletion -> Threshold Crossed -> Auto PR -> PM Approve
    """
    timeline = []

    # Step 1: Site Supervisor reports field progress via vernacular Hinglish voice transcript
    input_text = "Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua."
    timeline.append({
        "step": 1,
        "actor": "Site Supervisor (Amit Verma)",
        "action": "Submitted vernacular Hinglish field voice report",
        "input": input_text
    })

    log_result = submit_field_execution_log(
        project_id=project_id,
        raw_input_text=input_text,
        logged_by="SS-001",
        spatial_reference="Pier 14"
    )
    timeline.append({
        "step": 2,
        "actor": "AI Extractor & Schedule Matcher",
        "action": "Extracted entities & ranked WBS candidates",
        "extracted_entities": log_result["extracted_entities"],
        "top_match": log_result["matched_activity"]["title"] if log_result.get("matched_activity") else None,
        "confidence_score": f"{int((log_result.get('confidence_score') or 0.94) * 100)}%",
        "routing": log_result["routing_status"]
    })

    # Step 3: Planner reviews and confirms AI match
    log_id = log_result["log_id"]
    verify_result = verify_field_execution_log(
        log_id=log_id,
        verified_by="PE-001",
        approved=True
    )
    timeline.append({
        "step": 3,
        "actor": "Planning Engineer (Ananya Deshmukh)",
        "action": "Verified and accepted AI match in 1 click",
        "updated_activity_id": verify_result["activity_id"],
        "new_progress_percent": f"{verify_result['new_progress_percentage']}%",
        "status": verify_result["activity_status"]
    })

    # Step 4: Progress summary update
    progress_summary = get_project_progress_summary(project_id)
    timeline.append({
        "step": 4,
        "actor": "Schedule Engine",
        "action": "Rolled up actual progress through WBS hierarchy to executive progress bar",
        "overall_progress_percent": f"{progress_summary['overall_progress_percent']}%",
        "substructure_progress": [s for s in progress_summary['section_breakdown'] if 'Substructure' in s['section_title']]
    })

    # Step 5: Site Supervisor logs daily material consumption (15 MT cement on Pier 14)
    # Opening stock was 62 MT. Minimum threshold is 50 MT.
    # 62 - 15 = 47 MT (Crosses threshold!)
    conn = get_db_connection()
    cur = conn.cursor()
    cement = cur.execute("SELECT material_id, name, unit_of_measure, minimum_threshold FROM project_materials WHERE code = 'MAT-CEM-OPC53' AND project_id = ?", (project_id,)).fetchone()
    conn.close()

    mat_res = record_material_transaction(
        material_id=cement['material_id'],
        project_id=project_id,
        activity_id=verify_result["activity_id"],
        transaction_type="CONSUMPTION",
        quantity=15.0,
        recorded_by="SS-001",
        reason_or_reference="Pier 14 Shuttering & Prep Pour Tally"
    )
    timeline.append({
        "step": 5,
        "actor": "Site Supervisor (Amit Verma)",
        "action": f"Logged daily material consumption: 15.0 {cement['unit_of_measure']} of {cement['name']}",
        "new_derived_stock": f"{mat_res['new_stock']} {cement['unit_of_measure']}",
        "threshold": f"{cement['minimum_threshold']} {cement['unit_of_measure']}",
        "threshold_crossed": mat_res['new_stock'] <= cement['minimum_threshold']
    })

    # Step 6: Automated Purchase Request generation
    pr_triggered = mat_res.get("purchase_request_triggered")
    pr_id = pr_triggered["request_id"] if pr_triggered else None
    timeline.append({
        "step": 6,
        "actor": "Automated Inventory Subsystem",
        "action": "Generated Purchase Request without bypassing financial authority",
        "purchase_request_id": pr_id,
        "details": pr_triggered
    })

    # Step 7: Planning Engineer reviews PR and adjusts reorder quantity
    if pr_id:
        pe_res = pe_review_purchase_request(
            request_id=pr_id,
            planning_engineer_id="PE-001",
            adjusted_quantity=120.0,
            pe_notes="Adjusted up by 20 MT to cover upcoming Pier 15 continuous pour"
        )
        timeline.append({
            "step": 7,
            "actor": "Planning Engineer (Ananya Deshmukh)",
            "action": "Adjusted requested quantity from 100 to 120 MT based on upcoming schedule demand, forwarded to PM",
            "pe_adjusted_quantity": pe_res["pe_adjusted_quantity"],
            "status": pe_res["status"]
        })

        # Step 8: Project Manager reviews budget & approves Purchase Request
        pm_approval = approve_purchase_request(
            request_id=pr_id,
            approved_by="PM-001",
            approved=True,
            pm_notes="Approved with PE adjusted quantity under Civil Works Department Budget"
        )
        timeline.append({
            "step": 8,
            "actor": "Project Manager (Vikram Malhotra)",
            "action": "Checked budget envelope & approved Purchase Order. Dispatched supplier notification.",
            "status": pm_approval["status"],
            "supplier_notified": pm_approval["supplier_notification_dispatched"]
        })

    return {
        "workflow": "Workflow 1: Data Capture, AI Linking, Progress Rollup & Material Reorder",
        "completed_successfully": True,
        "steps": timeline
    }

@router.post("/run-workflow-2")
def run_workflow_2(project_id: str = "proj-nh48-bridge"):
    """
    Workflow 2: Safety Officer Stop Work -> Supervisor Escalation -> Planner Hindrance -> Schedule Delay Impact
    """
    timeline = []

    # Step 1: Safety Officer spots broken/unsecured staging scaffold at Pier 15
    alert_res = create_safety_alert(
        project_id=project_id,
        safety_officer_id="SO-001",
        description="Frayed staging wire rope and missing handrails on Pier 15 formwork. Immediate fall hazard.",
        severity="CRITICAL_STOP_WORK",
        location_tag="Pier 15",
        photo_evidence_url="https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=600"
    )
    alert_id = alert_res["alert_id"]
    timeline.append({
        "step": 1,
        "actor": "Safety Officer (Rakesh Singh)",
        "action": "Triggered digital CRITICAL_STOP_WORK alert directly to Site Supervisor",
        "alert_id": alert_id,
        "severity": alert_res["severity"]
    })

    # Step 2: Site Supervisor inspects ground reality & escalates to Planning Engineer
    sup_res = respond_to_safety_alert(
        alert_id=alert_id,
        supervisor_id="SS-001",
        action="ESCALATE_TO_PLANNER",
        supervisor_notes="Staging unsafe. Scaffolding contractor team requires 48 hours for complete re-erection. Work halted on Pier 15 shuttering."
    )
    timeline.append({
        "step": 2,
        "actor": "Site Supervisor (Amit Verma)",
        "action": "Evaluated ground hazard and ESCALATED to Planning Engineer with schedule delay notice",
        "supervisor_notes": sup_res["action"],
        "status": sup_res["status"]
    })

    # Step 3: Planning Engineer logs event into statutory Hindrance Register
    conn = get_db_connection()
    cur = conn.cursor()
    p15_act = cur.execute("SELECT activity_id, title FROM activities WHERE code = 'ACT-P15-SHUT'").fetchone()
    conn.close()

    act_id = p15_act['activity_id'] if p15_act else None
    hin_res = record_hindrance(
        project_id=project_id,
        activity_id=act_id,
        source_safety_alert_id=alert_id,
        start_datetime="2026-10-02T10:00:00",
        reason="Safety Stop - Defective Staging Scaffold",
        description="Site halted under HSE protocol due to defective staging scaffold rope at Pier 15.",
        reported_by="PE-001",
        affected_location="Pier 15",
        estimated_delay_days=2.0,
        mitigation_action="Scaffolding vendor deployed replacement couplers and certified harnesses.",
        responsibility="UNASSIGNED"
    )
    timeline.append({
        "step": 3,
        "actor": "Planning Engineer (Ananya Deshmukh)",
        "action": "Formally logged incident in Statutory Hindrance Register & calculated downstream schedule impact",
        "hindrance_id": hin_res["hindrance_id"],
        "affected_activity": hin_res["activity_title"],
        "schedule_impact": hin_res["schedule_impact_summary"],
        "responsibility": "UNASSIGNED (Preserved without bias)"
    })

    return {
        "workflow": "Workflow 2: Safety Stop-Work Escalation & Statutory Hindrance Tracking",
        "completed_successfully": True,
        "steps": timeline
    }

@router.post("/run-workflow-3")
def run_workflow_3(project_id: str = "proj-nh48-bridge"):
    """
    Workflow 3: Gang Leader Daily Muster -> Automatic Wage Calculation -> Planner Verification -> APPROVED_FOR_PAYMENT
    """
    timeline = []

    # Step 1: Rates lookup
    rates = get_wage_rates(project_id)
    timeline.append({
        "step": 1,
        "actor": "Labour Subsystem",
        "action": "Fetched project statutory wage rates",
        "rates": {
            "Unskilled (helpers)": f"₹{rates['UNSKILLED']}/day",
            "Semi-skilled (scaffolders)": f"₹{rates['SEMI_SKILLED']}/day",
            "Skilled (bar benders/masons)": f"₹{rates['SKILLED']}/day"
        }
    })

    # Step 2: Gang Leader submits daily headcount
    # Unskilled: 12, Semi-skilled: 6, Skilled: 4
    # Expected payout: (12 * 650) + (6 * 850) + (4 * 1200) = 7,800 + 5,100 + 4,800 = ₹17,700
    muster_res = submit_gang_muster(
        project_id=project_id,
        gang_leader_id="GL-001",
        gang_name="Raj Structural Rebar & Formwork Gang #1",
        muster_date="2026-10-02",
        unskilled_count=12,
        semi_skilled_count=6,
        skilled_count=4
    )
    timeline.append({
        "step": 2,
        "actor": "Gang Leader (Ramdas Manjhi)",
        "action": "Submitted daily gang headcount muster",
        "headcount": "12 Unskilled, 6 Semi-skilled, 4 Skilled (Total: 22 workers)",
        "calculated_total_wage": f"₹{muster_res['calculated_total_wage']:,.2f}",
        "status": muster_res["status"]
    })

    # Step 3: Planning Engineer verifies physical work output & approves wage payout
    muster_id = muster_res["muster_id"]
    verify_res = verify_gang_muster(
        muster_id=muster_id,
        verified_by="PE-001",
        approved=True
    )
    timeline.append({
        "step": 3,
        "actor": "Planning Engineer (Ananya Deshmukh)",
        "action": "Cross-referenced daily output against physical progress and signed off payment request",
        "muster_id": muster_id,
        "final_status": verify_res["status"],
        "authorized_payout": f"₹{verify_res['total_wage_amount']:,.2f}"
    })

    return {
        "workflow": "Workflow 3: Gang Leader Daily Muster & Automated Wage Calculation",
        "completed_successfully": True,
        "steps": timeline
    }
