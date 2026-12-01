export const ROLE_DEFINITIONS = {
  // 1. Minister / Govt Client
  EXECUTIVE_AUDITOR: {
    name: "Rajesh Sharma",
    user_id: "EX-001",
    dept: "Strategic Oversight",
    scope: "Package-3 Executive Level",
    designation: "Minister / Client (EXECUTIVE_AUDITOR)",
    displayRole: "Minister / Govt Client",
    tier: "Strategic Audit",
    phone: "9876501005",
    email: "rajesh.sharma@nhai.gov.in",
    capabilities: [
      "VIEW_PROJECT",
      "VIEW_ALL_PROGRESS",
      "VIEW_SCHEDULE",
      "VIEW_SAFETY",
      "DEMAND_AUDIT",
    ],
  },
  EXECUTIVE_CLIENT: {
    name: "Rajesh Sharma",
    user_id: "EX-001",
    dept: "Strategic Oversight",
    scope: "Package-3 Executive Level",
    designation: "Minister / Client (EXECUTIVE_AUDITOR)",
    displayRole: "Minister / Govt Client",
    tier: "Strategic Audit",
    phone: "9876501005",
    email: "rajesh.sharma@nhai.gov.in",
    capabilities: [
      "VIEW_PROJECT",
      "VIEW_ALL_PROGRESS",
      "VIEW_SCHEDULE",
      "VIEW_SAFETY",
      "DEMAND_AUDIT",
    ],
  },

  // 2. Project Manager / Contractor Head
  PROJECT_ADMIN: {
    name: "Vikram Malhotra",
    user_id: "PM-001",
    dept: "Civil & Operations",
    scope: "Entire Site Operations & Budget",
    designation: "Project Manager (PROJECT_ADMIN)",
    displayRole: "Project Manager / Contractor Head",
    tier: "Operational Command",
    phone: "9876501004",
    email: "vikram.malhotra@ltengineering.com",
    capabilities: [
      "VIEW_PROJECT",
      "VIEW_ALL_PROGRESS",
      "ALLOCATE_BUDGET",
      "APPROVE_MATERIAL_REQUEST",
      "VIEW_MATERIALS",
      "VIEW_LABOUR",
      "VIEW_SAFETY",
      "APPROVE_SCHEDULE_CHANGE",
    ],
  },
  PROJECT_MANAGER: {
    name: "Vikram Malhotra",
    user_id: "PM-001",
    dept: "Civil & Operations",
    scope: "Entire Site Operations & Budget",
    designation: "Project Manager (PROJECT_ADMIN)",
    displayRole: "Project Manager / Contractor Head",
    tier: "Operational Command",
    phone: "9876501004",
    email: "vikram.malhotra@ltengineering.com",
    capabilities: [
      "VIEW_PROJECT",
      "VIEW_ALL_PROGRESS",
      "ALLOCATE_BUDGET",
      "APPROVE_MATERIAL_REQUEST",
      "VIEW_MATERIALS",
      "VIEW_LABOUR",
      "VIEW_SAFETY",
      "APPROVE_SCHEDULE_CHANGE",
    ],
  },

  // 3. Planning Engineer
  SCHEDULE_CONTROLLER: {
    name: "Ananya Deshmukh",
    user_id: "PE-001",
    dept: "Planning & Controls",
    scope: "Schedule, WBS & Muster Sign-off",
    designation: "Planning Engineer (SCHEDULE_CONTROLLER)",
    displayRole: "Planning Engineer",
    tier: "Schedule Authority",
    phone: "9876501000",
    email: "ananya.deshmukh@ltengineering.com",
    capabilities: [
      "CREATE_BASELINE",
      "VIEW_WBS",
      "REVIEW_AI_MATCH",
      "APPROVE_FIELD_PROGRESS",
      "VIEW_LABOUR_REQUEST",
      "APPROVE_LABOUR_REQUEST",
      "CREATE_SCHEDULE_REVISION",
      "VIEW_SCHEDULE",
      "RECORD_HINDRANCE",
    ],
  },
  PLANNING_ENGINEER: {
    name: "Ananya Deshmukh",
    user_id: "PE-001",
    dept: "Planning & Controls",
    scope: "Schedule, WBS & Muster Sign-off",
    designation: "Planning Engineer (SCHEDULE_CONTROLLER)",
    displayRole: "Planning Engineer",
    tier: "Schedule Authority",
    phone: "9876501000",
    email: "ananya.deshmukh@ltengineering.com",
    capabilities: [
      "CREATE_BASELINE",
      "VIEW_WBS",
      "REVIEW_AI_MATCH",
      "APPROVE_FIELD_PROGRESS",
      "VIEW_LABOUR_REQUEST",
      "APPROVE_LABOUR_REQUEST",
      "CREATE_SCHEDULE_REVISION",
      "VIEW_SCHEDULE",
      "RECORD_HINDRANCE",
    ],
  },

  // 4. Architect / Structural Engineer
  DESIGN_AUTHORITY: {
    name: "Dr. S. K. Roy",
    user_id: "DE-001",
    dept: "Structural Engineering",
    scope: "Technical Drawings & IFC Review",
    designation: "Structural Engineer (DESIGN_AUTHORITY)",
    displayRole: "Architect / Structural Engineer",
    tier: "Design Authority",
    phone: "9876501006",
    email: "skroy@ltengineering.com",
    capabilities: [
      "VIEW_PROJECT",
      "VIEW_WBS",
      "VIEW_SCHEDULE",
      "VIEW_ALL_PROGRESS",
      "UPLOAD_IFC_DRAWING",
      "RESPOND_RFI",
      "APPROVE_STRUCTURAL_TEST",
    ],
  },
  DESIGN_ENGINEER: {
    name: "Dr. S. K. Roy",
    user_id: "DE-001",
    dept: "Structural Engineering",
    scope: "Technical Drawings & IFC Review",
    designation: "Structural Engineer (DESIGN_AUTHORITY)",
    displayRole: "Architect / Structural Engineer",
    tier: "Design Authority",
    phone: "9876501006",
    email: "skroy@ltengineering.com",
    capabilities: [
      "VIEW_PROJECT",
      "VIEW_WBS",
      "VIEW_SCHEDULE",
      "VIEW_ALL_PROGRESS",
      "UPLOAD_IFC_DRAWING",
      "RESPOND_RFI",
      "APPROVE_STRUCTURAL_TEST",
    ],
  },

  // 5. Safety Officer / Guard
  SAFETY_INSPECTOR: {
    name: "Rakesh Singh",
    user_id: "SO-001",
    dept: "HSE",
    scope: "Site Safety & Hazard Prevention",
    designation: "Safety Officer (SAFETY_INSPECTOR)",
    displayRole: "Safety Officer / Guard",
    tier: "Compliance Enforcement",
    phone: "9876501003",
    email: "rakesh.singh@ltengineering.com",
    capabilities: [
      "CREATE_SAFETY_ALERT",
      "INSPECT_SAFETY",
      "VIEW_SAFETY",
      "ISSUE_STOP_WORK",
      "REQUEST_PPE_REPLACEMENT",
    ],
  },
  SAFETY_OFFICER: {
    name: "Rakesh Singh",
    user_id: "SO-001",
    dept: "HSE",
    scope: "Site Safety & Hazard Prevention",
    designation: "Safety Officer (SAFETY_INSPECTOR)",
    displayRole: "Safety Officer / Guard",
    tier: "Compliance Enforcement",
    phone: "9876501003",
    email: "rakesh.singh@ltengineering.com",
    capabilities: [
      "CREATE_SAFETY_ALERT",
      "INSPECT_SAFETY",
      "VIEW_SAFETY",
      "ISSUE_STOP_WORK",
      "REQUEST_PPE_REPLACEMENT",
    ],
  },

  // 6. Site Supervisor / Junior Engineer
  FIELD_REPORTER: {
    name: "Amit Verma",
    user_id: "SS-001",
    dept: "Civil / Substructure",
    scope: "Pier 1–20 Daily Execution & Restock",
    designation: "Site Supervisor (FIELD_REPORTER)",
    displayRole: "Site Supervisor / Junior Engineer",
    tier: "Field Operations",
    phone: "9876501001",
    email: "amit.verma@ltengineering.com",
    capabilities: [
      "SUBMIT_FIELD_UPDATE",
      "START_ACTIVITY",
      "COMPLETE_ACTIVITY",
      "REPORT_QUANTITY",
      "REPORT_MATERIAL_USAGE",
      "REQUEST_RESTOCK",
      "RECEIVE_SAFETY_ALERT",
      "ESCALATE_HINDRANCE",
    ],
  },
  SITE_SUPERVISOR: {
    name: "Amit Verma",
    user_id: "SS-001",
    dept: "Civil / Substructure",
    scope: "Pier 1–20 Daily Execution & Restock",
    designation: "Site Supervisor (FIELD_REPORTER)",
    displayRole: "Site Supervisor / Junior Engineer",
    tier: "Field Operations",
    phone: "9876501001",
    email: "amit.verma@ltengineering.com",
    capabilities: [
      "SUBMIT_FIELD_UPDATE",
      "START_ACTIVITY",
      "COMPLETE_ACTIVITY",
      "REPORT_QUANTITY",
      "REPORT_MATERIAL_USAGE",
      "REQUEST_RESTOCK",
      "RECEIVE_SAFETY_ALERT",
      "ESCALATE_HINDRANCE",
    ],
  },

  // 7. Subcontractor / Labor Gang Leader
  CREW_LEAD: {
    name: "Ramdas Manjhi",
    user_id: "GL-001",
    dept: "Labour Gang",
    scope: "Rebar & Formwork Headcount",
    designation: "Gang Leader (CREW_LEAD)",
    displayRole: "Subcontractor / Labor Gang Leader",
    tier: "Labour Execution",
    phone: "9876501002",
    email: "",
    capabilities: [
      "SUBMIT_MUSTER",
      "VIEW_ASSIGNED_WORK",
      "SUBMIT_PAYMENT_REQUEST",
    ],
  },
  GANG_LEADER: {
    name: "Ramdas Manjhi",
    user_id: "GL-001",
    dept: "Labour Gang",
    scope: "Rebar & Formwork Headcount",
    designation: "Gang Leader (CREW_LEAD)",
    displayRole: "Subcontractor / Labor Gang Leader",
    tier: "Labour Execution",
    phone: "9876501002",
    email: "",
    capabilities: [
      "SUBMIT_MUSTER",
      "VIEW_ASSIGNED_WORK",
      "SUBMIT_PAYMENT_REQUEST",
    ],
  },
};

// Canonical 7 roles for dropdown and switchers
export const CANONICAL_ROLES = [
  { key: "EXECUTIVE_AUDITOR", label: "1. Minister / Govt Client (EXECUTIVE_AUDITOR)" },
  { key: "PROJECT_ADMIN", label: "2. Project Manager (PROJECT_ADMIN)" },
  { key: "SCHEDULE_CONTROLLER", label: "3. Planning Engineer (SCHEDULE_CONTROLLER)" },
  { key: "DESIGN_AUTHORITY", label: "4. Structural Engineer (DESIGN_AUTHORITY)" },
  { key: "SAFETY_INSPECTOR", label: "5. Safety Officer (SAFETY_INSPECTOR)" },
  { key: "FIELD_REPORTER", label: "6. Site Supervisor (FIELD_REPORTER)" },
  { key: "CREW_LEAD", label: "7. Gang Leader (CREW_LEAD)" },
];

export const toCanonicalRole = (roleKey) => {
  if (!roleKey) return 'SCHEDULE_CONTROLLER';
  const r = String(roleKey).toUpperCase();
  if (r === 'SITE_SUPERVISOR' || r === 'FIELD_REPORTER') return 'FIELD_REPORTER';
  if (r === 'PLANNING_ENGINEER' || r === 'SCHEDULE_CONTROLLER') return 'SCHEDULE_CONTROLLER';
  if (r === 'PROJECT_MANAGER' || r === 'PROJECT_ADMIN') return 'PROJECT_ADMIN';
  if (r === 'EXECUTIVE_CLIENT' || r === 'EXECUTIVE_AUDITOR') return 'EXECUTIVE_AUDITOR';
  if (r === 'SAFETY_OFFICER' || r === 'SAFETY_INSPECTOR') return 'SAFETY_INSPECTOR';
  if (r === 'DESIGN_ENGINEER' || r === 'DESIGN_AUTHORITY') return 'DESIGN_AUTHORITY';
  if (r === 'GANG_LEADER' || r === 'CREW_LEAD') return 'CREW_LEAD';
  return r;
};

// Exact 3-Bar Menu items strictly mapped per role as specified in requirements
export const ROLE_MENU_ITEMS = {
  // 1. Minister / Govt Client
  EXECUTIVE_AUDITOR: [
    { id: "macro-progress", label: "Macro Progress Overview", icon: "TrendingUp" },
    { id: "progress-graphs", label: "Progress by Graph", icon: "BarChart3" },
    { id: "budget-summary", label: "Budget Summary", icon: "DollarSign" },
    { id: "delay-risk", label: "Delay & Risk Summary", icon: "AlertTriangle" },
  ],
  EXECUTIVE_CLIENT: [
    { id: "macro-progress", label: "Macro Progress Overview", icon: "TrendingUp" },
    { id: "progress-graphs", label: "Progress by Graph", icon: "BarChart3" },
    { id: "budget-summary", label: "Budget Summary", icon: "DollarSign" },
    { id: "delay-risk", label: "Delay & Risk Summary", icon: "AlertTriangle" },
  ],

  // 2. Project Manager / Contractor Head
  PROJECT_ADMIN: [
    { id: "project-health", label: "Project Health Dashboard", icon: "Activity" },
    { id: "progress-graphs", label: "Progress by Graph", icon: "BarChart3" },
    { id: "dept-budgets", label: "Department Budgets", icon: "PieChart" },
    { id: "reorder-approvals", label: "Material Reorder Approvals", icon: "ShoppingCart" },
    { id: "manage-members", label: "Manage Project Members", icon: "UserPlus" },
  ],
  PROJECT_MANAGER: [
    { id: "project-health", label: "Project Health Dashboard", icon: "Activity" },
    { id: "progress-graphs", label: "Progress by Graph", icon: "BarChart3" },
    { id: "dept-budgets", label: "Department Budgets", icon: "PieChart" },
    { id: "reorder-approvals", label: "Material Reorder Approvals", icon: "ShoppingCart" },
    { id: "manage-members", label: "Manage Project Members", icon: "UserPlus" },
  ],

  // 3. Planning Engineer
  SCHEDULE_CONTROLLER: [
    { id: "master-schedule", label: "Master Schedule & WBS", icon: "CalendarRange" },
    { id: "progress-graphs", label: "Progress by Graph", icon: "BarChart3" },
    { id: "schedule-revisions", label: "Schedule Revisions (Git History)", icon: "GitBranch" },
    { id: "ai-review-inbox", label: "AI Progress Review Inbox", icon: "Sparkles" },
    { id: "reorder-reviews", label: "Material Reorder Reviews", icon: "ShoppingCart" },
    { id: "material-master", label: "Material Master Setup", icon: "Package" },
    { id: "wage-approvals", label: "Labour Wage Approvals", icon: "BadgeCheck" },
    { id: "hindrance-register", label: "Hindrance Register", icon: "FileWarning" },
    { id: "onboard-team", label: "Onboard Field Team", icon: "Users" },
  ],
  PLANNING_ENGINEER: [
    { id: "master-schedule", label: "Master Schedule & WBS", icon: "CalendarRange" },
    { id: "progress-graphs", label: "Progress by Graph", icon: "BarChart3" },
    { id: "schedule-revisions", label: "Schedule Revisions (Git History)", icon: "GitBranch" },
    { id: "ai-review-inbox", label: "AI Progress Review Inbox", icon: "Sparkles" },
    { id: "reorder-reviews", label: "Material Reorder Reviews", icon: "ShoppingCart" },
    { id: "material-master", label: "Material Master Setup", icon: "Package" },
    { id: "wage-approvals", label: "Labour Wage Approvals", icon: "BadgeCheck" },
    { id: "hindrance-register", label: "Hindrance Register", icon: "FileWarning" },
    { id: "onboard-team", label: "Onboard Field Team", icon: "Users" },
  ],

  // 4. Architect / Structural Engineer
  DESIGN_AUTHORITY: [
    { id: "construction-drawings", label: "Construction Drawings", icon: "FileText" },
    { id: "site-photo-verification", label: "Site Photo Verification", icon: "Camera" },
    { id: "rfi-inbox", label: "RFI Inbox", icon: "MessageSquare" },
  ],
  DESIGN_ENGINEER: [
    { id: "construction-drawings", label: "Construction Drawings", icon: "FileText" },
    { id: "site-photo-verification", label: "Site Photo Verification", icon: "Camera" },
    { id: "rfi-inbox", label: "RFI Inbox", icon: "MessageSquare" },
  ],

  // 5. Safety Officer / Guard
  SAFETY_INSPECTOR: [
    { id: "send-stop-work", label: "Send Stop-Work Alert", icon: "AlertOctagon" },
    { id: "my-sent-alerts", label: "My Sent Alerts", icon: "ShieldAlert" },
  ],
  SAFETY_OFFICER: [
    { id: "send-stop-work", label: "Send Stop-Work Alert", icon: "AlertOctagon" },
    { id: "my-sent-alerts", label: "My Sent Alerts", icon: "ShieldAlert" },
  ],

  // 6. Site Supervisor / Junior Engineer
  FIELD_REPORTER: [
    { id: "daily-progress", label: "Submit Daily Progress (Time Agent)", icon: "Mic" },
    { id: "material-consumption", label: "Log Material Consumption", icon: "MinusCircle" },
    { id: "restock-material", label: "Restock Material", icon: "PlusCircle" },
    { id: "safety-alerts-inbox", label: "Safety Alerts Inbox", icon: "BellRing" },
  ],
  SITE_SUPERVISOR: [
    { id: "daily-progress", label: "Submit Daily Progress (Time Agent)", icon: "Mic" },
    { id: "material-consumption", label: "Log Material Consumption", icon: "MinusCircle" },
    { id: "restock-material", label: "Restock Material", icon: "PlusCircle" },
    { id: "safety-alerts-inbox", label: "Safety Alerts Inbox", icon: "BellRing" },
  ],

  // 7. Subcontractor / Labor Gang Leader
  CREW_LEAD: [
    { id: "daily-muster", label: "Submit Daily Muster", icon: "ClipboardList" },
    { id: "payment-requests", label: "Payment Requests", icon: "Receipt" },
    { id: "assigned-work", label: "Assigned Work List", icon: "CheckSquare" },
  ],
  GANG_LEADER: [
    { id: "daily-muster", label: "Submit Daily Muster", icon: "ClipboardList" },
    { id: "payment-requests", label: "Payment Requests", icon: "Receipt" },
    { id: "assigned-work", label: "Assigned Work List", icon: "CheckSquare" },
  ],
};

export const PROJECTS = [
  { id: "proj-nh48-bridge", name: "NH-48 Elevated Viaduct & Bridge (Package 3)" },
  { id: "proj-delhi-highway", name: "Delhi–Jaipur Expressway Widening (Package 2)" }
];
