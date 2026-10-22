import pytest
from backend.app.database import init_db
from backend.app.seed_data import seed_project_data
from backend.app.services.labour_service import (
    get_wage_rates, submit_gang_muster, verify_gang_muster, list_gang_musters
)


def test_daily_muster_and_wage_approval():
    project_id = "proj-nh48-bridge"
    rates = get_wage_rates(project_id)

    assert rates["UNSKILLED"] == 650.0
    assert rates["SEMI_SKILLED"] == 850.0
    assert rates["SKILLED"] == 1200.0

    # Gang Leader submits headcount: 10 unskilled, 5 semi-skilled, 4 skilled
    # Wage = (10*650) + (5*850) + (4*1200) = 6500 + 4250 + 4800 = 15550.0
    muster = submit_gang_muster(
        project_id=project_id,
        gang_leader_id="GL-001",
        gang_name="Raj Structural Gang #1",
        muster_date="2026-10-02",
        unskilled_count=10,
        semi_skilled_count=5,
        skilled_count=4
    )

    assert muster["total_workers"] == 19
    assert muster["calculated_total_wage"] == 15550.0
    assert muster["status"] == "PENDING_VERIFICATION"

    # Planning Engineer verifies and accepts payment request
    v_res = verify_gang_muster(
        muster_id=muster["muster_id"],
        verified_by="PE-001",
        approved=True
    )

    assert v_res["status"] == "APPROVED_FOR_PAYMENT"
    assert v_res["total_wage_amount"] == 15550.0
