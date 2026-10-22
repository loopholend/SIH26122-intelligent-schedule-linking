import React, { useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Activity,
  PieChart,
  ShoppingCart,
  UserPlus,
  CalendarRange,
  GitBranch,
  Sparkles,
  Package,
  BadgeCheck,
  FileWarning,
  Users,
  FileText,
  Camera,
  MessageSquare,
  AlertOctagon,
  ShieldAlert,
  Mic,
  MinusCircle,
  PlusCircle,
  BellRing,
  ClipboardList,
  Receipt,
  CheckSquare,
  Check,
  Flame,
  Upload,
  GitCommit,
  GitPullRequest,
  Eye,
  Shield,
  Send,
  Minus,
  Plus,
  Lock,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { ROLE_DEFINITIONS } from '../constants/roles';

export default function SingleTaskWorkspace({
  currentRole,
  currentView,
  isHi,
  progressData,
  wbsTree,
  activities,
  commits,
  materials,
  purchaseRequests,
  musters,
  safetyAlerts,
  hindrances,
  members,
  fieldLogs,
  lastExtraction,
  onVerifyLogDirectly,
  onVerifyMuster,
  onRespondSafetyAlert,
  onApprovePR,
  onSubmitSupervisorReport,
  onSubmitRoleMaterialConsumption,
  onSubmitRestock,
  onSubmitRoleSafetyAlert,
  onSubmitGangMuster,
  onOpenCommitModal,
  onOpenImportModal,
  onOpenTraceability,
  onOpenAddMember,
  onOpenBulkUpload,
  onViewDiff,
  onInspectBlame,
  showToast,
}) {
  const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.PLANNING_ENGINEER;

  // Local state for Supervisor forms
  const [supText, setSupText] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  // Local state for Materials
  const [consMatId, setConsMatId] = useState(materials[0]?.material_id || '');
  const [consQty, setConsQty] = useState('');
  const [consDate, setConsDate] = useState(new Date().toISOString().split('T')[0]);
  const [consRef, setConsRef] = useState('Pier 14 Pour');

  const [restockMatId, setRestockMatId] = useState(materials[0]?.material_id || '');
  const [restockQty, setRestockQty] = useState('');
  const [restockDate, setRestockDate] = useState(new Date().toISOString().split('T')[0]);
  const [challanNo, setChallanNo] = useState('CH-8921');
  const [supplierName, setSupplierName] = useState('UltraTech Cement Depot');

  // Local state for Safety Stop
  const [safetyLoc, setSafetyLoc] = useState('Pier 15');
  const [safetySev, setSafetySev] = useState('CRITICAL_STOP_WORK');
  const [safetyDesc, setSafetyDesc] = useState('Scaffolding clamp loose on East face. Immediate fall hazard.');
  const [safetyPhoto, setSafetyPhoto] = useState(null);

  // Local state for Gang Leader Muster counters
  const [gangName, setGangName] = useState('Raj Structural Formwork Gang #1');
  const [unskilled, setUnskilled] = useState(12);
  const [semiSkilled, setSemiSkilled] = useState(6);
  const [skilled, setSkilled] = useState(4);

  // Local state for Department Budget allocation (PM)
  const [deptBudgets, setDeptBudgets] = useState([
    { dept: 'Civil & Substructure', allocated: 80.0, spent: 52.4, status: 'ON_TRACK' },
    { dept: 'Piping & Utilities', allocated: 18.0, spent: 10.2, status: 'ON_TRACK' },
    { dept: 'Electrical & Lighting', allocated: 12.0, spent: 7.1, status: 'ON_TRACK' },
    { dept: 'HSE & Safety Gear', allocated: 10.0, spent: 5.1, status: 'ADEQUATE' },
  ]);
  const [selectedDept, setSelectedDept] = useState('Civil & Substructure');
  const [newBudgetAmt, setNewBudgetAmt] = useState('');

  // Local state for Structural Drawing Upload
  const [drawings, setDrawings] = useState([
    { id: 'DWG-001', code: 'STR-P14-REBAR-03', title: 'Pier 14 Rebar & Pier Cap Detail', rev: 'Rev 3', discipline: 'Structural', spatial: 'Pier-14', status: 'ISSUED_FOR_CONSTRUCTION', date: '2026-10-12' },
    { id: 'DWG-002', code: 'STR-P15-SHUT-01', title: 'Pier 15 Formwork & Staging Layout', rev: 'Rev 1', discipline: 'Formwork', spatial: 'Pier-15', status: 'ISSUED_FOR_CONSTRUCTION', date: '2026-10-10' },
    { id: 'DWG-003', code: 'STR-DK-GIRDER-02', title: 'Precast Girder Launching Scheme', rev: 'Rev 2', discipline: 'Superstructure', spatial: 'Span P14-P15', status: 'ISSUED_FOR_CONSTRUCTION', date: '2026-10-08' },
  ]);
  const [newDwgCode, setNewDwgCode] = useState('');
  const [newDwgTitle, setNewDwgTitle] = useState('');
  const [newDwgRev, setNewDwgRev] = useState('Rev 1');

  // RFIs
  const [rfis, setRfis] = useState([
    { id: 'RFI-042', subject: 'Pier 14 Concrete Cover Clearance', raisedBy: 'Amit Verma (Site Supervisor)', date: '2026-10-14', status: 'ANSWERED', response: 'Clear cover maintained at 50mm as per M-45 grade specification.' },
    { id: 'RFI-043', subject: 'Anchor Bolt Spec for Bearing Pad', raisedBy: 'Amit Verma (Site Supervisor)', date: '2026-10-15', status: 'OPEN', response: '' },
  ]);
  const [rfiReply, setRfiReply] = useState('');

  // Calculations
  const totalWorkers = unskilled + semiSkilled + skilled;
  const totalWage = unskilled * 650 + semiSkilled * 850 + skilled * 1200;
  const overallPct = (progressData?.overall_progress_percent || 0).toFixed(1);

  // Handlers
  const handleSupSubmit = (e) => {
    e.preventDefault();
    if (!supText.trim()) return;
    onSubmitSupervisorReport(supText.trim());
    setSupText('');
  };

  const handleMatConsSubmit = (e) => {
    e.preventDefault();
    const qty = parseFloat(consQty);
    if (!qty || qty <= 0) return;
    onSubmitRoleMaterialConsumption(consMatId || materials[0]?.material_id, qty, consRef);
    setConsQty('');
  };

  const handleRestockSubmitForm = (e) => {
    e.preventDefault();
    const qty = parseFloat(restockQty);
    if (!qty || qty <= 0) return;
    onSubmitRestock(restockMatId || materials[0]?.material_id, qty, challanNo);
    setRestockQty('');
  };

  const handleSafetySubmitForm = (e) => {
    e.preventDefault();
    if (!safetyDesc.trim()) return;
    onSubmitRoleSafetyAlert(safetyLoc, safetySev, safetyDesc);
    setSafetyDesc('');
    showToast('Stop-Work alert dispatched directly to Site Supervisor!', 'warning');
  };

  const handleMusterSubmitForm = (e) => {
    e.preventDefault();
    onSubmitGangMuster(gangName, unskilled, semiSkilled, skilled);
  };

  const handleAddDeptBudget = (e) => {
    e.preventDefault();
    const amt = parseFloat(newBudgetAmt);
    if (!amt || amt <= 0) return;
    setDeptBudgets((prev) =>
      prev.map((b) => (b.dept === selectedDept ? { ...b, allocated: b.allocated + amt } : b))
    );
    showToast(`Allocated ₹${amt} Cr additional envelope to ${selectedDept}`, 'success');
    setNewBudgetAmt('');
  };

  const handleAddDrawing = (e) => {
    e.preventDefault();
    if (!newDwgCode.trim() || !newDwgTitle.trim()) return;
    const newDoc = {
      id: `DWG-00${drawings.length + 1}`,
      code: newDwgCode.trim(),
      title: newDwgTitle.trim(),
      rev: newDwgRev,
      discipline: 'Structural',
      spatial: 'Site-Wide',
      status: 'ISSUED_FOR_CONSTRUCTION',
      date: new Date().toISOString().split('T')[0],
    };
    setDrawings([newDoc, ...drawings]);
    setNewDwgCode('');
    setNewDwgTitle('');
    showToast(`Drawing ${newDoc.code} (${newDoc.rev}) uploaded & linked!`, 'success');
  };

  const handleAnswerRfi = (rfiId) => {
    if (!rfiReply.trim()) return;
    setRfis((prev) =>
      prev.map((r) =>
        r.id === rfiId ? { ...r, status: 'ANSWERED', response: rfiReply.trim() } : r
      )
    );
    setRfiReply('');
    showToast(`RFI ${rfiId} response recorded and dispatched to site!`, 'success');
  };

  // Helper for sample prompt click
  const loadPrompt = (type) => {
    if (type === 1) setSupText('Aaj Pier 14 ka concrete pour complete ho gaya, around 85 cubic meters done. Quality check passed.');
    else if (type === 2) setSupText('Pier 15 shuttering delayed due to scaffolding clamp loose and heavy rain. Work stopped.');
    else if (type === 3) setSupText('Used 450 bags cement for Pier 14 pour today.');
  };

  return (
    <div className="single-task-workspace">
      {/* =================================================================== */}
      {/* 1. MINISTER / GOVT CLIENT (EXECUTIVE_AUDITOR)                       */}
      {/* =================================================================== */}

      {/* View: Macro Progress Overview */}
      {currentView === 'macro-progress' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <TrendingUp style={{ width: 18, height: 18, color: '#057a55' }} />
                Macro Physical Progress Overview (L1/L2 Rollup)
              </div>
              <div className="card-subtitle">
                Projected vs. actual physical progress aggregated strictly from verified ground DPRs.
              </div>
            </div>
            <span className="badge badge--green" style={{ fontSize: '0.875rem', fontWeight: 800 }}>
              Master: {overallPct}% Complete
            </span>
          </div>
          <div className="card-body">
            {/* Multi-part progress bars */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.5rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem', fontWeight: 700, fontSize: '0.875rem' }}>
                  <span>Overall Viaduct &amp; Bridge Structure</span>
                  <span style={{ color: '#057a55' }}>{overallPct}%</span>
                </div>
                <div className="progress-bar-track" style={{ height: 10 }}>
                  <div className="progress-bar-fill" style={{ width: `${overallPct}%`, height: 10 }}></div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem', fontWeight: 700, fontSize: '0.875rem' }}>
                  <span>Foundation (Piling &amp; Well Sinking — P1 to P20)</span>
                  <span style={{ color: '#057a55' }}>100.0%</span>
                </div>
                <div className="progress-bar-track" style={{ height: 8 }}>
                  <div className="progress-bar-fill" style={{ width: '100%', height: 8, background: '#057a55' }}></div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem', fontWeight: 700, fontSize: '0.875rem' }}>
                  <span>Substructure (Piers, Columns &amp; Pier Caps — P1 to P20)</span>
                  <span style={{ color: '#1c64f2' }}>78.5%</span>
                </div>
                <div className="progress-bar-track" style={{ height: 8 }}>
                  <div className="progress-bar-fill" style={{ width: '78.5%', height: 8, background: '#1c64f2' }}></div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem', fontWeight: 700, fontSize: '0.875rem' }}>
                  <span>Superstructure (Precast Girder Launching &amp; Deck Slab)</span>
                  <span style={{ color: '#d97706' }}>42.0%</span>
                </div>
                <div className="progress-bar-track" style={{ height: 8 }}>
                  <div className="progress-bar-fill" style={{ width: '42%', height: 8, background: '#d97706' }}></div>
                </div>
              </div>
            </div>

            {/* Strategic KPI Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div className="stat-card">
                <div className="stat-card__label">Contract Target Finish</div>
                <div className="stat-card__val">31-Mar-2027</div>
                <div style={{ fontSize: '0.6875rem', color: '#057a55', fontWeight: 600 }}>Original Baseline Frozen</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Projected Finish Date</div>
                <div className="stat-card__val" style={{ color: '#d97706' }}>14-Apr-2027</div>
                <div style={{ fontSize: '0.6875rem', color: '#d97706', fontWeight: 600 }}>Variance: +14 Days Delay</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Contractual Delay Claims (EoT)</div>
                <div className="stat-card__val">2 Claims</div>
                <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>6 Statutory Days Logged</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View: Budget Summary */}
      {currentView === 'budget-summary' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <DollarSign style={{ width: 18, height: 18, color: '#057a55' }} />
                Budget Summary &amp; Burn Rate Analysis
              </div>
              <div className="card-subtitle">
                Allocated budget envelopes vs. certified contractor spend to date.
              </div>
            </div>
            <span className="badge badge--green">Financial Health: ON_TRACK</span>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '1.25rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>
                  Total Project Budget Envelope
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a', margin: '0.25rem 0' }}>
                  ₹120.00 Cr
                </div>
                <div style={{ fontSize: '0.75rem', color: '#057a55' }}>Sanctioned by Ministry / NHAI</div>
              </div>

              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '1.25rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 600, textTransform: 'uppercase' }}>
                  Total Certified Spend to Date
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 900, color: '#047857', margin: '0.25rem 0' }}>
                  ₹74.80 Cr
                </div>
                <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 700 }}>
                  Burn Rate: 62.3% (Physical Progress: {overallPct}%)
                </div>
              </div>
            </div>

            <div className="section-heading">Department Envelope Allocation Breakdown</div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Sanctioned Envelope (₹ Cr)</th>
                    <th>Committed Spend (₹ Cr)</th>
                    <th>Remaining Buffer (₹ Cr)</th>
                    <th>Utilization</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {deptBudgets.map((b, i) => {
                    const util = ((b.spent / b.allocated) * 100).toFixed(1);
                    return (
                      <tr key={i}>
                        <td className="td-primary">{b.dept}</td>
                        <td>₹{b.allocated.toFixed(2)} Cr</td>
                        <td className="td-amount">₹{b.spent.toFixed(2)} Cr</td>
                        <td>₹{(b.allocated - b.spent).toFixed(2)} Cr</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ width: 60, height: 6, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{ width: `${util}%`, height: '100%', background: '#057a55', borderRadius: 3 }}></div>
                            </div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>{util}%</span>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge--green">{b.status}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View: Delay & Risk Summary */}
      {currentView === 'delay-risk' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <AlertTriangle style={{ width: 18, height: 18, color: '#d97706' }} />
                Delay &amp; Risk Summary (Statutory Hindrances)
              </div>
              <div className="card-subtitle">
                Official contractor/client delay records for Extension of Time (EoT) contractual claims.
              </div>
            </div>
            <span className="badge badge--amber">Active Hindrances: {hindrances.length}</span>
          </div>
          <div className="card-body">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hindrance ID</th>
                    <th>Activity / Location</th>
                    <th>Logged Reason</th>
                    <th>Start Date</th>
                    <th>Delay Days</th>
                    <th>Contractual Impact</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {hindrances.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                        No active hindrances registered.
                      </td>
                    </tr>
                  ) : (
                    hindrances.map((h) => (
                      <tr key={h.hindrance_id}>
                        <td className="td-mono">{h.hindrance_id}</td>
                        <td className="td-primary">
                          <div>{h.affected_location || 'Pier 15'}</div>
                          <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>{h.activity_id}</div>
                        </td>
                        <td>{h.reason || 'Safety Stoppage'}</td>
                        <td>{new Date(h.start_datetime).toLocaleDateString('en-IN')}</td>
                        <td style={{ fontWeight: 800, color: '#dc2626' }}>{h.estimated_delay_days || 2} Days</td>
                        <td>Contractor EoT Claim Pending</td>
                        <td>
                          <span className="badge badge--red">ACTIVE_HALT</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. PROJECT MANAGER (PROJECT_ADMIN)                                  */}
      {/* =================================================================== */}

      {/* View: Project Health Dashboard */}
      {currentView === 'project-health' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Activity style={{ width: 18, height: 18, color: '#1c64f2' }} />
                Project Health &amp; Critical Path Overview
              </div>
              <div className="card-subtitle">
                Overall operations status, critical path delays, and urgent action items.
              </div>
            </div>
            <span className="badge badge--blue">Tier-2 Operational Command</span>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="stat-card">
                <div className="stat-card__label">Master Schedule Completion</div>
                <div className="stat-card__val" style={{ color: '#057a55' }}>{overallPct}%</div>
                <div style={{ fontSize: '0.6875rem', color: '#057a55', fontWeight: 600 }}>Active Activities: {activities.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Pending Material POs</div>
                <div className="stat-card__val" style={{ color: purchaseRequests.filter((p) => p.status === 'PENDING_PM_APPROVAL').length > 0 ? '#d97706' : '#057a55' }}>
                  {purchaseRequests.filter((p) => p.status === 'PENDING_PM_APPROVAL').length}
                </div>
                <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>Awaiting PM 1-Click Sign-off</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Active Stop-Work Notices</div>
                <div className="stat-card__val" style={{ color: safetyAlerts.filter((s) => s.status === 'SENT_TO_SUPERVISOR').length > 0 ? '#dc2626' : '#057a55' }}>
                  {safetyAlerts.filter((s) => s.status === 'SENT_TO_SUPERVISOR').length}
                </div>
                <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>HSE Hazard Alerts</div>
              </div>
            </div>

            <div className="section-heading">Critical Path Activities Status</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {activities.slice(0, 5).map((act) => {
                const isCrit = act.is_critical_path;
                return (
                  <div key={act.activity_id} className={`activity-row ${isCrit ? 'activity-row--critical' : ''}`}>
                    <div>
                      {isCrit ? <Flame style={{ width: 16, height: 16, color: '#d97706' }} /> : <CheckSquare style={{ width: 16, height: 16, color: '#94a3b8' }} />}
                    </div>
                    <div className="activity-row__info">
                      <div className="activity-row__code">{act.code} · {act.spatial_tag || 'Site-Wide'}</div>
                      <div className="activity-row__title" onClick={() => onOpenTraceability(act.activity_id)} style={{ cursor: 'pointer' }}>
                        {act.title}
                      </div>
                      <div className="activity-row__dates">{act.planned_start} → {act.planned_finish}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.875rem', color: act.actual_progress_percentage === 100 ? '#057a55' : '#1c64f2' }}>
                        {act.actual_progress_percentage}%
                      </span>
                      <span className={`badge ${act.status === 'COMPLETED' ? 'badge--green' : act.status === 'DELAYED' ? 'badge--red' : 'badge--blue'}`}>
                        {act.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* View: Department Budgets */}
      {currentView === 'dept-budgets' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <PieChart style={{ width: 18, height: 18, color: '#1c64f2' }} />
                Department Budget Envelope Allocation
              </div>
              <div className="card-subtitle">
                Allocate and manage financial envelopes for Civil, Piping, Electrical, and HSE departments.
              </div>
            </div>
          </div>
          <div className="card-body">
            {/* Allocation Form */}
            <form onSubmit={handleAddDeptBudget} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.8125rem', color: '#0f172a', marginBottom: '0.75rem' }}>
                Allocate / Expand Department Envelope
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Select Department</label>
                  <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} className="form-control">
                    <option value="Civil & Substructure">Civil &amp; Substructure</option>
                    <option value="Piping & Utilities">Piping &amp; Utilities</option>
                    <option value="Electrical & Lighting">Electrical &amp; Lighting</option>
                    <option value="HSE & Safety Gear">HSE &amp; Safety Gear</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Additional Amount (₹ Cr)</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={newBudgetAmt}
                    onChange={(e) => setNewBudgetAmt(e.target.value)}
                    placeholder="e.g. 5.0"
                    className="form-control"
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ height: 42 }}>
                  <Plus style={{ width: 16, height: 16 }} /> Allocate Budget
                </button>
              </div>
            </form>

            {/* Budgets Table */}
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Sanctioned Envelope</th>
                    <th>Committed Spend</th>
                    <th>Remaining Buffer</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {deptBudgets.map((b, i) => (
                    <tr key={i}>
                      <td className="td-primary">{b.dept}</td>
                      <td>₹{b.allocated.toFixed(2)} Cr</td>
                      <td className="td-amount">₹{b.spent.toFixed(2)} Cr</td>
                      <td>₹{(b.allocated - b.spent).toFixed(2)} Cr</td>
                      <td>
                        <span className="badge badge--green">{b.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View: Material Reorder Approvals */}
      {currentView === 'reorder-approvals' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <ShoppingCart style={{ width: 18, height: 18, color: '#d97706' }} />
                Material Reorder Approvals (Purchase Requests Inbox)
              </div>
              <div className="card-subtitle">
                Automated purchase requests generated when site stock breaches minimum threshold. 1-Click authorization creates formal PO.
              </div>
            </div>
            <span className="badge badge--amber">
              Pending: {purchaseRequests.filter((p) => p.status === 'PENDING_PM_APPROVAL').length}
            </span>
          </div>
          <div className="card-body">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PR Number</th>
                    <th>Material Required</th>
                    <th>Quantity</th>
                    <th>Estimated Cost</th>
                    <th>Trigger Reason</th>
                    <th>Status</th>
                    <th>1-Click Action</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseRequests.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                        No pending purchase requests.
                      </td>
                    </tr>
                  ) : (
                    purchaseRequests.map((pr) => {
                      const isPending = pr.status === 'PENDING_PM_APPROVAL';
                      return (
                        <tr key={pr.request_id}>
                          <td className="td-mono">{pr.request_id}</td>
                          <td className="td-primary">{pr.material_name || pr.material_id}</td>
                          <td style={{ fontWeight: 700 }}>{pr.requested_quantity} Bags / MT</td>
                          <td className="td-amount">₹{(pr.estimated_cost || 450000).toLocaleString('en-IN')}</td>
                          <td>
                            <span className="badge badge--amber">Stock ≤ Min Threshold</span>
                          </td>
                          <td>
                            <span className={`badge ${isPending ? 'badge--amber' : 'badge--green'}`}>
                              {pr.status}
                            </span>
                          </td>
                          <td>
                            {isPending ? (
                              <div style={{ display: 'flex', gap: '0.375rem' }}>
                                <button onClick={() => onApprovePR(pr.request_id, true)} className="btn btn-success btn-sm">
                                  <Check style={{ width: 14, height: 14 }} /> Approve &amp; PO
                                </button>
                                <button onClick={() => onApprovePR(pr.request_id, false)} className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }}>
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.75rem', color: '#057a55', fontWeight: 600 }}>PO Dispatched</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View: Manage Project Members */}
      {currentView === 'manage-members' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <UserPlus style={{ width: 18, height: 18, color: '#1c64f2' }} />
                Manage Project Members (Tiered Onboarding)
              </div>
              <div className="card-subtitle">
                Strict 3-tier invite chain: Onboard Site Supervisors, Gang Leaders, and Engineers mapped to spatial bridge sections.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={onOpenAddMember} className="btn btn-primary btn-sm">
                <UserPlus style={{ width: 14, height: 14 }} /> Add Single Member
              </button>
              <button onClick={onOpenBulkUpload} className="btn btn-ghost btn-sm">
                <Upload style={{ width: 14, height: 14 }} /> Bulk Excel Upload
              </button>
            </div>
          </div>
          <div className="card-body">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Assigned Bridge Section</th>
                    <th>Designation</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.user_id}>
                      <td className="td-mono">{m.user_id}</td>
                      <td className="td-primary">{m.user_name}</td>
                      <td>
                        <span className="badge badge--blue">{m.role}</span>
                      </td>
                      <td>{m.department || 'Civil'}</td>
                      <td>{m.work_package_scope || 'Site-Wide'}</td>
                      <td>{m.designation || 'Engineer'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 3. PLANNING ENGINEER (SCHEDULE_CONTROLLER)                           */}
      {/* =================================================================== */}

      {/* View: Master Schedule & WBS */}
      {currentView === 'master-schedule' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <CalendarRange style={{ width: 18, height: 18, color: '#92400e' }} />
                Master Schedule &amp; L1–L6 WBS Hierarchy
              </div>
              <div className="card-subtitle">
                Immutable baseline schedule. Field DPRs match directly against these executable task nodes.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={onOpenImportModal} className="btn btn-ghost btn-sm">
                <Upload style={{ width: 14, height: 14 }} /> Import XER / CSV
              </button>
              <button onClick={() => showToast('Baseline is permanently locked. Any change requires a revision commit.', 'info')} className="btn btn-ghost btn-sm">
                <Lock style={{ width: 14, height: 14 }} /> Baseline Locked
              </button>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {wbsTree.map((rootNode) => (
                <div key={rootNode.node_id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.9375rem', color: '#0f172a' }}>
                        {rootNode.wbs_code} — {rootNode.title}
                      </span>
                      {rootNode.spatial_tag && <span className="wbs-node__tag">{rootNode.spatial_tag}</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ width: 80, height: 6, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ width: `${rootNode.aggregated_progress_percent}%`, height: '100%', background: '#057a55', borderRadius: 3 }}></div>
                      </div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#057a55' }}>
                        {rootNode.aggregated_progress_percent}%
                      </span>
                    </div>
                  </div>

                  {rootNode.activities?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.5rem' }}>
                      {rootNode.activities.map((act) => (
                        <div
                          key={act.activity_id}
                          className="activity-row"
                          onClick={() => onOpenTraceability(act.activity_id)}
                          style={{ cursor: 'pointer' }}
                          title="Click to view 360° planned vs actual traceability"
                        >
                          <div>
                            {act.is_critical_path ? <Flame style={{ width: 15, height: 15, color: '#d97706' }} /> : <CheckSquare style={{ width: 15, height: 15, color: '#94a3b8' }} />}
                          </div>
                          <div className="activity-row__info">
                            <div className="activity-row__code">{act.code} · {act.spatial_tag}</div>
                            <div className="activity-row__title">{act.title}</div>
                            <div className="activity-row__dates">{act.planned_start} → {act.planned_finish}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 800, color: act.actual_progress_percentage === 100 ? '#057a55' : '#1c64f2' }}>
                              {act.actual_progress_percentage}%
                            </span>
                            <span className={`badge ${act.status === 'COMPLETED' ? 'badge--green' : act.status === 'DELAYED' ? 'badge--red' : 'badge--blue'}`}>
                              {act.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* View: Schedule Revisions (Git History) */}
      {currentView === 'schedule-revisions' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <GitBranch style={{ width: 18, height: 18, color: '#1c64f2' }} />
                Schedule Revisions &amp; Immutable Git History
              </div>
              <div className="card-subtitle">
                Cryptographically tracked baseline revisions with author accountability, variation orders, and visual diffs.
              </div>
            </div>
            <button onClick={onOpenCommitModal} className="btn btn-primary btn-sm">
              <GitCommit style={{ width: 14, height: 14 }} /> Create Tracked Revision
            </button>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {commits.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  No schedule revisions committed yet.
                </div>
              ) : (
                commits.map((c) => (
                  <div key={c.commit_id} className="commit-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="commit-item__hash">{c.commit_id}</span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {new Date(c.committed_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </div>
                    <div className="commit-item__msg">{c.commit_message}</div>
                    <div className="commit-item__meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.375rem' }}>
                      <span>By: <strong style={{ color: '#0f172a' }}>{c.author_name}</strong></span>
                      <button onClick={() => onViewDiff(c.commit_id)} className="btn btn-ghost btn-sm" style={{ height: 28, fontSize: 11 }}>
                        <GitPullRequest style={{ width: 12, height: 12 }} /> View Diff ({c.diff_count} changes)
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* View: AI Progress Review Inbox */}
      {currentView === 'ai-review-inbox' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Sparkles style={{ width: 18, height: 18, color: '#d97706' }} />
                AI Progress Review &amp; Triage Inbox
              </div>
              <div className="card-subtitle">
                Field reports ingested via speech/Hinglish. Review AI semantic match candidate and confirm progress update.
              </div>
            </div>
            <span className="badge badge--amber">
              Pending Verification: {fieldLogs.filter((l) => l.verification_status === 'PENDING').length}
            </span>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {fieldLogs.filter((l) => l.verification_status === 'PENDING').length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                  <Check style={{ width: 36, height: 36, color: '#057a55', margin: '0 auto 0.5rem' }} />
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>All Field Reports Verified</div>
                  <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                    New supervisor submissions will appear here for 1-click schedule linking.
                  </div>
                </div>
              ) : (
                fieldLogs
                  .filter((l) => l.verification_status === 'PENDING')
                  .map((log) => (
                    <div key={log.log_id} className="queue-item">
                      <div className="queue-item__header">
                        <div className="queue-item__title">{log.activity_title || 'Unlinked Field Report'}</div>
                        <span className="badge badge--blue">
                          {Math.round((log.confidence_score || 0.85) * 100)}% AI Match
                        </span>
                      </div>
                      <div style={{ fontStyle: 'italic', color: '#334155', fontSize: '0.875rem', margin: '0.5rem 0', background: 'white', padding: '0.625rem', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                        "{log.raw_input_text}"
                      </div>
                      <div className="queue-item__meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Logged By: <strong>{log.logged_by_name || log.logged_by}</strong></span>
                        <div className="queue-item__actions">
                          <button onClick={() => onVerifyLogDirectly(log.log_id, true)} className="btn btn-success btn-sm">
                            <Check style={{ width: 14, height: 14 }} /> Confirm &amp; Update %
                          </button>
                          <button onClick={() => onVerifyLogDirectly(log.log_id, false)} className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }}>
                            Reject / Remap
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* View: Material Master Setup */}
      {currentView === 'material-master' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Package style={{ width: 18, height: 18, color: '#057a55' }} />
                BOQ Material Master &amp; Threshold Setup
              </div>
              <div className="card-subtitle">
                Establish baseline material definitions, planned quantities, unit rates, and automated reorder triggers.
              </div>
            </div>
          </div>
          <div className="card-body">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Material Code</th>
                    <th>Material Name</th>
                    <th>Planned BOQ Qty</th>
                    <th>Current Stock</th>
                    <th>Minimum Threshold</th>
                    <th>Reorder Qty</th>
                    <th>Unit Rate</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {materials.map((m) => {
                    const isLow = m.is_below_threshold;
                    return (
                      <tr key={m.material_id}>
                        <td className="td-mono">{m.code}</td>
                        <td className="td-primary">{m.name}</td>
                        <td>{m.planned_quantity} {m.unit_of_measure}</td>
                        <td style={{ fontWeight: 800, color: isLow ? '#dc2626' : '#057a55' }}>
                          {m.current_stock} {m.unit_of_measure}
                        </td>
                        <td>{m.minimum_threshold} {m.unit_of_measure}</td>
                        <td>{m.reorder_quantity} {m.unit_of_measure}</td>
                        <td>₹{m.unit_rate?.toLocaleString('en-IN')}</td>
                        <td>
                          <span className={`badge ${isLow ? 'badge--red' : 'badge--green'}`}>
                            {isLow ? 'BREACHED' : 'ADEQUATE'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View: Labour Wage Approvals */}
      {currentView === 'wage-approvals' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <BadgeCheck style={{ width: 18, height: 18, color: '#057a55' }} />
                Labour Wage Approvals (Daily Muster Sign-Off)
              </div>
              <div className="card-subtitle">
                Verify physical output achieved against gang headcount before authorizing daily wage disbursement.
              </div>
            </div>
            <span className="badge badge--green">
              Pending: {musters.filter((m) => m.status === 'PENDING_VERIFICATION').length}
            </span>
          </div>
          <div className="card-body">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Muster ID</th>
                    <th>Gang / Subcontractor</th>
                    <th>Date</th>
                    <th>Headcount (U / SS / S)</th>
                    <th>Calculated Wage</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {musters.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                        No daily musters submitted yet.
                      </td>
                    </tr>
                  ) : (
                    musters.map((m) => {
                      const isPending = m.status === 'PENDING_VERIFICATION';
                      return (
                        <tr key={m.muster_id}>
                          <td className="td-mono">{m.muster_id}</td>
                          <td className="td-primary">{m.gang_name}</td>
                          <td>{m.muster_date}</td>
                          <td>{m.unskilled_count} Unskilled / {m.semi_skilled_count} Semi / {m.skilled_count} Skilled</td>
                          <td className="td-amount">₹{m.total_wage_amount?.toLocaleString('en-IN')}</td>
                          <td>
                            <span className={`badge ${isPending ? 'badge--amber' : 'badge--green'}`}>
                              {m.status}
                            </span>
                          </td>
                          <td>
                            {isPending ? (
                              <button onClick={() => onVerifyMuster(m.muster_id, true)} className="btn btn-success btn-sm">
                                <Check style={{ width: 14, height: 14 }} /> Accept &amp; Sign-Off
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.75rem', color: '#057a55', fontWeight: 600 }}>Payment Approved</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View: Hindrance Register */}
      {currentView === 'hindrance-register' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <FileWarning style={{ width: 18, height: 18, color: '#dc2626' }} />
                Statutory Hindrance Register
              </div>
              <div className="card-subtitle">
                Official delay ledger. Delays originating from Stop-Work notices automatically update this register for Contractual EoT claims.
              </div>
            </div>
          </div>
          <div className="card-body">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hindrance ID</th>
                    <th>Activity Linked</th>
                    <th>Location Tag</th>
                    <th>Start Date</th>
                    <th>Stoppage Reason</th>
                    <th>Days Lost</th>
                    <th>EoT Impact</th>
                  </tr>
                </thead>
                <tbody>
                  {hindrances.map((h) => (
                    <tr key={h.hindrance_id}>
                      <td className="td-mono">{h.hindrance_id}</td>
                      <td className="td-primary">{h.activity_id}</td>
                      <td>{h.affected_location || 'Pier 15'}</td>
                      <td>{new Date(h.start_datetime).toLocaleDateString('en-IN')}</td>
                      <td>{h.reason || 'Safety Defect'}</td>
                      <td style={{ fontWeight: 800, color: '#dc2626' }}>{h.estimated_delay_days || 2} Days</td>
                      <td>
                        <span className="badge badge--red">CONTRACTUAL_DELAY</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View: Onboard Field Team */}
      {currentView === 'onboard-team' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Users style={{ width: 18, height: 18, color: '#1c64f2' }} />
                Onboard Field Team (Supervisors &amp; Gang Leaders)
              </div>
              <div className="card-subtitle">
                Planning Engineer maps ground crew and gang mates directly to specific bridge piers/sections.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={onOpenAddMember} className="btn btn-primary btn-sm">
                <UserPlus style={{ width: 14, height: 14 }} /> Add Field Supervisor
              </button>
              <button onClick={onOpenBulkUpload} className="btn btn-ghost btn-sm">
                <Upload style={{ width: 14, height: 14 }} /> Bulk Excel Upload
              </button>
            </div>
          </div>
          <div className="card-body">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Assigned Pier / Section</th>
                    <th>Phone (Login)</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.user_id}>
                      <td className="td-mono">{m.user_id}</td>
                      <td className="td-primary">{m.user_name}</td>
                      <td><span className="badge badge--blue">{m.role}</span></td>
                      <td><strong>{m.work_package_scope || 'Pier 1–20'}</strong></td>
                      <td>{m.phone || '9876501001'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 4. ARCHITECT / STRUCTURAL ENGINEER (DESIGN_AUTHORITY)               */}
      {/* =================================================================== */}

      {/* View: Construction Drawings */}
      {currentView === 'construction-drawings' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <FileText style={{ width: 18, height: 18, color: '#6b21a8' }} />
                Issued-For-Construction (IFC) Drawings Repository
              </div>
              <div className="card-subtitle">
                Upload and view versioned structural engineering drawings linked to bridge WBS components.
              </div>
            </div>
          </div>
          <div className="card-body">
            {/* Upload Form */}
            <form onSubmit={handleAddDrawing} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.8125rem', color: '#0f172a', marginBottom: '0.75rem' }}>
                Upload New Drawing Revision
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Drawing Code</label>
                  <input
                    type="text"
                    required
                    value={newDwgCode}
                    onChange={(e) => setNewDwgCode(e.target.value)}
                    placeholder="e.g. STR-P16-REBAR-01"
                    className="form-control"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Drawing Title</label>
                  <input
                    type="text"
                    required
                    value={newDwgTitle}
                    onChange={(e) => setNewDwgTitle(e.target.value)}
                    placeholder="e.g. Pier 16 Column Reinforcement"
                    className="form-control"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Revision</label>
                  <select value={newDwgRev} onChange={(e) => setNewDwgRev(e.target.value)} className="form-control">
                    <option value="Rev 1">Rev 1</option>
                    <option value="Rev 2">Rev 2</option>
                    <option value="Rev 3">Rev 3</option>
                    <option value="Rev 4">Rev 4</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary" style={{ height: 42 }}>
                  <Upload style={{ width: 16, height: 16 }} /> Upload IFC Sheet
                </button>
              </div>
            </form>

            {/* Drawing Table */}
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Drawing Code</th>
                    <th>Drawing Title</th>
                    <th>Revision</th>
                    <th>Discipline</th>
                    <th>Spatial Tag</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {drawings.map((d) => (
                    <tr key={d.id}>
                      <td className="td-mono">{d.code}</td>
                      <td className="td-primary">{d.title}</td>
                      <td><strong>{d.rev}</strong></td>
                      <td>{d.discipline}</td>
                      <td>{d.spatial}</td>
                      <td>
                        <span className="badge badge--green">{d.status}</span>
                      </td>
                      <td>{d.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View: Site Photo Verification */}
      {currentView === 'site-photo-verification' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Camera style={{ width: 18, height: 18, color: '#6b21a8' }} />
                Site Photo &amp; Structural Tolerances Inspection
              </div>
              <div className="card-subtitle">
                Inspect geo-tagged field execution photos against design tolerances and certify compliance.
              </div>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', background: '#f8fafc' }}>
                <div style={{ height: 140, background: '#cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontWeight: 600 }}>
                  <Camera style={{ width: 24, height: 24, marginRight: 6 }} /> Geo-Tagged: Pier 14 Rebar Cage
                </div>
                <div style={{ padding: '1rem' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>Pier 14 Reinforcement Quality Check</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0.75rem' }}>
                    Photo submitted by Amit Verma (Site Supervisor) · GPS: 28.4595° N, 77.0266° E
                  </div>
                  <button onClick={() => showToast('Pier 14 certified compliant with M-45 grade structural spec!', 'success')} className="btn btn-success btn-sm" style={{ width: '100%' }}>
                    <Check style={{ width: 14, height: 14 }} /> Certify Structural Compliance
                  </button>
                </div>
              </div>

              <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', background: '#f8fafc' }}>
                <div style={{ height: 140, background: '#cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontWeight: 600 }}>
                  <Camera style={{ width: 24, height: 24, marginRight: 6 }} /> Geo-Tagged: Pier 15 Shuttering
                </div>
                <div style={{ padding: '1rem' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>Pier 15 Alignment &amp; Staging</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0.75rem' }}>
                    Photo submitted by Rakesh Singh (Safety Officer) · Inspection: Fall hazard clamp verified
                  </div>
                  <button onClick={() => showToast('Staging tolerance requires realignment before pour approval.', 'warning')} className="btn btn-ghost btn-sm" style={{ width: '100%', borderColor: '#d97706', color: '#d97706' }}>
                    Flag Alignment Issue
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View: RFI Inbox */}
      {currentView === 'rfi-inbox' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <MessageSquare style={{ width: 18, height: 18, color: '#6b21a8' }} />
                Technical RFI Inbox (Request For Information)
              </div>
              <div className="card-subtitle">
                Resolve site engineering queries, provide official design clarifications, and issue addendums.
              </div>
            </div>
            <span className="badge badge--blue">
              Open: {rfis.filter((r) => r.status === 'OPEN').length}
            </span>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {rfis.map((rfi) => (
                <div key={rfi.id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem', background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.375rem' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.875rem', color: '#0f172a' }}>
                      {rfi.id}: {rfi.subject}
                    </span>
                    <span className={`badge ${rfi.status === 'ANSWERED' ? 'badge--green' : 'badge--amber'}`}>
                      {rfi.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.5rem' }}>
                    Raised by {rfi.raisedBy} on {rfi.date}
                  </div>

                  {rfi.status === 'ANSWERED' ? (
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '0.625rem', fontSize: '0.8125rem', color: '#065f46' }}>
                      <strong>Structural Response:</strong> {rfi.response}
                    </div>
                  ) : (
                    <div style={{ marginTop: '0.5rem' }}>
                      <textarea
                        rows={2}
                        value={rfiReply}
                        onChange={(e) => setRfiReply(e.target.value)}
                        placeholder="Type structural engineering clarification / drawing reference..."
                        className="form-control"
                        style={{ marginBottom: '0.5rem' }}
                      />
                      <button onClick={() => handleAnswerRfi(rfi.id)} className="btn btn-primary btn-sm">
                        <Send style={{ width: 14, height: 14 }} /> Dispatch RFI Response
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 5. SAFETY OFFICER / GUARD (SAFETY_INSPECTOR)                         */}
      {/* =================================================================== */}

      {/* View: Send Stop-Work Alert */}
      {currentView === 'send-stop-work' && (
        <div className="stopwork-card">
          <div className="stopwork-header">
            <div className="stopwork-header__icon">
              <AlertOctagon style={{ width: 22, height: 22, color: 'white' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: '#9b1c1c' }}>
                Issue Digital Stop-Work / Hazard Notice
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#7f1d1d' }}>
                Dispatched instantly to Site Supervisor's mobile work queue with photo attachment.
              </div>
            </div>
          </div>
          <form onSubmit={handleSafetySubmitForm} style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.875rem' }}>
            <div>
              <label className="form-label">Affected Location / Pier</label>
              <input
                type="text"
                required
                value={safetyLoc}
                onChange={(e) => setSafetyLoc(e.target.value)}
                className="form-control"
              />
            </div>
            <div>
              <label className="form-label">Severity Level</label>
              <select
                value={safetySev}
                onChange={(e) => setSafetySev(e.target.value)}
                className="form-control"
                style={{ fontWeight: 700 }}
              >
                <option value="CRITICAL_STOP_WORK">CRITICAL — Immediate Stop Work</option>
                <option value="MEDIUM">MEDIUM — Equipment / Staging Risk</option>
                <option value="LOW">LOW — PPE Warning</option>
              </select>
            </div>
            <div>
              <label className="form-label">Defect / Hazard Description</label>
              <textarea
                rows={3}
                required
                value={safetyDesc}
                onChange={(e) => setSafetyDesc(e.target.value)}
                className="form-control"
                placeholder="Describe unsafe condition, missing PPE, or defective scaffolding..."
              />
            </div>
            <div>
              <label className="form-label">Attach Photo Evidence of Defective Gear / Hazard</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setSafetyPhoto(e.target.files[0])}
                className="form-control"
              />
            </div>
            <button type="submit" className="btn-stop-work" style={{ width: '100%', marginTop: '0.25rem' }}>
              <BellRing style={{ width: 18, height: 18 }} /> Dispatch Notice to Site Supervisor
            </button>
          </form>
        </div>
      )}

      {/* View: My Sent Alerts */}
      {currentView === 'my-sent-alerts' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <ShieldAlert style={{ width: 18, height: 18, color: '#dc2626' }} />
                My Sent Safety Alerts &amp; Resolution Tracking
              </div>
              <div className="card-subtitle">
                Track whether site supervisors resolved hazards locally or escalated them to the statutory hindrance register.
              </div>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {safetyAlerts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  No safety alerts logged yet.
                </div>
              ) : (
                safetyAlerts.map((alert) => (
                  <div key={alert.alert_id} className="queue-item" style={{ borderLeft: alert.severity === 'CRITICAL_STOP_WORK' ? '4px solid #dc2626' : '4px solid #d97706' }}>
                    <div className="queue-item__header">
                      <div className="queue-item__title">
                        {alert.alert_id} — {alert.location_tag}
                      </div>
                      <span className={`badge ${alert.status === 'SENT_TO_SUPERVISOR' ? 'badge--red' : alert.status === 'RESOLVED' ? 'badge--green' : 'badge--amber'}`}>
                        {alert.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#0f172a', margin: '0.375rem 0' }}>
                      {alert.description}
                    </div>
                    <div className="queue-item__meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Severity: <strong>{alert.severity}</strong> · Dispatched: {new Date(alert.created_at).toLocaleString('en-IN')}
                      </span>
                      {alert.status === 'RESOLVED' && <span style={{ color: '#057a55', fontWeight: 600, fontSize: '0.75rem' }}>Resolved on Site</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 6. SITE SUPERVISOR (FIELD_REPORTER)                                 */}
      {/* =================================================================== */}

      {/* View: Submit Daily Progress (Time Agent) */}
      {currentView === 'daily-progress' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Mic style={{ width: 18, height: 18, color: '#1c64f2' }} />
                Submit Daily Progress (AI Time Agent)
              </div>
              <div className="card-subtitle">
                Enter everyday Hinglish text or voice notes. AI extracts activity, location, and quantities, then matches to WBS.
              </div>
            </div>
          </div>
          <div className="card-body">
            {/* Sample Prompts */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', alignSelf: 'center' }}>Try Samples:</span>
              <button type="button" onClick={() => loadPrompt(1)} className="badge badge--blue" style={{ cursor: 'pointer' }}>
                "Aaj Pier 14 pour complete..."
              </button>
              <button type="button" onClick={() => loadPrompt(2)} className="badge badge--blue" style={{ cursor: 'pointer' }}>
                "Pier 15 shuttering delayed..."
              </button>
              <button type="button" onClick={() => loadPrompt(3)} className="badge badge--blue" style={{ cursor: 'pointer' }}>
                "Used 450 bags cement..."
              </button>
            </div>

            <form onSubmit={handleSupSubmit}>
              <div className="form-group">
                <textarea
                  rows={4}
                  required
                  value={supText}
                  onChange={(e) => setSupText(e.target.value)}
                  className="form-control"
                  placeholder="e.g. Aaj Pier 14 ka concrete pour complete ho gaya 4 baje, around 85 cubic meters done. Quality check passed by structural team."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                    <Camera style={{ width: 14, height: 14 }} /> Attach Site Photo
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setSelectedPhoto(e.target.files[0])} />
                  </label>
                  {selectedPhoto && <span style={{ fontSize: '0.75rem', color: '#057a55' }}>Photo Attached</span>}
                </div>

                <button type="submit" className="btn btn-primary">
                  <Sparkles style={{ width: 16, height: 16 }} /> Ingest &amp; Semantic Match
                </button>
              </div>
            </form>

            {/* Extraction result candidate if present */}
            {lastExtraction && (
              <div style={{ marginTop: '1.25rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <div style={{ fontWeight: 700, color: '#065f46', fontSize: '0.875rem' }}>
                    AI Extraction Candidate
                  </div>
                  <span className="badge badge--green">
                    {Math.round((lastExtraction.confidence_score || 0.94) * 100)}% Match
                  </span>
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#166534' }}>
                  Matched to: <strong>{lastExtraction.activity_title || lastExtraction.activity_code || 'WBS Node'}</strong>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#166534', marginTop: '0.25rem' }}>
                  Location: {lastExtraction.extracted_location || 'Pier 14'} · Progress Update: {lastExtraction.new_progress_percentage || 100}%
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* View: Log Material Consumption */}
      {currentView === 'material-consumption' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <MinusCircle style={{ width: 18, height: 18, color: '#d97706' }} />
                Log Daily Material Consumption
              </div>
              <div className="card-subtitle">
                Record cement, rebar steel, and aggregates consumed today. Ledger automatically checks minimum threshold.
              </div>
            </div>
          </div>
          <div className="card-body">
            <form onSubmit={handleMatConsSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'flex-end', marginBottom: '1.5rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Material</label>
                <select value={consMatId} onChange={(e) => setConsMatId(e.target.value)} className="form-control">
                  {materials.map((m) => (
                    <option key={m.material_id} value={m.material_id}>
                      {m.name} (Stock: {m.current_stock} {m.unit_of_measure})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Quantity Consumed</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={consQty}
                  onChange={(e) => setConsQty(e.target.value)}
                  placeholder="e.g. 50"
                  className="form-control"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Date</label>
                <input
                  type="date"
                  value={consDate}
                  onChange={(e) => setConsDate(e.target.value)}
                  className="form-control"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Pour Reference / Location</label>
                <input
                  type="text"
                  value={consRef}
                  onChange={(e) => setConsRef(e.target.value)}
                  className="form-control"
                />
              </div>

              <button type="submit" className="btn btn-warning" style={{ height: 42 }}>
                <Minus style={{ width: 16, height: 16 }} /> Deduct Stock
              </button>
            </form>

            <div className="section-heading">Current Material Ledger Running Tally</div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Current Stock</th>
                    <th>Minimum Threshold</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {materials.map((m) => {
                    const isLow = m.is_below_threshold;
                    return (
                      <tr key={m.material_id}>
                        <td className="td-primary">{m.name}</td>
                        <td style={{ fontWeight: 800, color: isLow ? '#dc2626' : '#057a55' }}>
                          {m.current_stock} {m.unit_of_measure}
                        </td>
                        <td>{m.minimum_threshold} {m.unit_of_measure}</td>
                        <td>
                          <span className={`badge ${isLow ? 'badge--red' : 'badge--green'}`}>
                            {isLow ? 'REORDER REQUIRED' : 'ADEQUATE'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* View: Restock Material */}
      {currentView === 'restock-material' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <PlusCircle style={{ width: 18, height: 18, color: '#057a55' }} />
                Restock Material (Gate Inward Receipt)
              </div>
              <div className="card-subtitle">
                Log incoming deliveries from supplier with delivery challan to increase live stock balance.
              </div>
            </div>
          </div>
          <div className="card-body">
            <form onSubmit={handleRestockSubmitForm} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'flex-end' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Material Received</label>
                <select value={restockMatId} onChange={(e) => setRestockMatId(e.target.value)} className="form-control">
                  {materials.map((m) => (
                    <option key={m.material_id} value={m.material_id}>
                      {m.name} ({m.unit_of_measure})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Quantity Received</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  placeholder="e.g. 500"
                  className="form-control"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Delivery Challan / Invoice #</label>
                <input
                  type="text"
                  required
                  value={challanNo}
                  onChange={(e) => setChallanNo(e.target.value)}
                  className="form-control"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Supplier Name</label>
                <input
                  type="text"
                  required
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="form-control"
                />
              </div>

              <button type="submit" className="btn btn-success" style={{ height: 42 }}>
                <Plus style={{ width: 16, height: 16 }} /> Record Goods Inward
              </button>
            </form>
          </div>
        </div>
      )}

      {/* View: Safety Alerts Inbox */}
      {currentView === 'safety-alerts-inbox' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <BellRing style={{ width: 18, height: 18, color: '#dc2626' }} />
                Safety Alerts Inbox (Stop-Work Notices)
              </div>
              <div className="card-subtitle">
                Incoming hazard alerts from Safety Officer. Must be resolved locally or escalated to statutory delay register.
              </div>
            </div>
            <span className="badge badge--red">
              Active Halts: {safetyAlerts.filter((a) => a.status === 'SENT_TO_SUPERVISOR').length}
            </span>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {safetyAlerts.filter((a) => a.status === 'SENT_TO_SUPERVISOR').length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#057a55' }}>
                  <Check style={{ width: 32, height: 32, margin: '0 auto 0.5rem' }} />
                  <div style={{ fontWeight: 700 }}>No Active Stop-Work Notices</div>
                  <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>All site locations certified safe for work.</div>
                </div>
              ) : (
                safetyAlerts
                  .filter((a) => a.status === 'SENT_TO_SUPERVISOR')
                  .map((alert) => (
                    <div key={alert.alert_id} className="queue-item" style={{ borderLeft: '4px solid #dc2626' }}>
                      <div className="queue-item__header">
                        <div className="queue-item__title">
                          {alert.alert_id} — Location: {alert.location_tag}
                        </div>
                        <span className="badge badge--red">{alert.severity}</span>
                      </div>
                      <div style={{ fontSize: '0.875rem', color: '#0f172a', margin: '0.5rem 0' }}>
                        {alert.description}
                      </div>
                      <div className="queue-item__actions" style={{ marginTop: '0.75rem' }}>
                        <button onClick={() => onRespondSafetyAlert(alert.alert_id, 'RESOLVED')} className="btn btn-success btn-sm">
                          <Check style={{ width: 14, height: 14 }} /> Resolve Locally (Safe)
                        </button>
                        <button onClick={() => onRespondSafetyAlert(alert.alert_id, 'ESCALATE_TO_PLANNER')} className="btn btn-stop-work" style={{ height: 36, fontSize: '0.8125rem' }}>
                          <AlertTriangle style={{ width: 14, height: 14 }} /> Escalate to Planning Engineer (Delay Note)
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 7. SUBCONTRACTOR / GANG LEADER (CREW_LEAD)                          */}
      {/* =================================================================== */}

      {/* View: Submit Daily Muster */}
      {currentView === 'daily-muster' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <ClipboardList style={{ width: 18, height: 18, color: '#0c4a6e' }} />
                Submit Daily Labour Muster (Attendance Counter)
              </div>
              <div className="card-subtitle">
                Touch-friendly 44px counter form for daily gang headcount and automated wage calculation.
              </div>
            </div>
          </div>
          <form onSubmit={handleMusterSubmitForm} className="card-body">
            <div className="form-group">
              <label className="form-label">Gang / Subcontractor Name</label>
              <input
                type="text"
                required
                value={gangName}
                onChange={(e) => setGangName(e.target.value)}
                className="form-control"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {/* Unskilled */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a' }}>
                    Unskilled — Mazdoor / Beldar
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹650 / day statutory rate</div>
                </div>
                <div className="counter-wrap">
                  <button type="button" onClick={() => setUnskilled(Math.max(0, unskilled - 1))} className="counter-btn">−</button>
                  <span className="counter-display">{unskilled}</span>
                  <button type="button" onClick={() => setUnskilled(unskilled + 1)} className="counter-btn">+</button>
                </div>
              </div>

              {/* Semi-Skilled */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a' }}>
                    Semi-Skilled — Helper / Shuttering
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹850 / day statutory rate</div>
                </div>
                <div className="counter-wrap">
                  <button type="button" onClick={() => setSemiSkilled(Math.max(0, semiSkilled - 1))} className="counter-btn">−</button>
                  <span className="counter-display">{semiSkilled}</span>
                  <button type="button" onClick={() => setSemiSkilled(semiSkilled + 1)} className="counter-btn">+</button>
                </div>
              </div>

              {/* Skilled */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a' }}>
                    Skilled — Mistri / Bar-Bender / Crane Op.
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹1,200 / day statutory rate</div>
                </div>
                <div className="counter-wrap">
                  <button type="button" onClick={() => setSkilled(Math.max(0, skilled - 1))} className="counter-btn">−</button>
                  <span className="counter-display">{skilled}</span>
                  <button type="button" onClick={() => setSkilled(skilled + 1)} className="counter-btn">+</button>
                </div>
              </div>
            </div>

            {/* Calculations Summary */}
            <div style={{ background: '#f0fdf4', border: '1px solid #6ee7b7', borderRadius: 8, padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#065f46' }}>Total Headcount</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#065f46' }}>{totalWorkers} Workers</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#065f46' }}>Calculated Total Daily Wage</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#047857' }}>
                  ₹{totalWage.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-success" style={{ width: '100%' }}>
              <Send style={{ width: 16, height: 16 }} /> Submit Daily Muster to Planning Engineer
            </button>
          </form>
        </div>
      )}

      {/* View: Payment Requests */}
      {currentView === 'payment-requests' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Receipt style={{ width: 18, height: 18, color: '#0c4a6e' }} />
                Payment Requests &amp; Payout Sign-Off Status
              </div>
              <div className="card-subtitle">
                Track status of submitted daily musters and approvals from the Planning Engineer.
              </div>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {musters.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  No muster requests on record.
                </div>
              ) : (
                musters.map((m) => {
                  const isApproved = m.status === 'APPROVED_FOR_PAYMENT';
                  return (
                    <div key={m.muster_id} className="queue-item">
                      <div className="queue-item__header">
                        <div className="queue-item__title">{m.gang_name} — {m.muster_date}</div>
                        <span className={`badge ${isApproved ? 'badge--green' : 'badge--amber'}`}>
                          {isApproved ? 'APPROVED' : 'PENDING_PLANNER_ACCEPTANCE'}
                        </span>
                      </div>
                      <div className="queue-item__meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Headcount: {m.unskilled_count}U / {m.semi_skilled_count}SS / {m.skilled_count}S</span>
                        <span style={{ fontSize: '1.125rem', fontWeight: 800, color: isApproved ? '#057a55' : '#d97706' }}>
                          ₹{m.total_wage_amount?.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* View: Assigned Work List */}
      {currentView === 'assigned-work' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <CheckSquare style={{ width: 18, height: 18, color: '#0c4a6e' }} />
                Assigned Work List (Execution Tasks)
              </div>
              <div className="card-subtitle">
                Tasks assigned to this gang for Pier 14 &amp; Pier 15 substructure works.
              </div>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="activity-row">
                <CheckSquare style={{ width: 16, height: 16, color: '#057a55' }} />
                <div className="activity-row__info">
                  <div className="activity-row__code">ACT-P14-SHUT · Pier-14</div>
                  <div className="activity-row__title">Pier 14 Shuttering Assembly &amp; Alignment</div>
                  <div className="activity-row__dates">Target: Today · Scope: Raj Gang #1</div>
                </div>
                <span className="badge badge--green">COMPLETED</span>
              </div>

              <div className="activity-row activity-row--critical">
                <Flame style={{ width: 16, height: 16, color: '#d97706' }} />
                <div className="activity-row__info">
                  <div className="activity-row__code">ACT-P14-POUR · Pier-14</div>
                  <div className="activity-row__title">Pier 14 Concrete Pour (85 m3 M-45 grade)</div>
                  <div className="activity-row__dates">Target: In Progress · Next Shift</div>
                </div>
                <span className="badge badge--blue">IN PROGRESS</span>
              </div>

              <div className="activity-row">
                <Clock style={{ width: 16, height: 16, color: '#94a3b8' }} />
                <div className="activity-row__info">
                  <div className="activity-row__code">ACT-P15-SHUT · Pier-15</div>
                  <div className="activity-row__title">Pier 15 Shuttering &amp; Rebar Prep</div>
                  <div className="activity-row__dates">Scheduled: Tomorrow</div>
                </div>
                <span className="badge badge--grey">NOT STARTED</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
