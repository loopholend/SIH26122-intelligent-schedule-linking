import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database import init_db
from backend.app.seed_data import seed_project_data

client = TestClient(app)


def test_workflow_1_end_to_end_chain():
    """
    Tests Workflow 1:
    Supervisor reports actual work -> AI extracts -> AI matches WBS -> Planner verifies ->
    Actual progress updates -> Progress bar changes -> Material consumption recorded ->
    Threshold crossed -> Purchase Request generated -> PM approves.
    """
    res = client.post("/api/demo/run-workflow-1?project_id=proj-nh48-bridge")
    assert res.status_code == 200
    data = res.json()
    assert data["completed_successfully"] is True
    assert len(data["steps"]) >= 6

def test_workflow_2_safety_escalation_chain():
    """
    Tests Workflow 2:
    Safety Officer -> Stop Work Alert -> Site Supervisor -> Escalation ->
    Planning Engineer -> Hindrance -> Affected activity -> Schedule impact.
    """
    res = client.post("/api/demo/run-workflow-2?project_id=proj-nh48-bridge")
    assert res.status_code == 200
    data = res.json()
    assert data["completed_successfully"] is True
    assert len(data["steps"]) == 3

def test_workflow_3_labour_muster_chain():
    """
    Tests Workflow 3:
    Gang Leader -> Daily Muster -> Unskilled/Semi-skilled/Skilled ->
    Automatic wage calculation -> Planning Engineer verification -> Payment approval status.
    """
    res = client.post("/api/demo/run-workflow-3?project_id=proj-nh48-bridge")
    assert res.status_code == 200
    data = res.json()
    assert data["completed_successfully"] is True
    assert len(data["steps"]) == 3
