from fastapi import APIRouter, HTTPException
from typing import Optional
from ..models import WageRateSet, GangMusterSubmit, GangMusterVerify
from ..services.labour_service import (
    set_wage_rate, get_wage_rates, submit_gang_muster,
    verify_gang_muster, list_gang_musters
)

router = APIRouter(prefix="/api", tags=["Domain 5: Labour"])

@router.get("/projects/{project_id}/labour/rates")
def api_get_rates(project_id: str):
    return get_wage_rates(project_id)

@router.post("/projects/{project_id}/labour/rates")
def api_set_rate(project_id: str, data: WageRateSet):
    return set_wage_rate(project_id, data.skill_category, data.daily_wage_rate, data.effective_date)

@router.post("/projects/{project_id}/labour/muster")
def api_submit_muster(project_id: str, data: GangMusterSubmit):
    return submit_gang_muster(
        project_id=project_id,
        gang_leader_id=data.gang_leader_id,
        gang_name=data.gang_name,
        muster_date=data.muster_date,
        unskilled_count=data.unskilled_count,
        semi_skilled_count=data.semi_skilled_count,
        skilled_count=data.skilled_count,
        wbs_node_id=data.wbs_node_id
    )

@router.get("/projects/{project_id}/labour/musters")
def api_list_musters(project_id: str, status: Optional[str] = None):
    return list_gang_musters(project_id, status)

@router.post("/labour/muster/{muster_id}/verify")
def api_verify_muster(muster_id: str, data: GangMusterVerify):
    res = verify_gang_muster(muster_id, data.verified_by, data.approved)
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res
