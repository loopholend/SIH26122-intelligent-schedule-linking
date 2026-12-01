from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from ..models import (
    WBSNodeCreate, ActivityCreate, BaselineFreezeRequest, ScheduleCommitCreate,
    DrawingCreateRequest, DrawingInspectRequest, RfiCreateRequest, RfiRespondRequest
)
from ..services.schedule_service import (
    create_wbs_node, create_activity, get_wbs_tree, get_all_activities,
    freeze_baseline, get_baselines, create_schedule_commit, get_schedule_commits,
    get_commit_diff, get_activity_blame, get_activity_traceability,
    import_schedule_from_csv, import_schedule_from_xer,
    list_drawings, create_drawing, inspect_drawing, list_rfis, create_rfi, respond_rfi
)
from ..services.session_service import ALL_CANONICAL_ROLES, require_roles

router = APIRouter(prefix="/api", tags=["Domain 2: Planning & Schedule"])

@router.get("/projects/{project_id}/wbs")
def api_get_wbs(
    project_id: str,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "PROJECT_ADMIN", "EXECUTIVE_AUDITOR", "DESIGN_AUTHORITY")),
):
    return get_wbs_tree(project_id)

@router.get("/projects/{project_id}/activities")
def api_get_activities(
    project_id: str,
    _session: dict = Depends(require_roles(*ALL_CANONICAL_ROLES)),
):
    return get_all_activities(project_id)

@router.post("/projects/{project_id}/wbs")
def api_create_wbs(
    project_id: str,
    data: WBSNodeCreate,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    return create_wbs_node(project_id, data.parent_id, data.wbs_code, data.level, data.title, data.spatial_tag, data.weightage_percent)

@router.post("/projects/{project_id}/activities")
def api_create_activity(
    project_id: str,
    data: ActivityCreate,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    return create_activity(data.wbs_node_id, data.code, data.title, data.planned_start, data.planned_finish, data.planned_duration_days, data.is_critical_path, data.measurement_method, data.planned_quantity, data.quantity_unit, data.dependencies)

@router.post("/projects/{project_id}/baseline/freeze")
def api_freeze_baseline(
    project_id: str,
    data: BaselineFreezeRequest,
    session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    return freeze_baseline(project_id, data.version_name, session["user_id"])

@router.get("/projects/{project_id}/baselines")
def api_get_baselines(
    project_id: str,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "PROJECT_ADMIN", "EXECUTIVE_AUDITOR", "DESIGN_AUTHORITY")),
):
    return get_baselines(project_id)

@router.post("/projects/{project_id}/schedule/commit")
def api_create_schedule_commit(
    project_id: str,
    data: ScheduleCommitCreate,
    session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    return create_schedule_commit(
        project_id,
        data.baseline_id,
        session["user_id"],
        f"{session['name']} ({session['role']})",
        data.commit_message,
        data.reason,
        data.variation_order_ref,
        data.changes,
    )

@router.get("/projects/{project_id}/schedule/commits")
def api_get_schedule_commits(
    project_id: str,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "PROJECT_ADMIN", "EXECUTIVE_AUDITOR")),
):
    return get_schedule_commits(project_id)

@router.get("/schedule/commits/{commit_id}/diff")
def api_get_commit_diff(
    commit_id: str,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "PROJECT_ADMIN", "EXECUTIVE_AUDITOR")),
):
    return get_commit_diff(commit_id)

@router.get("/schedule/activities/{activity_id}/blame")
def api_get_activity_blame(
    activity_id: str,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "PROJECT_ADMIN")),
):
    return get_activity_blame(activity_id)

@router.get("/activities/{activity_id}/traceability-360")
def api_get_activity_traceability(
    activity_id: str,
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "PROJECT_ADMIN", "EXECUTIVE_AUDITOR", "DESIGN_AUTHORITY")),
):
    res = get_activity_traceability(activity_id)
    if not res:
        raise HTTPException(status_code=404, detail="Activity not found")
    return res

@router.post("/projects/{project_id}/schedule/import/csv")
async def api_import_csv(
    project_id: str,
    file: UploadFile = File(...),
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    content = await file.read()
    return import_schedule_from_csv(project_id, content.decode('utf-8', errors='ignore'))

@router.post("/projects/{project_id}/schedule/import/xer")
async def api_import_xer(
    project_id: str,
    file: UploadFile = File(...),
    _session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    content = await file.read()
    return import_schedule_from_xer(project_id, content.decode('utf-8', errors='ignore'))


@router.get("/projects/{project_id}/drawings")
def api_list_drawings(
    project_id: str,
    _session: dict = Depends(require_roles("DESIGN_AUTHORITY", "SCHEDULE_CONTROLLER", "PROJECT_ADMIN", "FIELD_REPORTER")),
):
    return list_drawings(project_id)


@router.post("/projects/{project_id}/drawings")
def api_create_drawing(
    project_id: str,
    data: DrawingCreateRequest,
    session: dict = Depends(require_roles("DESIGN_AUTHORITY")),
):
    return create_drawing(
        project_id=project_id,
        code=data.code,
        title=data.title,
        revision=data.revision or "Rev 1",
        discipline=data.discipline or "Structural",
        spatial_tag=data.spatial_tag or "Site-Wide",
        uploaded_by=session["user_id"],
    )


@router.patch("/drawings/{drawing_id}/inspect")
def api_inspect_drawing(
    drawing_id: str,
    data: DrawingInspectRequest,
    _session: dict = Depends(require_roles("DESIGN_AUTHORITY")),
):
    row = inspect_drawing(drawing_id, data.inspection_status, data.inspection_notes)
    if not row:
        raise HTTPException(status_code=404, detail="Drawing not found")
    return row


@router.get("/projects/{project_id}/rfis")
def api_list_rfis(
    project_id: str,
    _session: dict = Depends(require_roles("DESIGN_AUTHORITY", "SCHEDULE_CONTROLLER", "PROJECT_ADMIN", "FIELD_REPORTER")),
):
    return list_rfis(project_id)


@router.post("/projects/{project_id}/rfis")
def api_create_rfi(
    project_id: str,
    data: RfiCreateRequest,
    session: dict = Depends(require_roles("FIELD_REPORTER", "DESIGN_AUTHORITY")),
):
    return create_rfi(
        project_id=project_id,
        subject=data.subject,
        raised_by_name=f"{session['name']} ({session['display_role']})",
        raised_by_user_id=session["user_id"],
    )


@router.post("/rfis/{rfi_id}/respond")
def api_respond_rfi(
    rfi_id: str,
    data: RfiRespondRequest,
    session: dict = Depends(require_roles("DESIGN_AUTHORITY")),
):
    row = respond_rfi(rfi_id, data.response_text, session["user_id"])
    if not row:
        raise HTTPException(status_code=404, detail="RFI not found")
    return row
