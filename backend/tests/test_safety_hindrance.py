import pytest
from backend.app.database import init_db
from backend.app.seed_data import seed_project_data
from backend.app.services.safety_service import (
    create_safety_alert, respond_to_safety_alert, record_hindrance, list_hindrances
)
from backend.app.services.schedule_service import get_all_activities


def test_safety_escalation_and_hindrance():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)
    p15_shut = next(a for a in activities if a["code"] == "ACT-P15-SHUT")

    # 1. Safety Officer issues Stop Work alert
    alert = create_safety_alert(
        project_id=project_id,
        safety_officer_id="SO-001",
        description="Frayed staging wire rope and missing mid-rails",
        severity="CRITICAL_STOP_WORK",
        location_tag="Pier 15"
    )
    assert alert["status"] == "SENT_TO_SUPERVISOR"
    assert alert["severity"] == "CRITICAL_STOP_WORK"

    # 2. Site Supervisor evaluates & escalates to Planning Engineer
    resp = respond_to_safety_alert(
        alert_id=alert["alert_id"],
        supervisor_id="SS-001",
        action="ESCALATE_TO_PLANNER",
        supervisor_notes="Staging unsafe. 48 hours needed for scaffolding crew."
    )
    assert resp["escalated"] is True
    assert resp["status"] == "ESCALATED_TO_PLANNER"

    # 3. Planning Engineer records statutory Hindrance
    hin = record_hindrance(
        project_id=project_id,
        activity_id=p15_shut["activity_id"],
        start_datetime="2026-10-02T10:00:00",
        reason="Safety Stop - Staging defect",
        description="HSE Stop Work order on Pier 15 formwork staging",
        reported_by="PE-001",
        affected_location="Pier 15",
        estimated_delay_days=2.0
    )

    assert hin["hindrance_id"].startswith("HIN-")
    assert hin["estimated_delay_days"] == 2.0
    assert "2.0 day(s) projected slippage" in hin["schedule_impact_summary"]

    # Activity marked as DELAYED
    all_acts = get_all_activities(project_id)
    updated_act = next(a for a in all_acts if a["activity_id"] == p15_shut["activity_id"])
    assert updated_act["status"] == "DELAYED"
