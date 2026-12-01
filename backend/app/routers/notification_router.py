from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from ..models import NotificationCreate
from ..services.notification_service import (
    create_notification, get_notifications, mark_notification_read, mark_all_notifications_read
)
from ..services.session_service import get_current_session, require_roles

router = APIRouter(prefix="/api", tags=["Notifications"])

@router.get("/projects/{project_id}/notifications")
def api_get_notifications(
    project_id: str,
    unread_only: bool = False,
    limit: int = 50,
    session: dict = Depends(get_current_session),
):
    return get_notifications(
        project_id=project_id,
        user_id=session["user_id"],
        role=session["role"],
        unread_only=unread_only,
        limit=limit
    )

@router.post("/notifications/{notification_id}/mark-read")
def api_mark_notification_read(
    notification_id: str,
    session: dict = Depends(get_current_session),
):
    res = mark_notification_read(
        notification_id,
        user_id=session["user_id"],
        role=session["role"],
    )
    if "error" in res:
        raise HTTPException(status_code=403, detail=res["error"])
    return res

@router.post("/projects/{project_id}/notifications/mark-all-read")
def api_mark_all_read(
    project_id: str,
    session: dict = Depends(get_current_session),
):
    return mark_all_notifications_read(
        project_id=project_id,
        user_id=session["user_id"],
        role=session["role"],
    )

@router.post("/projects/{project_id}/notifications")
def api_create_notification(
    project_id: str,
    data: NotificationCreate,
    _session: dict = Depends(require_roles("PROJECT_ADMIN", "SCHEDULE_CONTROLLER", "SAFETY_INSPECTOR")),
):
    return create_notification(
        project_id=project_id,
        title=data.title,
        message=data.message,
        notification_type=data.notification_type,
        severity=data.severity or "INFO",
        recipient_user_id=data.recipient_user_id,
        recipient_role=data.recipient_role,
        metadata=data.metadata
    )
