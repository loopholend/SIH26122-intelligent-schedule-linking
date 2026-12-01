from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from ..models import (
    WageRateSet, GangMusterSubmit, GangMusterVerify,
    CustomLaborCategoryCreate, DepartmentBudgetAllocate
)
from ..services.labour_service import (
    set_wage_rate, get_wage_rates, submit_gang_muster,
    verify_gang_muster, list_gang_musters,
    create_custom_labor_category, get_custom_labor_categories,
    get_department_budgets, allocate_department_budget
)
from ..services.session_service import require_roles

router = APIRouter(prefix="/api", tags=["Domain 5: Labour & Budgets"])

@router.get("/projects/{project_id}/labour/rates")
def api_get_rates(
    project_id: str,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER", "CREW_LEAD")),
):
    return get_wage_rates(project_id)

@router.post("/projects/{project_id}/labour/rates")
def api_set_rate(
    project_id: str,
    data: WageRateSet,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER")),
):
    try:
        return set_wage_rate(project_id, data.skill_category, data.daily_wage_rate, data.effective_date)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/projects/{project_id}/labour/custom-categories")
def api_get_custom_categories(
    project_id: str,
    gang_leader_id: Optional[str] = None,
    _session: dict = Depends(require_roles("CREW_LEAD", "SCHEDULE_CONTROLLER", "PROJECT_ADMIN")),
):
    return get_custom_labor_categories(project_id, gang_leader_id)

@router.post("/projects/{project_id}/labour/custom-categories")
def api_create_custom_category(
    project_id: str,
    data: CustomLaborCategoryCreate,
    session: dict = Depends(require_roles("CREW_LEAD")),
):
    try:
        return create_custom_labor_category(
            project_id=project_id,
            gang_leader_id=session["user_id"],
            trade_name=data.trade_name,
            daily_wage_rate=data.daily_wage_rate
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/projects/{project_id}/department-budgets")
def api_get_department_budgets(
    project_id: str,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "EXECUTIVE_AUDITOR")),
):
    return get_department_budgets(project_id)

@router.post("/projects/{project_id}/department-budgets/allocate")
def api_allocate_budget(
    project_id: str,
    data: DepartmentBudgetAllocate,
    _session: dict = Depends(require_roles("PROJECT_ADMIN")),
):
    try:
        return allocate_department_budget(project_id, data.department, data.amount)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/projects/{project_id}/labour/muster")
def api_submit_muster(
    project_id: str,
    data: GangMusterSubmit,
    session: dict = Depends(require_roles("CREW_LEAD")),
):
    try:
        return submit_gang_muster(
            project_id=project_id,
            gang_leader_id=session["user_id"],
            gang_name=data.gang_name,
            muster_date=data.muster_date,
            unskilled_count=data.unskilled_count,
            semi_skilled_count=data.semi_skilled_count,
            skilled_count=data.skilled_count,
            wbs_node_id=data.wbs_node_id,
            custom_workers=data.custom_workers
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/projects/{project_id}/labour/musters")
def api_list_musters(
    project_id: str,
    status: Optional[str] = None,
    _session: dict = Depends(require_roles("CREW_LEAD", "SCHEDULE_CONTROLLER", "PROJECT_ADMIN")),
):
    return list_gang_musters(project_id, status)

@router.post("/labour/muster/{muster_id}/verify")
def api_verify_muster(
    muster_id: str,
    data: GangMusterVerify,
    session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    res = verify_gang_muster(muster_id, session["user_id"], data.approved)
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res
