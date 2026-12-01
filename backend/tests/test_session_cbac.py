from fastapi.testclient import TestClient

from backend.app.main import app


def test_unauthenticated_and_tampered_cookies_rejected():
    client = TestClient(app)

    # No session cookie -> 401
    assert client.get("/api/projects/proj-nh48-bridge/department-budgets").status_code == 401
    assert client.get("/api/auth/session/me").status_code == 401
    assert client.post(
        "/api/projects/proj-nh48-bridge/department-budgets/allocate",
        json={"project_id": "proj-nh48-bridge", "department": "LABOUR", "amount": 5000.0},
    ).status_code == 401

    # Tampered/forged cookie -> 401
    client.cookies.set("sih_session", "forgedpayload.deadbeef123456")
    assert client.get("/api/auth/session/me").status_code == 401
    assert client.get("/api/projects/proj-nh48-bridge/materials").status_code == 401


def test_role_switch_rotates_cookie_revokes_old_and_blocks_cross_jurisdiction():
    client = TestClient(app)
    pid = "proj-nh48-bridge"

    # 1. Login as PROJECT_ADMIN
    res_login = client.post("/api/auth/session/login", json={"role": "PROJECT_ADMIN", "project_id": pid})
    assert res_login.status_code == 200
    assert res_login.json()["role"] == "PROJECT_ADMIN"
    pm_cookie = client.cookies.get("sih_session")
    assert pm_cookie is not None
    assert "HttpOnly" in res_login.headers.get("set-cookie", "")

    # PM can access PM budgets
    assert client.get(f"/api/projects/{pid}/department-budgets").status_code == 200
    assert client.post(
        f"/api/projects/{pid}/department-budgets/allocate",
        json={"project_id": pid, "department": "LABOUR", "amount": 1000.0},
    ).status_code == 200

    # PM cannot perform Planning Engineer / Crew / Field / Safety mutations -> 403
    assert client.post(
        f"/api/projects/{pid}/field-logs",
        json={"project_id": pid, "raw_input_text": "Pier 14 done", "logged_by": "PM-001"},
    ).status_code == 403
    assert client.post(
        f"/api/projects/{pid}/safety/alerts",
        json={"project_id": pid, "safety_officer_id": "PM-001", "description": "Hazard", "severity": "MEDIUM"},
    ).status_code == 403
    assert client.post(
        f"/api/projects/{pid}/labour/muster",
        json={
            "project_id": pid,
            "gang_leader_id": "PM-001",
            "gang_name": "PM Gang",
            "muster_date": "2026-11-30",
            "unskilled_count": 2,
        },
    ).status_code == 403

    # 2. Switch role via dropdown API to CREW_LEAD (Gang Leader)
    res_switch = client.post("/api/auth/session/switch-role", json={"role": "CREW_LEAD", "project_id": pid})
    assert res_switch.status_code == 200
    assert res_switch.json()["role"] == "CREW_LEAD"
    crew_cookie = client.cookies.get("sih_session")
    assert crew_cookie is not None
    assert crew_cookie != pm_cookie

    # Replay attempt using captured old PROJECT_ADMIN cookie MUST FAIL (revoked!)
    replay_client = TestClient(app)
    replay_client.cookies.set("sih_session", pm_cookie)
    assert replay_client.get(f"/api/projects/{pid}/department-budgets").status_code == 401
    assert replay_client.get("/api/auth/session/me").status_code == 401

    # 3. With new CREW_LEAD cookie, CREW_LEAD CAN access own muster functions
    muster_res = client.post(
        f"/api/projects/{pid}/labour/muster",
        json={
            "project_id": pid,
            "gang_leader_id": "GL-001",
            "gang_name": "Gang Alpha",
            "muster_date": "2026-11-30",
            "unskilled_count": 3,
            "semi_skilled_count": 1,
            "skilled_count": 1,
        },
    )
    assert muster_res.status_code == 200
    muster_id = muster_res.json()["muster_id"]

    # 4. CREW_LEAD MUST get 403 Forbidden on other jurisdictions!
    assert client.get(f"/api/projects/{pid}/department-budgets").status_code == 403
    assert client.post(
        f"/api/projects/{pid}/department-budgets/allocate",
        json={"project_id": pid, "department": "LABOUR", "amount": 5000.0},
    ).status_code == 403
    assert client.post(
        f"/api/labour/muster/{muster_id}/verify",
        json={"muster_id": muster_id, "verified_by": "GL-001", "approved": True},
    ).status_code == 403
    assert client.get(f"/api/projects/{pid}/purchase-requests").status_code == 403
    assert client.get(f"/api/projects/{pid}/members").status_code == 403
    assert client.post(
        f"/api/projects/{pid}/materials/restock",
        json={"material_id": "MAT-CEM-OPC53", "quantity": 10},
    ).status_code == 403


def test_all_seven_roles_jurisdiction_boundaries_and_logout():
    client = TestClient(app)
    pid = "proj-nh48-bridge"

    # Login first as SAFETY_INSPECTOR
    assert client.post("/api/auth/session/login", json={"role": "SAFETY_INSPECTOR", "project_id": pid}).status_code == 200
    alert_res = client.post(
        f"/api/projects/{pid}/safety/alerts",
        json={
            "project_id": pid,
            "safety_officer_id": "SO-001",
            "description": "Loose scaffold bolt",
            "severity": "CRITICAL_STOP_WORK",
            "location_tag": "Pier 15",
        },
    )
    assert alert_res.status_code == 200
    alert_id = alert_res.json()["alert_id"]

    # Safety Officer cannot resolve their own alert locally (Site Supervisor boundary)
    assert client.post(
        f"/api/safety/alerts/{alert_id}/respond",
        json={"alert_id": alert_id, "supervisor_id": "SO-001", "action": "RESOLVE_LOCALLY", "supervisor_notes": "fixed"},
    ).status_code == 403

    # Switch to FIELD_REPORTER (Site Supervisor) and verify resolve works cleanly
    assert client.post("/api/auth/session/switch-role", json={"role": "FIELD_REPORTER", "project_id": pid}).status_code == 200
    resp_res = client.post(
        f"/api/safety/alerts/{alert_id}/respond",
        json={"alert_id": alert_id, "supervisor_id": "SS-001", "action": "RESOLVE_LOCALLY", "supervisor_notes": "tightened"},
    )
    assert resp_res.status_code == 200
    assert resp_res.json()["status"] == "RESOLVED_LOCALLY"

    # Field Reporter cannot issue stop-work notices -> 403
    assert client.post(
        f"/api/projects/{pid}/safety/alerts",
        json={"project_id": pid, "safety_officer_id": "SS-001", "description": "fake", "severity": "LOW"},
    ).status_code == 403

    # Executive Auditor (Minister) is read-only
    assert client.post("/api/auth/session/switch-role", json={"role": "EXECUTIVE_AUDITOR", "project_id": pid}).status_code == 200
    assert client.get(f"/api/projects/{pid}/progress-summary").status_code == 200
    assert client.get(f"/api/projects/{pid}/department-budgets").status_code == 200
    assert client.post(
        f"/api/projects/{pid}/department-budgets/allocate",
        json={"project_id": pid, "department": "LABOUR", "amount": 5000.0},
    ).status_code == 403

    # Design Authority
    assert client.post("/api/auth/session/switch-role", json={"role": "DESIGN_AUTHORITY", "project_id": pid}).status_code == 200
    assert client.get(f"/api/projects/{pid}/wbs").status_code == 200
    assert client.get(f"/api/projects/{pid}/department-budgets").status_code == 403

    # Schedule Controller (Planning Engineer) can inspect WBS/traceability & verify logs, cannot allocate PM budget
    assert client.post("/api/auth/session/switch-role", json={"role": "SCHEDULE_CONTROLLER", "project_id": pid}).status_code == 200
    assert client.get(f"/api/projects/{pid}/wbs").status_code == 200
    assert client.get(f"/api/projects/{pid}/hindrances").status_code == 200
    assert client.post(
        f"/api/projects/{pid}/department-budgets/allocate",
        json={"project_id": pid, "department": "LABOUR", "amount": 5000.0},
    ).status_code == 403

    # Logout revokes active session
    last_cookie = client.cookies.get("sih_session")
    assert client.post("/api/auth/session/logout").status_code == 200
    assert client.get("/api/auth/session/me").status_code == 401

    replay = TestClient(app)
    replay.cookies.set("sih_session", last_cookie)
    assert replay.get("/api/auth/session/me").status_code == 401
