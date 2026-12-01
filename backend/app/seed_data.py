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

    # 1. Organizations
    cur.execute("INSERT INTO organizations (org_id, name, org_type) VALUES ('ORG-NHAI', 'National Highways Authority of India', 'CLIENT') ON CONFLICT (org_id) DO UPDATE SET name=EXCLUDED.name, org_type=EXCLUDED.org_type")
    cur.execute("INSERT INTO organizations (org_id, name, org_type) VALUES ('ORG-LNT', 'L&T Infrastructure Engineering Ltd', 'MAIN_CONTRACTOR') ON CONFLICT (org_id) DO UPDATE SET name=EXCLUDED.name, org_type=EXCLUDED.org_type")
    cur.execute("INSERT INTO organizations (org_id, name, org_type) VALUES ('ORG-RAJ', 'Raj Structural Works Pvt Ltd', 'SUBCONTRACTOR') ON CONFLICT (org_id) DO UPDATE SET name=EXCLUDED.name, org_type=EXCLUDED.org_type")

    # 2. Project
    project_id = "proj-nh48-bridge"
    cur.execute("""
    INSERT INTO projects (project_id, org_id, name, code, client_name, start_date, target_finish_date, total_budget)
    VALUES (?, 'ORG-LNT', 'NH-48 6-Lane Elevated Viaduct & River Bridge', 'NH48-VIADUCT-PKG3', 'NHAI', '2026-10-01', '2027-12-31', 185000000.0)
    ON CONFLICT (project_id) DO UPDATE SET name=EXCLUDED.name, code=EXCLUDED.code, client_name=EXCLUDED.client_name, start_date=EXCLUDED.start_date, target_finish_date=EXCLUDED.target_finish_date, total_budget=EXCLUDED.total_budget, org_id=EXCLUDED.org_id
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
        INSERT INTO users (user_id, org_id, name, email, phone, designation)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (user_id) DO UPDATE SET name=EXCLUDED.name, email=EXCLUDED.email, phone=EXCLUDED.phone, designation=EXCLUDED.designation, org_id=EXCLUDED.org_id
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
        ON CONFLICT (membership_id) DO UPDATE SET role=EXCLUDED.role, department=EXCLUDED.department, work_package_scope=EXCLUDED.work_package_scope
        """, (f"mem-{uid}", project_id, uid, role, dept, scope))

    # 5. Department Budgets Setup (Labor, Civil, Electrical, HSE)
    budgets = [
        ("LABOUR", 2500000.0),
        ("CIVIL", 120000000.0),
        ("ELECTRICAL", 35000000.0),
        ("HSE", 10000000.0)
    ]
    for dept_name, alloc in budgets:
        b_id = f"budg-{dept_name.lower()}-{project_id}"
        cur.execute("""
        INSERT INTO department_budgets (budget_id, project_id, department, allocated_amount, spent_amount, remaining_amount)
        VALUES (?, ?, ?, ?, 0.0, ?)
        ON CONFLICT (project_id, department) DO NOTHING
        """, (b_id, project_id, dept_name, alloc, alloc))

    conn.commit()

    # Check if 100 activities are already seeded
    act_count_row = cur.execute("""
    SELECT COUNT(*) as c FROM activities a
    JOIN wbs_nodes w ON a.wbs_node_id = w.node_id
    WHERE w.project_id = ?
    """, (project_id,)).fetchone()
    current_act_count = act_count_row['c'] if act_count_row else 0

    if current_act_count < 100:
        # Clear existing activities/wbs for clean 100-task seed
        cur.execute("DELETE FROM field_execution_logs WHERE project_id = ?", (project_id,))
        cur.execute("DELETE FROM schedule_commit_diffs WHERE commit_id IN (SELECT commit_id FROM schedule_commits WHERE project_id = ?)", (project_id,))
        cur.execute("DELETE FROM schedule_commits WHERE project_id = ?", (project_id,))
        cur.execute("DELETE FROM baselines WHERE project_id = ?", (project_id,))
        cur.execute("DELETE FROM activities WHERE wbs_node_id IN (SELECT node_id FROM wbs_nodes WHERE project_id = ?)", (project_id,))
        cur.execute("DELETE FROM wbs_nodes WHERE project_id = ?", (project_id,))
        conn.commit()

        # Seed L1
        wbs_l1 = create_wbs_node(project_id, None, "WBS-1", 1, "NH-48 Elevated Viaduct & Bridge", "Ch 42+000 to Ch 48+500", 1.0)
        l1_id = wbs_l1['node_id']

        # L2: Foundation Works (25 activities, Civil, 1.0% each)
        wbs_fnd = create_wbs_node(project_id, l1_id, "WBS-1.1", 2, "Foundation Works", "Piling & Pile Caps P1-P5", 0.25)
        fnd_id = wbs_fnd['node_id']

        wbs_piles = create_wbs_node(project_id, fnd_id, "WBS-1.1.1", 3, "Bored Cast-in-Situ Piling (P1 - P5)", "Piles P1-P5", 0.17)
        piles_id = wbs_piles['node_id']

        fnd_pile_tasks = [
            ("ACT-001", "P1 Bored Piling Rig Drilling", "2026-10-01", "2026-10-06", 5.0, False, "QUANTITY", 48.0, "RM"),
            ("ACT-002", "P1 Rebar Cage Lowering", "2026-10-06", "2026-10-08", 2.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-003", "P1 Tremie Concrete M35 Pour", "2026-10-08", "2026-10-10", 2.0, False, "QUANTITY", 55.0, "m³"),
            ("ACT-004", "P1 Sonic Logging Integrity Test", "2026-10-10", "2026-10-11", 1.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-005", "P1 Pile Head Chipping & Cleaning", "2026-10-11", "2026-10-13", 2.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-006", "P2 Bored Piling Rig Drilling", "2026-10-03", "2026-10-08", 5.0, False, "QUANTITY", 48.0, "RM"),
            ("ACT-007", "P2 Rebar Cage Lowering", "2026-10-08", "2026-10-10", 2.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-008", "P2 Tremie Concrete M35 Pour", "2026-10-10", "2026-10-12", 2.0, False, "QUANTITY", 55.0, "m³"),
            ("ACT-009", "P3 Bored Piling Rig Drilling", "2026-10-05", "2026-10-10", 5.0, False, "QUANTITY", 48.0, "RM"),
            ("ACT-010", "P3 Rebar Cage Lowering", "2026-10-10", "2026-10-12", 2.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-011", "P3 Tremie Concrete M35 Pour", "2026-10-12", "2026-10-14", 2.0, False, "QUANTITY", 55.0, "m³"),
            ("ACT-012", "P4 Bored Piling Rig Drilling", "2026-10-07", "2026-10-12", 5.0, False, "QUANTITY", 48.0, "RM"),
            ("ACT-013", "P4 Rebar Cage Lowering", "2026-10-12", "2026-10-14", 2.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-014", "P4 Tremie Concrete M35 Pour", "2026-10-14", "2026-10-16", 2.0, False, "QUANTITY", 55.0, "m³"),
            ("ACT-015", "P5 Bored Piling Rig Drilling", "2026-10-09", "2026-10-14", 5.0, False, "QUANTITY", 48.0, "RM"),
            ("ACT-016", "P5 Rebar Cage Lowering", "2026-10-14", "2026-10-16", 2.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-017", "P5 Tremie Concrete M35 Pour", "2026-10-16", "2026-10-18", 2.0, False, "QUANTITY", 55.0, "m³"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in fnd_pile_tasks:
            create_activity(piles_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="Civil", weight_percentage=1.0)

        wbs_caps = create_wbs_node(project_id, fnd_id, "WBS-1.1.2", 3, "Pile Caps (P1 - P5)", "Pile Caps", 0.08)
        caps_id = wbs_caps['node_id']

        fnd_cap_tasks = [
            ("ACT-018", "Pile Cap P1 Shuttering & Formwork", "2026-10-13", "2026-10-16", 3.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-019", "Pile Cap P1 High-Strength Concrete Pour", "2026-10-16", "2026-10-18", 2.0, False, "QUANTITY", 75.0, "m³"),
            ("ACT-020", "Pile Cap P2 Shuttering & Formwork", "2026-10-14", "2026-10-17", 3.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-021", "Pile Cap P2 High-Strength Concrete Pour", "2026-10-17", "2026-10-19", 2.0, False, "QUANTITY", 75.0, "m³"),
            ("ACT-022", "Pile Cap P3 Shuttering & Formwork", "2026-10-15", "2026-10-18", 3.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-023", "Pile Cap P3 High-Strength Concrete Pour", "2026-10-18", "2026-10-20", 2.0, False, "QUANTITY", 75.0, "m³"),
            ("ACT-024", "Pile Cap P4 Shuttering & Formwork", "2026-10-16", "2026-10-19", 3.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-025", "Pile Cap P5 High-Strength Concrete Pour", "2026-10-19", "2026-10-21", 2.0, False, "QUANTITY", 75.0, "m³"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in fnd_cap_tasks:
            create_activity(caps_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="Civil", weight_percentage=1.0)

        # L2: Substructure Works (25 activities, Civil, 1.0% each)
        wbs_sub = create_wbs_node(project_id, l1_id, "WBS-1.2", 2, "Substructure Works", "Piers & Pier Caps P11-P15", 0.25)
        sub_id = wbs_sub['node_id']

        wbs_p11_13 = create_wbs_node(project_id, sub_id, "WBS-1.2.1", 3, "Piers P11 to P13 Columns & Caps", "Piers P11-P13", 0.13)
        p11_13_id = wbs_p11_13['node_id']

        sub_tasks_1 = [
            ("ACT-026", "Pier 11 Column Rebar Binding", "2026-10-02", "2026-10-06", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-027", "Pier 11 Shuttering & Staging", "2026-10-06", "2026-10-10", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-028", "Pier 11 Self-Compacting Concrete Pour", "2026-10-11", "2026-10-14", 3.0, False, "QUANTITY", 65.0, "m³"),
            ("ACT-029", "Pier 11 Curing & Deshuttering", "2026-10-14", "2026-10-17", 3.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-030", "Pier 11 Cap Formwork & Concreting", "2026-10-18", "2026-10-22", 4.0, False, "QUANTITY", 50.0, "m³"),
            ("ACT-031", "Pier 12 Column Rebar Binding", "2026-10-04", "2026-10-08", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-032", "Pier 12 Shuttering & Staging", "2026-10-08", "2026-10-12", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-033", "Pier 12 Self-Compacting Concrete Pour", "2026-10-13", "2026-10-16", 3.0, False, "QUANTITY", 65.0, "m³"),
            ("ACT-034", "Pier 12 Cap Formwork & Concreting", "2026-10-17", "2026-10-21", 4.0, False, "QUANTITY", 50.0, "m³"),
            ("ACT-035", "Pier 13 Column Rebar Binding", "2026-10-06", "2026-10-10", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-036", "Pier 13 Shuttering & Staging", "2026-10-10", "2026-10-14", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-037", "Pier 13 Self-Compacting Concrete Pour", "2026-10-15", "2026-10-18", 3.0, False, "QUANTITY", 65.0, "m³"),
            ("ACT-038", "Pier 13 Cap Formwork & Concreting", "2026-10-19", "2026-10-23", 4.0, False, "QUANTITY", 50.0, "m³"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in sub_tasks_1:
            create_activity(p11_13_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="Civil", weight_percentage=1.0)

        wbs_p14_15 = create_wbs_node(project_id, sub_id, "WBS-1.2.2", 3, "Piers P14 to P15 Columns, Caps & Abutments", "Piers P14-P15", 0.12)
        p14_15_id = wbs_p14_15['node_id']

        sub_tasks_2 = [
            ("ACT-P14-REBAR", "Pier 14 Rebar Binding & Caging", "2026-10-05", "2026-10-09", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-P14-SHUT", "Pier 14 Shuttering & Formwork Staging", "2026-10-09", "2026-10-13", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-P14-CONC", "Pier 14 High-Grade Concrete Pour", "2026-10-14", "2026-10-17", 3.0, True, "QUANTITY", 65.0, "m³"),
            ("ACT-042", "Pier 14 Pier Cap Rebar Caging", "2026-10-18", "2026-10-21", 3.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-043", "Pier 14 Pier Cap Concreting", "2026-10-22", "2026-10-25", 3.0, False, "QUANTITY", 45.0, "m³"),
            ("ACT-P15-REBAR", "Pier 15 Rebar Binding", "2026-10-12", "2026-10-16", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-P15-SHUT", "Pier 15 Shuttering & Formwork", "2026-10-16", "2026-10-20", 4.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-P15-CONC", "Pier 15 High-Grade Concrete Pour", "2026-10-21", "2026-10-24", 3.0, False, "QUANTITY", 65.0, "m³"),
            ("ACT-047", "Pier 15 Pier Cap Formwork", "2026-10-25", "2026-10-28", 3.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-048", "Pier 15 Pier Cap Concreting", "2026-10-29", "2026-11-01", 3.0, False, "QUANTITY", 45.0, "m³"),
            ("ACT-049", "Abutment A1 Wall Concreting", "2026-10-15", "2026-10-22", 7.0, False, "QUANTITY", 110.0, "m³"),
            ("ACT-050", "Abutment A2 Wall Concreting", "2026-10-20", "2026-10-27", 7.0, False, "QUANTITY", 110.0, "m³"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in sub_tasks_2:
            create_activity(p14_15_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="Civil", weight_percentage=1.0)

        # L2: Superstructure Works (15 activities, Civil, 1.0% each)
        wbs_sup = create_wbs_node(project_id, l1_id, "WBS-1.3", 2, "Superstructure Works", "Girders & Deck Slabs", 0.15)
        sup_id = wbs_sup['node_id']

        wbs_sp1_5 = create_wbs_node(project_id, sup_id, "WBS-1.3.1", 3, "Spans 1 to 5 Girders & Deck Slabs", "Spans 1-5", 0.10)
        sp1_5_id = wbs_sp1_5['node_id']

        sup_tasks_1 = [
            ("ACT-051", "Span 1 Precast PSC Girder Erection", "2026-10-20", "2026-10-25", 5.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-052", "Span 1 Deck Slab RCC Concreting", "2026-10-26", "2026-11-02", 7.0, False, "QUANTITY", 180.0, "m³"),
            ("ACT-053", "Span 2 Precast PSC Girder Erection", "2026-10-24", "2026-10-29", 5.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-054", "Span 2 Deck Slab RCC Concreting", "2026-10-30", "2026-11-06", 7.0, False, "QUANTITY", 180.0, "m³"),
            ("ACT-055", "Span 3 Precast PSC Girder Erection", "2026-10-28", "2026-11-02", 5.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-056", "Span 3 Deck Slab RCC Concreting", "2026-11-03", "2026-11-10", 7.0, False, "QUANTITY", 180.0, "m³"),
            ("ACT-057", "Span 4 Precast PSC Girder Erection", "2026-11-01", "2026-11-06", 5.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-058", "Span 4 Deck Slab RCC Concreting", "2026-11-07", "2026-11-14", 7.0, False, "QUANTITY", 180.0, "m³"),
            ("ACT-059", "Span 5 Precast PSC Girder Erection", "2026-11-05", "2026-11-10", 5.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-060", "Span 5 Deck Slab RCC Concreting", "2026-11-11", "2026-11-18", 7.0, False, "QUANTITY", 180.0, "m³"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in sup_tasks_1:
            create_activity(sp1_5_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="Civil", weight_percentage=1.0)

        wbs_sp14_15 = create_wbs_node(project_id, sup_id, "WBS-1.3.2", 3, "Span 14 & 15 Girders & Decks", "Span 14-15", 0.05)
        sp14_15_id = wbs_sp14_15['node_id']

        sup_tasks_2 = [
            ("ACT-SP14-GIRD", "Precast PSC Girder Erection Span 14", "2026-10-29", "2026-11-05", 7.0, True, "QUANTITY", 4.0, "Nos"),
            ("ACT-062", "Span 14 Diaphragm Beam Casting", "2026-11-05", "2026-11-08", 3.0, False, "QUANTITY", 35.0, "m³"),
            ("ACT-SP14-DECK", "Deck Slab RCC Concreting Span 14", "2026-11-06", "2026-11-15", 9.0, True, "QUANTITY", 180.0, "m³"),
            ("ACT-064", "Precast PSC Girder Erection Span 15", "2026-11-10", "2026-11-17", 7.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-065", "Deck Slab RCC Concreting Span 15", "2026-11-18", "2026-11-25", 7.0, False, "QUANTITY", 180.0, "m³"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in sup_tasks_2:
            create_activity(sp14_15_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="Civil", weight_percentage=1.0)

        # L2: Electrical Works (15 activities, Electrical, 1.0% each)
        wbs_ele = create_wbs_node(project_id, l1_id, "WBS-1.4", 2, "Electrical Works", "Viaduct Electrification & Substation", 0.15)
        ele_id = wbs_ele['node_id']

        ele_tasks = [
            ("ACT-066", "Viaduct Utility Duct & HDPE Pipe Laying", "2026-11-01", "2026-11-12", 11.0, False, "QUANTITY", 1200.0, "RM"),
            ("ACT-067", "Pier 1 to 5 Cable Tray Installation", "2026-11-05", "2026-11-14", 9.0, False, "QUANTITY", 450.0, "RM"),
            ("ACT-068", "Pier 6 to 10 Cable Tray Installation", "2026-11-10", "2026-11-19", 9.0, False, "QUANTITY", 450.0, "RM"),
            ("ACT-069", "Pier 11 to 15 Cable Tray Installation", "2026-11-15", "2026-11-24", 9.0, False, "QUANTITY", 450.0, "RM"),
            ("ACT-070", "High-Mast Illumination Foundation Casting", "2026-11-08", "2026-11-16", 8.0, False, "QUANTITY", 8.0, "Nos"),
            ("ACT-071", "High-Mast Pole Erection & Luminaire Fitting", "2026-11-17", "2026-11-25", 8.0, False, "QUANTITY", 8.0, "Nos"),
            ("ACT-072", "11kV Armoured Power Cable Pulling", "2026-11-20", "2026-12-02", 12.0, False, "QUANTITY", 2500.0, "RM"),
            ("ACT-073", "Viaduct LED Streetlight Pole Alignment", "2026-11-22", "2026-12-01", 9.0, False, "QUANTITY", 60.0, "Nos"),
            ("ACT-074", "Chemical Earthing Pit Construction", "2026-11-12", "2026-11-20", 8.0, False, "QUANTITY", 16.0, "Nos"),
            ("ACT-075", "Earth Continuity Ring Conductor Clamping", "2026-11-21", "2026-11-28", 7.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-076", "Package Substation Step-Down Transformer Setup", "2026-11-25", "2026-12-05", 10.0, False, "QUANTITY", 2.0, "Nos"),
            ("ACT-077", "Low Voltage Distribution Feeder Pillar Assembly", "2026-11-28", "2026-12-06", 8.0, False, "QUANTITY", 10.0, "Nos"),
            ("ACT-078", "Aviation Obstruction Light Warning System", "2026-12-01", "2026-12-08", 7.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-079", "SCADA Remote Power Monitoring Terminal", "2026-12-05", "2026-12-14", 9.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-080", "Lightning Arrester Grid Integration", "2026-12-08", "2026-12-15", 7.0, False, "MILESTONE", 100.0, "%"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in ele_tasks:
            create_activity(ele_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="Electrical", weight_percentage=1.0)

        # L2: Structural & Appurtenances (12 activities, Structural, 1.0% each)
        wbs_str = create_wbs_node(project_id, l1_id, "WBS-1.5", 2, "Structural Bearings & Appurtenances", "Bearings, Joints & Deck Finishing", 0.12)
        str_id = wbs_str['node_id']

        str_tasks = [
            ("ACT-081", "Pier 11 Pot-PTFE Bearing Installation", "2026-10-22", "2026-10-26", 4.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-082", "Pier 12 Pot-PTFE Bearing Installation", "2026-10-24", "2026-10-28", 4.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-083", "Pier 13 Elastomeric Neoprene Pad Placement", "2026-10-26", "2026-10-30", 4.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-SP14-BEAR", "Pot-PTFE Bearing Installation Span 14", "2026-10-25", "2026-10-28", 3.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-085", "Pier 15 Pot-PTFE Bearing Installation", "2026-10-28", "2026-11-01", 4.0, False, "QUANTITY", 4.0, "Nos"),
            ("ACT-086", "Span 1-2 Modular Expansion Joint Installation", "2026-11-15", "2026-11-20", 5.0, False, "QUANTITY", 2.0, "Nos"),
            ("ACT-087", "Span 4-5 Strip Seal Expansion Joint Fixing", "2026-11-20", "2026-11-25", 5.0, False, "QUANTITY", 2.0, "Nos"),
            ("ACT-088", "Precast Concrete Crash Barrier Fixing", "2026-11-22", "2026-12-02", 10.0, False, "QUANTITY", 800.0, "RM"),
            ("ACT-089", "Structural Steel Pedestrian Handrail Grouting", "2026-11-26", "2026-12-05", 9.0, False, "QUANTITY", 800.0, "RM"),
            ("ACT-090", "Deck Slab Drainage Spout & Down-pipe Assembly", "2026-11-28", "2026-12-06", 8.0, False, "QUANTITY", 40.0, "Nos"),
            ("ACT-091", "Waterproofing Membrane Coating Over Deck", "2026-12-01", "2026-12-10", 9.0, False, "QUANTITY", 3500.0, "m²"),
            ("ACT-SP14-WEAR", "Bituminous Wearing Coat Finish", "2026-11-16", "2026-11-20", 4.0, False, "QUANTITY", 450.0, "m²"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in str_tasks:
            create_activity(str_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="Structural", weight_percentage=1.0)

        # L2: HSE & Quality Assurance (8 activities, HSE, 1.0% each)
        wbs_hse = create_wbs_node(project_id, l1_id, "WBS-1.6", 2, "HSE & Quality Assurance", "Quality Audits & Safety Infrastructure", 0.08)
        hse_id = wbs_hse['node_id']

        hse_tasks = [
            ("ACT-093", "Ultrasonic Pulse Velocity Concrete Non-Destructive Testing", "2026-11-15", "2026-11-20", 5.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-094", "Core Extraction & 28-Day Compressive Strength Audit", "2026-11-20", "2026-11-25", 5.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-095", "Static Test Load Application with Loaded Dumpers", "2026-12-05", "2026-12-10", 5.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-096", "Fiber-Optic Deflection Sensor Calibration", "2026-12-08", "2026-12-13", 5.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-097", "CCTV Automated Hazard Surveillance Setup", "2026-12-10", "2026-12-16", 6.0, False, "MILESTONE", 100.0, "%"),
            ("ACT-098", "Solar Emergency SOS Call Box Installation", "2026-12-12", "2026-12-18", 6.0, False, "QUANTITY", 6.0, "Nos"),
            ("ACT-099", "Retro-Reflective Highway Safety Signage", "2026-12-14", "2026-12-20", 6.0, False, "QUANTITY", 24.0, "Nos"),
            ("ACT-100", "Post-Tensioning Cable Grouting Quality Signoff", "2026-12-16", "2026-12-22", 6.0, False, "MILESTONE", 100.0, "%"),
        ]
        for code, title, start, finish, dur, crit, m_type, qty, unit in hse_tasks:
            create_activity(hse_id, code, title, start, finish, dur, crit, m_type, qty, unit, department="HSE", weight_percentage=1.0)

        # 6. Baseline Freeze
        freeze_baseline(project_id, "Baseline V1.0 (MoRTH Approved)", "PE-001")

    # 7. Materials Setup (idempotent — only seed if project has no materials yet)
    # Notice: Opening stock for Cement is 62 MT, minimum threshold is 50 MT.
    # When supervisor logs 15 MT consumption on Pier 14, stock drops to 47 MT (<= 50 MT)!
    conn_m = get_db_connection()
    nh48_row = conn_m.cursor().execute("SELECT COUNT(*) as cnt FROM project_materials WHERE project_id = ?", (project_id,)).fetchone()
    nh48_mat_cnt = nh48_row['cnt'] if nh48_row else 0
    conn_m.close()
    if nh48_mat_cnt == 0:
        create_project_material(project_id, "MAT-CEM-OPC53", "Cement OPC 53 Grade", "MT", 500.0, 50.0, 100.0, 6500.0, initial_stock=62.0, recorded_by="PE-001")
        create_project_material(project_id, "MAT-REBAR-25MM", "TMT Fe 500D Rebar 25mm", "MT", 280.0, 30.0, 50.0, 58000.0, initial_stock=75.0, recorded_by="PE-001")
        create_project_material(project_id, "MAT-AGG-20MM", "Coarse Aggregate 20mm Crushed", "MT", 800.0, 80.0, 150.0, 1400.0, initial_stock=160.0, recorded_by="PE-001")

    # 8. Labour Wage Rates
    set_wage_rate(project_id, "UNSKILLED", 650.0, "2026-10-01")
    set_wage_rate(project_id, "SEMI_SKILLED", 850.0, "2026-10-01")
    set_wage_rate(project_id, "SKILLED", 1200.0, "2026-10-01")

    # 9. Second Project to demonstrate multi-project scoping
    proj_b = "proj-delhi-highway"
    cur.execute("""
    INSERT INTO projects (project_id, org_id, name, code, client_name, start_date, target_finish_date, total_budget)
    VALUES (?, 'ORG-LNT', 'Delhi-Jaipur Expressway Widening (Pkg 2, Ch 112+000 to Ch 145+000)', 'DEL-JAI-EXPWY-PKG2', 'NHAI', '2026-11-01', '2028-04-30', 92000000.0)
    ON CONFLICT (project_id) DO UPDATE SET name=EXCLUDED.name, code=EXCLUDED.code, client_name=EXCLUDED.client_name, start_date=EXCLUDED.start_date, target_finish_date=EXCLUDED.target_finish_date, total_budget=EXCLUDED.total_budget, org_id=EXCLUDED.org_id
    """, (proj_b,))

    cur.execute("INSERT INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope) VALUES ('mem-b-pm', 'proj-delhi-highway', 'PM-001', 'PLANNING_ENGINEER', 'Planning & Controls', 'Highway Alignment & Scheduling') ON CONFLICT (membership_id) DO UPDATE SET role=EXCLUDED.role, department=EXCLUDED.department, work_package_scope=EXCLUDED.work_package_scope")
    cur.execute("INSERT INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope) VALUES ('mem-b-pe', 'proj-delhi-highway', 'PE-001', 'PROJECT_MANAGER', 'Highways', 'Expressway Project Execution') ON CONFLICT (membership_id) DO UPDATE SET role=EXCLUDED.role, department=EXCLUDED.department, work_package_scope=EXCLUDED.work_package_scope")
    cur.execute("INSERT INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope) VALUES ('mem-b-ss', 'proj-delhi-highway', 'SS-001', 'SITE_SUPERVISOR', 'Pavement & Bitumen', 'Ch 112 to 125 Section') ON CONFLICT (membership_id) DO UPDATE SET role=EXCLUDED.role, department=EXCLUDED.department, work_package_scope=EXCLUDED.work_package_scope")
    cur.execute("INSERT INTO project_memberships (membership_id, project_id, user_id, role, department, work_package_scope) VALUES ('mem-b-gl', 'proj-delhi-highway', 'GL-001', 'GANG_LEADER', 'Earthwork Gang', 'Pavement Compaction Crew') ON CONFLICT (membership_id) DO UPDATE SET role=EXCLUDED.role, department=EXCLUDED.department, work_package_scope=EXCLUDED.work_package_scope")

    # Seed highway department budgets
    cur.execute("""
    INSERT INTO department_budgets (budget_id, project_id, department, allocated_amount, spent_amount, remaining_amount)
    VALUES ('budg-labour-delhi', 'proj-delhi-highway', 'LABOUR', 1500000.0, 0.0, 1500000.0)
    ON CONFLICT (project_id, department) DO NOTHING
    """)
    cur.execute("""
    INSERT INTO department_budgets (budget_id, project_id, department, allocated_amount, spent_amount, remaining_amount)
    VALUES ('budg-civil-delhi', 'proj-delhi-highway', 'CIVIL', 80000000.0, 0.0, 80000000.0)
    ON CONFLICT (project_id, department) DO NOTHING
    """)

    # 10. Structural Drawings & RFIs (Real DB persistence for Design Authority)
    cur.execute("""
    INSERT INTO construction_drawings (drawing_id, project_id, code, title, revision, discipline, spatial_tag, status, inspection_status, uploaded_by, issue_date)
    VALUES ('DWG-001', ?, 'STR-P14-REBAR-03', 'Pier 14 Rebar & Pier Cap Detail', 'Rev 3', 'Structural', 'Pier-14', 'ISSUED_FOR_CONSTRUCTION', 'PENDING_REVIEW', 'DE-001', '2026-10-12')
    ON CONFLICT (drawing_id) DO NOTHING
    """, (project_id,))
    cur.execute("""
    INSERT INTO construction_drawings (drawing_id, project_id, code, title, revision, discipline, spatial_tag, status, inspection_status, uploaded_by, issue_date)
    VALUES ('DWG-002', ?, 'STR-P15-SHUT-01', 'Pier 15 Formwork & Staging Layout', 'Rev 1', 'Formwork', 'Pier-15', 'ISSUED_FOR_CONSTRUCTION', 'PENDING_REVIEW', 'DE-001', '2026-10-10')
    ON CONFLICT (drawing_id) DO NOTHING
    """, (project_id,))
    cur.execute("""
    INSERT INTO construction_drawings (drawing_id, project_id, code, title, revision, discipline, spatial_tag, status, inspection_status, uploaded_by, issue_date)
    VALUES ('DWG-003', ?, 'STR-DK-GIRDER-02', 'Precast Girder Launching Scheme', 'Rev 2', 'Superstructure', 'Span P14-P15', 'ISSUED_FOR_CONSTRUCTION', 'PENDING_REVIEW', 'DE-001', '2026-10-08')
    ON CONFLICT (drawing_id) DO NOTHING
    """, (project_id,))

    cur.execute("""
    INSERT INTO site_rfis (rfi_id, project_id, subject, raised_by_name, raised_by_user_id, raised_date, status, response_text, responded_by)
    VALUES ('RFI-042', ?, 'Pier 14 Concrete Cover Clearance', 'Amit Verma (Site Supervisor)', 'SS-001', '2026-10-14', 'ANSWERED', 'Clear cover maintained at 50mm as per M-45 grade specification.', 'DE-001')
    ON CONFLICT (rfi_id) DO NOTHING
    """, (project_id,))
    cur.execute("""
    INSERT INTO site_rfis (rfi_id, project_id, subject, raised_by_name, raised_by_user_id, raised_date, status, response_text, responded_by)
    VALUES ('RFI-043', ?, 'Anchor Bolt Spec for Bearing Pad', 'Amit Verma (Site Supervisor)', 'SS-001', '2026-10-15', 'OPEN', NULL, NULL)
    ON CONFLICT (rfi_id) DO NOTHING
    """, (project_id,))

    conn.commit()
    conn.close()

    # Highway materials (idempotent) and wage rates
    conn_m2 = get_db_connection()
    hwy_row = conn_m2.cursor().execute("SELECT COUNT(*) as cnt FROM project_materials WHERE project_id = ?", (proj_b,)).fetchone()
    hwy_mat_cnt = hwy_row['cnt'] if hwy_row else 0
    conn_m2.close()
    if hwy_mat_cnt == 0:
        create_project_material(proj_b, "MAT-BIT-VG30", "Bitumen VG-30 Bulk", "MT", 1200.0, 80.0, 200.0, 48000.0, initial_stock=95.0, recorded_by="PM-001")
        create_project_material(proj_b, "MAT-AGG-GSB", "Crushed Stone Aggregate GSB (40mm)", "MT", 8000.0, 500.0, 1000.0, 950.0, initial_stock=750.0, recorded_by="PM-001")

    set_wage_rate(proj_b, "UNSKILLED", 600.0, "2026-11-01")
    set_wage_rate(proj_b, "SEMI_SKILLED", 800.0, "2026-11-01")
    set_wage_rate(proj_b, "SKILLED", 1150.0, "2026-11-01")

    return project_id
