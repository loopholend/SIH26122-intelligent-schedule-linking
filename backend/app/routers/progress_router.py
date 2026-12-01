from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from ..models import FieldLogSubmit, FieldLogVerifyRequest
from ..services.progress_service import (
    submit_field_execution_log, verify_field_execution_log,
    get_field_logs, get_project_progress_summary
)
from ..services.session_service import require_roles

router = APIRouter(prefix="/api", tags=["Domain 3: Field Execution & Progress"])

@router.post("/projects/{project_id}/field-logs")
def api_submit_field_log(
    project_id: str,
    data: FieldLogSubmit,
    session: dict = Depends(require_roles("FIELD_REPORTER")),
):
    return submit_field_execution_log(
        project_id=project_id,
        raw_input_text=data.raw_input_text,
        logged_by=session["user_id"],
        audio_url=data.audio_url,
        photo_evidence_url=data.photo_evidence_url,
        spatial_reference=data.spatial_reference
    )

@router.get("/projects/{project_id}/field-logs")
def api_get_field_logs(
    project_id: str,
    status: Optional[str] = None,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "FIELD_REPORTER", "PROJECT_ADMIN", "EXECUTIVE_AUDITOR", "DESIGN_AUTHORITY")),
):
    return get_field_logs(project_id, status)

@router.post("/field-logs/{log_id}/verify")
def api_verify_field_log(
    log_id: str,
    data: FieldLogVerifyRequest,
    session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    res = verify_field_execution_log(
        log_id=log_id,
        verified_by=session["user_id"],
        approved=data.approved,
        override_activity_id=data.override_activity_id,
        progress_reported_percent=data.progress_reported_percent,
        quantity_reported=data.quantity_reported,
        planner_notes=data.planner_notes
    )
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res

@router.get("/projects/{project_id}/progress-summary")
def api_get_progress_summary(
    project_id: str,
    _session: dict = Depends(require_roles("EXECUTIVE_AUDITOR", "PROJECT_ADMIN", "SCHEDULE_CONTROLLER", "DESIGN_AUTHORITY")),
):
    return get_project_progress_summary(project_id)
