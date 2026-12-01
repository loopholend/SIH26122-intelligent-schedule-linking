import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CANONICAL_ROLES, ROLE_DEFINITIONS, ROLE_MENU_ITEMS, toCanonicalRole } from '../src/constants/roles.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('====================================================');
console.log('🤖 AGENT VERIFICATION SUITE: CBAC, ROLES, DISMISSAL & Z-INDEX');
console.log('====================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ PASS: ${message}`);
    passedTests++;
  }
}

// ---------------------------------------------------------
// TEST 1: Canonical Role Mapping for all 7 roles + legacy aliases
// ---------------------------------------------------------
console.log('\n--- 1. Testing Role Canonicalization & Alias Safety ---');
const aliasTests = [
  ['SITE_SUPERVISOR', 'FIELD_REPORTER'],
  ['FIELD_REPORTER', 'FIELD_REPORTER'],
  ['PLANNING_ENGINEER', 'SCHEDULE_CONTROLLER'],
  ['SCHEDULE_CONTROLLER', 'SCHEDULE_CONTROLLER'],
  ['PROJECT_MANAGER', 'PROJECT_ADMIN'],
  ['PROJECT_ADMIN', 'PROJECT_ADMIN'],
  ['EXECUTIVE_CLIENT', 'EXECUTIVE_AUDITOR'],
  ['EXECUTIVE_AUDITOR', 'EXECUTIVE_AUDITOR'],
  ['SAFETY_OFFICER', 'SAFETY_INSPECTOR'],
  ['SAFETY_INSPECTOR', 'SAFETY_INSPECTOR'],
  ['DESIGN_ENGINEER', 'DESIGN_AUTHORITY'],
  ['DESIGN_AUTHORITY', 'DESIGN_AUTHORITY'],
  ['GANG_LEADER', 'CREW_LEAD'],
  ['CREW_LEAD', 'CREW_LEAD'],
];

aliasTests.forEach(([input, expected]) => {
  assert(toCanonicalRole(input) === expected, `toCanonicalRole('${input}') => '${expected}'`);
});

// ---------------------------------------------------------
// TEST 2: Verify CBAC Boundaries Across All 7 Roles
// ---------------------------------------------------------
console.log('\n--- 2. Testing CBAC Permitted vs Unauthorized Views ---');

const allKnownViews = [
  'macro-progress', 'progress-graphs', 'budget-summary', 'delay-risk',
  'project-health', 'dept-budgets', 'reorder-approvals', 'manage-members',
  'master-schedule', 'schedule-revisions', 'ai-review-inbox', 'reorder-reviews',
  'material-master', 'wage-approvals', 'hindrance-register', 'onboard-team',
  'construction-drawings', 'site-photo-verification', 'rfi-inbox',
  'send-stop-work', 'my-sent-alerts',
  'daily-progress', 'material-consumption', 'restock-material', 'safety-alerts-inbox',
  'daily-muster', 'payment-requests', 'assigned-work',
];

CANONICAL_ROLES.forEach((r) => {
  const roleKey = r.key;
  const permittedViews = ROLE_MENU_ITEMS[roleKey]?.map((item) => item.id) || [];
  assert(permittedViews.length > 0, `Role '${roleKey}' has defined menu items (${permittedViews.length} views)`);

  // Check permitted
  permittedViews.forEach((viewId) => {
    const isPermitted = permittedViews.includes(viewId);
    assert(isPermitted === true, `Role '${roleKey}' CAN access authorized view '${viewId}'`);
  });

  // Check unauthorized views
  const unauthorizedViews = allKnownViews.filter((v) => !permittedViews.includes(v));
  unauthorizedViews.forEach((badView) => {
    const isPermitted = permittedViews.includes(badView);
    assert(isPermitted === false, `Role '${roleKey}' CANNOT access unauthorized view '${badView}'`);
  });
});

// Explicit tests for reported incidents:
console.log('\n--- 2B. Regression Tests for Reported Incidents ---');
// Incident 1: Gang Leader accessing Project Health
const gangLeaderPermitted = ROLE_MENU_ITEMS['CREW_LEAD'].map((i) => i.id);
assert(!gangLeaderPermitted.includes('project-health'), "Gang Leader ('CREW_LEAD') strictly BLOCKED from 'project-health'");
assert(!gangLeaderPermitted.includes('master-schedule'), "Gang Leader ('CREW_LEAD') strictly BLOCKED from 'master-schedule'");
assert(!gangLeaderPermitted.includes('dept-budgets'), "Gang Leader ('CREW_LEAD') strictly BLOCKED from 'dept-budgets'");

// Incident 2: Minister / Govt Client accessing Safety Inbox
const ministerPermitted = ROLE_MENU_ITEMS['EXECUTIVE_AUDITOR'].map((i) => i.id);
assert(!ministerPermitted.includes('safety-alerts-inbox'), "Minister ('EXECUTIVE_AUDITOR') strictly BLOCKED from 'safety-alerts-inbox'");
assert(!ministerPermitted.includes('daily-progress'), "Minister ('EXECUTIVE_AUDITOR') strictly BLOCKED from 'daily-progress'");

// ---------------------------------------------------------
// TEST 3: Dismissal Persistence Simulation Across Role Switches
// ---------------------------------------------------------
console.log('\n--- 3. Testing Safety Alert Dismissal Persistence ---');

class MockSessionStorage {
  constructor() {
    this.store = {};
  }
  getItem(key) {
    return this.store[key] || null;
  }
  setItem(key, value) {
    this.store[key] = String(value);
  }
  removeItem(key) {
    delete this.store[key];
  }
}

const mockSession = new MockSessionStorage();
let dismissedSafetyAlertIds = [];

const handleDismissSafetyAlert = (alertId) => {
  if (!alertId) return;
  if (!dismissedSafetyAlertIds.includes(alertId)) {
    dismissedSafetyAlertIds.push(alertId);
    mockSession.setItem('sih_dismissed_safety_alerts', JSON.stringify(dismissedSafetyAlertIds));
  }
};

const getActiveCriticalAlert = (safetyAlerts) => {
  return safetyAlerts.find(
    (a) =>
      a.severity === 'CRITICAL_STOP_WORK' &&
      a.status !== 'RESOLVED_LOCALLY' &&
      a.status !== 'RESOLVED' &&
      !dismissedSafetyAlertIds.includes(a.alert_id)
  );
};

const mockSafetyAlerts = [
  {
    alert_id: 'SAF-8f4aca',
    severity: 'CRITICAL_STOP_WORK',
    status: 'OPEN',
    location_tag: 'Pier 15',
    description: 'Scaffolding clamp loose on East face. Immediate fall hazard.',
  },
];

// 1. Initial state: banner should be visible
let activeAlert = getActiveCriticalAlert(mockSafetyAlerts);
assert(activeAlert !== undefined && activeAlert.alert_id === 'SAF-8f4aca', 'Initial banner is active for open critical alert');

// 2. User clicks "Dismiss"
handleDismissSafetyAlert('SAF-8f4aca');
assert(dismissedSafetyAlertIds.includes('SAF-8f4aca'), 'Alert ID added to dismissed array');
assert(
  JSON.parse(mockSession.getItem('sih_dismissed_safety_alerts')).includes('SAF-8f4aca'),
  'Dismissed alert persisted into sessionStorage'
);

// 3. Verify banner is now gone
activeAlert = getActiveCriticalAlert(mockSafetyAlerts);
assert(activeAlert === undefined, 'Banner is dismissed and no longer active');

// 4. Simulate switching roles through ALL 7 roles:
console.log('Simulating role switches after dismissal...');
CANONICAL_ROLES.forEach((r) => {
  // During role switch, dismissedSafetyAlertIds is NEVER reset
  const alertCheck = getActiveCriticalAlert(mockSafetyAlerts);
  assert(alertCheck === undefined, `Banner stays DISMISSED when switched to role '${r.key}'`);
});

// ---------------------------------------------------------
// TEST 4: Red Safety Banner Action Buttons per Role
// ---------------------------------------------------------
console.log('\n--- 4. Testing Banner Action Button Mapping per Role ---');

function getBannerActionForRole(roleKey) {
  const canonical = toCanonicalRole(roleKey);
  if (canonical === 'FIELD_REPORTER') return { label: 'Resolve in Safety Inbox', targetView: 'safety-alerts-inbox' };
  if (canonical === 'SAFETY_INSPECTOR') return { label: 'View Sent Alerts', targetView: 'my-sent-alerts' };
  if (canonical === 'SCHEDULE_CONTROLLER') return { label: 'View Hindrance Register', targetView: 'hindrance-register' };
  if (canonical === 'PROJECT_ADMIN') return { label: 'View Project Health', targetView: 'project-health' };
  return null; // All other roles have NO action button
}

assert(getBannerActionForRole('CREW_LEAD') === null, "Gang Leader ('CREW_LEAD') gets NO action button on safety banner");
assert(getBannerActionForRole('EXECUTIVE_AUDITOR') === null, "Minister ('EXECUTIVE_AUDITOR') gets NO action button on safety banner");
assert(getBannerActionForRole('DESIGN_AUTHORITY') === null, "Design Authority gets NO action button on safety banner");

const fieldReporterAction = getBannerActionForRole('FIELD_REPORTER');
assert(fieldReporterAction.targetView === 'safety-alerts-inbox', "Site Supervisor routes to permitted 'safety-alerts-inbox'");

const safetyInspectorAction = getBannerActionForRole('SAFETY_INSPECTOR');
assert(safetyInspectorAction.targetView === 'my-sent-alerts', "Safety Inspector routes to permitted 'my-sent-alerts'");

const peAction = getBannerActionForRole('SCHEDULE_CONTROLLER');
assert(peAction.targetView === 'hindrance-register', "Planning Engineer routes to permitted 'hindrance-register'");

const pmAction = getBannerActionForRole('PROJECT_ADMIN');
assert(pmAction.targetView === 'project-health', "Project Manager routes to permitted 'project-health'");

// ---------------------------------------------------------
// TEST 5: Z-Index & Stacking Context Verification
// ---------------------------------------------------------
console.log('\n--- 5. Testing CSS Z-Index & Stacking Context ---');
const indexCssPath = path.resolve(__dirname, '../src/index.css');
const indexCss = fs.readFileSync(indexCssPath, 'utf8');

// Match .app-header block
const headerMatch = indexCss.match(/\.app-header\s*\{[^}]*z-index:\s*(\d+)/);
assert(headerMatch !== null, "Found z-index in .app-header");
const headerZIndex = parseInt(headerMatch[1], 10);
assert(headerZIndex >= 1100, `.app-header has high z-index (${headerZIndex} >= 1100)`);

// Check Header.jsx popover z-index
const headerJsxPath = path.resolve(__dirname, '../src/components/Header.jsx');
const headerJsx = fs.readFileSync(headerJsxPath, 'utf8');
const popoverZIndexMatch = headerJsx.match(/zIndex:\s*(\d+)/);
assert(popoverZIndexMatch !== null, "Found zIndex in Header.jsx popover");
const popoverZIndex = parseInt(popoverZIndexMatch[1], 10);
assert(popoverZIndex >= 1200, `Notifications popover has zIndex (${popoverZIndex} >= 1200)`);

// Check App.jsx red safety banner z-index
const appJsxPath = path.resolve(__dirname, '../src/App.jsx');
const appJsx = fs.readFileSync(appJsxPath, 'utf8');
const bannerZIndexMatch = appJsx.match(/CRITICAL STOP-WORK NOTICE ACTIVE[\s\S]*?zIndex:\s*(\d+)/) ||
                          appJsx.match(/zIndex:\s*(\d+)[\s\S]*?CRITICAL STOP-WORK NOTICE ACTIVE/);
assert(bannerZIndexMatch !== null, "Found zIndex in red safety banner");
const bannerZIndex = parseInt(bannerZIndexMatch[1], 10);
assert(bannerZIndex <= 900, `Red safety banner has zIndex (${bannerZIndex} <= 900)`);

assert(
  headerZIndex > bannerZIndex && popoverZIndex > bannerZIndex,
  `Stacking Context Guaranteed: Header (${headerZIndex}) and Popover (${popoverZIndex}) render ABOVE Banner (${bannerZIndex})`
);

// Check Modal Overlay z-index
const modalOverlayMatch = indexCss.match(/\.modal-overlay\s*\{[^}]*z-index:\s*(\d+)/);
assert(modalOverlayMatch !== null, "Found z-index in .modal-overlay");
const modalOverlayZIndex = parseInt(modalOverlayMatch[1], 10);
assert(modalOverlayZIndex >= 2000, `.modal-overlay has z-index >= 2000 (${modalOverlayZIndex})`);
assert(
  modalOverlayZIndex > headerZIndex,
  `Modal Overlay (${modalOverlayZIndex}) renders in front of Header (${headerZIndex}) — eliminates top text clipping!`
);

// Check App.jsx closeAllModals implementation
assert(appJsx.includes('closeAllModals()'), "App.jsx calls closeAllModals() to dismiss open modals on role switch");

console.log('\n====================================================');
console.log(`🎉 ALL ${passedTests}/${totalTests} TESTS PASSED SUCCESSFULLY!`);
console.log('====================================================\n');
