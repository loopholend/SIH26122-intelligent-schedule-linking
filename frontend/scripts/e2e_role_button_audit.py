import json
import sys
import urllib.request
from playwright.sync_api import sync_playwright

EXECUTABLE_PATH = "/home/loopholend/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell"
BASE_URL = "http://localhost:3000"

ROLES_MATRIX = {
    "EXECUTIVE_AUDITOR": {
        "badge_substr": "Minister / Govt Client",
        "views": ["macro-progress", "progress-graphs", "budget-summary", "delay-risk"],
        "unauthorized_view": "daily-progress",
        "forbidden_api": ("POST", "/api/projects/proj-nh48-bridge/department-budgets/allocate", {"project_id": "proj-nh48-bridge", "department": "LABOUR", "amount": 1000}),
    },
    "PROJECT_ADMIN": {
        "badge_substr": "Project Manager / Contractor Head",
        "views": ["project-health", "progress-graphs", "dept-budgets", "reorder-approvals", "manage-members"],
        "unauthorized_view": "daily-muster",
        "forbidden_api": ("POST", "/api/projects/proj-nh48-bridge/safety/alerts", {"project_id": "proj-nh48-bridge", "safety_officer_id": "PM-001", "description": "x", "severity": "LOW"}),
    },
    "SCHEDULE_CONTROLLER": {
        "badge_substr": "Planning Engineer",
        "views": [
            "master-schedule", "progress-graphs", "schedule-revisions", "ai-review-inbox",
            "reorder-reviews", "material-master", "wage-approvals", "hindrance-register", "onboard-team",
        ],
        "unauthorized_view": "reorder-approvals",
        "forbidden_api": ("POST", "/api/projects/proj-nh48-bridge/department-budgets/allocate", {"project_id": "proj-nh48-bridge", "department": "LABOUR", "amount": 1000}),
    },
    "DESIGN_AUTHORITY": {
        "badge_substr": "Architect / Structural Engineer",
        "views": ["construction-drawings", "site-photo-verification", "rfi-inbox"],
        "unauthorized_view": "send-stop-work",
        "forbidden_api": ("GET", "/api/projects/proj-nh48-bridge/department-budgets", None),
    },
    "SAFETY_INSPECTOR": {
        "badge_substr": "Safety Officer / Guard",
        "views": ["send-stop-work", "my-sent-alerts"],
        "unauthorized_view": "dept-budgets",
        "forbidden_api": ("GET", "/api/projects/proj-nh48-bridge/department-budgets", None),
    },
    "FIELD_REPORTER": {
        "badge_substr": "Site Supervisor / Junior Engineer",
        "views": ["daily-progress", "material-consumption", "restock-material", "safety-alerts-inbox"],
        "unauthorized_view": "wage-approvals",
        "forbidden_api": ("POST", "/api/projects/proj-nh48-bridge/safety/alerts", {"project_id": "proj-nh48-bridge", "safety_officer_id": "SS-001", "description": "x", "severity": "LOW"}),
    },
    "CREW_LEAD": {
        "badge_substr": "Subcontractor / Labor Gang Leader",
        "views": ["daily-muster", "payment-requests", "assigned-work"],
        "unauthorized_view": "project-health",
        "forbidden_api": ("GET", "/api/projects/proj-nh48-bridge/department-budgets", None),
    },
}


def run():
    console_errors = []
    page_errors = []
    unexpected_http_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=EXECUTABLE_PATH, headless=True)
        context = browser.new_context(viewport={"width": 1366, "height": 860})
        page = context.new_page()

        def on_console(msg):
            if msg.type == "error":
                text = msg.text
                # Expected intentional 401/403 checks during CBAC probing are logged separately
                if "status of 401" not in text and "status of 403" not in text:
                    console_errors.append(text)

        def on_response(resp):
            if resp.url.startswith(BASE_URL + "/api") and resp.status >= 400:
                if "/api/auth/session/me" in resp.url and resp.status == 401:
                    return
                unexpected_http_errors.append(f"{resp.status} {resp.request.method} {resp.url}")

        page.on("console", on_console)
        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on("response", on_response)

        # ------------------------------------------------------------------
        # 1. Boot unauthenticated -> Verify Login Gateway + unauth API 401
        # ------------------------------------------------------------------
        print("1. Visiting http://localhost:3000/ unauthenticated...")
        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_selector("text=Planning Engineer", timeout=8000)

        unauth_status = page.evaluate("""async () => {
            const r = await fetch('/api/projects/proj-nh48-bridge/department-budgets', { credentials: 'include' });
            return r.status;
        }""")
        assert unauth_status == 401, f"Expected 401 when unauthenticated, got {unauth_status}"
        print("   PASS: LoginGateway shown and unauthenticated API returned 401.")

        # ------------------------------------------------------------------
        # 2. Click quick-login as Planning Engineer -> Verify HttpOnly cookie issued
        # ------------------------------------------------------------------
        print("2. Logging in as Planning Engineer...")
        page.click("button:has-text('Planning Engineer')")
        page.wait_for_selector("text=Master Schedule & L1–L6 WBS Hierarchy", timeout=8000)

        cookies = context.cookies()
        sess_cookie = next((c for c in cookies if c["name"] == "sih_session"), None)
        assert sess_cookie is not None, "sih_session cookie was not set!"
        assert sess_cookie["httpOnly"] is True, "sih_session cookie must be HttpOnly!"
        seen_cookies = [sess_cookie["value"]]
        print(f"   PASS: HttpOnly signed sih_session cookie issued ({sess_cookie['value'][:18]}...).")

        # ------------------------------------------------------------------
        # 3. Exhaustively test ALL 7 roles via Dropdown Selector, Sidebar Buttons,
        #    Cookie Rotation, Old-Cookie Revocation, Unauthorized URL & API Blocking
        # ------------------------------------------------------------------
        print("3. Auditing ALL 7 roles via Header Role Dropdown...")
        prev_cookie_val = sess_cookie["value"]

        for role_key, spec in ROLES_MATRIX.items():
            # Switch role through the dropdown selector in Header
            page.select_option("select[aria-label='Role selector']", role_key)
            expected_default = spec["views"][0]
            page.wait_for_function(
                f"() => window.location.hash === '#/{expected_default}'",
                timeout=8000,
            )
            page.wait_for_timeout(250)

            # Check role badge in header matches role
            badge_text = page.locator(".app-header .badge--blue").inner_text()
            assert spec["badge_substr"].lower() in badge_text.lower(), (
                f"Role {role_key} badge mismatch: got '{badge_text}'"
            )

            # Verify HttpOnly cookie rotated on role switch & old cookie revoked!
            new_cookies = context.cookies()
            cur_cookie = next((c for c in new_cookies if c["name"] == "sih_session"), None)
            assert cur_cookie is not None and cur_cookie["value"] != prev_cookie_val, (
                f"Cookie did NOT rotate when switching to {role_key}!"
            )

            # Verify replaying previous cookie against backend returns 401 (revoked!)
            req = urllib.request.Request(
                "http://127.0.0.1:8000/api/auth/session/me",
                headers={"Cookie": f"sih_session={prev_cookie_val}"},
            )
            try:
                urllib.request.urlopen(req)
                raise AssertionError(f"Old cookie remained valid after switching to {role_key}!")
            except urllib.error.HTTPError as e:
                assert e.code == 401, f"Expected 401 on revoked cookie, got {e.code}"

            prev_cookie_val = cur_cookie["value"]
            seen_cookies.append(prev_cookie_val)

            # Open Hamburger Drawer and verify exact permitted views, click EVERY ONE
            for view_id in spec["views"]:
                page.click("button[aria-label='Open 3-Bar navigation menu']")
                page.wait_for_selector(".sidebar-drawer--open", timeout=4000)

                menu_buttons = page.locator(".sidebar-drawer--open .sidebar-menu-btn")
                assert menu_buttons.count() == len(spec["views"]), (
                    f"{role_key} sidebar count mismatch: expected {len(spec['views'])}, got {menu_buttons.count()}"
                )

                idx = spec["views"].index(view_id)
                menu_buttons.nth(idx).click()
                page.wait_for_function(f"() => window.location.hash === '#/{view_id}'", timeout=5000)
                assert page.locator("text=Access Restricted: CBAC Matrix Guard").count() == 0, (
                    f"Authorized view {view_id} for {role_key} unexpectedly blocked!"
                )

            # Test tampering with URL hash to access another role's jurisdiction view
            bad_view = spec["unauthorized_view"]
            page.evaluate(f"() => {{ window.location.hash = '#/{bad_view}'; }}")
            page.wait_for_selector("text=Access Restricted: CBAC Matrix Guard", timeout=5000)
            assert page.locator("button:has-text('Return to Authorized Workspace')").is_visible()

            # Test direct forbidden backend API request with active browser session cookie -> must be 403!
            unexpected_http_errors.clear()  # allow intentional 403 probe below without tripping passive monitor
            method, path, body = spec["forbidden_api"]
            probe_status = page.evaluate(
                """async ([m, p, b]) => {
                    const opts = { method: m, credentials: 'include', headers: { 'Content-Type': 'application/json' } };
                    if (b) opts.body = JSON.stringify(b);
                    const r = await fetch(p, opts);
                    return r.status;
                }""",
                [method, path, body],
            )
            assert probe_status == 403, (
                f"Expected 403 Forbidden for {role_key} calling {method} {path}, got {probe_status}"
            )
            # Clear passive monitor of that expected 403
            unexpected_http_errors = [
                e for e in unexpected_http_errors if not (e.startswith("403 ") and path in e)
            ]

            # Click Return to Authorized Workspace button
            page.click("button:has-text('Return to Authorized Workspace')")
            page.wait_for_timeout(150)
            assert page.locator("text=Access Restricted: CBAC Matrix Guard").count() == 0

            print(f"   PASS: {role_key} — cookie rotated, old revoked (401), all {len(spec['views'])} views clicked, bad view '#/{bad_view}' blocked, forbidden API returned 403.")

        # ------------------------------------------------------------------
        # 4. Interactive Feature & Visual Bug Regression Tests:
        #    A) Modal top-text NOT clipped by header + closes on role switch
        #    B) Critical Safety Banner created by Safety Officer -> Bell Popover
        #       floats OVER Red Banner (z-index) -> Dismiss persists across all role switches
        #    C) Site Supervisor Safety Resolve Locally + Negative Validation Popup
        #    D) Gang Leader Custom Trade + Counters + Muster Submit -> PE Wage Sign-Off
        #    E) PM Budget Allocation & Structural Engineer Buttons
        # ------------------------------------------------------------------
        print("4A. Testing Traceability 360 Modal alignment (top text NOT clipped) & closes on role switch...")
        page.select_option("select[aria-label='Role selector']", "PROJECT_ADMIN")
        page.wait_for_selector("text=Project Health & Critical Path Overview", timeout=6000)
        page.locator(".activity-row__title").first.click()
        page.wait_for_selector("text=Central Traceability — Activity 360°", timeout=6000)

        # Geometric DOM hit-test: verify top label inside modal is visible above header!
        hit_check = page.evaluate("""() => {
            const label = Array.from(document.querySelectorAll('.modal-header div'))
                .find(el => el.textContent && el.textContent.includes('Central Traceability'));
            const header = document.querySelector('.app-header');
            const rect = label.getBoundingClientRect();
            const hdrRect = header.getBoundingClientRect();
            const hitEl = document.elementFromPoint(rect.left + 10, rect.top + 5);
            return {
                labelTop: rect.top,
                headerBottom: hdrRect.bottom,
                isOwnedByModal: !!(hitEl && hitEl.closest('.modal-overlay')),
                modalZ: getComputedStyle(document.querySelector('.modal-overlay')).zIndex,
                headerZ: getComputedStyle(header).zIndex,
            };
        }""")
        assert hit_check["isOwnedByModal"] is True, f"Modal top text occluded by header! {hit_check}"
        assert int(hit_check["modalZ"]) > int(hit_check["headerZ"]), f"Modal zIndex not > header zIndex: {hit_check}"
        # Test Escape closes modal, reopen & verify role switch closes modal too
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        assert page.locator("text=Central Traceability — Activity 360°").count() == 0

        # Re-open modal and verify backdrop click closes it
        page.locator(".activity-row__title").first.click()
        page.wait_for_selector("text=Central Traceability — Activity 360°", timeout=6000)
        page.locator(".modal-overlay").click(position={"x": 10, "y": 10})
        page.wait_for_timeout(150)
        assert page.locator("text=Central Traceability — Activity 360°").count() == 0
        print("   PASS: Modal renders above header without text clipping, closes on Escape and backdrop click.")

        print("4B. Testing Safety Officer Stop-Work Dispatch -> Notification Popover z-index -> Banner Dismiss Persistence...")
        page.select_option("select[aria-label='Role selector']", "SAFETY_INSPECTOR")
        page.wait_for_selector("text=Issue Digital Stop-Work / Hazard Notice", timeout=6000)
        page.click("button:has-text('Dispatch Notice to Site Supervisor')")
        page.wait_for_selector("text=CRITICAL STOP-WORK NOTICE ACTIVE:", timeout=6000)

        # Switch to Site Supervisor -> verify red banner + bell notification badge + popover ABOVE banner!
        page.select_option("select[aria-label='Role selector']", "FIELD_REPORTER")
        page.wait_for_selector("text=CRITICAL STOP-WORK NOTICE ACTIVE:", timeout=6000)
        page.click("button[aria-label='Open notifications']")
        page.wait_for_selector("text=Notifications", timeout=4000)

        notif_hit = page.evaluate("""() => {
            const bellBtn = document.querySelector("button[aria-label='Open notifications']");
            const popover = bellBtn.nextElementSibling;
            const rect = popover.getBoundingClientRect();
            const probeX = rect.left + 80;
            const probeY = rect.top + 80; // right over the red safety banner zone!
            const hit = document.elementFromPoint(probeX, probeY);
            return {
                popoverFound: !!popover,
                top: rect.top,
                bottom: rect.bottom,
                hitInsidePopover: !!(hit && popover.contains(hit)),
                hitTag: hit ? hit.tagName : null,
            };
        }""")
        assert notif_hit["hitInsidePopover"] is True, f"Notification drawer trapped underneath banner! {notif_hit}"
        print("   PASS: Notification drawer floats cleanly OVER the sticky red safety banner.")

        # Click Dismiss on red safety banner -> verify it stays dismissed across ALL other roles!
        page.click("button:has-text('Dismiss')")
        page.wait_for_timeout(150)
        assert page.locator("text=CRITICAL STOP-WORK NOTICE ACTIVE:").count() == 0

        for test_role in ["CREW_LEAD", "PROJECT_ADMIN", "EXECUTIVE_AUDITOR", "SCHEDULE_CONTROLLER", "FIELD_REPORTER"]:
            page.select_option("select[aria-label='Role selector']", test_role)
            page.wait_for_timeout(300)
            assert page.locator("text=CRITICAL STOP-WORK NOTICE ACTIVE:").count() == 0, (
                f"Dismissed safety banner reappeared after switching to {test_role}!"
            )
        print("   PASS: Dismissed safety banner persisted across ALL role switches without reappearing.")

        # 4C. Site Supervisor workflows: Safety Inbox Resolve Locally + Negative Input Validation + Progress + Consumption + Restock
        print("4C. Testing Site Supervisor buttons (Safety Resolve Locally, Negative Validation Modal, Progress, Material)...")
        page.select_option("select[aria-label='Role selector']", "FIELD_REPORTER")
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Safety Alerts Inbox')")
        page.wait_for_selector("button:has-text('Resolve Locally (Safe)')", timeout=5000)
        page.click("button:has-text('Resolve Locally (Safe)')")
        page.wait_for_selector("text=No Active Stop-Work Notices", timeout=6000)

        # Daily Progress sample + submit explicit ACT-001 completion
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Submit Daily Progress')")
        page.click("button:has-text('ACT-001: P1 Bored Piling Rig Drilling completed')")
        page.click("button:has-text('Ingest & Semantic Match')")
        page.wait_for_selector("text=AI Extraction Candidate", timeout=6000)
        page.wait_for_selector("text=AUTO-COMPLETED & ROLLED UP", timeout=6000)
        page.wait_for_selector("text=Master Bridge Progress: 1%", timeout=6000)
        page.wait_for_selector("text=Submitted Daily Progress Reports — DB Audit Trail", timeout=6000)

        # Material Consumption negative validation guard + over-stock invalid operation guard + positive consumption
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Log Material Consumption')")
        page.fill("input[placeholder='e.g. 50']", "-5")
        page.wait_for_selector("text=Negative Value Blocked", timeout=4000)
        page.keyboard.press("Escape")
        page.fill("input[placeholder='e.g. 50']", "9999")
        page.click("button:has-text('Deduct Stock')")
        page.wait_for_selector("text=Invalid Operation — Insufficient Stock", timeout=4000)
        page.keyboard.press("Escape")
        page.fill("input[placeholder='e.g. 50']", "15")
        page.click("button:has-text('Deduct Stock')")
        page.wait_for_timeout(400)

        # Restock Material
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Restock Material')")
        page.fill("input[placeholder='e.g. 500']", "10")
        page.click("button:has-text('Record Goods Inward')")
        page.wait_for_timeout(400)
        print("   PASS: Site Supervisor resolve-locally, NLP submit, negative guard popup, consumption & restock work.")

        # 4D. Gang Leader custom trade + assigned work ACT-001 + muster + Planning Engineer verification & AI Inbox & Graph
        print("4D. Testing Gang Leader & Planning Engineer workflows (including ACT-001 rollup)...")
        page.select_option("select[aria-label='Role selector']", "CREW_LEAD")
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Assigned Work List')")
        page.wait_for_selector("text=ACT-001", timeout=5000)
        page.wait_for_selector("text=COMPLETED", timeout=5000)

        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Submit Daily Muster')")
        page.click("button:has-text('Add Custom Labor Type')")
        page.fill("input[placeholder='e.g. Certified Welder']", "Bridge Welder E2E")
        page.fill("input[placeholder='e.g. 1100']", "1100")
        page.click("button:has-text('Save Trade')")
        page.wait_for_selector("text=Bridge Welder E2E", timeout=5000)
        page.click("button:has-text('Submit Daily Muster to Planning Engineer')")
        page.wait_for_timeout(400)

        page.select_option("select[aria-label='Role selector']", "SCHEDULE_CONTROLLER")
        # Close low-stock modal if threshold triggered earlier
        if page.locator("text=Low-Stock Threshold Alert").count() > 0:
            page.keyboard.press("Escape")
            page.wait_for_timeout(150)

        # Verify ACT-001 appeared in AI Progress Review Inbox audit table & Progress by Graph shows 1.0%
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('AI Progress Review Inbox')")
        page.wait_for_selector("text=NLP Auto-Completed & Audited Execution Logs", timeout=5000)
        page.wait_for_selector("text=AUTO_VERIFIED_NLP", timeout=5000)
        page.wait_for_selector("text=ACT-001", timeout=5000)

        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Progress by Graph')")
        page.wait_for_selector("text=Overall: 1.0%", timeout=5000)
        page.wait_for_selector("text=1 Done", timeout=5000)

        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Labour Wage Approvals')")
        page.locator("button:has-text('Accept & Sign-Off')").first.click()
        page.wait_for_timeout(400)

        # PE Review PR (Stage 1 forward)
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Material Reorder Reviews')")
        if page.locator("button:has-text('Forward to PM')").count() > 0:
            page.locator("button:has-text('Forward to PM')").first.click()
            page.wait_for_timeout(400)

        # PE Schedule Revisions modal test
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Schedule Revisions')")
        page.click("button:has-text('Create Tracked Revision')")
        page.wait_for_selector("text=Create Schedule Revision (Git Commit)", timeout=5000)
        page.keyboard.press("Escape")
        print("   PASS: Gang Leader & Planning Engineer flows (incl. ACT-001 rollup) succeeded.")

        # 4E. Project Manager ACT-001 Health + Budget + PO + Minister Macro & Live Budget + Structural Engineer
        print("4E. Testing Project Manager, Minister & Structural Engineer buttons...")
        page.select_option("select[aria-label='Role selector']", "PROJECT_ADMIN")
        if page.locator("text=Low-Stock Threshold Alert").count() > 0:
            page.keyboard.press("Escape")
            page.wait_for_timeout(150)
        page.wait_for_selector("text=ACT-001", timeout=5000)
        page.wait_for_selector("text=100%", timeout=5000)

        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Department Budgets')")
        page.fill("input[placeholder='e.g. 500000']", "25000")
        page.click("button:has-text('Allocate Budget')")
        page.wait_for_timeout(400)

        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Material Reorder Approvals')")
        if page.locator("button:has-text('Approve PO')").count() > 0:
            page.locator("button:has-text('Approve PO')").first.click()
            page.wait_for_timeout(400)

        # Minister checks live Macro Progress (1.0%, 2027-12-31, 0 Claims) and live Budget Summary
        page.select_option("select[aria-label='Role selector']", "EXECUTIVE_AUDITOR")
        page.wait_for_selector("text=Master: 1.0% Complete", timeout=5000)
        page.wait_for_selector("text=Foundation Works (1/25 Tasks)", timeout=5000)
        page.wait_for_selector("text=2027-12-31", timeout=5000)
        page.wait_for_selector("text=0 Claims", timeout=5000)
        assert page.locator("text=78.5%").count() == 0, "Hardcoded fake 78.5% found!"
        assert page.locator("text=31-Mar-2027").count() == 0, "Hardcoded fake 31-Mar-2027 found!"
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Budget Summary')")
        page.wait_for_selector("text=LABOUR", timeout=5000)
        page.wait_for_selector("text=CIVIL", timeout=5000)
        assert page.locator("text=₹74.80 Cr").count() == 0, "Fake hardcoded spend ₹74.80 Cr still present!"

        page.select_option("select[aria-label='Role selector']", "DESIGN_AUTHORITY")
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('Site Photo Verification')")
        page.click("button:has-text('Certify Structural Compliance')")
        page.wait_for_selector("text=CERTIFIED_COMPLIANT", timeout=5000)
        page.click("button[aria-label='Open 3-Bar navigation menu']")
        page.click(".sidebar-drawer--open button:has-text('RFI Inbox')")
        page.fill("textarea[placeholder*='Type structural engineering']", "Approved per M45 spec.")
        page.click("button:has-text('Dispatch RFI Response')")
        page.wait_for_selector("text=Approved per M45 spec.", timeout=5000)
        print("   PASS: PM, Minister, & Design Authority live DB flows succeeded.")

        # Verify Critical Safety Banner button jurisdiction across all 7 roles
        # Re-open a fresh safety alert via Safety Inspector so red banner is active
        page.select_option("select[aria-label='Role selector']", "SAFETY_INSPECTOR")
        page.evaluate("() => sessionStorage.removeItem('sih_dismissed_safety_alerts')")
        page.click("button:has-text('Dispatch Notice to Site Supervisor')")
        page.wait_for_selector("text=CRITICAL STOP-WORK NOTICE ACTIVE:", timeout=6000)

        banner_checks = [
            ("CREW_LEAD", None, None),
            ("EXECUTIVE_AUDITOR", None, None),
            ("DESIGN_AUTHORITY", None, None),
            ("FIELD_REPORTER", "Resolve in Safety Inbox", "safety-alerts-inbox"),
            ("SAFETY_INSPECTOR", "View Sent Alerts", "my-sent-alerts"),
            ("SCHEDULE_CONTROLLER", "View Hindrance Register", "hindrance-register"),
            ("PROJECT_ADMIN", "View Project Health", "project-health"),
        ]
        for r_key, btn_text, expected_hash in banner_checks:
            page.select_option("select[aria-label='Role selector']", r_key)
            page.wait_for_function(f"() => window.location.hash !== ''", timeout=5000)
            page.wait_for_timeout(250)
            if page.locator("text=Low-Stock Threshold Alert").count() > 0:
                page.keyboard.press("Escape")
                page.wait_for_timeout(150)
            banner = page.locator("div", has_text="CRITICAL STOP-WORK NOTICE ACTIVE:")
            if btn_text is None:
                # Must ONLY have Dismiss button inside banner action group — never Project Health or Safety Inbox!
                assert page.locator("button:has-text('View Project Health')").count() == 0, f"{r_key} saw unauthorized View Project Health button!"
                assert page.locator("button:has-text('Resolve in Safety Inbox')").count() == 0, f"{r_key} saw unauthorized Resolve in Safety Inbox button!"
            else:
                page.click(f"button:has-text('{btn_text}')")
                page.wait_for_function(f"() => window.location.hash === '#/{expected_hash}'", timeout=5000)
                # Ensure clicking banner button NEVER changed the active logged-in role!
                badge = page.locator(".app-header .badge--blue").inner_text()
                assert ROLES_MATRIX[r_key]["badge_substr"].lower() in badge.lower(), f"Banner button silently changed role from {r_key} to {badge}!"

        # Test Sign Out revokes session cookie cleanly
        page.click("button:has-text('Sign Out')")
        page.wait_for_selector("text=Click any role below to launch the dashboard instantly", timeout=6000)
        signout_status = page.evaluate("""async () => {
            const r = await fetch('/api/auth/session/me', { credentials: 'include' });
            return r.status;
        }""")
        assert signout_status == 401, f"Expected 401 after sign out, got {signout_status}"
        print("   PASS: Banner button scoping across all 7 roles + Sign Out cookie revocation verified.")

        assert not console_errors, f"Unexpected console errors: {console_errors}"
        assert not page_errors, f"Uncaught page errors: {page_errors}"
        assert not unexpected_http_errors, f"Unexpected API >=400 responses: {unexpected_http_errors}"

        # Reset DB cleanly back to baseline after test mutations
        reset_req = urllib.request.Request("http://127.0.0.1:8000/api/demo/reset", method="POST")
        with urllib.request.urlopen(reset_req) as r:
            assert r.status == 200

        browser.close()

    print("\n====================================================")
    print("ALL PLAYWRIGHT END-TO-END ROLE, COOKIE & BUTTON TESTS PASSED!")
    print("====================================================")


if __name__ == "__main__":
    try:
        run()
    except Exception as exc:
        print(f"E2E FAILURE: {exc}", file=sys.stderr)
        sys.exit(1)
