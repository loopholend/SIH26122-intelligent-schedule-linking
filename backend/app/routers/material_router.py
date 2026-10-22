from fastapi import APIRouter, HTTPException
from typing import Optional
from ..models import MaterialCreate, MaterialTransactionCreate, PurchaseRequestApproval
from ..services.material_service import (
    create_project_material, list_project_materials, record_material_transaction,
    approve_purchase_request, record_material_restock, list_material_transactions,
    list_purchase_requests
)

router = APIRouter(prefix="/api", tags=["Domain 4: Materials"])

@router.get("/projects/{project_id}/materials")
def api_list_materials(project_id: str):
    return list_project_materials(project_id)

@router.post("/projects/{project_id}/materials")
def api_create_material(project_id: str, data: MaterialCreate):
    return create_project_material(
        project_id=project_id,
        code=data.code,
        name=data.name,
        unit_of_measure=data.unit_of_measure,
        planned_quantity=data.planned_quantity,
        minimum_threshold=data.minimum_threshold,
        reorder_quantity=data.reorder_quantity,
        unit_rate=data.unit_rate
    )

@router.post("/projects/{project_id}/materials/transaction")
def api_record_transaction(project_id: str, data: MaterialTransactionCreate):
    return record_material_transaction(
        material_id=data.material_id,
        project_id=project_id,
        transaction_type=data.transaction_type,
        quantity=data.quantity,
        activity_id=data.activity_id,
        recorded_by=data.recorded_by,
        transaction_date=data.transaction_date,
        reason_or_reference=data.reason_or_reference
    )

@router.get("/projects/{project_id}/materials/transactions")
def api_list_transactions(project_id: str, material_id: Optional[str] = None):
    return list_material_transactions(project_id, material_id)

@router.get("/projects/{project_id}/purchase-requests")
def api_list_purchase_requests(project_id: str):
    return list_purchase_requests(project_id)

@router.post("/purchase-requests/{request_id}/approve")
def api_approve_purchase_request(request_id: str, data: PurchaseRequestApproval):
    res = approve_purchase_request(
        request_id=request_id,
        approved_by=data.approved_by,
        approved=data.approved,
        pm_notes=data.pm_notes
    )
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res

class RestockPayload:
    pass

@router.post("/projects/{project_id}/materials/restock")
def api_restock_material(project_id: str, payload: dict):
    return record_material_restock(
        material_id=payload.get("material_id"),
        project_id=project_id,
        quantity=float(payload.get("quantity", 0)),
        challan_no=payload.get("challan_no", "CH-GEN"),
        supplier_name=payload.get("supplier_name", "Supplier Co."),
        supervisor_id=payload.get("supervisor_id", "SS-001"),
        restock_date=payload.get("restock_date")
    )
