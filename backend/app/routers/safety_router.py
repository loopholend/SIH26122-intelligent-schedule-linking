from fastapi import APIRouter, Depends, HTTPException
from ..models import SafetyAlertCreate, SafetyAlertSupervisorResponse, HindranceCreate
from ..services.safety_service import (
    create_safety_alert, respond_to_safety_alert, record_hindrance,
    list_safety_alerts, list_hindrances
)
from ..services.session_service import ALL_CANONICAL_ROLES, require_roles

router = APIRouter(prefix="/api", tags=["Domain 6: Safety / Hindrance"])

@router.post("/projects/{project_id}/safety/alerts")
def api_create_alert(
    project_id: str,
    data: SafetyAlertCreate,
    session: dict = Depends(require_roles("SAFETY_INSPECTOR")),
):
    return create_safety_alert(
        project_id=project_id,
        safety_officer_id=session["user_id"],
        description=data.description,
        severity=data.severity,
        location_tag=data.location_tag,
        photo_evidence_url=data.photo_evidence_url,
        wbs_node_id=data.wbs_node_id
    )

@router.get("/projects/{project_id}/safety/alerts")
def api_list_alerts(
    project_id: str,
    _session: dict = Depends(require_roles(*ALL_CANONICAL_ROLES)),
):
    return list_safety_alerts(project_id)

@router.post("/safety/alerts/{alert_id}/respond")
def api_respond_alert(
    alert_id: str,
    data: SafetyAlertSupervisorResponse,
    session: dict = Depends(require_roles("FIELD_REPORTER")),
):
    return respond_to_safety_alert(
        alert_id=alert_id,
        supervisor_id=session["user_id"],
        action=data.action,
        supervisor_notes=data.supervisor_notes
    )

@router.post("/projects/{project_id}/hindrances")
def api_create_hindrance(
    project_id: str,
    data: HindranceCreate,
    session: dict = Depends(require_roles("FIELD_REPORTER", "SCHEDULE_CONTROLLER")),
):
    return record_hindrance(
        project_id=project_id,
        activity_id=data.activity_id,
        start_datetime=data.start_datetime,
        reason=data.reason,
        description=data.description,
        reported_by=session["user_id"],
        affected_location=data.affected_location,
        estimated_delay_days=data.estimated_delay_days,
        source_safety_alert_id=data.source_safety_alert_id,
        end_datetime=data.end_datetime,
        evidence_url=data.evidence_url,
        mitigation_action=data.mitigation_action,
        responsibility=data.responsibility_classification or "UNASSIGNED"
    )

@router.get("/projects/{project_id}/hindrances")
def api_list_hindrances(
    project_id: str,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "EXECUTIVE_AUDITOR", "PROJECT_ADMIN")),
):
    return list_hindrances(project_id)
