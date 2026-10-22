import pytest
from backend.app.database import init_db
from backend.app.seed_data import seed_project_data
from backend.app.services.auth_service import check_capability, get_project_memberships, add_project_membership


def test_capability_permissions():
    project_id = "proj-nh48-bridge"

    # Planning Engineer has CREATE_BASELINE & APPROVE_FIELD_PROGRESS
    pe_check = check_capability(project_id, "PE-001", "CREATE_BASELINE")
    assert pe_check["authorized"] is True

    pe_check2 = check_capability(project_id, "PE-001", "APPROVE_FIELD_PROGRESS")
    assert pe_check2["authorized"] is True

    # Planning Engineer cannot approve material purchase requests (PM domain)
    pe_check3 = check_capability(project_id, "PE-001", "APPROVE_MATERIAL_REQUEST")
    assert pe_check3["authorized"] is False

    # Site Supervisor can submit updates and request restock
    ss_check = check_capability(project_id, "SS-001", "SUBMIT_FIELD_UPDATE")
    assert ss_check["authorized"] is True

    ss_check2 = check_capability(project_id, "SS-001", "REQUEST_RESTOCK")
    assert ss_check2["authorized"] is True

    # Project Manager has ALLOCATE_BUDGET & APPROVE_MATERIAL_REQUEST
    pm_check = check_capability(project_id, "PM-001", "APPROVE_MATERIAL_REQUEST")
    assert pm_check["authorized"] is True

    # Gang Leader has SUBMIT_MUSTER
    gl_check = check_capability(project_id, "GL-001", "SUBMIT_MUSTER")
    assert gl_check["authorized"] is True

def test_dynamic_multi_role_membership():
    project_id = "proj-nh48-bridge"
    # User holding dual roles (e.g. in small project, PM also acts as Planning Engineer)
    add_project_membership(project_id, "PM-001", "PLANNING_ENGINEER", department="Planning")

    # Now PM-001 should also have CREATE_BASELINE
    pm_dual = check_capability(project_id, "PM-001", "CREATE_BASELINE")
    assert pm_dual["authorized"] is True
