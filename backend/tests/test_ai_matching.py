import pytest
from backend.app.database import init_db
from backend.app.seed_data import seed_project_data
from backend.app.services.ai_extractor_service import extract_entities_from_text, rank_wbs_candidates
from backend.app.services.schedule_service import get_all_activities
from backend.app.services.progress_service import submit_field_execution_log, verify_field_execution_log


def test_vernacular_hinglish_extraction():
    raw_text = "Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua."
    extracted = extract_entities_from_text(raw_text)

    assert extracted["location"] == "Pier 14"
    assert extracted["activity"] == "Shuttering"
    assert extracted["status"] == "COMPLETED"
    assert extracted["time"] == "16:00"
    assert extracted["hindrance"] == "Rain"
    assert extracted["next_activity"] == "Concrete"

def test_candidate_ranking_and_confidence():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)

    raw_text = "Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua."
    extracted = extract_entities_from_text(raw_text)

    candidates = rank_wbs_candidates(extracted, activities)
    assert len(candidates) >= 2

    top = candidates[0]
    # Pier 14 Shuttering should be top candidate
    assert "Pier 14" in top["spatial_tag"]
    assert "Shuttering" in top["title"]
    assert top["confidence_score"] >= 0.85 # High confidence!

    # Candidate 2 (e.g. Pier 15 Shuttering) should have significantly lower confidence
    candidate_2 = candidates[1]
    assert candidate_2["confidence_score"] < top["confidence_score"]

def test_planner_verification_and_measurement_methods():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)

    # 1. Test QUANTITY measurement method update
    # P1 Tremie Concrete Pour (Planned: 55.0 m³, method: QUANTITY)
    p1_conc = next(a for a in activities if a["code"] == "ACT-P1-CONC")
    log_res = submit_field_execution_log(
        project_id=project_id,
        raw_input_text="Pile P1 tremie concrete pouring 40 m3 complete ho gaya",
        logged_by="SS-001"
    )

    verify_res = verify_field_execution_log(
        log_id=log_res["log_id"],
        verified_by="PE-001",
        approved=True,
        override_activity_id=p1_conc["activity_id"],
        quantity_reported=40.0
    )

    assert verify_res["verification_status"] == "APPROVED"
    assert verify_res["new_quantity_completed"] == 40.0
    # 40 / 55 = 72.73%
    assert verify_res["new_progress_percentage"] == 72.73
    assert verify_res["activity_status"] == "IN_PROGRESS"
