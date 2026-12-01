from fastapi import APIRouter, Depends, HTTPException, Request, Response
from typing import Optional
from ..models import (
    ProjectCreate, UserCreate, ProjectMembershipCreate, CapabilityCheckRequest,
    SessionLoginRequest, SessionSwitchRoleRequest
)
from ..services.auth_service import (
    create_project, list_projects, get_project,
    create_user, list_users, add_project_membership,
    get_project_memberships, check_capability
)
from ..services.session_service import (
    ALL_CANONICAL_ROLES, SESSION_COOKIE_NAME,
    clear_session, get_current_session, issue_role_session,
    require_roles, resolve_role_from_login
)

router = APIRouter(prefix="/api", tags=["Domain 1: Project & Authority"])


@router.post("/auth/session/login")
def api_session_login(data: SessionLoginRequest, request: Request, response: Response):
    try:
        canonical_role = resolve_role_from_login(role=data.role, email=data.email, phone=data.phone)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return issue_role_session(
        response=response,
        role=canonical_role,
        project_id=data.project_id,
        old_token=request.cookies.get(SESSION_COOKIE_NAME),
    )


@router.post("/auth/session/switch-role")
def api_session_switch_role(
    data: SessionSwitchRoleRequest,
    request: Request,
    response: Response,
    _session: dict = Depends(get_current_session),
):
    try:
        return issue_role_session(
            response=response,
            role=data.role,
            project_id=data.project_id,
            old_token=request.cookies.get(SESSION_COOKIE_NAME),
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/auth/session/me")
def api_session_me(session: dict = Depends(get_current_session)):
    return session


@router.post("/auth/session/logout")
def api_session_logout(request: Request, response: Response):
    return clear_session(response=response, token=request.cookies.get(SESSION_COOKIE_NAME))


@router.get("/projects")
def get_all_projects(_session: dict = Depends(require_roles(*ALL_CANONICAL_ROLES))):
    return list_projects()

@router.post("/projects")
def api_create_project(
    data: ProjectCreate,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER")),
):
    return create_project(data.name, data.code, data.client_name, data.start_date, data.target_finish_date, data.total_budget)

@router.get("/projects/{project_id}")
def api_get_project(
    project_id: str,
    _session: dict = Depends(require_roles(*ALL_CANONICAL_ROLES)),
):
    p = get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return p

@router.get("/users")
def get_all_users(_session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER"))):
    return list_users()

@router.post("/users")
def api_create_user(
    data: UserCreate,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER")),
):
    return create_user(data.user_id, data.name, data.email, data.phone, data.designation, data.org_id)

@router.get("/projects/{project_id}/members")
def get_members(
    project_id: str,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER")),
):
    return get_project_memberships(project_id)

@router.post("/projects/{project_id}/members")
def api_add_member(
    project_id: str,
    data: ProjectMembershipCreate,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER")),
):
    return add_project_membership(project_id, data.user_id, data.role, data.department, data.work_package_scope, data.custom_permissions)

@router.post("/auth/check-capability")
def api_check_capability(
    data: CapabilityCheckRequest,
    _session: dict = Depends(require_roles(*ALL_CANONICAL_ROLES)),
):
    return check_capability(data.project_id, data.user_id, data.permission, data.department)
