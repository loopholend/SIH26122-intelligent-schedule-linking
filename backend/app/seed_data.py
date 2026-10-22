from .database import init_db, get_db_connection
from .services.auth_service import seed_role_permissions, create_user, add_project_membership
from .services.schedule_service import create_wbs_node, create_activity, freeze_baseline
from .services.material_service import create_project_material
from .services.labour_service import set_wage_rate

def seed_project_data():
    init_db()
    seed_role_permissions()

    conn = get_db_connection()
    cur = conn.cursor()

    # Check if project already exists
    existing = cur.execute("SELECT project_id FROM projects WHERE code = 'NH48-VIADUCT-PKG3'").fetchone()
    if existing:
        conn.close()
        return existing['project_id']

    # 1. Organizations
    cur.execute("INSERT OR REPLACE INTO organizations (org_id, name, org_type) VALUES ('ORG-NHAI', 'National Highways Authority of India', 'CLIENT')")
    cur.execute("INSERT OR REPLACE INTO organizations (org_id, name, org_type) VALUES ('ORG-LNT', 'L&T Infrastructure Engineering Ltd', 'MAIN_CONTRACTOR')")
    cur.execute("INSERT OR REPLACE INTO organizations (org_id, name, org_type) VALUES ('ORG-RAJ', 'Raj Structural Works Pvt Ltd', 'SUBCONTRACTOR')")

    # 2. Project
    project_id = "proj-nh48-bridge"
    cur.execute("""
    INSERT INTO projects (project_id, org_id, name, code, client_name, start_date, target_finish_date, total_budget)
    VALUES (?, 'ORG-LNT', 'NH-48 6-Lane Elevated Viaduct & River Bridge', 'NH48-VIADUCT-PKG3', 'NHAI', '2026-10-01', '2027-12-31', 185000000.0)
    """, (project_id,))

    # 3. Users across all 7 core roles
    users = [
        ("EX-001", "Rajesh Sharma", "rajesh.sharma@nhai.gov.in", "+91-9811022334", "Executive Director (NHAI)", "ORG-NHAI"),
        ("PM-001", "Vikram Malhotra", "vikram.m@lntecc.com", "+91-9822033445", "Project Director", "ORG-LNT"),
        ("PE-001", "Ananya Deshmukh", "ananya.d@lntecc.com", "+91-9833044556", "Lead Planning Engineer", "ORG-LNT"),
        ("DE-001", "Dr. S. K. Roy", "sk.roy@consultants.in", "+91-9844055667", "Principal Structural Engineer", "ORG-LNT"),
        ("SO-001", "Rakesh Singh", "rakesh.safety@lntecc.com", "+91-9855066778", "Chief HSE Officer", "ORG-LNT"),
        ("SS-001", "Amit Verma", "amit.verma@lntecc.com", "+91-9866077889", "Senior Site Supervisor", "ORG-LNT"),
        ("GL-001", "Ramdas Manjhi", "ramdas.crew@rajstruct.in", "+91-9877088990", "Civil Subcontractor Gang Lead", "ORG-RAJ")
    ]
    for uid, name, email, phone, desig, oid in users:
        cur.execute("""
        INSERT OR REPLACE INTO users (user_id, org_id, name, email, phone, designation)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (uid, oid, name, email, phone, desig))

    # 4. Project Memberships & Capability Roles
    memberships = [
        ("EX-001", "EXECUTIVE_CLIENT", "Strategic Oversight", "Package-3 Executive Level"),
        ("PM-001", "PROJECT_MANAGER", "Civil & Operations", "Entire Site Operations & Budget"),
        ("PE-001", "PLANNING_ENGINEER", "Planning & Controls", "Schedule, WBS, Materials Baseline & Muster Sign-off"),
        ("DE-001", "DESIGN_ENGINEER", "Structures", "Technical Drawings & Alignment"),
        ("SO-001", "SAFETY_OFFICER", "HSE", "Site Safety, Hazard Prevention & Stop-Work Alerts"),
        ("SS-001", "SITE_SUPERVISOR", "Civil / Substructure", "Pier 1 to Pier 20 Daily Execution & Restock"),
        ("GL-001", "GANG_LEADER", "Labour Gang", "Gang Muster, Bar Bending & Formwork Crew")
    ]
    for uid, role, dept, scope in memberships:
        cur.execute("""
        INSERT INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (f"mem-{uid}", project_id, uid, role, dept, scope))

    conn.commit()
    conn.close()

    # 5. Planning & Schedule WBS Hierarchy (L1 -> L2 -> L3 -> Activities)
    # L1: Project Level
    wbs_l1 = create_wbs_node(project_id, None, "WBS-1", 1, "NH-48 Elevated Viaduct & Bridge", "Ch 42+000 to Ch 48+500", 1.0)
    l1_id = wbs_l1['node_id']

    # L2: Foundation
    wbs_fnd = create_wbs_node(project_id, l1_id, "WBS-1.1", 2, "Foundation Works", "Piling & Pile Caps", 0.30)
    fnd_id = wbs_fnd['node_id']

    # L3: Pile P1
    wbs_p1 = create_wbs_node(project_id, fnd_id, "WBS-1.1.1", 3, "Pile Group P1 (1.5m Dia)", "Pile P1", 0.15)
    create_activity(wbs_p1['node_id'], "ACT-P1-DRIL", "P1 Bored Piling Rig Drilling", "2026-10-01", "2026-10-06", 5.0, False, "QUANTITY", 48.0, "RM")
    create_activity(wbs_p1['node_id'], "ACT-P1-REBAR", "P1 Rebar Cage Lowering", "2026-10-06", "2026-10-08", 2.0, False, "MILESTONE", 100.0, "%")
    create_activity(wbs_p1['node_id'], "ACT-P1-CONC", "P1 Tremie Concrete M35 Pour", "2026-10-08", "2026-10-10", 2.0, False, "QUANTITY", 55.0, "m³")

    # L2: Substructure
    wbs_sub = create_wbs_node(project_id, l1_id, "WBS-1.2", 2, "Substructure Works", "Piers & Pier Caps", 0.40)
    sub_id = wbs_sub['node_id']

    # L3: Pier P14
    wbs_p14 = create_wbs_node(project_id, sub_id, "WBS-1.2.1", 3, "Pier P14 Column & Cap", "Pier 14", 0.20)
    create_activity(wbs_p14['node_id'], "ACT-P14-REBAR", "Pier 14 Rebar Binding & Caging", "2026-10-05", "2026-10-09", 4.0, False, "MILESTONE", 100.0, "%")
    act_p14_shut = create_activity(wbs_p14['node_id'], "ACT-P14-SHUT", "Pier 14 Shuttering & Formwork Staging", "2026-10-09", "2026-10-13", 4.0, False, "MILESTONE", 100.0, "%")
    act_p14_conc = create_activity(wbs_p14['node_id'], "ACT-P14-CONC", "Pier 14 High-Grade Concrete Pour", "2026-10-14", "2026-10-17", 3.0, True, "QUANTITY", 65.0, "m³")

    # L3: Pier P15
    wbs_p15 = create_wbs_node(project_id, sub_id, "WBS-1.2.2", 3, "Pier P15 Column & Cap", "Pier 15", 0.20)
    create_activity(wbs_p15['node_id'], "ACT-P15-REBAR", "Pier 15 Rebar Binding", "2026-10-12", "2026-10-16", 4.0, False, "MILESTONE", 100.0, "%")
    create_activity(wbs_p15['node_id'], "ACT-P15-SHUT", "Pier 15 Shuttering & Formwork", "2026-10-16", "2026-10-20", 4.0, False, "MILESTONE", 100.0, "%")
    create_activity(wbs_p15['node_id'], "ACT-P15-CONC", "Pier 15 High-Grade Concrete Pour", "2026-10-21", "2026-10-24", 3.0, False, "QUANTITY", 65.0, "m³")

    # L2: Superstructure
    wbs_sup = create_wbs_node(project_id, l1_id, "WBS-1.3", 2, "Superstructure Works", "Girders & Deck Slab", 0.30)
    sup_id = wbs_sup['node_id']

    # L3: Span S14-S15
    wbs_span = create_wbs_node(project_id, sup_id, "WBS-1.3.1", 3, "Span 14 Precast Girders & Deck", "Span 14", 0.30)
    create_activity(wbs_span['node_id'], "ACT-SP14-BEAR", "Pot-PTFE Bearing Installation", "2026-10-25", "2026-10-28", 3.0, False, "MILESTONE", 100.0, "%")
    create_activity(wbs_span['node_id'], "ACT-SP14-GIRD", "Precast PSC Girder Erection", "2026-10-29", "2026-11-05", 7.0, True, "QUANTITY", 4.0, "Nos")
    create_activity(wbs_span['node_id'], "ACT-SP14-DECK", "Deck Slab RCC Concreting", "2026-11-06", "2026-11-15", 9.0, True, "QUANTITY", 180.0, "m³")
    create_activity(wbs_span['node_id'], "ACT-SP14-WEAR", "Bituminous Wearing Coat Finish", "2026-11-16", "2026-11-20", 4.0, False, "QUANTITY", 450.0, "m²")

    # 6. Baseline Freeze
    freeze_baseline(project_id, "Baseline V1.0 (MoRTH Approved)", "PE-001")

    # 7. Materials Setup
    # Notice: Opening stock for Cement is 62 MT, minimum threshold is 50 MT.
    # When supervisor logs 15 MT consumption on Pier 14, stock drops to 47 MT (<= 50 MT)!
    # This cleanly triggers the automated Purchase Request!
    create_project_material(project_id, "MAT-CEM-OPC53", "Cement OPC 53 Grade", "MT", 500.0, 50.0, 100.0, 6500.0, initial_stock=62.0, recorded_by="PE-001")
    create_project_material(project_id, "MAT-REBAR-25MM", "TMT Fe 500D Rebar 25mm", "MT", 280.0, 30.0, 50.0, 58000.0, initial_stock=75.0, recorded_by="PE-001")
    create_project_material(project_id, "MAT-AGG-20MM", "Coarse Aggregate 20mm Crushed", "MT", 800.0, 80.0, 150.0, 1400.0, initial_stock=160.0, recorded_by="PE-001")

    # 8. Labour Wage Rates
    set_wage_rate(project_id, "UNSKILLED", 650.0, "2026-10-01")
    set_wage_rate(project_id, "SEMI_SKILLED", 850.0, "2026-10-01")
    set_wage_rate(project_id, "SKILLED", 1200.0, "2026-10-01")

    # 9. Second Project to demonstrate multi-project, non-hardcoded configuration and project-scoped users (Section 4 & 28)
    proj_b = "proj-delhi-highway"
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
    INSERT OR REPLACE INTO projects (project_id, org_id, name, code, client_name, start_date, target_finish_date, total_budget)
    VALUES (?, 'ORG-LNT', 'Delhi-Jaipur Expressway Widening (Pkg 2, Ch 112+000 to Ch 145+000)', 'DEL-JAI-EXPWY-PKG2', 'NHAI', '2026-11-01', '2028-04-30', 92000000.0)
    """, (proj_b,))

    # Cross-project role demonstration:
    # Vikram Malhotra (PM-001) is Project Manager on NH-48 Bridge, but Planning Engineer on Delhi Expressway!
    # Ananya Deshmukh (PE-001) is Planning Engineer on NH-48 Bridge, but Project Manager on Delhi Expressway!
    cur.execute("INSERT OR REPLACE INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope) VALUES ('mem-b-pm', 'proj-delhi-highway', 'PM-001', 'PLANNING_ENGINEER', 'Planning & Controls', 'Highway Alignment & Scheduling')")
    cur.execute("INSERT OR REPLACE INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope) VALUES ('mem-b-pe', 'proj-delhi-highway', 'PE-001', 'PROJECT_MANAGER', 'Highways', 'Expressway Project Execution')")
    cur.execute("INSERT OR REPLACE INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope) VALUES ('mem-b-ss', 'proj-delhi-highway', 'SS-001', 'SITE_SUPERVISOR', 'Pavement & Bitumen', 'Ch 112 to 125 Section')")
    cur.execute("INSERT OR REPLACE INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope) VALUES ('mem-b-gl', 'proj-delhi-highway', 'GL-001', 'GANG_LEADER', 'Earthwork Gang', 'Pavement Compaction Crew')")

    conn.commit()
    conn.close()

    # WBS for Highway (L1 -> L2 -> Activities, showing variable WBS depth - Section 11 & 28)
    wbs_b1 = create_wbs_node(proj_b, None, "WBS-HW-1", 1, "Delhi-Jaipur Expressway Widening", "Ch 112+000 to Ch 145+000", 1.0)
    wbs_b_earth = create_wbs_node(proj_b, wbs_b1['node_id'], "WBS-HW-1.1", 2, "Earthwork & Subgrade", "Ch 112 to Ch 125", 0.40)
    create_activity(wbs_b_earth['node_id'], "ACT-HW-EXCAV", "Borrow Area Bulk Soil Excavation", "2026-11-01", "2026-11-20", 19.0, False, "QUANTITY", 12000.0, "m³")
    create_activity(wbs_b_earth['node_id'], "ACT-HW-SUBGRADE", "Subgrade Soil Compaction & Proof Rolling", "2026-11-15", "2026-11-30", 15.0, False, "QUANTITY", 8500.0, "m²")

    wbs_b_pave = create_wbs_node(proj_b, wbs_b1['node_id'], "WBS-HW-1.2", 2, "Flexible Pavement Works", "Ch 112 to Ch 125", 0.60)
    create_activity(wbs_b_pave['node_id'], "ACT-HW-GSB", "Granular Sub-Base (GSB) Laying & Compaction", "2026-12-01", "2026-12-15", 14.0, False, "QUANTITY", 4200.0, "m³")
    create_activity(wbs_b_pave['node_id'], "ACT-HW-DBM", "Dense Bituminous Macadam (DBM) Layer", "2026-12-16", "2026-12-31", 15.0, True, "QUANTITY", 3100.0, "MT")
    create_activity(wbs_b_pave['node_id'], "ACT-HW-BC", "Bituminous Concrete (BC) Wearing Surface", "2027-01-01", "2027-01-15", 14.0, True, "QUANTITY", 1800.0, "MT")

    freeze_baseline(proj_b, "Baseline V1.0 (Expressway NHAI Approved)", "PM-001")

    # Highway Materials (Different from bridge materials!)
    create_project_material(proj_b, "MAT-BIT-VG30", "Bitumen VG-30 Bulk", "MT", 1200.0, 80.0, 200.0, 48000.0, initial_stock=95.0, recorded_by="PM-001")
    create_project_material(proj_b, "MAT-AGG-GSB", "Crushed Stone Aggregate GSB (40mm)", "MT", 8000.0, 500.0, 1000.0, 950.0, initial_stock=750.0, recorded_by="PM-001")

    # Highway Labour Rates
    set_wage_rate(proj_b, "UNSKILLED", 600.0, "2026-11-01")
    set_wage_rate(proj_b, "SEMI_SKILLED", 800.0, "2026-11-01")
    set_wage_rate(proj_b, "SKILLED", 1150.0, "2026-11-01")

    return project_id
