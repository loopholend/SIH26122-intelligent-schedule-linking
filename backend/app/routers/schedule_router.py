from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from ..models import WBSNodeCreate, ActivityCreate, BaselineFreezeRequest, ScheduleCommitCreate
from ..services.schedule_service import (
    create_wbs_node, create_activity, get_wbs_tree, get_all_activities,
    freeze_baseline, get_baselines, create_schedule_commit, get_schedule_commits,
    get_commit_diff, get_activity_blame, get_activity_traceability,
    import_schedule_from_csv, import_schedule_from_xer
)

router = APIRouter(prefix="/api", tags=["Domain 2: Planning & Schedule"])

@router.get("/projects/{project_id}/wbs")
def api_get_wbs(project_id: str):
    return get_wbs_tree(project_id)

@router.get("/projects/{project_id}/activities")
def api_get_activities(project_id: str):
    return get_all_activities(project_id)

@router.post("/projects/{project_id}/wbs")
def api_create_wbs(project_id: str, data: WBSNodeCreate):
    return create_wbs_node(project_id, data.parent_id, data.wbs_code, data.level, data.title, data.spatial_tag, data.weightage_percent)

@router.post("/projects/{project_id}/activities")
def api_create_activity(project_id: str, data: ActivityCreate):
    return create_activity(data.wbs_node_id, data.code, data.title, data.planned_start, data.planned_finish, data.planned_duration_days, data.is_critical_path, data.measurement_method, data.planned_quantity, data.quantity_unit, data.dependencies)

@router.post("/projects/{project_id}/baseline/freeze")
def api_freeze_baseline(project_id: str, data: BaselineFreezeRequest):
    return freeze_baseline(project_id, data.version_name, data.created_by)

@router.get("/projects/{project_id}/baselines")
def api_get_baselines(project_id: str):
    return get_baselines(project_id)

@router.post("/projects/{project_id}/schedule/commit")
def api_create_schedule_commit(project_id: str, data: ScheduleCommitCreate):
    return create_schedule_commit(project_id, data.baseline_id, data.author_id, data.author_name, data.commit_message, data.reason, data.variation_order_ref, data.changes)

@router.get("/projects/{project_id}/schedule/commits")
def api_get_schedule_commits(project_id: str):
    return get_schedule_commits(project_id)

@router.get("/schedule/commits/{commit_id}/diff")
def api_get_commit_diff(commit_id: str):
    return get_commit_diff(commit_id)

@router.get("/schedule/activities/{activity_id}/blame")
def api_get_activity_blame(activity_id: str):
    return get_activity_blame(activity_id)

@router.get("/activities/{activity_id}/traceability-360")
def api_get_activity_traceability(activity_id: str):
    res = get_activity_traceability(activity_id)
    if not res:
        raise HTTPException(status_code=404, detail="Activity not found")
    return res

@router.post("/projects/{project_id}/schedule/import/csv")
async def api_import_csv(project_id: str, file: UploadFile = File(...)):
    content = await file.read()
    return import_schedule_from_csv(project_id, content.decode('utf-8', errors='ignore'))

@router.post("/projects/{project_id}/schedule/import/xer")
async def api_import_xer(project_id: str, file: UploadFile = File(...)):
    content = await file.read()
    return import_schedule_from_xer(project_id, content.decode('utf-8', errors='ignore'))
