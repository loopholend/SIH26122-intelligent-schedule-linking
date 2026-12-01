import base64
import hashlib
import hmac
import json
import os
import secrets
import time
import uuid
from typing import Callable, Dict, Iterable, List, Optional, Set, Tuple

from fastapi import Depends, HTTPException, Request, Response

from ..database import get_db_connection

SESSION_COOKIE_NAME = "sih_session"
SESSION_TTL_SECONDS = 86400
_SECRET_KEY = (os.getenv("SESSION_SECRET") or secrets.token_urlsafe(32)).encode("utf-8")

CANONICAL_ROLE_MAP: Dict[str, str] = {
    "EXECUTIVE_AUDITOR": "EXECUTIVE_AUDITOR",
    "EXECUTIVE_CLIENT": "EXECUTIVE_AUDITOR",
    "PROJECT_ADMIN": "PROJECT_ADMIN",
    "PROJECT_MANAGER": "PROJECT_ADMIN",
    "SCHEDULE_CONTROLLER": "SCHEDULE_CONTROLLER",
    "PLANNING_ENGINEER": "SCHEDULE_CONTROLLER",
    "DESIGN_AUTHORITY": "DESIGN_AUTHORITY",
    "DESIGN_ENGINEER": "DESIGN_AUTHORITY",
    "SAFETY_INSPECTOR": "SAFETY_INSPECTOR",
    "SAFETY_OFFICER": "SAFETY_INSPECTOR",
    "FIELD_REPORTER": "FIELD_REPORTER",
    "SITE_SUPERVISOR": "FIELD_REPORTER",
    "CREW_LEAD": "CREW_LEAD",
    "GANG_LEADER": "CREW_LEAD",
}

ROLE_PROFILES: Dict[str, Dict[str, object]] = {
    "EXECUTIVE_AUDITOR": {
        "user_id": "EX-001",
        "name": "Rajesh Sharma",
        "display_role": "Minister / Govt Client",
        "legacy_role": "EXECUTIVE_CLIENT",
        "emails": {"rajesh.sharma@nhai.gov.in"},
        "phones": {"9876501005", "+91-9811022334", "9811022334"},
        "permitted_views": ["macro-progress", "progress-graphs", "budget-summary", "delay-risk"],
        "capabilities": ["VIEW_PROJECT", "VIEW_ALL_PROGRESS", "VIEW_SCHEDULE", "VIEW_SAFETY", "DEMAND_AUDIT"],
    },
    "PROJECT_ADMIN": {
        "user_id": "PM-001",
        "name": "Vikram Malhotra",
        "display_role": "Project Manager / Contractor Head",
        "legacy_role": "PROJECT_MANAGER",
        "emails": {"vikram.malhotra@ltengineering.com", "vikram.m@lntecc.com"},
        "phones": {"9876501004", "+91-9822033445", "9822033445"},
        "permitted_views": ["project-health", "progress-graphs", "dept-budgets", "reorder-approvals", "manage-members"],
        "capabilities": [
            "VIEW_PROJECT", "VIEW_ALL_PROGRESS", "ALLOCATE_BUDGET",
            "APPROVE_MATERIAL_REQUEST", "VIEW_MATERIALS", "VIEW_LABOUR",
            "VIEW_SAFETY", "APPROVE_SCHEDULE_CHANGE",
        ],
    },
    "SCHEDULE_CONTROLLER": {
        "user_id": "PE-001",
        "name": "Ananya Deshmukh",
        "display_role": "Planning Engineer",
        "legacy_role": "PLANNING_ENGINEER",
        "emails": {"ananya.deshmukh@ltengineering.com", "ananya.d@lntecc.com"},
        "phones": {"9876501000", "+91-9833044556", "9833044556"},
        "permitted_views": [
            "master-schedule", "progress-graphs", "schedule-revisions", "ai-review-inbox",
            "reorder-reviews", "material-master", "wage-approvals", "hindrance-register", "onboard-team",
        ],
        "capabilities": [
            "CREATE_BASELINE", "VIEW_WBS", "REVIEW_AI_MATCH", "APPROVE_FIELD_PROGRESS",
            "VIEW_LABOUR_REQUEST", "APPROVE_LABOUR_REQUEST", "CREATE_SCHEDULE_REVISION",
            "VIEW_SCHEDULE", "RECORD_HINDRANCE",
        ],
    },
    "DESIGN_AUTHORITY": {
        "user_id": "DE-001",
        "name": "Dr. S. K. Roy",
        "display_role": "Architect / Structural Engineer",
        "legacy_role": "DESIGN_ENGINEER",
        "emails": {"skroy@ltengineering.com", "sk.roy@consultants.in"},
        "phones": {"9876501006", "+91-9844055667", "9844055667"},
        "permitted_views": ["construction-drawings", "site-photo-verification", "rfi-inbox"],
        "capabilities": [
            "VIEW_PROJECT", "VIEW_WBS", "VIEW_SCHEDULE", "VIEW_ALL_PROGRESS",
            "UPLOAD_IFC_DRAWING", "RESPOND_RFI", "APPROVE_STRUCTURAL_TEST",
        ],
    },
    "SAFETY_INSPECTOR": {
        "user_id": "SO-001",
        "name": "Rakesh Singh",
        "display_role": "Safety Officer / Guard",
        "legacy_role": "SAFETY_OFFICER",
        "emails": {"rakesh.singh@ltengineering.com", "rakesh.safety@lntecc.com"},
        "phones": {"9876501003", "+91-9855066778", "9855066778"},
        "permitted_views": ["send-stop-work", "my-sent-alerts"],
        "capabilities": ["CREATE_SAFETY_ALERT", "INSPECT_SAFETY", "VIEW_SAFETY", "ISSUE_STOP_WORK", "REQUEST_PPE_REPLACEMENT"],
    },
    "FIELD_REPORTER": {
        "user_id": "SS-001",
        "name": "Amit Verma",
        "display_role": "Site Supervisor / Junior Engineer",
        "legacy_role": "SITE_SUPERVISOR",
        "emails": {"amit.verma@ltengineering.com", "amit.verma@lntecc.com"},
        "phones": {"9876501001", "+91-9866077889", "9866077889"},
        "permitted_views": ["daily-progress", "material-consumption", "restock-material", "safety-alerts-inbox"],
        "capabilities": [
            "SUBMIT_FIELD_UPDATE", "START_ACTIVITY", "COMPLETE_ACTIVITY",
            "REPORT_QUANTITY", "REPORT_MATERIAL_USAGE", "REQUEST_RESTOCK",
            "RECEIVE_SAFETY_ALERT", "ESCALATE_HINDRANCE",
        ],
    },
    "CREW_LEAD": {
        "user_id": "GL-001",
        "name": "Ramdas Manjhi",
        "display_role": "Subcontractor / Labor Gang Leader",
        "legacy_role": "GANG_LEADER",
        "emails": {"ramdas.crew@rajstruct.in"},
        "phones": {"9876501002", "+91-9877088990", "9877088990"},
        "permitted_views": ["daily-muster", "payment-requests", "assigned-work"],
        "capabilities": ["SUBMIT_MUSTER", "VIEW_ASSIGNED_WORK", "SUBMIT_PAYMENT_REQUEST"],
    },
}

ALL_CANONICAL_ROLES: Tuple[str, ...] = tuple(ROLE_PROFILES.keys())


def normalize_role(role_key: Optional[str]) -> str:
    """Resolve any role alias to its canonical SIH26122 role identifier."""
    if not role_key:
        raise ValueError("Role is required")
    key = role_key.strip().upper()
    canonical = CANONICAL_ROLE_MAP.get(key)
    if not canonical:
        raise ValueError(f"Unsupported role '{role_key}'")
    return canonical


def role_aliases(role_key: Optional[str]) -> Set[str]:
    """Return both canonical and legacy role identifiers for DB compatibility."""
    if not role_key:
        return set()
    try:
        canonical = normalize_role(role_key)
    except ValueError:
        return {role_key.strip().upper()}
    legacy = str(ROLE_PROFILES[canonical]["legacy_role"])
    return {canonical, legacy}


def resolve_role_from_login(role: Optional[str] = None, email: Optional[str] = None, phone: Optional[str] = None) -> str:
    """Resolve canonical role from login role button, office email, or field phone."""
    if role:
        return normalize_role(role)
    if email:
        email_lower = email.strip().lower()
        for canonical, prof in ROLE_PROFILES.items():
            if email_lower in prof["emails"]:
                return canonical
        return "SCHEDULE_CONTROLLER"
    if phone:
        clean = phone.strip()
        for canonical, prof in ROLE_PROFILES.items():
            if clean in prof["phones"]:
                return canonical
        return "FIELD_REPORTER"
    raise ValueError("Provide a role, email, or phone number to authenticate.")


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _b64url_decode(val: str) -> bytes:
    pad = "=" * ((4 - len(val) % 4) % 4)
    return base64.urlsafe_b64decode(val + pad)


def sign_session_token(payload: dict) -> str:
    """Produce an HMAC-SHA256 signed session cookie value."""
    body = _b64url_encode(json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8"))
    sig = hmac.new(_SECRET_KEY, body.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{body}.{sig}"


def verify_session_token(token: Optional[str]) -> Optional[dict]:
    """Validate HMAC signature and expiration without hitting DB yet."""
    if not token or "." not in token:
        return None
    try:
        body, sig = token.rsplit(".", 1)
        expected_sig = hmac.new(_SECRET_KEY, body.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected_sig):
            return None
        payload = json.loads(_b64url_decode(body).decode("utf-8"))
        if payload.get("exp", 0) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def _build_session_response(payload: dict) -> dict:
    canonical = normalize_role(payload["role"])
    profile = ROLE_PROFILES[canonical]
    views: List[str] = list(profile["permitted_views"])
    return {
        "authenticated": True,
        "session_id": payload["sid"],
        "role": canonical,
        "legacy_role": profile["legacy_role"],
        "user_id": payload["user_id"],
        "name": profile["name"],
        "display_role": profile["display_role"],
        "project_id": payload.get("project_id") or "proj-nh48-bridge",
        "permitted_views": views,
        "default_view": views[0],
        "capabilities": list(profile["capabilities"]),
    }


def _deactivate_session_id(session_id: Optional[str]) -> None:
    if not session_id:
        return
    conn = get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute("UPDATE auth_sessions SET is_active = 0 WHERE session_id = ?", (session_id,))
        conn.commit()
    finally:
        conn.close()


def issue_role_session(
    response: Response,
    role: str,
    project_id: Optional[str] = "proj-nh48-bridge",
    old_token: Optional[str] = None,
) -> dict:
    """Revoke any previous session cookie and issue a fresh signed HttpOnly session cookie."""
    canonical = normalize_role(role)
    profile = ROLE_PROFILES[canonical]

    old_payload = verify_session_token(old_token)
    if old_payload:
        _deactivate_session_id(old_payload.get("sid"))

    sid = f"sess-{uuid.uuid4().hex[:12]}"
    now = int(time.time())
    payload = {
        "sid": sid,
        "role": canonical,
        "user_id": str(profile["user_id"]),
        "project_id": project_id or "proj-nh48-bridge",
        "iat": now,
        "exp": now + SESSION_TTL_SECONDS,
    }

    conn = get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO auth_sessions (session_id, user_id, role, project_id, is_active)
            VALUES (?, ?, ?, ?, 1)
            """,
            (sid, payload["user_id"], canonical, payload["project_id"]),
        )
        conn.commit()
    finally:
        conn.close()

    token = sign_session_token(payload)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=SESSION_TTL_SECONDS,
        secure=False,
    )
    return _build_session_response(payload)


def clear_session(response: Response, token: Optional[str]) -> dict:
    """Revoke active session row and delete HttpOnly cookie."""
    payload = verify_session_token(token)
    if payload:
        _deactivate_session_id(payload.get("sid"))
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/", samesite="lax")
    return {"authenticated": False, "logged_out": True}


def get_current_session(request: Request) -> dict:
    """FastAPI dependency: verify signed session cookie and confirm active DB session."""
    token = request.cookies.get(SESSION_COOKIE_NAME)
    payload = verify_session_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Authentication session missing, invalid, or expired.")

    conn = get_db_connection()
    try:
        row = conn.cursor().execute(
            "SELECT session_id, role, user_id, is_active FROM auth_sessions WHERE session_id = ?",
            (payload["sid"],),
        ).fetchone()
    finally:
        conn.close()

    if not row or not row["is_active"]:
        raise HTTPException(status_code=401, detail="Session has been revoked or superseded by a role switch.")

    canonical = normalize_role(row["role"])
    if canonical != normalize_role(payload.get("role")):
        raise HTTPException(status_code=401, detail="Session role mismatch.")

    return _build_session_response(payload)


def require_roles(*allowed_roles: str) -> Callable[[dict], dict]:
    """FastAPI dependency factory enforcing strict per-role jurisdiction boundaries."""
    allowed_canonical = {normalize_role(r) for r in (allowed_roles or ALL_CANONICAL_ROLES)}

    def _checker(session: dict = Depends(get_current_session)) -> dict:
        if session["role"] not in allowed_canonical:
            raise HTTPException(
                status_code=403,
                detail=f"Jurisdiction Denied: Role '{session['role']}' is not authorized to access this resource.",
            )
        return session

    return _checker
