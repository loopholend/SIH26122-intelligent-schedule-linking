// ============================================================
// SIH26122 — Infrastructure Progress Tracking
// Frontend Application Logic
// ============================================================

// --- Global State ---
let currentProjectId = "proj-nh48-bridge";
let currentRole = "PLANNING_ENGINEER";
let currentUserId = "PE-001";
let lastExtractionResult = null;
let activitiesCache = [];
let materialsCache = [];
let mustersCache = [];
let safetyAlertsCache = [];
let fieldLogsCache = [];
let purchaseRequestsCache = [];

// --- Role Matrix ---
const ROLE_DEFINITIONS = {
  SITE_SUPERVISOR: {
    name: "Amit Verma",
    user_id: "SS-001",
    dept: "Civil / Substructure",
    scope: "Pier 1–20 Daily Execution & Restock",
    designation: "Site Supervisor / Junior Engineer",
    tier: "Field Operations",
    capabilities: ["SUBMIT_FIELD_UPDATE","START_ACTIVITY","COMPLETE_ACTIVITY","REPORT_QUANTITY","REPORT_MATERIAL_USAGE","REQUEST_RESTOCK","RECEIVE_SAFETY_ALERT","ESCALATE_HINDRANCE"]
  },
  GANG_LEADER: {
    name: "Ramdas Manjhi",
    user_id: "GL-001",
    dept: "Labour Gang",
    scope: "Rebar & Formwork Headcount",
    designation: "Gang Leader / Mate (Thekedar)",
    tier: "Labour Execution",
    capabilities: ["SUBMIT_MUSTER","VIEW_ASSIGNED_WORK","SUBMIT_PAYMENT_REQUEST"]
  },
  PLANNING_ENGINEER: {
    name: "Ananya Deshmukh",
    user_id: "PE-001",
    dept: "Planning & Controls",
    scope: "Schedule, WBS & Muster Sign-off",
    designation: "Planning & Controls Engineer",
    tier: "Schedule Authority",
    capabilities: ["CREATE_BASELINE","VIEW_WBS","REVIEW_AI_MATCH","APPROVE_FIELD_PROGRESS","VIEW_LABOUR_REQUEST","APPROVE_LABOUR_REQUEST","CREATE_SCHEDULE_REVISION","VIEW_SCHEDULE","RECORD_HINDRANCE"]
  },
  SAFETY_OFFICER: {
    name: "Rakesh Singh",
    user_id: "SO-001",
    dept: "HSE",
    scope: "Site Safety & Hazard Prevention",
    designation: "Safety / HSE Officer",
    tier: "Compliance Enforcement",
    capabilities: ["CREATE_SAFETY_ALERT","INSPECT_SAFETY","VIEW_SAFETY","ISSUE_STOP_WORK","REQUEST_PPE_REPLACEMENT"]
  },
  PROJECT_MANAGER: {
    name: "Vikram Malhotra",
    user_id: "PM-001",
    dept: "Civil & Operations",
    scope: "Entire Site Operations & Budget",
    designation: "Project Manager",
    tier: "Operational Command",
    capabilities: ["VIEW_PROJECT","VIEW_ALL_PROGRESS","ALLOCATE_BUDGET","APPROVE_MATERIAL_REQUEST","VIEW_MATERIALS","VIEW_LABOUR","VIEW_SAFETY","APPROVE_SCHEDULE_CHANGE"]
  },
  EXECUTIVE_CLIENT: {
    name: "Rajesh Sharma",
    user_id: "EX-001",
    dept: "Strategic Oversight",
    scope: "Package-3 Executive Level",
    designation: "Executive Director (NHAI)",
    tier: "Strategic Audit",
    capabilities: ["VIEW_PROJECT","VIEW_ALL_PROGRESS","VIEW_SCHEDULE","VIEW_SAFETY","DEMAND_AUDIT"]
  },
  DESIGN_ENGINEER: {
    name: "Dr. S. K. Roy",
    user_id: "DE-001",
    dept: "Structural Engineering",
    scope: "Technical Drawings & IFC Review",
    designation: "Principal Structural Engineer",
    tier: "Design Authority",
    capabilities: ["VIEW_PROJECT","VIEW_WBS","VIEW_SCHEDULE","VIEW_ALL_PROGRESS","UPLOAD_IFC_DRAWING","RESPOND_RFI","APPROVE_STRUCTURAL_TEST"]
  }
};

// ============================================================
// INITIALIZATION
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  const savedLang = localStorage.getItem("sih_lang") || "en";
  switchLanguage(savedLang, false);

  const roleSel = document.getElementById("roleSelector");
  if (roleSel) roleSel.value = currentRole;
  onRoleChange(currentRole, false);

  refreshAllData();
  calculateLiveWages();

  // First tab active
  switchTab("tab-schedule");
});

async function refreshAllData() {
  await Promise.allSettled([
    loadProgressSummary(),
    loadWbsTree(),
    loadGitCommits(),
    loadFieldLogs(),
    loadMaterials(),
    loadPurchaseRequests(),
    loadGangMusters(),
    loadSafetyAlerts(),
    loadHindrances(),
    loadMemberships()
  ]);
  renderRoleDashboard();
}

// ============================================================
// LANGUAGE SWITCHER
// ============================================================
function switchLanguage(lang, triggerToast = true) {
  if (typeof I18N !== "undefined") I18N.setLanguage(lang);
  localStorage.setItem("sih_lang", lang);

  const btnEn = document.getElementById("langBtnEn");
  const btnHi = document.getElementById("langBtnHi");
  if (btnEn) btnEn.classList.toggle("active", lang === "en");
  if (btnHi) btnHi.classList.toggle("active", lang === "hi");

  if (triggerToast) {
    showToast(lang === "hi" ? "भाषा बदलकर हिन्दी कर दी गई है" : "Language switched to English", "info");
  }
}

// ============================================================
// ROLE SWITCHER
// ============================================================
function onRoleChange(roleKey, triggerToast = true) {
  currentRole = roleKey;
  const def = ROLE_DEFINITIONS[roleKey] || ROLE_DEFINITIONS.PLANNING_ENGINEER;
  currentUserId = def.user_id;

  const titleEl = document.getElementById("personaNameTitle");
  if (titleEl) titleEl.textContent = `${def.designation}: ${def.name}`;

  const deptEl = document.getElementById("personaDept");
  if (deptEl) deptEl.textContent = def.dept;

  const scopeEl = document.getElementById("personaScope");
  if (scopeEl) scopeEl.textContent = def.scope;

  const badgesContainer = document.getElementById("grantedCapabilitiesBadges");
  if (badgesContainer) {
    badgesContainer.innerHTML = def.capabilities.map(cap =>
      `<span class="capability-badge">${cap}</span>`
    ).join("");
  }

  renderRoleDashboard();

  if (triggerToast) {
    showToast(`Persona: ${def.name} — ${def.designation} (${def.tier})`, "info");
  }
}

function onProjectChange(newProjectId) {
  currentProjectId = newProjectId;
  showToast(`Switched project`, "info");
  refreshAllData();
}

// ============================================================
// ROLE DASHBOARD — "Tell Me What I Need To Do Today"
// ============================================================
function renderRoleDashboard() {
  const container = document.getElementById("roleDashboardContainer");
  if (!container) return;

  const def = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.PLANNING_ENGINEER;
  const isHi = (typeof I18N !== "undefined" && I18N.currentLang === "hi");

  // Greeting banner
  let html = `
    <div class="today-banner">
      <div class="today-banner__label">
        <i data-lucide="sun" style="width:14px;height:14px;"></i>
        ${isHi ? "आज का कार्य" : "TODAY'S WORK QUEUE"}
      </div>
      <div class="today-banner__title">${isHi ? `नमस्ते ${def.name}` : `Hello, ${def.name}`} —
        <span style="color:#1c64f2;">${isHi ? "इन कार्यों पर ध्यान दें:" : "here is what needs your action:"}</span>
      </div>
      <div class="today-banner__meta">${def.designation} · ${def.dept} · ${def.scope}</div>
    </div>
  `;

  html += `<div style="display:grid;grid-template-columns:1fr;gap:1rem;margin-bottom:1rem;">`;

  // ---- SITE SUPERVISOR ----
  if (currentRole === "SITE_SUPERVISOR") {
    const activeStops = safetyAlertsCache.filter(a => a.status === "SENT_TO_SUPERVISOR");

    html += `<div style="display:grid;grid-template-columns:1fr;gap:1rem;">
      <div class="card ${activeStops.length > 0 ? 'card--danger' : ''}">
        <div class="card-header">
          <div class="card-title">
            <i data-lucide="mic" style="width:16px;height:16px;color:#1c64f2;"></i>
            ${isHi ? "1. फील्ड रिपोर्ट जमा करें (हिंग्लिश)" : "1. Submit Field Report (Hinglish / Voice)"}
          </div>
          <span class="badge badge--blue">${isHi ? "प्राथमिक कार्य" : "Primary Task"}</span>
        </div>
        <div class="card-body">
          <p style="font-size:0.8125rem;color:#475569;margin-bottom:0.75rem;">${isHi ? "हिंग्लिश या आवाज में कहें — AI सीधे WBS से जोड़ देगा।" : "Type or dictate in everyday Hinglish. AI maps to the correct WBS activity."}</p>
          <textarea id="roleSupervisorText" rows="3" class="form-control" placeholder="${isHi ? 'उदा. पियर 14 की शटरिंग 4 बजे पूरी हो गई, बारिश के कारण कंक्रीट नहीं हुआ।' : 'e.g. Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua.'}"></textarea>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.5rem;">
            <button onclick="applySupervisorQuickText('Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua.')" class="btn btn-ghost btn-sm">Pier 14 Preset</button>
            <button onclick="applySupervisorQuickText('Pile P1 tremie concrete pouring 40 m3 complete ho gaya, mixer pump mast chal raha tha.')" class="btn btn-ghost btn-sm">Pile P1 Preset</button>
            <button onclick="submitSupervisorRoleReport()" class="btn btn-primary" style="margin-left:auto;">
              <i data-lucide="send" style="width:15px;height:15px;"></i>
              ${isHi ? "AI से प्रोसेस करें" : "Send to AI"}
            </button>
          </div>
        </div>
      </div>

      ${activeStops.length > 0 ? `
      <div class="stopwork-card">
        <div class="stopwork-header">
          <div class="stopwork-header__icon"><i data-lucide="alert-octagon" style="width:20px;height:20px;color:white;"></i></div>
          <div>
            <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#9b1c1c;">${isHi ? "तत्काल: कार्य-रोक नोटिस" : "URGENT: Stop-Work Notices Require Response"}</div>
            <div style="font-size:0.8125rem;color:#7f1d1d;">${activeStops.length} ${isHi ? "सक्रिय नोटिस — प्रतिक्रिया आवश्यक" : "active notice(s) — response required"}</div>
          </div>
        </div>
        ${activeStops.map(a => `
          <div class="queue-item queue-item--urgent" style="margin-top:0.75rem;">
            <div class="queue-item__header">
              <div class="queue-item__title">${a.alert_id} — @ ${a.location_tag || 'Site'}</div>
              <span class="badge badge--red">${a.severity.replace('_', ' ')}</span>
            </div>
            <div class="queue-item__body">${a.description}</div>
            <div class="queue-item__actions">
              <button onclick="respondSafetyAlert('${a.alert_id}','RESOLVE_LOCALLY')" class="btn btn-ghost btn-sm">${isHi ? "साइट पर हल किया" : "Resolve on Site"}</button>
              <button onclick="respondSafetyAlert('${a.alert_id}','ESCALATE_TO_PLANNER')" class="btn btn-danger btn-sm">${isHi ? "योजना अभियंता को भेजें" : "Escalate to Planner"}</button>
            </div>
          </div>
        `).join("")}
      </div>` : `
      <div class="card card--success">
        <div class="card-body" style="display:flex;align-items:center;gap:0.75rem;">
          <i data-lucide="shield-check" style="width:24px;height:24px;color:#057a55;flex-shrink:0;"></i>
          <div>
            <div style="font-weight:700;color:#065f46;">${isHi ? "कोई सक्रिय कार्य-रोक नोटिस नहीं।" : "No active stop-work notices."}</div>
            <div style="font-size:0.8125rem;color:#059669;">${isHi ? "साइट सुरक्षित है — काम जारी रखें।" : "Site is clear. Continue operations."}</div>
          </div>
        </div>
      </div>`}

      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <i data-lucide="package" style="width:16px;height:16px;color:#057a55;"></i>
            ${isHi ? "3. आज की सामग्री खपत दर्ज करें" : "3. Log Daily Material Consumption"}
          </div>
          <span class="badge badge--green">${isHi ? "दैनिक स्टॉक लेजर" : "Daily Ledger"}</span>
        </div>
        <div class="card-body">
          <p style="font-size:0.8125rem;color:#475569;margin-bottom:0.75rem;">${isHi ? "कंक्रीटिंग या रीबार में उपयोग सीमेंट दर्ज करें। थ्रेशोल्ड से नीचे आने पर स्वचालित खरीद अनुरोध।" : "Log cement, rebar, or aggregate used. Auto-triggers purchase request when stock falls below minimum threshold."}</p>
          <div style="display:grid;grid-template-columns:1fr;gap:0.5rem;">
            <select id="roleMatSelect" class="form-control">
              ${materialsCache.map(m => `<option value="${m.material_id}">${m.name} (${m.unit_of_measure})</option>`).join("")}
            </select>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
              <input type="number" id="roleMatQty" placeholder="${isHi ? 'मात्रा (जैसे 20 MT)' : 'Quantity (e.g. 20 MT)'}" class="form-control">
              <input type="text" id="roleMatRef" placeholder="${isHi ? 'स्थान / कार्य (पियर 14)' : 'Ref (e.g. Pier 14 pour)'}" class="form-control">
            </div>
            <button onclick="submitRoleMaterialConsumption()" class="btn btn-success">
              <i data-lucide="minus-circle" style="width:15px;height:15px;"></i>
              ${isHi ? "खपत दर्ज करें" : "Record Consumption"}
            </button>
          </div>
        </div>
      </div>
    </div>`;

  // ---- GANG LEADER ----
  } else if (currentRole === "GANG_LEADER") {
    const myMusters = mustersCache.slice(0, 4);
    html += `<div style="display:grid;grid-template-columns:1fr;gap:1rem;">
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            <i data-lucide="users" style="width:16px;height:16px;color:#1c64f2;"></i>
            ${isHi ? "दैनिक श्रमिक हाजिरी (मस्टर फॉर्म)" : "1. Submit Daily Labour Attendance (Muster)"}
          </div>
          <span class="badge badge--blue">${isHi ? "आज का काम" : "Primary Action"}</span>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr;gap:0.75rem;margin-bottom:1rem;">
            ${[
              { id: "unskilled", label: isHi ? "अकुशल — मजदूर / बेलदार" : "Unskilled — Mazdoor / Beldar", rate: "₹650/day", dispId: "roleUnskilledDisplay", val: "12" },
              { id: "semiSkilled", label: isHi ? "अर्ध-कुशल — हेल्पर / शटरिंग" : "Semi-Skilled — Helper / Shuttering", rate: "₹850/day", dispId: "roleSemiSkilledDisplay", val: "6" },
              { id: "skilled", label: isHi ? "कुशल — मिस्त्री / बारबेंडर / क्रेन" : "Skilled — Mistri / Bar-Bender / Crane", rate: "₹1,200/day", dispId: "roleSkilledDisplay", val: "4" }
            ].map(r => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:0.875rem 1rem;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
                <div>
                  <div style="font-size:0.9rem;font-weight:700;color:#0f172a;">${r.label}</div>
                  <div style="font-size:0.75rem;color:#64748b;">${r.rate}</div>
                </div>
                <div class="counter-wrap">
                  <button type="button" onclick="adjustLabourCount('${r.id}',-1)" class="counter-btn">−</button>
                  <span id="${r.dispId}" class="counter-display">${r.val}</span>
                  <button type="button" onclick="adjustLabourCount('${r.id}',1)" class="counter-btn">+</button>
                </div>
              </div>
            `).join("")}
          </div>
          <div style="background:#f0fdf4;border:1px solid #6ee7b7;border-radius:8px;padding:1rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1rem;">
            <div>
              <div style="font-size:0.75rem;font-weight:600;color:#065f46;">${isHi ? "कुल श्रमिक" : "Total Headcount"}</div>
              <div style="font-size:1.125rem;font-weight:800;color:#065f46;" id="roleTotalWorkers">22 Workers</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.75rem;font-weight:600;color:#065f46;">${isHi ? "दैनिक मजदूरी" : "Calculated Daily Wage"}</div>
              <div style="font-size:2rem;font-weight:900;color:#047857;" id="roleTotalWage">₹17,700.00</div>
            </div>
          </div>
          <button onclick="submitGangMusterForm()" class="btn btn-success" style="width:100%;">
            <i data-lucide="send" style="width:16px;height:16px;"></i>
            ${isHi ? "योजना अभियंता को मस्टर भेजें" : "Submit Muster to Planning Engineer"}
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i data-lucide="clock" style="width:15px;height:15px;color:#057a55;"></i> ${isHi ? "हाल के मस्टर और भुगतान स्थिति" : "Recent Musters & Payment Status"}</div>
        </div>
        <div class="card-body" style="display:flex;flex-direction:column;gap:0.5rem;">
          ${myMusters.length === 0 ? `<div class="empty-state"><div class="empty-state__title">${isHi ? "कोई मस्टर नहीं मिला" : "No muster records yet"}</div><div class="empty-state__body">${isHi ? "अपना पहला मस्टर सबमिट करें।" : "Submit your first daily attendance above."}</div></div>` :
          myMusters.map(m => {
            const approved = m.status === "APPROVED_FOR_PAYMENT";
            return `
              <div class="queue-item">
                <div class="queue-item__header">
                  <div class="queue-item__title">${m.gang_name} — ${m.muster_date}</div>
                  <span class="badge ${approved ? 'badge--green' : 'badge--amber'}">${approved ? (isHi ? "भुगतान स्वीकृत" : "Payment Approved") : (isHi ? "सत्यापन लंबित" : "Pending Sign-Off")}</span>
                </div>
                <div class="queue-item__meta">
                  <span>${m.unskilled_count}U / ${m.semi_skilled_count}SS / ${m.skilled_count}S</span>
                  <span style="font-weight:700;color:${approved ? '#047857' : '#d97706'};">₹${m.total_wage_amount?.toLocaleString()}</span>
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>
    </div>`;

  // ---- PLANNING ENGINEER ----
  } else if (currentRole === "PLANNING_ENGINEER") {
    const pendingLogs = fieldLogsCache.filter(l => l.verification_status === "PENDING");
    const pendingMusters = mustersCache.filter(m => m.status === "PENDING_VERIFICATION");

    html += `<div style="display:grid;grid-template-columns:1fr;gap:1rem;">
      <div class="card ${pendingLogs.length > 0 ? 'card--warning' : ''}">
        <div class="card-header">
          <div class="card-title">
            <i data-lucide="target" style="width:16px;height:16px;color:#d97706;"></i>
            ${isHi ? "1. AI फील्ड मैच सत्यापन कतार" : "1. AI Field Match Review Queue"}
          </div>
          <span class="badge ${pendingLogs.length > 0 ? 'badge--amber' : 'badge--green'}">${pendingLogs.length} ${isHi ? "लंबित" : "Pending"}</span>
        </div>
        <div class="card-body">
          ${pendingLogs.length === 0 ? `
            <div class="empty-state">
              <i data-lucide="check-circle" class="empty-state__icon" style="color:#059669;width:32px;height:32px;"></i>
              <div class="empty-state__title">${isHi ? "सभी रिपोर्ट सत्यापित हैं।" : "No pending field reports."}</div>
              <div class="empty-state__body">${isHi ? "नई रिपोर्ट आने पर यहाँ दिखेगी।" : "Switch to Site Supervisor tab to test the AI ingestion pipeline."}</div>
            </div>
          ` : pendingLogs.map(l => `
            <div class="queue-item" style="margin-bottom:0.5rem;">
              <div class="queue-item__header">
                <div class="queue-item__title">${l.activity_title || "Unlinked Report"}</div>
                <span class="badge badge--blue">${Math.round((l.confidence_score || 0.85)*100)}% Match</span>
              </div>
              <div class="field-log-item__text">"${l.raw_input_text}"</div>
              <div class="queue-item__meta"><span>${isHi ? "द्वारा:" : "By:"} <strong>${l.logged_by_name || l.logged_by}</strong></span></div>
              <div class="queue-item__actions">
                <button onclick="verifyLogDirectly('${l.log_id}',true)" class="btn btn-success btn-sm"><i data-lucide="check" style="width:14px;height:14px;"></i> ${isHi ? "स्वीकार करें" : "Accept & Update %"}</button>
                <button onclick="verifyLogDirectly('${l.log_id}',false)" class="btn btn-ghost btn-sm" style="color:#c81e1e;border-color:#fca5a5;">${isHi ? "अस्वीकार" : "Reject"}</button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card ${pendingMusters.length > 0 ? 'card--warning' : ''}">
        <div class="card-header">
          <div class="card-title">
            <i data-lucide="badge-check" style="width:16px;height:16px;color:#d97706;"></i>
            ${isHi ? "2. श्रमिक मस्टर भुगतान अनुमोदन" : "2. Labour Wage Sign-Off Queue"}
          </div>
          <span class="badge ${pendingMusters.length > 0 ? 'badge--amber' : 'badge--green'}">${pendingMusters.length} ${isHi ? "लंबित" : "Pending"}</span>
        </div>
        <div class="card-body">
          ${pendingMusters.length === 0 ? `
            <div class="empty-state" style="padding:1.5rem;">
              <div class="empty-state__title">${isHi ? "कोई मस्टर अनुमोदन लंबित नहीं।" : "No muster sign-offs pending."}</div>
              <div class="empty-state__body">${isHi ? "गैंग लीडर द्वारा जमा करने पर यहाँ दिखेगा।" : "Submitted by the Gang Leader, entries will appear here."}</div>
            </div>
          ` : pendingMusters.map(m => `
            <div class="queue-item" style="margin-bottom:0.5rem;">
              <div class="queue-item__header">
                <div class="queue-item__title">${m.gang_name} — ${m.muster_date}</div>
                <span style="font-size:1.125rem;font-weight:800;color:#047857;">₹${m.total_wage_amount?.toLocaleString()}</span>
              </div>
              <div class="queue-item__meta">
                <span>${m.unskilled_count} Unskilled / ${m.semi_skilled_count} Semi / ${m.skilled_count} Skilled</span>
              </div>
              <div class="queue-item__actions">
                <button onclick="verifyGangMuster('${m.muster_id}',true)" class="btn btn-success btn-sm">
                  <i data-lucide="check" style="width:14px;height:14px;"></i> ${isHi ? "भुगतान स्वीकृत" : "Sign-Off for Payment"}
                </button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card card--info">
        <div class="card-header">
          <div class="card-title"><i data-lucide="git-branch" style="width:15px;height:15px;color:#1e40af;"></i> ${isHi ? "3. शेड्यूल कार्य" : "3. Schedule Quick Actions"}</div>
        </div>
        <div class="card-body" style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <button onclick="openScheduleCommitModal()" class="btn btn-primary btn-sm"><i data-lucide="git-commit" style="width:14px;height:14px;"></i> ${isHi ? "शेड्यूल संशोधन" : "Create Revision"}</button>
          <button onclick="switchTab('tab-schedule')" class="btn btn-ghost btn-sm"><i data-lucide="calendar-range" style="width:14px;height:14px;"></i> ${isHi ? "WBS देखें" : "View WBS"}</button>
          <button onclick="openImportModal()" class="btn btn-ghost btn-sm"><i data-lucide="upload" style="width:14px;height:14px;"></i> ${isHi ? "शेड्यूल आयात" : "Import Schedule"}</button>
        </div>
      </div>
    </div>`;

  // ---- SAFETY OFFICER ----
  } else if (currentRole === "SAFETY_OFFICER") {
    const openAlerts = safetyAlertsCache.filter(a => a.status === "SENT_TO_SUPERVISOR" || a.status === "ESCALATED_TO_PLANNER");
    html += `<div style="display:grid;grid-template-columns:1fr;gap:1rem;">
      <div class="stopwork-card">
        <div class="stopwork-header">
          <div class="stopwork-header__icon"><i data-lucide="alert-octagon" style="width:22px;height:22px;color:white;"></i></div>
          <div>
            <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#9b1c1c;">${isHi ? "डिजिटल कार्य-रोक नोटिस जारी करें" : "Issue Digital Stop-Work / Hazard Notice"}</div>
            <div style="font-size:0.8125rem;color:#7f1d1d;">${isHi ? "सुपरवाइजर को सीधे भेजा जाएगा।" : "Dispatched directly to Site Supervisor's queue."}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr;gap:0.75rem;">
          <div>
            <label class="form-label">${isHi ? "स्थान / पियर" : "Affected Location / Pier"}</label>
            <input type="text" id="roleSafetyLoc" value="Pier 15" class="form-control">
          </div>
          <div>
            <label class="form-label">${isHi ? "गंभीरता स्तर" : "Severity Level"}</label>
            <select id="roleSafetySev" class="form-control" style="font-weight:700;">
              <option value="CRITICAL_STOP_WORK">CRITICAL — Immediate Stop Work</option>
              <option value="MEDIUM">MEDIUM — Equipment / Staging Risk</option>
              <option value="LOW">LOW — PPE Warning</option>
            </select>
          </div>
          <div>
            <label class="form-label">${isHi ? "दोष/खतरे का विवरण" : "Defect / Hazard Description"}</label>
            <textarea id="roleSafetyDesc" rows="2" class="form-control" placeholder="e.g. Loose scaffolding clamp. Fall risk."></textarea>
          </div>
          <button onclick="submitRoleSafetyAlert()" class="btn-stop-work" style="display:flex;align-items:center;justify-content:center;gap:0.5rem;width:100%;font-family:inherit;cursor:pointer;">
            <i data-lucide="bell-ring" style="width:20px;height:20px;"></i>
            ${isHi ? "सुपरवाइजर को नोटिस भेजें" : "Dispatch Alert to Site Supervisor"}
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i data-lucide="shield" style="width:15px;height:15px;"></i> ${isHi ? "सक्रिय साइट खतरे" : "Active Site Hazards"}</div>
          <span class="badge ${openAlerts.length > 0 ? 'badge--red' : 'badge--green'}">${openAlerts.length} ${isHi ? "सक्रिय" : "Active"}</span>
        </div>
        <div class="card-body">
          ${safetyAlertsCache.length === 0 ? `
            <div class="empty-state"><div class="empty-state__title">${isHi ? "कोई सक्रिय खतरा नहीं।" : "No active hazards."}</div><div class="empty-state__body">${isHi ? "साइट सुरक्षित है।" : "All clear. Site is in a safe condition."}</div></div>
          ` : safetyAlertsCache.map(a => `
            <div class="queue-item ${a.severity === 'CRITICAL_STOP_WORK' ? 'queue-item--urgent' : ''}" style="margin-bottom:0.5rem;">
              <div class="queue-item__header">
                <span class="queue-item__title">${a.alert_id} — ${a.location_tag || 'Site'}</span>
                <span class="badge ${a.severity === 'CRITICAL_STOP_WORK' ? 'badge--red' : 'badge--amber'}">${a.severity.replace(/_/g,' ')}</span>
              </div>
              <div class="queue-item__body">${a.description}</div>
              <div class="queue-item__meta">
                <span>Status: <strong>${a.status.replace(/_/g,' ')}</strong></span>
                <span>${new Date(a.created_at).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'})}</span>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    </div>`;

  // ---- PROJECT MANAGER ----
  } else if (currentRole === "PROJECT_MANAGER") {
    const pendingPRs = purchaseRequestsCache.filter(p => p.status === "PENDING_PM_APPROVAL");
    html += `<div style="display:grid;grid-template-columns:1fr;gap:1rem;">
      <div class="card ${pendingPRs.length > 0 ? 'card--warning' : ''}">
        <div class="card-header">
          <div class="card-title">
            <i data-lucide="shopping-cart" style="width:16px;height:16px;color:#d97706;"></i>
            ${isHi ? "1. सामग्री खरीद अनुमोदन (वित्तीय)" : "1. Material Purchase Request Approvals"}
          </div>
          <span class="badge ${pendingPRs.length > 0 ? 'badge--amber' : 'badge--green'}">${pendingPRs.length} ${isHi ? "लंबित" : "Pending"}</span>
        </div>
        <div class="card-body">
          ${pendingPRs.length === 0 ? `
            <div class="empty-state" style="padding:1.5rem;">
              <i data-lucide="check-circle" class="empty-state__icon" style="color:#059669;width:32px;height:32px;"></i>
              <div class="empty-state__title">${isHi ? "सभी खरीद अनुरोध स्वीकृत हैं।" : "No pending purchase approvals."}</div>
              <div class="empty-state__body">${isHi ? "स्टॉक स्तर पर्याप्त है।" : "Trigger by recording consumption in the materials tab."}</div>
            </div>
          ` : pendingPRs.map(r => `
            <div class="queue-item" style="margin-bottom:0.5rem;">
              <div class="queue-item__header">
                <div class="queue-item__title">${r.material_name}</div>
                <span style="font-size:1.125rem;font-weight:800;color:#c81e1e;">₹${r.estimated_cost?.toLocaleString()}</span>
              </div>
              <div class="queue-item__body">${r.trigger_reason}</div>
              <div class="queue-item__meta">
                <span>${r.requested_quantity} ${r.unit_of_measure}</span>
                <span class="text-muted">${r.request_id}</span>
              </div>
              <div class="queue-item__actions">
                <button onclick="approvePurchaseRequest('${r.request_id}',true)" class="btn btn-success btn-sm">
                  <i data-lucide="check" style="width:14px;height:14px;"></i> ${isHi ? "अनुमोदन दें — PO जारी करें" : "Approve & Issue PO"}
                </button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title"><i data-lucide="activity" style="width:15px;height:15px;color:#1c64f2;"></i> ${isHi ? "2. परियोजना संचालन" : "2. Site Operations Status"}</div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;margin-bottom:1rem;">
            <div style="text-align:center;padding:0.875rem;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
              <div style="font-size:0.75rem;color:#64748b;">${isHi ? "भौतिक प्रगति" : "Physical Progress"}</div>
              <div style="font-size:1.5rem;font-weight:900;color:#0f172a;" id="roleOverallPct">—</div>
            </div>
            <div style="text-align:center;padding:0.875rem;background:#f0fdf4;border:1px solid #6ee7b7;border-radius:8px;">
              <div style="font-size:0.75rem;color:#065f46;">${isHi ? "बजट आवंटन" : "Budget Status"}</div>
              <div style="font-size:1rem;font-weight:800;color:#047857;">₹185 Cr — Adequate</div>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
            <button onclick="switchTab('tab-materials')" class="btn btn-ghost btn-sm"><i data-lucide="package" style="width:14px;height:14px;"></i> ${isHi ? "सामग्री" : "Materials"}</button>
            <button onclick="switchTab('tab-schedule')" class="btn btn-ghost btn-sm"><i data-lucide="calendar" style="width:14px;height:14px;"></i> ${isHi ? "WBS शेड्यूल" : "WBS Schedule"}</button>
            <button onclick="switchTab('tab-safety')" class="btn btn-ghost btn-sm"><i data-lucide="shield-alert" style="width:14px;height:14px;"></i> ${isHi ? "सुरक्षा" : "Safety"}</button>
            <button onclick="switchTab('tab-labour')" class="btn btn-ghost btn-sm"><i data-lucide="hard-hat" style="width:14px;height:14px;"></i> ${isHi ? "श्रम" : "Labour"}</button>
          </div>
        </div>
      </div>
    </div>`;

  // ---- EXECUTIVE CLIENT ----
  } else if (currentRole === "EXECUTIVE_CLIENT") {
    html += `<div style="display:grid;grid-template-columns:1fr;gap:1rem;">
      <div class="card card--success">
        <div class="card-header">
          <div class="card-title">
            <i data-lucide="shield-check" style="width:16px;height:16px;color:#057a55;"></i>
            ${isHi ? "कार्यकारी प्रगति और माइलस्टोन ऑडिट" : "Executive Progress & Milestone Audit"}
          </div>
          <span class="badge badge--green">${isHi ? "टैम्पर-प्रूफ" : "Tamper-Proof Audit"}</span>
        </div>
        <div class="card-body">
          <p style="font-size:0.875rem;color:#065f46;margin-bottom:1rem;">${isHi ? "यह डेटा केवल सत्यापित फील्ड लॉग्स से आता है।" : "All metrics are rolled up exclusively from planner-verified field logs. Zero manual entry."}</p>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.75rem;margin-bottom:1rem;">
            <div style="text-align:center;padding:1rem;background:#f0fdf4;border:1px solid #6ee7b7;border-radius:8px;">
              <div style="font-size:0.75rem;color:#065f46;">${isHi ? "आधार रेखा" : "Baseline Status"}</div>
              <div style="font-weight:800;color:#047857;margin-top:0.25rem;">V1.0 Locked</div>
            </div>
            <div style="text-align:center;padding:1rem;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;">
              <div style="font-size:0.75rem;color:#1e40af;">${isHi ? "ऑडिट प्रतिबद्धताएं" : "Audit Commits"}</div>
              <div style="font-weight:800;color:#1e40af;margin-top:0.25rem;" id="roleCommitsCount">—</div>
            </div>
            <div style="text-align:center;padding:1rem;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;">
              <div style="font-size:0.75rem;color:#92400e;">${isHi ? "वैधानिक देरी" : "Statutory Delays"}</div>
              <div style="font-weight:800;color:#92400e;margin-top:0.25rem;" id="roleDelaysCount">—</div>
            </div>
          </div>
          <button onclick="openTraceability360(activitiesCache[0]?.activity_id || 'ACT-P14-SHUT')" class="btn btn-primary btn-sm">
            <i data-lucide="eye" style="width:14px;height:14px;"></i> ${isHi ? "360° ट्रेसेबिलिटी देखें" : "View Activity 360° Traceability"}
          </button>
        </div>
      </div>
    </div>`;

  // ---- DESIGN ENGINEER ----
  } else if (currentRole === "DESIGN_ENGINEER") {
    html += `<div class="card">
      <div class="card-header">
        <div class="card-title">
          <i data-lucide="ruler" style="width:16px;height:16px;color:#1c64f2;"></i>
          ${isHi ? "संरचनात्मक गतिविधि समीक्षा एवं IFC अनुमोदन" : "Structural Activity Review & IFC Approval Queue"}
        </div>
      </div>
      <div class="card-body">
        <p style="font-size:0.8125rem;color:#475569;margin-bottom:1rem;">${isHi ? "सत्यापित फील्ड निष्पादन को अनुमोदित ड्राइंग और सहिष्णुता के विरुद्ध जांचें।" : "Review verified field execution against approved structural drawings, tolerances, and specifications."}</p>
        <div style="display:grid;grid-template-columns:1fr;gap:0.5rem;">
          ${activitiesCache.slice(0, 5).map(act => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0.75rem 1rem;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
              <div>
                <div style="font-size:0.75rem;font-weight:700;color:#64748b;font-family:monospace;">${act.code}</div>
                <div style="font-size:0.875rem;font-weight:600;color:#0f172a;">${act.title}</div>
                <div style="font-size:0.75rem;color:#94a3b8;">${act.spatial_tag || 'Site-Wide'} · Target: ${act.planned_quantity} ${act.quantity_unit}</div>
              </div>
              <div style="display:flex;align-items:center;gap:0.5rem;">
                <span style="font-size:1.125rem;font-weight:800;color:#0f172a;">${act.actual_progress_percentage || 0}%</span>
                <button onclick="openTraceability360('${act.activity_id}')" class="btn btn-ghost btn-sm">
                  <i data-lucide="eye" style="width:13px;height:13px;"></i> 360°
                </button>
              </div>
            </div>
          `).join("")}
          ${activitiesCache.length === 0 ? `<div class="empty-state"><div class="empty-state__title">No activities loaded.</div></div>` : ""}
        </div>
      </div>
    </div>`;
  }

  html += `</div>`;
  container.innerHTML = html;
  lucide.createIcons();
  calculateLiveWages();
}

// ============================================================
// SUPERVISOR HELPERS
// ============================================================
function applySupervisorQuickText(text) {
  const el = document.getElementById("roleSupervisorText");
  if (el) el.value = text;
}

async function submitSupervisorRoleReport() {
  const el = document.getElementById("roleSupervisorText");
  const rawText = el?.value.trim();
  if (!rawText) { showToast("Please enter a field report note", "error"); return; }

  const mainInput = document.getElementById("fieldReportInput");
  if (mainInput) mainInput.value = rawText;
  switchTab("tab-field");
  await submitFieldReport();
}

async function submitRoleMaterialConsumption() {
  const matId = document.getElementById("roleMatSelect")?.value;
  const qty = parseFloat(document.getElementById("roleMatQty")?.value);
  const ref = document.getElementById("roleMatRef")?.value || "Daily Site Pour";
  if (!qty || qty <= 0) { showToast("Please enter a valid quantity", "error"); return; }

  const s1 = document.getElementById("consumptionMaterialSelect");
  const s2 = document.getElementById("consumptionQtyInput");
  const s3 = document.getElementById("consumptionRefInput");
  if (s1) s1.value = matId;
  if (s2) s2.value = qty;
  if (s3) s3.value = ref;
  await submitMaterialConsumption();
}

async function submitRoleSafetyAlert() {
  const loc = document.getElementById("roleSafetyLoc")?.value || "Pier 15";
  const sev = document.getElementById("roleSafetySev")?.value || "CRITICAL_STOP_WORK";
  const desc = document.getElementById("roleSafetyDesc")?.value;
  if (!desc) { showToast("Please enter hazard description", "error"); return; }

  const s1 = document.getElementById("safetyLocationInput");
  const s2 = document.getElementById("safetySeveritySelect");
  const s3 = document.getElementById("safetyDescInput");
  if (s1) s1.value = loc;
  if (s2) s2.value = sev;
  if (s3) s3.value = desc;
  await submitSafetyAlertForm();
}

async function verifyLogDirectly(logId, approved) {
  try {
    const res = await fetch(`/api/field-logs/${logId}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ log_id: logId, verified_by: currentUserId, approved })
    });
    const data = await res.json();
    showToast(approved ? `Verified! Progress updated to ${data.new_progress_percentage}%` : "Field report rejected.", approved ? "success" : "info");
    refreshAllData();
  } catch { showToast("Error verifying log", "error"); }
}

// ============================================================
// LABOUR COUNTER
// ============================================================
function adjustLabourCount(category, delta) {
  const ids = { unskilled: "unskilledCount", semiSkilled: "semiSkilledCount", skilled: "skilledCount" };
  const input = document.getElementById(ids[category]);
  if (!input) return;
  let val = Math.max(0, (parseInt(input.value) || 0) + delta);
  input.value = val;
  calculateLiveWages();
}

// ============================================================
// TAB NAVIGATION
// ============================================================
function switchTab(tabId) {
  document.querySelectorAll(".tab-content").forEach(el => el.classList.add("hidden"));
  document.querySelectorAll(".tab-btn").forEach(el => {
    el.classList.remove("active-tab");
    el.classList.add("inactive-tab");
  });

  const activeContent = document.getElementById(tabId);
  const activeBtn = document.getElementById(`btn-${tabId}`);
  if (activeContent) activeContent.classList.remove("hidden");
  if (activeBtn) { activeBtn.classList.add("active-tab"); activeBtn.classList.remove("inactive-tab"); }

  setTimeout(() => lucide.createIcons(), 50);
}

// ============================================================
// 1. PROGRESS SUMMARY
// ============================================================
async function loadProgressSummary() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/progress-summary`);
    const data = await res.json();
    const pct = (data.overall_progress_percent || 0).toFixed(1);

    const txtEl = document.getElementById("overallProgressText");
    const barEl = document.getElementById("overallProgressBar");
    if (txtEl) txtEl.textContent = `${pct}%`;
    if (barEl) barEl.style.width = `${Math.min(data.overall_progress_percent || 0, 100)}%`;

    const rolePct = document.getElementById("roleOverallPct");
    if (rolePct) rolePct.textContent = `${pct}%`;

    const sectionsEl = document.getElementById("sectionProgressRollups");
    if (sectionsEl && data.section_breakdown?.length > 0) {
      sectionsEl.innerHTML = data.section_breakdown.map(s => `
        <div class="section-pill">
          <span>${s.section_title}</span>
          <span class="section-pill__pct">${s.progress_percent}%</span>
          <div class="section-pill__bar"><div class="section-pill__bar-fill" style="width:${s.progress_percent}%;"></div></div>
        </div>
      `).join("");
    }
  } catch (err) { console.error("Progress summary error:", err); }
}

// ============================================================
// 2. WBS TREE
// ============================================================
async function loadWbsTree() {
  try {
    const [treeRes, actRes] = await Promise.all([
      fetch(`/api/projects/${currentProjectId}/wbs`),
      fetch(`/api/projects/${currentProjectId}/activities`)
    ]);
    const tree = await treeRes.json();
    activitiesCache = await actRes.json();
    populateActivitySelects();

    const container = document.getElementById("wbsTreeContainer");
    if (!container) return;
    if (!tree?.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-state__title">No WBS nodes defined.</div></div>`;
      return;
    }
    container.innerHTML = tree.map(root => renderWbsNode(root, 0)).join("");
    lucide.createIcons();
  } catch (err) { console.error("WBS error:", err); }
}

function renderWbsNode(node, depth = 0) {
  const progress = node.aggregated_progress_percent || 0;
  const indent = depth * 16;

  const activitiesHtml = node.activities?.length ? `
    <div style="display:flex;flex-direction:column;gap:0.375rem;padding:0.5rem 0 0.25rem;border-top:1px solid #e2e8f0;margin-top:0.375rem;">
      ${node.activities.map(act => {
        const isComplete = act.status === "COMPLETED";
        const isDelayed = act.status === "DELAYED";
        const inProgress = act.actual_progress_percentage > 0 && !isComplete;
        let badgeClass = "badge--grey";
        let badgeLabel = "Not Started";
        if (isComplete)   { badgeClass = "badge--green"; badgeLabel = "Completed"; }
        else if (isDelayed) { badgeClass = "badge--red"; badgeLabel = "Delayed"; }
        else if (inProgress) { badgeClass = "badge--blue"; badgeLabel = "In Progress"; }

        const isCritical = act.is_critical_path;
        const qtyText = act.measurement_method === "QUANTITY" ? ` — ${act.actual_quantity_completed || 0}/${act.planned_quantity} ${act.quantity_unit}` : "";

        return `
          <div class="activity-row ${isCritical ? 'activity-row--critical' : ''}">
            <div style="flex-shrink:0;">
              <i data-lucide="${isCritical ? 'flame' : 'check-square'}" style="width:15px;height:15px;color:${isCritical ? '#d97706' : '#94a3b8'};"></i>
            </div>
            <div class="activity-row__info">
              <div class="activity-row__code">${act.code}</div>
              <div class="activity-row__title" onclick="openTraceability360('${act.activity_id}')" title="Click for 360° traceability">${act.title}${qtyText}</div>
              <div class="activity-row__dates">${act.planned_start} → ${act.planned_finish}${act.spatial_tag ? ` · @ ${act.spatial_tag}` : ''}</div>
            </div>
            <div style="display:flex;align-items:center;gap:0.5rem;flex-shrink:0;">
              <div class="activity-row__pct" style="${isComplete ? 'color:#057a55;' : ''}">${act.actual_progress_percentage}%</div>
              <span class="badge ${badgeClass}">${badgeLabel}</span>
              <button onclick="openTraceability360('${act.activity_id}')" class="icon-btn" title="360° Traceability">
                <i data-lucide="eye" style="width:13px;height:13px;"></i>
              </button>
              <button onclick="inspectActivityBlame('${act.activity_id}')" class="icon-btn" title="Git Blame History">
                <i data-lucide="git-commit" style="width:13px;height:13px;"></i>
              </button>
            </div>
          </div>`;
      }).join("")}
    </div>` : "";

  const childrenHtml = node.children?.length
    ? node.children.map(c => renderWbsNode(c, depth + 1)).join("") : "";

  const levelIcons = ["folder", "layers", "corner-down-right", "minus"];
  const icon = levelIcons[Math.min(depth, levelIcons.length - 1)];

  return `
    <div class="wbs-node" style="margin-left:${indent}px;">
      <div class="wbs-node__header">
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="${icon}" style="width:15px;height:15px;color:#1c64f2;flex-shrink:0;"></i>
          <span class="wbs-node__title">${node.wbs_code} — ${node.title}</span>
          ${node.spatial_tag ? `<span class="wbs-node__tag">${node.spatial_tag}</span>` : ""}
        </div>
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <div style="width:80px;height:6px;background:#e2e8f0;border-radius:3px;overflow:hidden;">
            <div style="height:100%;background:#059669;width:${progress}%;border-radius:3px;"></div>
          </div>
          <span style="font-size:0.75rem;font-weight:800;color:#057a55;">${progress}%</span>
        </div>
      </div>
      ${activitiesHtml || childrenHtml ? `<div class="wbs-node__body">${activitiesHtml}${childrenHtml}</div>` : ""}
    </div>`;
}

function populateActivitySelects() {
  const sel = document.getElementById("commitActivitySelect");
  if (sel) {
    sel.innerHTML = activitiesCache.map(a =>
      `<option value="${a.activity_id}">${a.code} — ${a.title}${a.spatial_tag ? ` (${a.spatial_tag})` : ''}</option>`
    ).join("");
  }
}

// ============================================================
// 3. GIT SCHEDULE COMMITS
// ============================================================
async function loadGitCommits() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/schedule/commits`);
    const commits = await res.json();

    const countEl = document.getElementById("roleCommitsCount");
    if (countEl) countEl.textContent = `${commits.length} Commits`;

    const list = document.getElementById("gitCommitsList");
    if (!list) return;

    if (!commits?.length) {
      list.innerHTML = `<div class="empty-state"><div class="empty-state__title">No revisions committed yet.</div></div>`;
      return;
    }

    list.innerHTML = commits.map(c => `
      <div class="commit-item">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
          <span class="commit-item__hash">${c.commit_id}</span>
          <span class="text-muted">${new Date(c.committed_at).toLocaleString("en-IN",{dateStyle:"short",timeStyle:"short"})}</span>
        </div>
        <div class="commit-item__msg">${c.commit_message}</div>
        <div class="commit-item__meta">
          <span>By: <strong style="color:#334155;">${c.author_name}</strong></span>
          ${c.diff_count > 0 ? `<button onclick="viewCommitDiff('${c.commit_id}')" class="btn btn-ghost btn-sm" style="height:auto;min-height:unset;padding:0.125rem 0.5rem;font-size:11px;">
            <i data-lucide="git-pull-request" style="width:12px;height:12px;"></i> View Diff (${c.diff_count} changes)
          </button>` : ""}
        </div>
      </div>
    `).join("");
    lucide.createIcons();
  } catch (err) { console.error("Git commits error:", err); }
}

async function viewCommitDiff(commitId) {
  try {
    const res = await fetch(`/api/schedule/commits/${commitId}/diff`);
    const data = await res.json();
    let msg = `Schedule Revision: ${commitId}\nAuthor: ${data.commit?.author_name}\nReason: ${data.commit?.reason}\n\n`;
    data.diffs?.forEach(d => {
      msg += `Activity: ${d.activity_title}\n  Field: ${d.field_name}\n  Baseline: ${d.old_value}\n  Revised:  ${d.new_value}\n\n`;
    });
    alert(msg);
  } catch { showToast("Error loading diff", "error"); }
}

async function inspectActivityBlame(activityId) {
  try {
    const res = await fetch(`/api/schedule/activities/${activityId}/blame`);
    const data = await res.json();
    if (!data.blame_history?.length) {
      alert(`${data.activity?.code}: ${data.activity?.title}\n\nBaseline unchanged — no revisions.`);
      return;
    }
    let msg = `Git Blame Audit: ${data.activity?.code} — ${data.activity?.title}\n\n`;
    data.blame_history.forEach((b, i) => {
      msg += `#${i+1} [${b.commit_id}] by ${b.author_name} (${new Date(b.committed_at).toLocaleDateString()})\n  Change: ${b.field_name}: ${b.old_value} → ${b.new_value}\n  Reason: ${b.reason}\n  VO Ref: ${b.variation_order_ref || "None"}\n\n`;
    });
    alert(msg);
  } catch { showToast("Error loading blame", "error"); }
}

// ============================================================
// 4. FIELD INGESTION & AI
// ============================================================
function loadSamplePreset(id) {
  const presets = {
    1: "Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua.",
    2: "Pile P1 tremie concrete pouring 40 m3 complete ho gaya, mixer pump mast chal raha tha.",
    3: "Pier 15 shuttering formwork started at 9 am, 5 helpers and 3 carpenters on site."
  };
  const input = document.getElementById("fieldReportInput");
  if (input) input.value = presets[id] || "";
}

async function submitFieldReport() {
  const input = document.getElementById("fieldReportInput");
  const rawText = input?.value.trim();
  if (!rawText) { showToast("Please enter a field report", "error"); return; }

  try {
    const res = await fetch(`/api/projects/${currentProjectId}/field-logs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: currentProjectId, raw_input_text: rawText, logged_by: currentUserId })
    });
    const data = await res.json();
    lastExtractionResult = data;

    const extBox = document.getElementById("aiExtractionBox");
    if (extBox) extBox.textContent = JSON.stringify(data.extracted_entities, null, 2);

    const top = data.matched_activity;
    const scorePct = Math.round((data.confidence_score || 0) * 100);
    const badge = document.getElementById("confidenceBadge");
    const card = document.getElementById("candidateMatchCard");
    const controls = document.getElementById("plannerActionControls");

    if (top && card && badge) {
      let bc = "badge--red";
      if (scorePct >= 85) bc = "badge--green";
      else if (scorePct >= 50) bc = "badge--amber";

      badge.className = `badge ${bc}`;
      badge.textContent = `${scorePct}% Confidence Match`;

      card.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:0.5rem;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
            <strong style="font-size:0.9375rem;color:#0f172a;">${top.code}: ${top.title}</strong>
            <span class="wbs-node__tag">${top.spatial_tag || "Site"}</span>
          </div>
          <div style="font-size:0.8125rem;color:#475569;">
            <div>WBS Section: <strong style="color:#0f172a;">${top.wbs_title}</strong></div>
            <div>Method: <strong>${top.measurement_method}</strong> · Planned: <strong>${top.planned_quantity} ${top.quantity_unit}</strong></div>
            <div>Current Verified Progress: <strong style="color:#057a55;font-size:1rem;">${top.current_progress}%</strong></div>
          </div>
          <div style="padding:0.75rem;background:#eff6ff;border-radius:6px;font-size:0.8125rem;">
            <strong style="color:#1e40af;">Semantic Matching Reasons:</strong>
            <ul style="margin:0.375rem 0 0 1rem;color:#1e3a8a;">
              ${top.matching_reasons.map(r => `<li>${r}</li>`).join("")}
            </ul>
          </div>
        </div>`;
      if (controls) controls.classList.remove("hidden");
    } else if (card && badge) {
      badge.className = "badge badge--red";
      badge.textContent = "No Match";
      card.innerHTML = `<div class="empty-state"><div class="empty-state__title">No confident match found.</div><div class="empty-state__body">Could not link this report to any WBS activity. A planner can manually assign it.</div></div>`;
      if (controls) controls.classList.add("hidden");
    }

    await loadFieldLogs();
    renderRoleDashboard();
    showToast("AI extraction complete!", "success");
  } catch (err) {
    console.error(err);
    showToast("Failed to process field report", "error");
  }
}

async function confirmPlannerMatch(approved) {
  if (!lastExtractionResult?.log_id) return;
  try {
    const res = await fetch(`/api/field-logs/${lastExtractionResult.log_id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ log_id: lastExtractionResult.log_id, verified_by: currentUserId, approved })
    });
    const data = await res.json();
    showToast(approved ? `Verified! Activity updated to ${data.new_progress_percentage}%` : "Field report rejected.", approved ? "success" : "info");
    const controls = document.getElementById("plannerActionControls");
    if (controls) controls.classList.add("hidden");
    refreshAllData();
  } catch { showToast("Error verifying field log", "error"); }
}

async function loadFieldLogs() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/field-logs`);
    fieldLogsCache = await res.json();

    const container = document.getElementById("fieldLogsTableContainer");
    if (!container) return;

    if (!fieldLogsCache?.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-state__title">No field logs submitted yet.</div><div class="empty-state__body">Use the form above to submit a Hinglish site report and test the AI pipeline.</div></div>`;
      return;
    }

    container.innerHTML = fieldLogsCache.map(l => {
      const statusMap = {
        APPROVED: "badge--green", REJECTED: "badge--red", PENDING: "badge--amber"
      };
      const labelMap = {
        APPROVED: "Verified & Applied", REJECTED: "Rejected", PENDING: "Pending Planner Review"
      };
      const sc = statusMap[l.verification_status] || "badge--grey";
      const sl = labelMap[l.verification_status] || l.verification_status;
      return `
        <div class="field-log-item">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
            <strong style="color:#0f172a;">${l.activity_title || "Unlinked Report"}</strong>
            <span class="badge ${sc}">${sl}</span>
          </div>
          <div class="field-log-item__text">"${l.raw_input_text}"</div>
          <div class="queue-item__meta">
            <span>By: <strong>${l.logged_by_name || l.logged_by}</strong></span>
            <span>${new Date(l.created_at).toLocaleString("en-IN",{dateStyle:"short",timeStyle:"short"})}</span>
            ${l.confidence_score ? `<span>AI Confidence: <strong>${Math.round(l.confidence_score*100)}%</strong></span>` : ""}
          </div>
        </div>`;
    }).join("");
  } catch (err) { console.error("Field logs error:", err); }
}

// ============================================================
// 5. MATERIALS
// ============================================================
async function loadMaterials() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/materials`);
    materialsCache = await res.json();

    for (const selId of ["consumptionMaterialSelect","restockMaterialSelect","roleMatSelect"]) {
      const el = document.getElementById(selId);
      if (el) el.innerHTML = materialsCache.map(m => `<option value="${m.material_id}">${m.name} (${m.unit_of_measure})</option>`).join("");
    }

    const tbody = document.getElementById("materialsTableBody");
    if (!tbody) return;

    tbody.innerHTML = materialsCache.map(m => {
      const isLow = m.is_below_threshold;
      const pct = Math.min((m.current_stock / m.planned_quantity) * 100, 100).toFixed(0);
      return `
        <tr>
          <td class="td-primary">
            <div>${m.name}</div>
            <div style="font-size:10px;color:#94a3b8;font-family:monospace;">${m.code}</div>
          </td>
          <td>${m.planned_quantity} ${m.unit_of_measure}</td>
          <td class="${isLow ? 'td-critical' : 'td-amount'}" style="white-space:nowrap;">
            ${m.current_stock} ${m.unit_of_measure}
            <div style="width:60px;height:4px;background:#e2e8f0;border-radius:2px;margin-top:4px;overflow:hidden;">
              <div style="height:100%;background:${isLow ? '#e02424' : '#059669'};width:${pct}%;border-radius:2px;"></div>
            </div>
          </td>
          <td>${m.minimum_threshold} ${m.unit_of_measure}</td>
          <td>${m.reorder_quantity} ${m.unit_of_measure}</td>
          <td>₹${m.unit_rate.toLocaleString()}</td>
          <td>
            ${isLow
              ? `<span class="badge badge--red"><i data-lucide="alert-triangle" style="width:11px;height:11px;"></i> Below Threshold</span>`
              : `<span class="badge badge--green"><i data-lucide="check" style="width:11px;height:11px;"></i> Adequate</span>`}
          </td>
        </tr>`;
    }).join("");
    lucide.createIcons();
  } catch (err) { console.error("Materials error:", err); }
}

async function submitMaterialConsumption() {
  const matId = document.getElementById("consumptionMaterialSelect")?.value;
  const qty = parseFloat(document.getElementById("consumptionQtyInput")?.value);
  const ref = document.getElementById("consumptionRefInput")?.value || "Daily Field Consumption";
  if (!qty || qty <= 0) { showToast("Please enter a valid quantity", "error"); return; }

  try {
    const res = await fetch(`/api/projects/${currentProjectId}/materials/transaction`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ material_id: matId, project_id: currentProjectId, transaction_type: "CONSUMPTION",
        quantity: qty, recorded_by: currentUserId, transaction_date: new Date().toISOString().split("T")[0], reason_or_reference: ref })
    });
    const data = await res.json();
    if (data.purchase_request_triggered) {
      showToast(`Consumption recorded! Stock: ${data.new_stock}. Auto Purchase Request raised!`, "warning");
    } else {
      showToast(`Consumption recorded. New stock: ${data.new_stock}`, "success");
    }
    const qtyEl = document.getElementById("consumptionQtyInput");
    if (qtyEl) qtyEl.value = "";
    refreshAllData();
  } catch { showToast("Error recording consumption", "error"); }
}

async function submitMaterialRestock() {
  const matId = document.getElementById("restockMaterialSelect")?.value;
  const qty = parseFloat(document.getElementById("restockQtyInput")?.value);
  const challan = document.getElementById("restockChallanInput")?.value || "CH-SITE-001";
  if (!qty || qty <= 0) { showToast("Please enter a valid quantity", "error"); return; }

  try {
    const res = await fetch(`/api/projects/${currentProjectId}/materials/restock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ material_id: matId, quantity: qty, challan_no: challan, supplier_name: "UltraTech Cement Depot", supervisor_id: currentUserId })
    });
    const data = await res.json();
    showToast(`Restock confirmed! New stock: ${data.new_stock}`, "success");
    const el = document.getElementById("restockQtyInput");
    if (el) el.value = "";
    refreshAllData();
  } catch { showToast("Error recording restock", "error"); }
}

async function loadPurchaseRequests() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/purchase-requests`);
    purchaseRequestsCache = await res.json();

    const tbody = document.getElementById("purchaseRequestsTableBody");
    if (!tbody) return;

    if (!purchaseRequestsCache?.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#94a3b8;">No active purchase requests. Trigger by recording material consumption below threshold.</td></tr>`;
      return;
    }

    tbody.innerHTML = purchaseRequestsCache.map(r => {
      const isPending = r.status === "PENDING_PM_APPROVAL";
      const isApproved = r.status === "APPROVED_BY_PM";
      const isDelivered = r.status === "DELIVERED";

      let badge = `<span class="badge badge--amber">Pending PM Approval</span>`;
      if (isApproved) badge = `<span class="badge badge--blue">PO Dispatched</span>`;
      if (isDelivered) badge = `<span class="badge badge--green">Delivered</span>`;

      return `
        <tr>
          <td class="td-mono">${r.request_id}</td>
          <td class="td-primary">${r.material_name}</td>
          <td>${r.requested_quantity} ${r.unit_of_measure}</td>
          <td class="td-amount">₹${r.estimated_cost?.toLocaleString()}</td>
          <td style="max-width:200px;font-size:0.8125rem;color:#475569;" title="${r.trigger_reason}">${r.trigger_reason}</td>
          <td>${badge}</td>
          <td>${isPending ? `<button onclick="approvePurchaseRequest('${r.request_id}',true)" class="btn btn-success btn-sm">Approve &amp; Issue PO</button>` : `<span style="color:#94a3b8;">—</span>`}</td>
        </tr>`;
    }).join("");
  } catch (err) { console.error("Purchase requests error:", err); }
}

async function approvePurchaseRequest(requestId, approved) {
  try {
    await fetch(`/api/purchase-requests/${requestId}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request_id: requestId, approved_by: currentUserId, approved, pm_notes: "Approved under civil operations envelope" })
    });
    showToast("Purchase Request approved! Supplier notified.", "success");
    refreshAllData();
  } catch { showToast("Error approving purchase request", "error"); }
}

// ============================================================
// 6. LABOUR & GANG MUSTER
// ============================================================
function calculateLiveWages() {
  const u = parseInt(document.getElementById("unskilledCount")?.value) || 0;
  const ss = parseInt(document.getElementById("semiSkilledCount")?.value) || 0;
  const s = parseInt(document.getElementById("skilledCount")?.value) || 0;
  const total = u + ss + s;
  const wage = (u * 650) + (ss * 850) + (s * 1200);
  const wageStr = `₹${wage.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
  const headStr = `${total} Workers`;

  for (const id of ["liveHeadcount","roleTotalWorkers"]) {
    const el = document.getElementById(id);
    if (el) el.textContent = headStr;
  }
  for (const id of ["liveWageCalc","roleTotalWage"]) {
    const el = document.getElementById(id);
    if (el) el.textContent = wageStr;
  }
  for (const [id, val] of [["roleUnskilledDisplay", u], ["roleSemiSkilledDisplay", ss], ["roleSkilledDisplay", s]]) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
}

async function submitGangMusterForm() {
  const gangName = document.getElementById("musterGangName")?.value || "Raj Structural Formwork Gang #1";
  const u = parseInt(document.getElementById("unskilledCount")?.value) || 0;
  const ss = parseInt(document.getElementById("semiSkilledCount")?.value) || 0;
  const s = parseInt(document.getElementById("skilledCount")?.value) || 0;

  try {
    const res = await fetch(`/api/projects/${currentProjectId}/labour/muster`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: currentProjectId, gang_leader_id: currentUserId, gang_name: gangName,
        muster_date: new Date().toISOString().split("T")[0], unskilled_count: u, semi_skilled_count: ss, skilled_count: s })
    });
    const data = await res.json();
    showToast(`Muster submitted! ${data.total_workers} workers. Daily wage: ₹${data.calculated_total_wage}`, "success");
    refreshAllData();
  } catch { showToast("Error submitting muster", "error"); }
}

async function loadGangMusters() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/labour/musters`);
    mustersCache = await res.json();

    const tbody = document.getElementById("mustersTableBody");
    if (!tbody) return;

    if (!mustersCache?.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#94a3b8;">No muster records submitted yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = mustersCache.map(m => {
      const approved = m.status === "APPROVED_FOR_PAYMENT";
      return `
        <tr>
          <td class="td-mono">${m.muster_id}</td>
          <td class="td-primary">${m.gang_name}</td>
          <td>${m.muster_date}</td>
          <td>${m.unskilled_count}U / ${m.semi_skilled_count}SS / ${m.skilled_count}S</td>
          <td class="td-amount">₹${m.total_wage_amount?.toLocaleString()}</td>
          <td>${approved ? `<span class="badge badge--green">Payment Approved</span>` : `<span class="badge badge--amber">Pending Sign-Off</span>`}</td>
          <td>${!approved ? `<button onclick="verifyGangMuster('${m.muster_id}',true)" class="btn btn-success btn-sm">Sign-Off Payment</button>` : `<span style="color:#94a3b8;">Done</span>`}</td>
        </tr>`;
    }).join("");
  } catch (err) { console.error("Musters error:", err); }
}

async function verifyGangMuster(musterId, approved) {
  try {
    const res = await fetch(`/api/labour/muster/${musterId}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ muster_id: musterId, verified_by: currentUserId, approved })
    });
    const data = await res.json();
    showToast(`Muster verified: ₹${data.total_wage_amount} approved for payment.`, "success");
    refreshAllData();
  } catch { showToast("Error verifying muster", "error"); }
}

// ============================================================
// 7. SAFETY & HINDRANCE
// ============================================================
async function submitSafetyAlertForm() {
  const loc = document.getElementById("safetyLocationInput")?.value || "Pier 15";
  const sev = document.getElementById("safetySeveritySelect")?.value || "CRITICAL_STOP_WORK";
  const desc = document.getElementById("safetyDescInput")?.value;
  if (!desc) { showToast("Please enter a hazard description", "error"); return; }

  try {
    const res = await fetch(`/api/projects/${currentProjectId}/safety/alerts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: currentProjectId, safety_officer_id: currentUserId, description: desc, severity: sev, location_tag: loc })
    });
    const data = await res.json();
    showToast(`Stop-Work Notice ${data.alert_id} dispatched to Site Supervisor!`, "warning");
    const dEl = document.getElementById("safetyDescInput");
    if (dEl) dEl.value = "";
    refreshAllData();
  } catch { showToast("Error dispatching safety alert", "error"); }
}

async function loadSafetyAlerts() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/safety/alerts`);
    safetyAlertsCache = await res.json();

    const list = document.getElementById("safetyAlertsList");
    if (!list) return;

    if (!safetyAlertsCache?.length) {
      list.innerHTML = `<div class="empty-state"><i data-lucide="shield-check" class="empty-state__icon" style="color:#059669;width:40px;height:40px;"></i><div class="empty-state__title">No safety alerts recorded.</div><div class="empty-state__body">All clear. Site is in a safe condition.</div></div>`;
      lucide.createIcons();
      return;
    }

    list.innerHTML = safetyAlertsCache.map(a => {
      const isPending = a.status === "SENT_TO_SUPERVISOR";
      const isEscalated = a.status === "ESCALATED_TO_PLANNER";
      const bc = a.severity === "CRITICAL_STOP_WORK" ? "badge--red" : (a.severity === "MEDIUM" ? "badge--amber" : "badge--grey");
      const statusLabel = { SENT_TO_SUPERVISOR: "Awaiting Supervisor Response", ESCALATED_TO_PLANNER: "Escalated to Planner", RESOLVED_LOCALLY: "Resolved Locally" }[a.status] || a.status;

      return `
        <div class="queue-item ${a.severity === 'CRITICAL_STOP_WORK' && isPending ? 'queue-item--urgent' : ''}">
          <div class="queue-item__header">
            <div class="queue-item__title">${a.alert_id} — @ ${a.location_tag || "Site"}</div>
            <span class="badge ${bc}">${a.severity.replace(/_/g," ")}</span>
          </div>
          <div class="queue-item__body">${a.description}</div>
          <div class="queue-item__meta">
            <span>Status: <strong>${statusLabel}</strong></span>
            <span>${new Date(a.created_at).toLocaleString("en-IN",{dateStyle:"short",timeStyle:"short"})}</span>
          </div>
          ${isPending ? `
          <div class="queue-item__actions">
            <button onclick="respondSafetyAlert('${a.alert_id}','RESOLVE_LOCALLY')" class="btn btn-ghost btn-sm">Resolve on Site</button>
            <button onclick="respondSafetyAlert('${a.alert_id}','ESCALATE_TO_PLANNER')" class="btn btn-danger btn-sm">Escalate to Planner</button>
          </div>` : ""}
        </div>`;
    }).join("");
    lucide.createIcons();
  } catch (err) { console.error("Safety alerts error:", err); }
}

async function respondSafetyAlert(alertId, action) {
  try {
    const res = await fetch(`/api/safety/alerts/${alertId}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alert_id: alertId, supervisor_id: currentUserId, action,
        supervisor_notes: action === "ESCALATE_TO_PLANNER" ? "Work halted. Scaffolding team needs 48 hours." : "Resolved on site. Equipment repaired." })
    });
    const data = await res.json();
    if (data.escalated) {
      showToast("Alert escalated. Hindrance Register updated automatically.", "warning");
      await fetch(`/api/projects/${currentProjectId}/hindrances`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project_id: currentProjectId, activity_id: activitiesCache[0]?.activity_id || "ACT-P15-SHUT",
          source_safety_alert_id: alertId, start_datetime: new Date().toISOString(),
          reason: "Safety Stop Work Notice", description: "Work stopped due to safety defect.",
          reported_by: currentUserId, affected_location: "Pier 15", estimated_delay_days: 2.0 })
      });
    } else {
      showToast("Alert resolved locally.", "success");
    }
    refreshAllData();
  } catch { showToast("Error updating alert", "error"); }
}

async function loadHindrances() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/hindrances`);
    const hindrances = await res.json();

    const countEl = document.getElementById("roleDelaysCount");
    if (countEl) countEl.textContent = `${hindrances.length} Recorded`;

    const tbody = document.getElementById("hindranceTableBody");
    if (!tbody) return;

    if (!hindrances?.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#94a3b8;">No statutory hindrance delays recorded. Trigger by escalating a safety alert.</td></tr>`;
      return;
    }

    tbody.innerHTML = hindrances.map(h => `
      <tr>
        <td class="td-mono">${h.hindrance_id}</td>
        <td class="td-primary">${h.activity_title || "General Works"}</td>
        <td>${h.reason}</td>
        <td style="font-size:0.8125rem;color:#64748b;">${h.start_datetime?.replace("T"," ").slice(0,16)}</td>
        <td style="font-weight:700;color:#d97706;">${h.estimated_delay_days} days</td>
        <td style="font-size:0.8125rem;color:#475569;">${h.schedule_impact_summary || "—"}</td>
        <td style="font-size:0.8125rem;color:#475569;">${h.responsibility_classification}</td>
        <td><span class="badge badge--red">${h.status}</span></td>
      </tr>`).join("");
  } catch (err) { console.error("Hindrances error:", err); }
}

// ============================================================
// 8. AUTHORITY & MEMBERSHIPS
// ============================================================
async function loadMemberships() {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/members`);
    const members = await res.json();

    const tbody = document.getElementById("membershipsTableBody");
    if (!tbody || !members?.length) return;

    tbody.innerHTML = members.map(m => {
      const def = ROLE_DEFINITIONS[m.role] || {};
      const perms = def.capabilities || [];
      const tier = def.tier || "—";
      return `
        <tr>
          <td class="td-primary">
            <div>${m.user_name}</div>
            <div style="font-size:10px;font-family:monospace;color:#94a3b8;">${m.user_id}</div>
          </td>
          <td style="font-size:0.8125rem;color:#475569;">${m.designation || "Staff"}</td>
          <td><span class="badge badge--blue" style="font-size:10px;">${m.role}</span><div style="font-size:10px;color:#94a3b8;margin-top:2px;">${tier}</div></td>
          <td style="font-size:0.8125rem;color:#475569;">${m.department || "All"}</td>
          <td style="font-size:0.75rem;color:#64748b;">${m.work_package_scope || "General"}</td>
          <td>
            <div style="display:flex;flex-wrap:wrap;gap:0.25rem;max-width:280px;">
              ${perms.slice(0, 4).map(p => `<span class="capability-badge">${p}</span>`).join("")}
              ${perms.length > 4 ? `<span class="text-muted">+${perms.length - 4} more</span>` : ""}
            </div>
          </td>
        </tr>`;
    }).join("");
  } catch (err) { console.error("Memberships error:", err); }
}

// ============================================================
// 9. DEMO WORKFLOWS
// ============================================================
async function runDemoWorkflow(wfNum) {
  try {
    showToast(`Starting Demo Tour ${wfNum}...`, "info");
    const res = await fetch(`/api/demo/run-workflow-${wfNum}?project_id=${currentProjectId}`, { method: "POST" });
    const data = await res.json();
    if (data.completed_successfully) {
      let summary = `✅ ${data.workflow}\n\n`;
      data.steps?.forEach(s => { summary += `Step ${s.step}: [${s.actor}] ${s.action}\n`; });
      alert(summary);
      if (wfNum === 1) switchTab("tab-materials");
      else if (wfNum === 2) switchTab("tab-safety");
      else if (wfNum === 3) switchTab("tab-labour");
      refreshAllData();
      showToast(`Tour ${wfNum} complete!`, "success");
    }
  } catch { showToast(`Error running tour ${wfNum}`, "error"); }
}

async function resetDemoData() {
  if (!confirm("Reset database and re-seed the NH-48 Bridge sample project?")) return;
  try {
    await fetch("/api/demo/reset", { method: "POST" });
    showToast("Database reset and re-seeded successfully!", "success");
    refreshAllData();
  } catch { showToast("Error resetting database", "error"); }
}

// ============================================================
// 10. MODALS: SCHEDULE COMMIT
// ============================================================
function openScheduleCommitModal() {
  document.getElementById("scheduleCommitModal")?.classList.remove("hidden");
}
function closeScheduleCommitModal() {
  document.getElementById("scheduleCommitModal")?.classList.add("hidden");
}

async function submitScheduleCommit() {
  const actId = document.getElementById("commitActivitySelect")?.value;
  const field = document.getElementById("commitFieldSelect")?.value;
  const newVal = document.getElementById("commitNewValueInput")?.value;
  const msg = document.getElementById("commitMessageInput")?.value;
  const reason = document.getElementById("commitReasonInput")?.value;

  if (!newVal || !msg) { showToast("Please fill in new value and commit message", "error"); return; }

  try {
    const baselinesRes = await fetch(`/api/projects/${currentProjectId}/baselines`);
    const baselines = await baselinesRes.json();
    const baseId = baselines[0]?.baseline_id || "base-v1";

    const res = await fetch(`/api/projects/${currentProjectId}/schedule/commit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: currentProjectId, baseline_id: baseId, author_id: currentUserId,
        author_name: `${ROLE_DEFINITIONS[currentRole]?.name} (${currentRole})`, commit_message: msg,
        reason: reason || "Schedule adjustment", variation_order_ref: "VO-REVISION",
        changes: [{ activity_id: actId, field, new_value: newVal }] })
    });
    const data = await res.json();
    showToast(`Committed ${data.commit_id} — ${data.diff_count} change(s)`, "success");
    closeScheduleCommitModal();
    refreshAllData();
  } catch { showToast("Error committing schedule revision", "error"); }
}

// ============================================================
// 11. MODALS: IMPORT SCHEDULE
// ============================================================
function openImportModal() {
  document.getElementById("importScheduleModal")?.classList.remove("hidden");
}
function closeImportModal() {
  document.getElementById("importScheduleModal")?.classList.add("hidden");
}

async function uploadScheduleFile() {
  const fileInput = document.getElementById("scheduleFileInput");
  const format = document.getElementById("importFormatSelect")?.value;
  if (!fileInput?.files?.length) { showToast("Please select a file", "error"); return; }
  const fd = new FormData();
  fd.append("file", fileInput.files[0]);
  try {
    const endpoint = format === "xer"
      ? `/api/projects/${currentProjectId}/schedule/import/xer`
      : `/api/projects/${currentProjectId}/schedule/import/csv`;
    const res = await fetch(endpoint, { method: "POST", body: fd });
    const data = await res.json();
    showToast(`Imported! Activities created: ${data.imported_activities || data.imported_tasks}`, "success");
    closeImportModal();
    refreshAllData();
  } catch { showToast("Error importing schedule file", "error"); }
}

// ============================================================
// 12. ACTIVITY 360° TRACEABILITY MODAL
// ============================================================
async function openTraceability360(activityId) {
  if (!activityId) { showToast("No activity ID provided", "error"); return; }
  try {
    const res = await fetch(`/api/activities/${activityId}/traceability-360`);
    if (!res.ok) throw new Error("Not found");
    const data = await res.json();
    const modal = document.getElementById("activityTraceabilityModal");
    if (!modal) return;

    document.getElementById("traceActivityTitle").textContent = `${data.activity.code}: ${data.activity.title}`;
    document.getElementById("traceWbsLocation").textContent = `WBS: ${data.activity.wbs_title} (${data.activity.wbs_code}) · ${data.activity.spatial_tag || "Site-Wide"} · ${data.activity.project_name}`;

    const p = data.planned_summary;
    const a = data.actual_summary;

    document.getElementById("tracePlannedBox").innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.375rem;">
        <span style="color:#1e3a8a;">Schedule:</span><strong>${p.planned_start} → ${p.planned_finish} (${p.planned_duration_days}d)</strong>
        <span style="color:#1e3a8a;">Measurement:</span><strong>${p.measurement_method}</strong>
        <span style="color:#1e3a8a;">Target Quantity:</span><strong>${p.planned_quantity} ${p.quantity_unit}</strong>
        <span style="color:#1e3a8a;">Critical Path:</span><strong style="color:${p.is_critical_path ? '#d97706' : '#64748b'};">${p.is_critical_path ? "YES — Master Milestone" : "No"}</strong>
      </div>`;

    document.getElementById("traceActualBox").innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.375rem;">
        <span style="color:#065f46;">Physical Progress:</span><strong style="font-size:1.25rem;color:#047857;">${a.actual_progress_percentage}%</strong>
        <span style="color:#065f46;">Qty Completed:</span><strong>${a.actual_quantity_completed} ${p.quantity_unit}</strong>
        <span style="color:#065f46;">Actual Start:</span><strong>${a.actual_start || "Pending"}</strong>
        <span style="color:#065f46;">Status:</span><strong>${a.status}</strong>
      </div>`;

    const fieldBox = document.getElementById("traceFieldLogs");
    if (fieldBox) {
      const logs = data.field_execution_logs;
      fieldBox.innerHTML = `<div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#64748b;margin-bottom:0.5rem;">Field Execution Logs</div>`;
      fieldBox.innerHTML += !logs?.length ? `<p style="font-size:0.875rem;color:#94a3b8;font-style:italic;">No verified field logs yet for this activity.</p>` :
        logs.map(l => `
          <div class="field-log-item" style="margin-bottom:0.5rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:0.8125rem;">${l.logged_by_name || l.logged_by}</strong>
              <span class="badge ${l.verification_status === 'APPROVED' ? 'badge--green' : 'badge--amber'}">${l.verification_status}</span>
            </div>
            <div class="field-log-item__text">"${l.raw_input_text}"</div>
            <div class="queue-item__meta"><span>AI: ${Math.round((l.confidence_score||0)*100)}%</span><span>Verified by: ${l.verified_by_name || "Planner"}</span></div>
          </div>`).join("");
    }

    const hindranceBox = document.getElementById("traceHindrances");
    if (hindranceBox) {
      const hins = data.hindrance_records;
      hindranceBox.innerHTML = `<div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#92400e;margin-bottom:0.5rem;">Delays &amp; Hindrances</div>`;
      hindranceBox.innerHTML += !hins?.length ? `<p style="font-size:0.875rem;color:#94a3b8;font-style:italic;">No delays recorded for this activity.</p>` :
        hins.map(h => `
          <div class="queue-item" style="margin-bottom:0.375rem;">
            <div class="queue-item__header"><strong style="color:#9b1c1c;">${h.reason}</strong><span style="color:#d97706;font-weight:700;">${h.estimated_delay_days} days</span></div>
            <div class="queue-item__body">${h.description}</div>
            <div class="queue-item__meta"><span>Responsibility: ${h.responsibility_classification}</span></div>
          </div>`).join("");
    }

    modal.classList.remove("hidden");
    lucide.createIcons();
  } catch (err) {
    console.error("Traceability error:", err);
    showToast("Error loading activity traceability", "error");
  }
}

function closeTraceabilityModal() {
  document.getElementById("activityTraceabilityModal")?.classList.add("hidden");
}

// ============================================================
// 13. TOAST
// ============================================================
function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const typeMap = {
    success: "toast--success",
    error:   "toast--error",
    info:    "toast--info",
    warning: "toast--warning"
  };
  const iconMap = {
    success: "check-circle",
    error:   "x-circle",
    info:    "info",
    warning: "alert-triangle"
  };

  const toast = document.createElement("div");
  toast.className = `toast ${typeMap[type] || "toast--info"}`;
  toast.innerHTML = `
    <i data-lucide="${iconMap[type] || 'info'}" class="toast__icon" style="width:18px;height:18px;flex-shrink:0;"></i>
    <span class="toast__body">${message}</span>
    <button class="toast__close" onclick="this.closest('.toast').remove()">×</button>`;

  container.appendChild(toast);
  lucide.createIcons(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}
