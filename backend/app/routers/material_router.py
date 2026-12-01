from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from ..models import (
    MaterialCreate, MaterialTransactionCreate, PurchaseRequestApproval,
    PurchaseRequestPeReview, MaterialRestockCreate
)
from ..services.material_service import (
    create_project_material, list_project_materials, record_material_transaction,
    pe_review_purchase_request, approve_purchase_request, record_material_restock,
    list_material_transactions, list_purchase_requests, get_low_stock_materials
)
from ..services.session_service import require_roles

router = APIRouter(prefix="/api", tags=["Domain 4: Materials"])

@router.get("/projects/{project_id}/materials")
def api_list_materials(
    project_id: str,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER", "FIELD_REPORTER")),
):
    return list_project_materials(project_id)

@router.get("/projects/{project_id}/materials/low-stock-alerts")
def api_get_low_stock_alerts(
    project_id: str,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER", "FIELD_REPORTER")),
):
    return get_low_stock_materials(project_id)

@router.post("/projects/{project_id}/materials")
def api_create_material(
    project_id: str,
    data: MaterialCreate,
    session: dict = Depends(require_roles("SCHEDULE_CONTROLLER", "PROJECT_ADMIN")),
):
    try:
        return create_project_material(
            project_id=project_id,
            code=data.code,
            name=data.name,
            unit_of_measure=data.unit_of_measure,
            planned_quantity=data.planned_quantity,
            minimum_threshold=data.minimum_threshold,
            reorder_quantity=data.reorder_quantity,
            unit_rate=data.unit_rate,
            recorded_by=session["user_id"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/projects/{project_id}/materials/transaction")
def api_record_transaction(
    project_id: str,
    data: MaterialTransactionCreate,
    session: dict = Depends(require_roles("FIELD_REPORTER", "SCHEDULE_CONTROLLER")),
):
    try:
        return record_material_transaction(
            material_id=data.material_id,
            project_id=project_id,
            transaction_type=data.transaction_type,
            quantity=data.quantity,
            activity_id=data.activity_id,
            recorded_by=session["user_id"],
            transaction_date=data.transaction_date,
            reason_or_reference=data.reason_or_reference
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/projects/{project_id}/materials/transactions")
def api_list_transactions(
    project_id: str,
    material_id: Optional[str] = None,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER", "FIELD_REPORTER")),
):
    return list_material_transactions(project_id, material_id)

@router.get("/projects/{project_id}/purchase-requests")
def api_list_purchase_requests(
    project_id: str,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER", "FIELD_REPORTER")),
):
    return list_purchase_requests(project_id)

@router.post("/purchase-requests/{request_id}/pe-review")
def api_pe_review_purchase_request(
    request_id: str,
    data: PurchaseRequestPeReview,
    session: dict = Depends(require_roles("SCHEDULE_CONTROLLER")),
):
    try:
        res = pe_review_purchase_request(
            request_id=request_id,
            planning_engineer_id=session["user_id"],
            adjusted_quantity=data.adjusted_quantity,
            pe_notes=data.pe_notes
        )
        if "error" in res:
            raise HTTPException(status_code=400, detail=res["error"])
        return res
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/purchase-requests/{request_id}/approve")
def api_approve_purchase_request(
    request_id: str,
    data: PurchaseRequestApproval,
    session: dict = Depends(require_roles("PROJECT_ADMIN")),
):
    res = approve_purchase_request(
        request_id=request_id,
        approved_by=session["user_id"],
        approved=data.approved,
        pm_notes=data.pm_notes
    )
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res

@router.post("/projects/{project_id}/materials/restock")
def api_restock_material(
    project_id: str,
    payload: dict,
    session: dict = Depends(require_roles("FIELD_REPORTER")),
):
    try:
        qty = float(payload.get("quantity", 0))
        if qty < 0:
            raise HTTPException(status_code=400, detail="Restock quantity cannot be negative")
        return record_material_restock(
            material_id=payload.get("material_id"),
            project_id=project_id,
            quantity=qty,
            challan_no=payload.get("challan_no", "CH-GEN"),
            supplier_name=payload.get("supplier_name", "Supplier Co."),
            supervisor_id=session["user_id"],
            restock_date=payload.get("restock_date")
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
