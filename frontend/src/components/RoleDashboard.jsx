import React, { useState } from 'react';
import {
  Sun,
  Mic,
  Send,
  AlertOctagon,
  ShieldCheck,
  Package,
  MinusCircle,
  Users,
  Target,
  Check,
  BadgeCheck,
  GitBranch,
  GitCommit,
  CalendarRange,
  Upload,
  BellRing,
  Shield,
  ShoppingCart,
  Activity,
  Eye,
  Ruler,
} from 'lucide-react';
import { ROLE_DEFINITIONS } from '../constants/roles';

export default function RoleDashboard({
  currentRole,
  isHi,
  safetyAlerts,
  fieldLogs,
  musters,
  materials,
  purchaseRequests,
  activities,
  commits,
  hindrances,
  wbsTree = [],
  overallProgress,
  onVerifyLogDirectly,
  onVerifyMuster,
  onRespondSafetyAlert,
  onApprovePR,
  onSubmitSupervisorReport,
  onSubmitRoleMaterialConsumption,
  onSubmitRoleSafetyAlert,
  onSubmitGangMuster,
  onOpenCommitModal,
  onOpenImportModal,
  onOpenTraceability,
}) {
  const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.PLANNING_ENGINEER;

  const [showWbsTree, setShowWbsTree] = useState(false);

  // Local state for forms inside the role dashboard
  const [supText, setSupText] = useState('');
  const [matId, setMatId] = useState(materials[0]?.material_id || '');
  const [matQty, setMatQty] = useState('');
  const [matRef, setMatRef] = useState('Daily Pier Pour');

  // Safety local state
  const [safetyLoc, setSafetyLoc] = useState('Pier 15');
  const [safetySev, setSafetySev] = useState('CRITICAL_STOP_WORK');
  const [safetyDesc, setSafetyDesc] = useState('Loose scaffolding clamp. Immediate fall hazard.');

  // Gang leader labour counters
  const [unskilled, setUnskilled] = useState(12);
  const [semiSkilled, setSemiSkilled] = useState(6);
  const [skilled, setSkilled] = useState(4);

  const totalWorkers = unskilled + semiSkilled + skilled;
  const totalWage = unskilled * 650 + semiSkilled * 850 + skilled * 1200;

  const handleSupSubmit = (e) => {
    e.preventDefault();
    if (!supText.trim()) return;
    onSubmitSupervisorReport(supText.trim());
    setSupText('');
  };

  const handleMatSubmit = (e) => {
    e.preventDefault();
    const qty = parseFloat(matQty);
    if (!qty || qty <= 0) return;
    onSubmitRoleMaterialConsumption(matId || materials[0]?.material_id, qty, matRef);
    setMatQty('');
  };

  const handleSafetySubmit = (e) => {
    e.preventDefault();
    if (!safetyDesc.trim()) return;
    onSubmitRoleSafetyAlert(safetyLoc, safetySev, safetyDesc);
    setSafetyDesc('');
  };

  const handleMusterSubmit = () => {
    onSubmitGangMuster('Raj Structural Formwork Gang #1', unskilled, semiSkilled, skilled);
  };

  const activeStops = safetyAlerts.filter((a) => a.status === 'SENT_TO_SUPERVISOR');
  const pendingLogs = fieldLogs.filter((l) => l.verification_status === 'PENDING');
  const pendingMusters = musters.filter((m) => m.status === 'PENDING_VERIFICATION');
  const pendingPRs = purchaseRequests.filter((p) => p.status === 'PENDING_PM_APPROVAL');

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      {/* Greeting Banner */}
      <div className="today-banner">
        <div className="today-banner__label">
          <Sun style={{ width: 14, height: 14, color: '#f59e0b' }} />
          <span>{isHi ? 'आज का कार्य' : "TODAY'S WORK QUEUE"}</span>
        </div>
        <div className="today-banner__title">
          {isHi ? `नमस्ते ${currentDef.name}` : `Hello, ${currentDef.name}`} —{' '}
          <span style={{ color: '#1c64f2' }}>
            {isHi ? 'इन कार्यों पर ध्यान दें:' : 'here is what needs your action:'}
          </span>
        </div>
        <div className="today-banner__meta">
          {currentDef.designation} · {currentDef.dept} · {currentDef.scope}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
        {/* ==================================================== */}
        {/* 1. SITE SUPERVISOR */}
        {/* ==================================================== */}
        {currentRole === 'SITE_SUPERVISOR' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            {/* Field Report Submission */}
            <div className={`card ${activeStops.length > 0 ? 'card--danger' : ''}`}>
              <div className="card-header">
                <div className="card-title">
                  <Mic style={{ width: 16, height: 16, color: '#1c64f2' }} />
                  {isHi ? '1. फील्ड रिपोर्ट जमा करें (हिंग्लिश / आवाज)' : '1. Submit Field Report (Hinglish / Voice)'}
                </div>
                <span className="badge badge--blue">{isHi ? 'प्राथमिक कार्य' : 'Primary Task'}</span>
              </div>
              <div className="card-body">
                <p style={{ fontSize: '0.8125rem', color: '#475569', marginBottom: '0.75rem' }}>
                  {isHi
                    ? 'हिंग्लिश या आवाज में कहें — AI सीधे WBS से जोड़ देगा।'
                    : 'Type or dictate in everyday Hinglish. AI maps to the correct WBS activity.'}
                </p>
                <textarea
                  rows={3}
                  value={supText}
                  onChange={(e) => setSupText(e.target.value)}
                  className="form-control"
                  placeholder={
                    isHi
                      ? 'उदा. पियर 14 की शटरिंग 4 बजे पूरी हो गई, बारिश के कारण कंक्रीट नहीं हुआ।'
                      : 'e.g. Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua.'
                  }
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() =>
                      setSupText(
                        'Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua.'
                      )
                    }
                    className="btn btn-ghost btn-sm"
                  >
                    Pier 14 Preset
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSupText(
                        'Pile P1 tremie concrete pouring 40 m3 complete ho gaya, mixer pump mast chal raha tha.'
                      )
                    }
                    className="btn btn-ghost btn-sm"
                  >
                    Pile P1 Preset
                  </button>
                  <button
                    type="button"
                    onClick={handleSupSubmit}
                    className="btn btn-primary"
                    style={{ marginLeft: 'auto' }}
                  >
                    <Send style={{ width: 15, height: 15 }} />
                    {isHi ? 'AI से प्रोसेस करें' : 'Send to AI'}
                  </button>
                </div>
              </div>
            </div>

            {/* Stop-Work Notice Queue */}
            {activeStops.length > 0 ? (
              <div className="stopwork-card">
                <div className="stopwork-header">
                  <div className="stopwork-header__icon">
                    <AlertOctagon style={{ width: 20, height: 20, color: 'white' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: '#9b1c1c' }}>
                      {isHi ? 'तत्काल: कार्य-रोक नोटिस' : 'URGENT: Stop-Work Notices Require Response'}
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: '#7f1d1d' }}>
                      {activeStops.length} {isHi ? 'सक्रिय नोटिस — प्रतिक्रिया आवश्यक' : 'active notice(s) — response required'}
                    </div>
                  </div>
                </div>
                {activeStops.map((a) => (
                  <div key={a.alert_id} className="queue-item queue-item--urgent" style={{ marginTop: '0.75rem' }}>
                    <div className="queue-item__header">
                      <div className="queue-item__title">
                        {a.alert_id} — @ {a.location_tag || 'Site'}
                      </div>
                      <span className="badge badge--red">{a.severity.replace(/_/g, ' ')}</span>
                    </div>
                    <div className="queue-item__body">{a.description}</div>
                    <div className="queue-item__actions">
                      <button
                        onClick={() => onRespondSafetyAlert(a.alert_id, 'RESOLVE_LOCALLY')}
                        className="btn btn-ghost btn-sm"
                      >
                        {isHi ? 'साइट पर हल किया' : 'Resolve on Site'}
                      </button>
                      <button
                        onClick={() => onRespondSafetyAlert(a.alert_id, 'ESCALATE_TO_PLANNER')}
                        className="btn btn-danger btn-sm"
                      >
                        {isHi ? 'योजना अभियंता को भेजें' : 'Escalate to Planner'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card card--success">
                <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <ShieldCheck style={{ width: 24, height: 24, color: '#057a55', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 700, color: '#065f46' }}>
                      {isHi ? 'कोई सक्रिय कार्य-रोक नोटिस नहीं।' : 'No active stop-work notices.'}
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: '#059669' }}>
                      {isHi ? 'साइट सुरक्षित है — काम जारी रखें।' : 'Site is clear. Continue operations.'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Log Daily Consumption */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">
                  <Package style={{ width: 16, height: 16, color: '#057a55' }} />
                  {isHi ? '3. आज की सामग्री खपत दर्ज करें' : '3. Log Daily Material Consumption'}
                </div>
                <span className="badge badge--green">{isHi ? 'दैनिक स्टॉक लेजर' : 'Daily Ledger'}</span>
              </div>
              <div className="card-body">
                <p style={{ fontSize: '0.8125rem', color: '#475569', marginBottom: '0.75rem' }}>
                  {isHi
                    ? 'कंक्रीटिंग या रीबार में उपयोग दर्ज करें। थ्रेशोल्ड से कम होने पर ऑटो PR उठेगा।'
                    : 'Log cement, rebar, or aggregate used. Auto-triggers purchase request when stock falls below minimum threshold.'}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.5rem' }}>
                  <select
                    value={matId}
                    onChange={(e) => setMatId(e.target.value)}
                    className="form-control"
                  >
                    {materials.map((m) => (
                      <option key={m.material_id} value={m.material_id}>
                        {m.name} ({m.unit_of_measure}) — Current: {m.current_stock}
                      </option>
                    ))}
                  </select>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <input
                      type="number"
                      value={matQty}
                      onChange={(e) => setMatQty(e.target.value)}
                      placeholder={isHi ? 'मात्रा (उदा. 20 MT)' : 'Quantity (e.g. 20 MT)'}
                      className="form-control"
                    />
                    <input
                      type="text"
                      value={matRef}
                      onChange={(e) => setMatRef(e.target.value)}
                      placeholder={isHi ? 'स्थान / कार्य (पियर 14)' : 'Ref (e.g. Pier 14 pour)'}
                      className="form-control"
                    />
                  </div>
                  <button onClick={handleMatSubmit} className="btn btn-success">
                    <MinusCircle style={{ width: 15, height: 15 }} />
                    {isHi ? 'खपत दर्ज करें' : 'Record Consumption'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* 2. GANG LEADER */}
        {/* ==================================================== */}
        {currentRole === 'GANG_LEADER' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">
                  <Users style={{ width: 16, height: 16, color: '#1c64f2' }} />
                  {isHi ? 'दैनिक श्रमिक हाजिरी (मस्टर फॉर्म)' : '1. Submit Daily Labour Attendance (Muster)'}
                </div>
                <span className="badge badge--blue">{isHi ? 'आज का काम' : 'Primary Action'}</span>
              </div>
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                  {/* Unskilled Counter */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
                        {isHi ? 'अकुशल — मजदूर / बेलदार' : 'Unskilled — Mazdoor / Beldar'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹650 / day</div>
                    </div>
                    <div className="counter-wrap">
                      <button
                        type="button"
                        onClick={() => setUnskilled(Math.max(0, unskilled - 1))}
                        className="counter-btn"
                      >
                        −
                      </button>
                      <span className="counter-display">{unskilled}</span>
                      <button
                        type="button"
                        onClick={() => setUnskilled(unskilled + 1)}
                        className="counter-btn"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Semi-Skilled Counter */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
                        {isHi ? 'अर्ध-कुशल — हेल्पर / शटरिंग' : 'Semi-Skilled — Helper / Shuttering'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹850 / day</div>
                    </div>
                    <div className="counter-wrap">
                      <button
                        type="button"
                        onClick={() => setSemiSkilled(Math.max(0, semiSkilled - 1))}
                        className="counter-btn"
                      >
                        −
                      </button>
                      <span className="counter-display">{semiSkilled}</span>
                      <button
                        type="button"
                        onClick={() => setSemiSkilled(semiSkilled + 1)}
                        className="counter-btn"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Skilled Counter */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
                        {isHi ? 'कुशल — मिस्त्री / बारबेंडर / क्रेन' : 'Skilled — Mistri / Bar-Bender / Crane'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹1,200 / day</div>
                    </div>
                    <div className="counter-wrap">
                      <button
                        type="button"
                        onClick={() => setSkilled(Math.max(0, skilled - 1))}
                        className="counter-btn"
                      >
                        −
                      </button>
                      <span className="counter-display">{skilled}</span>
                      <button
                        type="button"
                        onClick={() => setSkilled(skilled + 1)}
                        className="counter-btn"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Calculation Summary */}
                <div style={{ background: '#f0fdf4', border: '1px solid #6ee7b7', borderRadius: 8, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#065f46' }}>
                      {isHi ? 'कुल श्रमिक संख्या' : 'Total Headcount'}
                    </div>
                    <div style={{ fontSize: '1.125rem', fontWeight: 800, color: '#065f46' }}>
                      {totalWorkers} Workers
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#065f46' }}>
                      {isHi ? 'दैनिक मजदूरी' : 'Calculated Daily Wage'}
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#047857' }}>
                      ₹{totalWage.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>

                <button onClick={handleMusterSubmit} className="btn btn-success" style={{ width: '100%' }}>
                  <Send style={{ width: 16, height: 16 }} />
                  {isHi ? 'योजना अभियंता को मस्टर भेजें' : 'Submit Muster to Planning Engineer'}
                </button>
              </div>
            </div>

            {/* Recent Musters */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">
                  <BadgeCheck style={{ width: 15, height: 15, color: '#057a55' }} />
                  {isHi ? 'हाल के मस्टर और भुगतान स्थिति' : 'Recent Musters & Payment Status'}
                </div>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {musters.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state__title">
                      {isHi ? 'कोई मस्टर नहीं मिला' : 'No muster records yet'}
                    </div>
                  </div>
                ) : (
                  musters.slice(0, 4).map((m) => {
                    const approved = m.status === 'APPROVED_FOR_PAYMENT';
                    return (
                      <div key={m.muster_id} className="queue-item">
                        <div className="queue-item__header">
                          <div className="queue-item__title">
                            {m.gang_name} — {m.muster_date}
                          </div>
                          <span className={`badge ${approved ? 'badge--green' : 'badge--amber'}`}>
                            {approved ? 'Payment Approved' : 'Pending Sign-Off'}
                          </span>
                        </div>
                        <div className="queue-item__meta">
                          <span>{m.unskilled_count}U / {m.semi_skilled_count}SS / {m.skilled_count}S</span>
                          <span style={{ fontWeight: 700, color: approved ? '#047857' : '#d97706' }}>
                            ₹{m.total_wage_amount?.toLocaleString()}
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

        {/* ==================================================== */}
        {/* 3. PLANNING ENGINEER */}
        {/* ==================================================== */}
        {currentRole === 'PLANNING_ENGINEER' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            {/* AI Field Match Review Queue */}
            <div className={`card ${pendingLogs.length > 0 ? 'card--warning' : ''}`}>
              <div className="card-header">
                <div className="card-title">
                  <Target style={{ width: 16, height: 16, color: '#d97706' }} />
                  {isHi ? '1. AI फील्ड मैच सत्यापन कतार' : '1. AI Field Match Review Queue'}
                </div>
                <span className={`badge ${pendingLogs.length > 0 ? 'badge--amber' : 'badge--green'}`}>
                  {pendingLogs.length} {isHi ? 'लंबित' : 'Pending'}
                </span>
              </div>
              <div className="card-body">
                {pendingLogs.length === 0 ? (
                  <div className="empty-state">
                    <Check style={{ width: 32, height: 32, color: '#059669', margin: '0 auto' }} />
                    <div className="empty-state__title">
                      {isHi ? 'सभी रिपोर्ट सत्यापित हैं।' : 'No pending field reports.'}
                    </div>
                    <div className="empty-state__body">
                      {isHi ? 'नई रिपोर्ट आने पर यहाँ दिखेगी।' : 'Switch to Site Supervisor tab to test the AI ingestion pipeline.'}
                    </div>
                  </div>
                ) : (
                  pendingLogs.map((l) => (
                    <div key={l.log_id} className="queue-item" style={{ marginBottom: '0.5rem' }}>
                      <div className="queue-item__header">
                        <div className="queue-item__title">{l.activity_title || 'Unlinked Report'}</div>
                        <span className="badge badge--blue">
                          {Math.round((l.confidence_score || 0.85) * 100)}% Match
                        </span>
                      </div>
                      <div className="field-log-item__text">"{l.raw_input_text}"</div>
                      <div className="queue-item__meta">
                        <span>By: <strong>{l.logged_by_name || l.logged_by}</strong></span>
                      </div>
                      <div className="queue-item__actions">
                        <button
                          onClick={() => onVerifyLogDirectly(l.log_id, true)}
                          className="btn btn-success btn-sm"
                        >
                          <Check style={{ width: 14, height: 14 }} />
                          {isHi ? 'स्वीकार करें' : 'Accept & Update %'}
                        </button>
                        <button
                          onClick={() => onVerifyLogDirectly(l.log_id, false)}
                          className="btn btn-ghost btn-sm"
                          style={{ color: '#c81e1e', borderColor: '#fca5a5' }}
                        >
                          {isHi ? 'अस्वीकार' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Labour Wage Sign-Off Queue */}
            <div className={`card ${pendingMusters.length > 0 ? 'card--warning' : ''}`}>
              <div className="card-header">
                <div className="card-title">
                  <BadgeCheck style={{ width: 16, height: 16, color: '#d97706' }} />
                  {isHi ? '2. श्रमिक मस्टर भुगतान अनुमोदन' : '2. Labour Wage Sign-Off Queue'}
                </div>
                <span className={`badge ${pendingMusters.length > 0 ? 'badge--amber' : 'badge--green'}`}>
                  {pendingMusters.length} {isHi ? 'लंबित' : 'Pending'}
                </span>
              </div>
              <div className="card-body">
                {pendingMusters.length === 0 ? (
                  <div className="empty-state" style={{ padding: '1.5rem' }}>
                    <div className="empty-state__title">
                      {isHi ? 'कोई मस्टर अनुमोदन लंबित नहीं।' : 'No muster sign-offs pending.'}
                    </div>
                  </div>
                ) : (
                  pendingMusters.map((m) => (
                    <div key={m.muster_id} className="queue-item" style={{ marginBottom: '0.5rem' }}>
                      <div className="queue-item__header">
                        <div className="queue-item__title">
                          {m.gang_name} — {m.muster_date}
                        </div>
                        <span style={{ fontSize: '1.125rem', fontWeight: 800, color: '#047857' }}>
                          ₹{m.total_wage_amount?.toLocaleString()}
                        </span>
                      </div>
                      <div className="queue-item__meta">
                        <span>{m.unskilled_count} Unskilled / {m.semi_skilled_count} Semi / {m.skilled_count} Skilled</span>
                      </div>
                      <div className="queue-item__actions">
                        <button
                          onClick={() => onVerifyMuster(m.muster_id, true)}
                          className="btn btn-success btn-sm"
                        >
                          <Check style={{ width: 14, height: 14 }} />
                          {isHi ? 'भुगतान स्वीकृत' : 'Sign-Off for Payment'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Quick Actions & WBS Explorer */}
            <div className="card card--info">
              <div className="card-header">
                <div className="card-title">
                  <GitBranch style={{ width: 15, height: 15, color: '#1e40af' }} />
                  {isHi ? '3. शेड्यूल कार्य' : '3. Schedule & WBS Controls'}
                </div>
              </div>
              <div className="card-body">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: showWbsTree ? '1rem' : 0 }}>
                  <button onClick={onOpenCommitModal} className="btn btn-primary btn-sm">
                    <GitCommit style={{ width: 14, height: 14 }} />
                    {isHi ? 'शेड्यूल संशोधन' : 'Create Revision'}
                  </button>
                  <button onClick={() => setShowWbsTree(!showWbsTree)} className="btn btn-ghost btn-sm">
                    <CalendarRange style={{ width: 14, height: 14 }} />
                    {showWbsTree ? (isHi ? 'WBS छुपाएं' : 'Hide WBS') : (isHi ? 'WBS देखें' : 'View WBS Hierarchy')}
                  </button>
                  <button onClick={onOpenImportModal} className="btn btn-ghost btn-sm">
                    <Upload style={{ width: 14, height: 14 }} />
                    {isHi ? 'शेड्यूल आयात' : 'Import Schedule'}
                  </button>
                </div>

                {showWbsTree && (
                  <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
                      Master WBS Tree &amp; Linked Activities
                    </div>
                    {wbsTree.map((root) => (
                      <div key={root.node_id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.8125rem', color: '#0f172a' }}>
                            {root.wbs_code} — {root.title}
                          </span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#057a55' }}>
                            {root.aggregated_progress_percent}%
                          </span>
                        </div>
                        {root.activities?.length > 0 && (
                          <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            {root.activities.map((a) => (
                              <div
                                key={a.activity_id}
                                onClick={() => onOpenTraceability(a.activity_id)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '0.375rem 0.5rem',
                                  background: 'white',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: 4,
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                }}
                                title="Click to view 360° traceability"
                              >
                                <span>{a.code} — {a.title}</span>
                                <span style={{ fontWeight: 700, color: a.actual_progress_percentage === 100 ? '#057a55' : '#1c64f2' }}>
                                  {a.actual_progress_percentage}% ({a.status})
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* 4. SAFETY OFFICER */}
        {/* ==================================================== */}
        {currentRole === 'SAFETY_OFFICER' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            <div className="stopwork-card">
              <div className="stopwork-header">
                <div className="stopwork-header__icon">
                  <AlertOctagon style={{ width: 22, height: 22, color: 'white' }} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: '#9b1c1c' }}>
                    {isHi ? 'डिजिटल कार्य-रोक नोटिस जारी करें' : 'Issue Digital Stop-Work / Hazard Notice'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#7f1d1d' }}>
                    {isHi ? 'सुपरवाइजर को सीधे भेजा जाएगा।' : "Dispatched directly to Site Supervisor's queue."}
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label">{isHi ? 'स्थान / पियर' : 'Affected Location / Pier'}</label>
                  <input
                    type="text"
                    value={safetyLoc}
                    onChange={(e) => setSafetyLoc(e.target.value)}
                    className="form-control"
                  />
                </div>
                <div>
                  <label className="form-label">{isHi ? 'गंभीरता स्तर' : 'Severity Level'}</label>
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
                  <label className="form-label">{isHi ? 'दोष/खतरे का विवरण' : 'Defect / Hazard Description'}</label>
                  <textarea
                    rows={2}
                    value={safetyDesc}
                    onChange={(e) => setSafetyDesc(e.target.value)}
                    className="form-control"
                    placeholder="e.g. Loose scaffolding clamp. Immediate fall risk."
                  />
                </div>
                <button onClick={handleSafetySubmit} className="btn-stop-work" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', width: '100%' }}>
                  <BellRing style={{ width: 20, height: 20 }} />
                  {isHi ? 'सुपरवाइजर को नोटिस भेजें' : 'Dispatch Alert to Site Supervisor'}
                </button>
              </div>
            </div>

            {/* Active Site Hazards */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">
                  <Shield style={{ width: 15, height: 15 }} />
                  {isHi ? 'सक्रिय साइट खतरे' : 'Active Site Hazards'}
                </div>
                <span className={`badge ${safetyAlerts.length > 0 ? 'badge--red' : 'badge--green'}`}>
                  {safetyAlerts.length} {isHi ? 'सक्रिय' : 'Active'}
                </span>
              </div>
              <div className="card-body">
                {safetyAlerts.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state__title">
                      {isHi ? 'कोई सक्रिय खतरा नहीं।' : 'No active hazards.'}
                    </div>
                  </div>
                ) : (
                  safetyAlerts.map((a) => (
                    <div key={a.alert_id} className={`queue-item ${a.severity === 'CRITICAL_STOP_WORK' ? 'queue-item--urgent' : ''}`} style={{ marginBottom: '0.5rem' }}>
                      <div className="queue-item__header">
                        <span className="queue-item__title">{a.alert_id} — {a.location_tag || 'Site'}</span>
                        <span className={`badge ${a.severity === 'CRITICAL_STOP_WORK' ? 'badge--red' : 'badge--amber'}`}>
                          {a.severity.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="queue-item__body">{a.description}</div>
                      <div className="queue-item__meta">
                        <span>Status: <strong>{a.status.replace(/_/g, ' ')}</strong></span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* 5. PROJECT MANAGER */}
        {/* ==================================================== */}
        {currentRole === 'PROJECT_MANAGER' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            <div className={`card ${pendingPRs.length > 0 ? 'card--warning' : ''}`}>
              <div className="card-header">
                <div className="card-title">
                  <ShoppingCart style={{ width: 16, height: 16, color: '#d97706' }} />
                  {isHi ? '1. सामग्री खरीद अनुमोदन (वित्तीय)' : '1. Material Purchase Request Approvals'}
                </div>
                <span className={`badge ${pendingPRs.length > 0 ? 'badge--amber' : 'badge--green'}`}>
                  {pendingPRs.length} {isHi ? 'लंबित' : 'Pending'}
                </span>
              </div>
              <div className="card-body">
                {pendingPRs.length === 0 ? (
                  <div className="empty-state" style={{ padding: '1.5rem' }}>
                    <Check style={{ width: 32, height: 32, color: '#059669', margin: '0 auto' }} />
                    <div className="empty-state__title">
                      {isHi ? 'सभी खरीद अनुरोध स्वीकृत हैं।' : 'No pending purchase approvals.'}
                    </div>
                  </div>
                ) : (
                  pendingPRs.map((r) => (
                    <div key={r.request_id} className="queue-item" style={{ marginBottom: '0.5rem' }}>
                      <div className="queue-item__header">
                        <div className="queue-item__title">{r.material_name}</div>
                        <span style={{ fontSize: '1.125rem', fontWeight: 800, color: '#c81e1e' }}>
                          ₹{r.estimated_cost?.toLocaleString()}
                        </span>
                      </div>
                      <div className="queue-item__body">{r.trigger_reason}</div>
                      <div className="queue-item__meta">
                        <span>{r.requested_quantity} {r.unit_of_measure}</span>
                        <span className="text-muted">{r.request_id}</span>
                      </div>
                      <div className="queue-item__actions">
                        <button
                          onClick={() => onApprovePR(r.request_id, true)}
                          className="btn btn-success btn-sm"
                        >
                          <Check style={{ width: 14, height: 14 }} />
                          {isHi ? 'अनुमोदन दें — PO जारी करें' : 'Approve & Issue PO'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">
                  <Activity style={{ width: 15, height: 15, color: '#1c64f2' }} />
                  {isHi ? '2. परियोजना संचालन' : '2. Site Operations Status'}
                </div>
              </div>
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div style={{ textAlign: 'center', padding: '0.875rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      {isHi ? 'भौतिक प्रगति' : 'Physical Progress'}
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a' }}>
                      {overallProgress}%
                    </div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '0.875rem', background: '#f0fdf4', border: '1px solid #6ee7b7', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: '#065f46' }}>
                      {isHi ? 'बजट आवंटन' : 'Budget Status'}
                    </div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#047857' }}>
                      ₹18.5 Cr — Adequate
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button onClick={() => onOpenCommitModal()} className="btn btn-primary btn-sm">
                    <GitCommit style={{ width: 14, height: 14 }} />
                    {isHi ? 'शेड्यूल संशोधन' : 'Schedule Revision'}
                  </button>
                  <button onClick={() => onOpenTraceability(activities[0]?.activity_id || 'ACT-P14-POUR')} className="btn btn-ghost btn-sm">
                    <Activity style={{ width: 14, height: 14 }} />
                    {isHi ? '360° ट्रैसेबिलिटी' : '360° Traceability'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* 6. EXECUTIVE CLIENT */}
        {/* ==================================================== */}
        {currentRole === 'EXECUTIVE_CLIENT' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            <div className="card card--success">
              <div className="card-header">
                <div className="card-title">
                  <ShieldCheck style={{ width: 16, height: 16, color: '#057a55' }} />
                  {isHi ? 'कार्यकारी प्रगति और माइलस्टोन ऑडिट' : 'Executive Progress & Milestone Audit'}
                </div>
                <span className="badge badge--green">{isHi ? 'टैम्पर-प्रूफ' : 'Tamper-Proof Audit'}</span>
              </div>
              <div className="card-body">
                <p style={{ fontSize: '0.875rem', color: '#065f46', marginBottom: '1rem' }}>
                  {isHi
                    ? 'यह डेटा केवल सत्यापित फील्ड लॉग्स से आता है। शून्य मैनुअल प्रविष्टि।'
                    : 'All metrics are rolled up exclusively from planner-verified field logs. Zero manual entry.'}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div style={{ textAlign: 'center', padding: '1rem', background: '#f0fdf4', border: '1px solid #6ee7b7', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: '#065f46' }}>
                      {isHi ? 'आधार रेखा' : 'Baseline Status'}
                    </div>
                    <div style={{ fontWeight: 800, color: '#047857', marginTop: '0.25rem' }}>
                      V1.0 Locked
                    </div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1rem', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: '#1e40af' }}>
                      {isHi ? 'ऑडिट प्रतिबद्धताएं' : 'Audit Commits'}
                    </div>
                    <div style={{ fontWeight: 800, color: '#1e40af', marginTop: '0.25rem' }}>
                      {commits.length} Commits
                    </div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1rem', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: '#92400e' }}>
                      {isHi ? 'वैधानिक देरी' : 'Statutory Delays'}
                    </div>
                    <div style={{ fontWeight: 800, color: '#92400e', marginTop: '0.25rem' }}>
                      {hindrances.length} Recorded
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onOpenTraceability(activities[0]?.activity_id || 'ACT-P14-SHUT')}
                  className="btn btn-primary btn-sm"
                >
                  <Eye style={{ width: 14, height: 14 }} />
                  {isHi ? '360° ट्रेसेबिलिटी देखें' : 'View Activity 360° Traceability'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* 7. DESIGN ENGINEER */}
        {/* ==================================================== */}
        {currentRole === 'DESIGN_ENGINEER' && (
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Ruler style={{ width: 16, height: 16, color: '#1c64f2' }} />
                {isHi ? 'संरचनात्मक गतिविधि समीक्षा एवं IFC अनुमोदन' : 'Structural Activity Review & IFC Approval Queue'}
              </div>
            </div>
            <div className="card-body">
              <p style={{ fontSize: '0.8125rem', color: '#475569', marginBottom: '1rem' }}>
                {isHi
                  ? 'सत्यापित फील्ड निष्पादन को अनुमोदित ड्राइंग और सहिष्णुता के विरुद्ध जांचें।'
                  : 'Review verified field execution against approved structural drawings, tolerances, and specifications.'}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.5rem' }}>
                {activities.slice(0, 5).map((act) => (
                  <div
                    key={act.activity_id}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}
                  >
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', fontFamily: 'monospace' }}>
                        {act.code}
                      </div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
                        {act.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        {act.spatial_tag || 'Site-Wide'} · Target: {act.planned_quantity} {act.quantity_unit}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '1.125rem', fontWeight: 800, color: '#0f172a' }}>
                        {act.actual_progress_percentage || 0}%
                      </span>
                      <button
                        onClick={() => onOpenTraceability(act.activity_id)}
                        className="btn btn-ghost btn-sm"
                      >
                        <Eye style={{ width: 13, height: 13 }} /> 360°
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
