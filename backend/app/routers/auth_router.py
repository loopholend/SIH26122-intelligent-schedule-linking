from fastapi import APIRouter, HTTPException
from typing import Optional
from ..models import ProjectCreate, UserCreate, ProjectMembershipCreate, CapabilityCheckRequest
from ..services.auth_service import (
    create_project, list_projects, get_project,
    create_user, list_users, add_project_membership,
    get_project_memberships, check_capability
)

router = APIRouter(prefix="/api", tags=["Domain 1: Project & Authority"])

@router.get("/projects")
def get_all_projects():
    return list_projects()

@router.post("/projects")
def api_create_project(data: ProjectCreate):
    return create_project(data.name, data.code, data.client_name, data.start_date, data.target_finish_date, data.total_budget)

@router.get("/projects/{project_id}")
def api_get_project(project_id: str):
    p = get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return p

@router.get("/users")
def get_all_users():
    return list_users()

@router.post("/users")
def api_create_user(data: UserCreate):
    return create_user(data.user_id, data.name, data.email, data.phone, data.designation, data.org_id)

@router.get("/projects/{project_id}/members")
def get_members(project_id: str):
    return get_project_memberships(project_id)

@router.post("/projects/{project_id}/members")
def api_add_member(project_id: str, data: ProjectMembershipCreate):
    return add_project_membership(project_id, data.user_id, data.role, data.department, data.work_package_scope, data.custom_permissions)

@router.post("/auth/check-capability")
def api_check_capability(data: CapabilityCheckRequest):
    return check_capability(data.project_id, data.user_id, data.permission, data.department)
