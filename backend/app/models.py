from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# Domain 1: Project & Users / Authority
class ProjectCreate(BaseModel):
    name: str
    code: str
    client_name: str
    start_date: str
    target_finish_date: str
    total_budget: float

class ProjectResponse(BaseModel):
    project_id: str
    name: str
    code: str
    client_name: str
    start_date: str
    target_finish_date: str
    total_budget: float
    status: str
    created_at: Optional[str] = None

class UserCreate(BaseModel):
    user_id: str
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    designation: Optional[str] = None
    org_id: Optional[str] = None

class ProjectMembershipCreate(BaseModel):
    project_id: str
    user_id: str
    role: str
    department: Optional[str] = None
    work_package_scope: Optional[str] = None
    custom_permissions: Optional[List[str]] = None

class CapabilityCheckRequest(BaseModel):
    project_id: str
    user_id: str
    permission: str
    department: Optional[str] = None

# Domain 2: Planning & Schedule
class WBSNodeCreate(BaseModel):
    project_id: str
    parent_id: Optional[str] = None
    wbs_code: str
    level: int
    title: str
    spatial_tag: Optional[str] = None
    weightage_percent: float = 1.0

class ActivityCreate(BaseModel):
    wbs_node_id: str
    code: str
    title: str
    planned_start: str
    planned_finish: str
    planned_duration_days: float
    is_critical_path: bool = False
    measurement_method: str = "PERCENTAGE" # PERCENTAGE, QUANTITY, MILESTONE
    planned_quantity: float = 100.0
    quantity_unit: str = "%"
    dependencies: Optional[List[str]] = []

class ActivityUpdate(BaseModel):
    title: Optional[str] = None
    planned_start: Optional[str] = None
    planned_finish: Optional[str] = None
    planned_duration_days: Optional[float] = None
    is_critical_path: Optional[bool] = None

class BaselineFreezeRequest(BaseModel):
    project_id: str
    version_name: str
    created_by: str

class ScheduleCommitCreate(BaseModel):
    project_id: str
    baseline_id: str
    author_id: str
    author_name: str
    commit_message: str
    reason: str
    variation_order_ref: Optional[str] = None
    changes: List[Dict[str, Any]] # [{'activity_id': '...', 'field': 'planned_finish', 'new_value': '...'}]

# Domain 3: Field Execution / Progress
class FieldLogSubmit(BaseModel):
    project_id: str
    raw_input_text: str
    logged_by: str
    audio_url: Optional[str] = None
    photo_evidence_url: Optional[str] = None
    spatial_reference: Optional[str] = None

class FieldLogVerifyRequest(BaseModel):
    log_id: str
    verified_by: str
    approved: bool
    override_activity_id: Optional[str] = None
    progress_reported_percent: Optional[float] = None
    quantity_reported: Optional[float] = None
    planner_notes: Optional[str] = None

# Domain 4: Materials
class MaterialCreate(BaseModel):
    project_id: str
    code: str
    name: str
    unit_of_measure: str
    planned_quantity: float
    minimum_threshold: float
    reorder_quantity: float
    unit_rate: float

class MaterialTransactionCreate(BaseModel):
    material_id: str
    project_id: str
    transaction_type: str # OPENING_STOCK, RECEIPT, CONSUMPTION, ADJUSTMENT, REJECTION, RESTOCK
    quantity: float
    activity_id: Optional[str] = None
    recorded_by: str
    transaction_date: str
    reason_or_reference: Optional[str] = None

class PurchaseRequestApproval(BaseModel):
    request_id: str
    approved_by: str
    approved: bool
    pm_notes: Optional[str] = None

# Domain 5: Labour
class WageRateSet(BaseModel):
    project_id: str
    skill_category: str # UNSKILLED, SEMI_SKILLED, SKILLED
    daily_wage_rate: float
    effective_date: str

class GangMusterSubmit(BaseModel):
    project_id: str
    gang_leader_id: str
    gang_name: str
    wbs_node_id: Optional[str] = None
    muster_date: str
    unskilled_count: int = 0
    semi_skilled_count: int = 0
    skilled_count: int = 0

class GangMusterVerify(BaseModel):
    muster_id: str
    verified_by: str
    approved: bool

# Domain 6: Safety / Hindrance
class SafetyAlertCreate(BaseModel):
    project_id: str
    safety_officer_id: str
    wbs_node_id: Optional[str] = None
    location_tag: Optional[str] = None
    photo_evidence_url: Optional[str] = None
    description: str
    severity: str # LOW, MEDIUM, CRITICAL_STOP_WORK

class SafetyAlertSupervisorResponse(BaseModel):
    alert_id: str
    supervisor_id: str
    action: str # RESOLVE_LOCALLY or ESCALATE_TO_PLANNER
    supervisor_notes: str

class HindranceCreate(BaseModel):
    project_id: str
    activity_id: str
    source_safety_alert_id: Optional[str] = None
    start_datetime: str
    end_datetime: Optional[str] = None
    reason: str
    description: str
    reported_by: str
    affected_location: str
    estimated_delay_days: float = 0.0
    evidence_url: Optional[str] = None
    mitigation_action: Optional[str] = None
    responsibility_classification: Optional[str] = "UNASSIGNED"
