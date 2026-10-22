import pytest
from backend.app.database import init_db
from backend.app.seed_data import seed_project_data
from backend.app.services.schedule_service import (
    get_wbs_tree, get_all_activities, freeze_baseline, get_baselines,
    create_schedule_commit, get_schedule_commits, get_commit_diff, get_activity_blame,
    get_activity_traceability, import_schedule_from_csv, import_schedule_from_xer
)


def test_wbs_hierarchy_and_rollups():
    project_id = "proj-nh48-bridge"
    tree = get_wbs_tree(project_id)
    assert len(tree) >= 1
    root = tree[0]
    assert root["level"] == 1
    assert len(root["children"]) >= 3 # Foundation, Substructure, Superstructure

def test_git_style_schedule_versioning():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)
    p14_conc = next(a for a in activities if a["code"] == "ACT-P14-CONC")

    # Planning Engineer creates a commit revising finish date due to rain
    baselines = get_baselines(project_id)
    baseline_id = baselines[0]["baseline_id"]

    commit_res = create_schedule_commit(
        project_id=project_id,
        baseline_id=baseline_id,
        author_id="PE-001",
        author_name="Ananya Deshmukh (Planning Engineer)",
        commit_message="Shift Pier 14 Concreting by 3 days due to rain",
        reason="Rain-related delay on shuttering staging",
        variation_order_ref="VO-RAIN-001",
        changes=[{
            "activity_id": p14_conc["activity_id"],
            "field": "planned_finish",
            "new_value": "2026-10-20"
        }]
    )

    assert commit_res["commit_id"].startswith("rev-")
    assert commit_res["diff_count"] == 1
    assert commit_res["diffs"][0]["old_value"] == "2026-10-17"
    assert commit_res["diffs"][0]["new_value"] == "2026-10-20"

    # Verify Git Diff View
    diff_data = get_commit_diff(commit_res["commit_id"])
    assert len(diff_data["diffs"]) == 1
    assert diff_data["diffs"][0]["field_name"] == "planned_finish"

    # Verify Git Blame View
    blame = get_activity_blame(p14_conc["activity_id"])
    assert len(blame["blame_history"]) >= 1
    assert blame["blame_history"][0]["author_name"] == "Ananya Deshmukh (Planning Engineer)"
    assert blame["blame_history"][0]["reason"] == "Rain-related delay on shuttering staging"

def test_schedule_importers():
    project_id = "proj-nh48-bridge"

    # 1. Test CSV Import
    csv_sample = """wbs_code,level,wbs_title,activity_code,activity_title,planned_start,planned_finish,duration_days,critical_path,measurement_method,planned_qty,unit,spatial_tag
1.4,2,Ancillary Works,ACT-ANC-01,Crash Barrier Installation,2026-11-01,2026-11-10,9,0,QUANTITY,200,RM,Main Viaduct
"""
    csv_res = import_schedule_from_csv(project_id, csv_sample)
    assert csv_res["status"] == "success"
    assert csv_res["imported_activities"] == 1

    # 2. Test XER Import
    xer_sample = """ERMHDR	21.12	2026-10-02	XER	TEST
%T	PROJWBS
%F	wbs_id	proj_id	parent_wbs_id	wbs_short_name	wbs_name
%R	501	1	0	WBS-LIGHT	Highway Lighting Works
%T	TASK
%F	task_id	proj_id	wbs_id	task_code	task_name	target_start_date	target_end_date	target_drtn_hr_cnt
%R	601	1	501	ACT-LIGHT-01	Mast Pole Erection	2026-11-12 08:00	2026-11-18 17:00	48.0
%E
"""
    xer_res = import_schedule_from_xer(project_id, xer_sample)
    assert xer_res["status"] == "success"
    assert xer_res["imported_tasks"] == 1

def test_central_data_relationship_traceability_360():
    project_id = "proj-nh48-bridge"
    activities = get_all_activities(project_id)
    p14_conc = next(a for a in activities if a["code"] == "ACT-P14-CONC")

    trace = get_activity_traceability(p14_conc["activity_id"])
    assert trace is not None
    assert trace["activity"]["code"] == "ACT-P14-CONC"
    assert "planned_summary" in trace
    assert "actual_summary" in trace
    assert trace["planned_summary"]["measurement_method"] == "QUANTITY"
    assert trace["planned_summary"]["planned_quantity"] == 65.0
    assert "field_execution_logs" in trace
    assert "material_consumptions" in trace
    assert "hindrance_records" in trace
    assert "schedule_git_revisions" in trace
