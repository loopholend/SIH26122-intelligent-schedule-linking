import React, { useState, useEffect, useCallback } from 'react';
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
  BarChart3,
} from 'lucide-react';
import { ROLE_DEFINITIONS, ROLE_MENU_ITEMS, toCanonicalRole } from '../constants/roles';
import NegativeValueAlertModal from './modals/NegativeValueAlertModal';
import { api } from '../api/client';

export default function SingleTaskWorkspace({
  currentRole,
  currentView,
  permittedViewsOverride,
  isHi,
  currentProjectId,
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
  onPeReviewPR,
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
  refreshAllData,
  showToast,
  onSelectView,
}) {
  const canonicalRole = toCanonicalRole(currentRole);
  const currentDef = ROLE_DEFINITIONS[canonicalRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
  const permittedItems = ROLE_MENU_ITEMS[canonicalRole] || [];
  const clientPermittedViews = permittedItems.map((item) => item.id);
  const permittedViews = Array.isArray(permittedViewsOverride) && permittedViewsOverride.length > 0
    ? clientPermittedViews.filter((id) => permittedViewsOverride.includes(id))
    : clientPermittedViews;
  const isViewPermitted = permittedViews.length > 0 && permittedViews.includes(currentView);

  // Negative Value & Invalid Stock Operation Alert Modal State
  const [isNegativeModalOpen, setIsNegativeModalOpen] = useState(false);
  const [negativeModalTitle, setNegativeModalTitle] = useState('Negative Value Blocked');
  const [negativeModalMsg, setNegativeModalMsg] = useState('');

  const triggerNegativeAlert = (msg, title = 'Negative Value Blocked') => {
    setNegativeModalTitle(title);
    setNegativeModalMsg(
      msg || 'Invalid Numeric Input: Values and quantities cannot be negative. Please enter a valid non-negative number (≥ 0).'
    );
    setIsNegativeModalOpen(true);
  };

  const blockNegativeKey = (e) => {
    if (e.key === '-' || e.key === 'e' || e.key === '+' || e.key === 'E') {
      e.preventDefault();
      triggerNegativeAlert();
    }
  };

  // Gang Leader Custom Labor Types State
  const [customLaborList, setCustomLaborList] = useState([]);
  const [customCounts, setCustomCounts] = useState({});
  const [showAddTradeForm, setShowAddTradeForm] = useState(false);
  const [newTradeName, setNewTradeName] = useState('');
  const [newTradeWage, setNewTradeWage] = useState('');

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

  // Local state for Planning Engineer Material Reorder Reviews
  const [peAdjustedQuantities, setPeAdjustedQuantities] = useState({});
  const [peNotesMap, setPeNotesMap] = useState({});

  // Live state for Department Budget allocation (PM & Minister)
  const [liveBudgets, setLiveBudgets] = useState([]);
  const [selectedDept, setSelectedDept] = useState('LABOUR');
  const [newBudgetAmt, setNewBudgetAmt] = useState('');

  useEffect(() => {
    if (materials.length > 0) {
      if (!consMatId) setConsMatId(materials[0].material_id);
      if (!restockMatId) setRestockMatId(materials[0].material_id);
    }
  }, [materials, consMatId, restockMatId]);

  // Fetch live budgets and custom labor categories strictly inside permitted role boundaries
  const fetchLiveBudgets = useCallback(() => {
    const canViewBudgets = canonicalRole === 'PROJECT_ADMIN' || canonicalRole === 'EXECUTIVE_AUDITOR';
    if (currentProjectId && canViewBudgets) {
      api.getDepartmentBudgets(currentProjectId)
        .then((b) => {
          if (Array.isArray(b)) {
            setLiveBudgets(b);
          }
        })
        .catch(() => {});
    }
  }, [currentProjectId, canonicalRole]);

  useEffect(() => {
    fetchLiveBudgets();
  }, [fetchLiveBudgets, currentView, musters.length, purchaseRequests.length]);

  useEffect(() => {
    const canViewCustomCats =
      canonicalRole === 'CREW_LEAD' ||
      canonicalRole === 'SCHEDULE_CONTROLLER' ||
      canonicalRole === 'PROJECT_ADMIN';
    if (currentProjectId && canViewCustomCats) {
      api.getCustomLaborCategories(currentProjectId)
        .then((cats) => {
          if (Array.isArray(cats)) {
            setCustomLaborList(cats);
          }
        })
        .catch(() => {});
    }
  }, [currentProjectId, canonicalRole]);

  // DB-backed state for Structural Drawings & Technical RFIs
  const [drawings, setDrawings] = useState([]);
  const [newDwgCode, setNewDwgCode] = useState('');
  const [newDwgTitle, setNewDwgTitle] = useState('');
  const [newDwgRev, setNewDwgRev] = useState('Rev 1');

  const [rfis, setRfis] = useState([]);
  const [rfiReplies, setRfiReplies] = useState({});

  const fetchDesignDocs = useCallback(() => {
    const canViewDesign =
      canonicalRole === 'DESIGN_AUTHORITY' ||
      canonicalRole === 'FIELD_REPORTER' ||
      canonicalRole === 'SCHEDULE_CONTROLLER' ||
      canonicalRole === 'PROJECT_ADMIN';
    if (!currentProjectId || !canViewDesign) return;
    api.getDrawings(currentProjectId)
      .then((rows) => {
        if (Array.isArray(rows)) setDrawings(rows);
      })
      .catch(() => {});
    api.getRfis(currentProjectId)
      .then((rows) => {
        if (Array.isArray(rows)) setRfis(rows);
      })
      .catch(() => {});
  }, [currentProjectId, canonicalRole]);

  useEffect(() => {
    if (
      currentView === 'construction-drawings' ||
      currentView === 'site-photo-verification' ||
      currentView === 'rfi-inbox'
    ) {
      fetchDesignDocs();
    }
  }, [fetchDesignDocs, currentView]);

  // Calculations for Labour Muster (including dynamic custom labor categories)
  const customTotalCount = customLaborList.reduce((acc, cat) => {
    const key = cat.category_id || cat.trade_name;
    return acc + (customCounts[key] || 0);
  }, 0);

  const customTotalWage = customLaborList.reduce((acc, cat) => {
    const key = cat.category_id || cat.trade_name;
    const cnt = customCounts[key] || 0;
    return acc + cnt * (cat.daily_wage_rate || 0);
  }, 0);

  const totalWorkers = unskilled + semiSkilled + skilled + customTotalCount;
  const totalWage = unskilled * 650 + semiSkilled * 850 + skilled * 1200 + customTotalWage;
  const overallPct = (progressData?.overall_progress_percent || 0).toFixed(1);

  // Handlers
  const handleSupSubmit = (e) => {
    e.preventDefault();
    if (!supText.trim()) return;
    onSubmitSupervisorReport(supText.trim());
    setSupText('');
  };

  const handleMatConsSubmit = async (e) => {
    e.preventDefault();
    const qty = parseFloat(consQty);
    if (isNaN(qty) || qty <= 0) {
      triggerNegativeAlert('Quantity consumed must be a valid positive number greater than 0.', 'Negative Value Blocked');
      return;
    }
    const targetMatId = consMatId || materials[0]?.material_id;
    const selectedMat = materials.find((m) => m.material_id === targetMatId);
    const availableStock = Number(selectedMat?.current_stock ?? 0);
    if (selectedMat && qty > availableStock) {
      triggerNegativeAlert(
        `Invalid Operation: Cannot deduct ${qty} ${selectedMat.unit_of_measure} from "${selectedMat.name}". Only ${availableStock} ${selectedMat.unit_of_measure} is currently available — stock cannot become negative.`,
        'Invalid Operation — Insufficient Stock'
      );
      return;
    }
    try {
      await onSubmitRoleMaterialConsumption(targetMatId, qty, consDate, consRef);
      setConsQty('');
    } catch (err) {
      triggerNegativeAlert(
        err?.message || 'Invalid operation: Deducting this quantity would push inventory stock below 0.',
        'Invalid Operation — Insufficient Stock'
      );
    }
  };

  const handleRestockSubmitForm = (e) => {
    e.preventDefault();
    const qty = parseFloat(restockQty);
    if (isNaN(qty) || qty <= 0) {
      triggerNegativeAlert('Restock quantity received must be a valid positive number greater than 0.');
      return;
    }
    onSubmitRestock(restockMatId || materials[0]?.material_id, qty, challanNo, supplierName);
    setRestockQty('');
  };

  const handleSafetySubmitForm = (e) => {
    e.preventDefault();
    if (!safetyDesc.trim()) return;
    onSubmitRoleSafetyAlert(safetyLoc, safetySev, safetyDesc);
    setSafetyDesc('');
    showToast('Stop-Work alert dispatched directly to Site Supervisor!', 'warning');
  };

  const handleAddCustomTrade = async (e) => {
    e.preventDefault();
    if (!newTradeName.trim()) return;
    const rate = parseFloat(newTradeWage);
    if (isNaN(rate) || rate < 0) {
      triggerNegativeAlert('Daily wage rate must be a valid non-negative number.');
      return;
    }
    try {
      const created = await api.createCustomLaborCategory(currentProjectId, {
        project_id: currentProjectId,
        gang_leader_id: currentDef.user_id || 'GL-001',
        trade_name: newTradeName.trim(),
        daily_wage_rate: rate,
      });
      setCustomLaborList((prev) => [...prev, created]);
      const key = created.category_id || created.trade_name;
      setCustomCounts((prev) => ({ ...prev, [key]: 1 }));
      setNewTradeName('');
      setNewTradeWage('');
      setShowAddTradeForm(false);
      showToast?.(`Custom trade "${created.trade_name}" added successfully!`, 'success');
    } catch (err) {
      showToast?.(`Failed to add custom trade: ${err.message}`, 'error');
    }
  };

  const handleCustomCountChange = (key, delta) => {
    setCustomCounts((prev) => ({
      ...prev,
      [key]: Math.max(0, (prev[key] || 0) + delta),
    }));
  };

  const handleMusterSubmitForm = (e) => {
    e.preventDefault();
    if (unskilled < 0 || semiSkilled < 0 || skilled < 0) {
      triggerNegativeAlert('Worker headcount cannot be negative.');
      return;
    }
    const customWorkers = customLaborList
      .filter((cat) => (customCounts[cat.category_id || cat.trade_name] || 0) > 0)
      .map((cat) => ({
        category_id: cat.category_id,
        trade_name: cat.trade_name,
        count: customCounts[cat.category_id || cat.trade_name] || 0,
        daily_wage_rate: cat.daily_wage_rate,
      }));
    onSubmitGangMuster(gangName, unskilled, semiSkilled, skilled, customWorkers);
  };

  const handlePeSubmitReview = (requestId) => {
    const pr = purchaseRequests.find((p) => p.request_id === requestId);
    const rawAdj = peAdjustedQuantities[requestId];
    const adjQty = parseFloat(rawAdj !== undefined && rawAdj !== '' ? rawAdj : pr?.requested_quantity);
    if (isNaN(adjQty) || adjQty <= 0) {
      triggerNegativeAlert('Adjusted quantity must be a positive number greater than zero.');
      return;
    }
    const notes = peNotesMap[requestId] || 'Approved and aligned with WBS schedule demand.';
    if (onPeReviewPR) {
      onPeReviewPR(requestId, adjQty, notes);
    }
  };

  const handleAddDeptBudget = async (e) => {
    e.preventDefault();
    const amt = parseFloat(newBudgetAmt);
    if (isNaN(amt) || amt <= 0) {
      triggerNegativeAlert('Allocation amount must be a positive number greater than 0.');
      return;
    }
    try {
      await api.allocateDepartmentBudget(currentProjectId, {
        project_id: currentProjectId,
        department: selectedDept,
        amount: amt,
      });
      showToast?.(`Allocated ₹${amt.toLocaleString('en-IN')} to ${selectedDept} department envelope!`, 'success');
      setNewBudgetAmt('');
      fetchLiveBudgets();
      refreshAllData?.();
    } catch (err) {
      showToast?.(`Allocation failed: ${err.message}`, 'error');
    }
  };

  const handleAddDrawing = async (e) => {
    e.preventDefault();
    if (!newDwgCode.trim() || !newDwgTitle.trim()) return;
    try {
      const created = await api.createDrawing(currentProjectId, {
        code: newDwgCode.trim(),
        title: newDwgTitle.trim(),
        revision: newDwgRev,
        discipline: 'Structural',
        spatial_tag: 'Site-Wide',
      });
      setDrawings((prev) => [created, ...prev]);
      setNewDwgCode('');
      setNewDwgTitle('');
      showToast?.(`Drawing ${created.code} (${created.revision}) saved to DB & linked!`, 'success');
    } catch (err) {
      showToast?.(`Drawing upload failed: ${err.message}`, 'error');
    }
  };

  const handleInspectDrawing = async (drawingId, inspectionStatus, notes) => {
    try {
      const updated = await api.inspectDrawing(drawingId, {
        inspection_status: inspectionStatus,
        inspection_notes: notes,
      });
      setDrawings((prev) => prev.map((d) => (d.drawing_id === drawingId ? updated : d)));
      showToast?.(
        inspectionStatus === 'CERTIFIED_COMPLIANT'
          ? `${updated.code} certified structurally compliant in DB!`
          : `Alignment tolerance issue flagged on ${updated.code}.`,
        inspectionStatus === 'CERTIFIED_COMPLIANT' ? 'success' : 'warning'
      );
    } catch (err) {
      showToast?.(`Inspection update failed: ${err.message}`, 'error');
    }
  };

  const handleAnswerRfi = async (rfiId) => {
    const replyText = (rfiReplies[rfiId] || '').trim();
    if (!replyText) return;
    try {
      const updated = await api.respondRfi(rfiId, replyText);
      setRfis((prev) => prev.map((r) => (r.rfi_id === rfiId ? updated : r)));
      setRfiReplies((prev) => ({ ...prev, [rfiId]: '' }));
      showToast?.(`RFI ${rfiId} response persisted and dispatched to site!`, 'success');
    } catch (err) {
      showToast?.(`RFI response failed: ${err.message}`, 'error');
    }
  };

  const addDaysIso = (isoDate, days) => {
    if (!isoDate) return '—';
    const d = new Date(`${isoDate}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return isoDate;
    d.setUTCDate(d.getUTCDate() + (days || 0));
    return d.toISOString().split('T')[0];
  };

  // Helper for sample prompt click
  const loadPrompt = (type) => {
    if (type === 0) setSupText('ACT-001: P1 Bored Piling Rig Drilling completed');
    else if (type === 1) setSupText('Aaj Pier 14 ka concrete pour complete ho gaya, around 85 cubic meters done. Quality check passed.');
    else if (type === 2) setSupText('Pier 15 shuttering delayed due to scaffolding clamp loose and heavy rain. Work stopped.');
    else if (type === 3) setSupText('Used 450 bags cement for Pier 14 pour today.');
  };

  return (
    <div className="single-task-workspace">
      {/* CBAC Boundary Enforcement Guard */}
      {!isViewPermitted ? (
        <div
          className="card"
          style={{
            maxWidth: 640,
            margin: '2rem auto',
            textAlign: 'center',
            padding: '2.5rem 1.5rem',
            border: '1.5px solid #ef4444',
            background: '#ffffff',
            boxShadow: '0 10px 25px -5px rgba(239, 68, 68, 0.1)',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: '#fee2e2',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
            }}
          >
            <ShieldAlert style={{ width: 32, height: 32 }} />
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
            Access Restricted: CBAC Matrix Guard
          </div>
          <p style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: 1.5, margin: '0 auto 1.5rem', maxWidth: 460 }}>
            The active persona <strong>{currentDef.displayRole || currentDef.name}</strong> does not possess capability authorization to view <code>{currentView}</code> under the SIH26122 security matrix.
          </p>
          <button
            type="button"
            onClick={() => onSelectView && onSelectView(permittedViews[0] || 'daily-muster')}
            className="btn btn-primary"
            style={{ margin: '0 auto' }}
          >
            Return to Authorized Workspace ({permittedItems[0]?.label || 'My Workspace'})
          </button>
        </div>
      ) : (
        <>
          {/* =================================================================== */}
          {/* 1. MINISTER / GOVT CLIENT (EXECUTIVE_AUDITOR)                       */}
          {/* =================================================================== */}

          {/* View: Macro Progress Overview */}
          {currentView === 'macro-progress' && (() => {
            const sectionBars = progressData?.section_breakdown || [];
            const deptBars = progressData?.departmental_breakdown || [];
            const targetFinish = progressData?.project?.target_finish_date || '2027-12-31';
            const totalClaims = progressData?.hindrance_summary?.total_claims ?? hindrances.length;
            const totalDelayDays = progressData?.hindrance_summary?.total_delay_days
              ?? hindrances.reduce((sum, h) => sum + Number(h.estimated_delay_days || 0), 0);
            const projectedFinish = addDaysIso(targetFinish, totalDelayDays);
            const completedTasks = progressData?.completed_activities ?? 0;
            const totalTasks = progressData?.total_activities ?? 100;
            const sectionColors = ['#057a55', '#1c64f2', '#d97706', '#7c3aed', '#0d9488', '#e11d48'];

            return (
              <div className="card">
                <div className="card-header">
                  <div>
                    <div className="card-title">
                      <TrendingUp style={{ width: 18, height: 18, color: '#057a55' }} />
                      Macro Physical Progress Overview (L1/L2 Rollup)
                    </div>
                    <div className="card-subtitle">
                      Projected vs. actual physical progress aggregated strictly from verified ground DPRs ({completedTasks}/{totalTasks} Tasks Completed).
                    </div>
                  </div>
                  <span className="badge badge--green" style={{ fontSize: '0.875rem', fontWeight: 800 }}>
                    Master: {overallPct}% Complete
                  </span>
                </div>
                <div className="card-body">
                  {/* Live L1 + L2 WBS progress bars */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', marginBottom: '1.5rem' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem', fontWeight: 700, fontSize: '0.875rem' }}>
                        <span>Overall Viaduct &amp; Bridge Structure ({totalTasks} Weighted Tasks = 100.0%)</span>
                        <span style={{ color: '#057a55' }}>{overallPct}%</span>
                      </div>
                      <div className="progress-bar-track" style={{ height: 10 }}>
                        <div className="progress-bar-fill" style={{ width: `${Math.min(100, Number(overallPct))}%`, height: 10 }}></div>
                      </div>
                    </div>

                    {sectionBars.length === 0 ? (
                      <div style={{ fontSize: '0.8125rem', color: '#64748b', padding: '0.75rem', background: '#f8fafc', borderRadius: 6 }}>
                        Waiting for live WBS section rollup from backend...
                      </div>
                    ) : (
                      sectionBars.map((sec, idx) => {
                        const pct = Number(sec.progress_percent ?? 0).toFixed(1);
                        const barColor = sectionColors[idx % sectionColors.length];
                        return (
                          <div key={sec.wbs_code || sec.section_title}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem', fontWeight: 700, fontSize: '0.875rem' }}>
                              <span>{sec.section_title} ({sec.completed_count ?? 0}/{sec.activity_count ?? 0} Tasks)</span>
                              <span style={{ color: barColor }}>{pct}%</span>
                            </div>
                            <div className="progress-bar-track" style={{ height: 8 }}>
                              <div className="progress-bar-fill" style={{ width: `${Math.min(100, Number(pct))}%`, height: 8, background: barColor }}></div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* 4-Department Live Breakdown */}
                  {deptBars.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
                      {deptBars.map((d) => (
                        <div key={d.department} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '0.75rem' }}>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>
                            {d.department} Dept ({Number(d.total_weight ?? 0).toFixed(0)}% Weight)
                          </div>
                          <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', margin: '0.2rem 0' }}>
                            {Number(d.progress_percent ?? 0).toFixed(1)}%
                          </div>
                          <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                            {d.completed_count ?? 0}/{d.activity_count ?? 0} Done
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Strategic KPI Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                    <div className="stat-card">
                      <div className="stat-card__label">Contract Target Finish</div>
                      <div className="stat-card__val">{targetFinish}</div>
                      <div style={{ fontSize: '0.6875rem', color: '#057a55', fontWeight: 600 }}>Baseline Frozen in DB</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-card__label">Projected Finish Date</div>
                      <div className="stat-card__val" style={{ color: totalDelayDays > 0 ? '#d97706' : '#057a55' }}>
                        {projectedFinish}
                      </div>
                      <div style={{ fontSize: '0.6875rem', color: totalDelayDays > 0 ? '#d97706' : '#057a55', fontWeight: 600 }}>
                        {totalDelayDays > 0 ? `Variance: +${totalDelayDays} Days Delay` : 'On Baseline Schedule (0d Delay)'}
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-card__label">Contractual Delay Claims (EoT)</div>
                      <div className="stat-card__val">{totalClaims} {totalClaims === 1 ? 'Claim' : 'Claims'}</div>
                      <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                        {totalDelayDays} Statutory Days Logged
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

      {/* View: Progress by Graph (Role-Based Scoped) */}
      {currentView === 'progress-graphs' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <BarChart3 style={{ width: 18, height: 18, color: '#1c64f2' }} />
                {currentRole === 'EXECUTIVE_AUDITOR' || currentRole === 'EXECUTIVE_CLIENT'
                  ? 'Macro Physical Progress Graph (Bridge Overview)'
                  : 'Bridge Progress by Graph & Department Rollups'}
              </div>
              <div className="card-subtitle">
                {currentRole === 'EXECUTIVE_AUDITOR' || currentRole === 'EXECUTIVE_CLIENT'
                  ? 'High-level executive visual trajectory aggregated strictly from certified ground DPRs.'
                  : 'Interactive visual progress charts across 100 weighted bridge activities with departmental rollups.'}
              </div>
            </div>
            <span className="badge badge--green" style={{ fontSize: '0.875rem', fontWeight: 800 }}>
              Overall: {overallPct}%
            </span>
          </div>
          <div className="card-body">
            {/* 1. Macro Overall Progress Meter */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1.25rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
                  Overall Bridge Physical Completion (Weighted WBS)
                </div>
                <div style={{ fontWeight: 900, fontSize: '1.25rem', color: '#057a55' }}>
                  {overallPct}%
                </div>
              </div>
              <div style={{ width: '100%', height: 20, background: '#e2e8f0', borderRadius: 10, overflow: 'hidden', marginBottom: '0.75rem' }}>
                <div
                  style={{
                    width: `${Math.min(100, parseFloat(overallPct) || 0)}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #1c64f2 0%, #057a55 100%)',
                    borderRadius: 10,
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                <span>0% Ground Zero</span>
                <span>4 Departments · 100 Weighted Tasks = 100.0%</span>
                <span>100% Fully Commissioned</span>
              </div>
            </div>

            {/* If Minister / Govt Client: Show Section Breakdowns Only (Macro View) */}
            {canonicalRole === 'EXECUTIVE_AUDITOR' ? (
              <div>
                <div className="section-heading" style={{ marginBottom: '0.75rem' }}>
                  Bridge Milestone Progress Trajectories (Live L2 WBS Rollup)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                  {(progressData?.section_breakdown && progressData.section_breakdown.length > 0
                    ? progressData.section_breakdown
                    : [
                        { section_title: 'L2 WBS Foundation / Piers', progress_percent: 0.0, activity_count: 25, completed_count: 0 },
                        { section_title: 'L2 WBS Substructure', progress_percent: 0.0, activity_count: 25, completed_count: 0 },
                        { section_title: 'L2 WBS Superstructure', progress_percent: 0.0, activity_count: 15, completed_count: 0 },
                      ]
                  ).map((sec, idx) => (
                    <div key={sec.wbs_code || idx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f172a' }}>
                          {sec.section_title}
                        </div>
                        <span className="badge badge--blue">{Number(sec.progress_percent ?? 0).toFixed(1)}%</span>
                      </div>
                      <div style={{ width: '100%', height: 10, background: '#e2e8f0', borderRadius: 5, overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${Math.min(100, sec.progress_percent ?? 0)}%`,
                            height: '100%',
                            background: '#057a55',
                            borderRadius: 5,
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '0.6875rem', color: '#64748b', marginTop: '0.5rem' }}>
                        Scope: {sec.completed_count ?? 0}/{sec.activity_count ?? 0} Completed · Verified Ground Execution
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* If Project Admin or Planning Engineer: Show Full Departmental Breakdown & 100-Task Distribution */
              <div>
                {/* 2. Departmental Progress Breakdown (Civil 65%, Electrical 15%, Structural 12%, HSE 8%) */}
                <div className="section-heading" style={{ marginBottom: '0.75rem' }}>
                  Departmental Progress Rollup (100.0% Weighted Bridge Scope)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.875rem', marginBottom: '1.5rem' }}>
                  {(progressData?.departmental_breakdown && progressData.departmental_breakdown.length > 0
                    ? progressData.departmental_breakdown
                    : [
                        { department: 'Civil', total_weight: 65.0, progress_percent: 0.0, activity_count: 65, completed_count: 0, in_progress_count: 0 },
                        { department: 'Electrical', total_weight: 15.0, progress_percent: 0.0, activity_count: 15, completed_count: 0, in_progress_count: 0 },
                        { department: 'Structural', total_weight: 12.0, progress_percent: 0.0, activity_count: 12, completed_count: 0, in_progress_count: 0 },
                        { department: 'HSE', total_weight: 8.0, progress_percent: 0.0, activity_count: 8, completed_count: 0, in_progress_count: 0 },
                      ]
                  ).map((dept, i) => {
                    const colors = [
                      { bg: '#eff6ff', bar: '#2563eb', border: '#bfdbfe', text: '#1d4ed8' },
                      { bg: '#fefce8', bar: '#ca8a04', border: '#fef08a', text: '#a16207' },
                      { bg: '#f0fdf4', bar: '#16a34a', border: '#bbf7d0', text: '#15803d' },
                      { bg: '#fdf2f8', bar: '#db2777', border: '#fbcfe8', text: '#be185d' },
                    ];
                    const color = colors[i % colors.length];
                    return (
                      <div
                        key={dept.department}
                        style={{
                          background: color.bg,
                          border: `1px solid ${color.border}`,
                          borderRadius: 8,
                          padding: '1rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.375rem' }}>
                          <span style={{ fontWeight: 800, fontSize: '0.875rem', color: color.text }}>
                            {dept.department}
                          </span>
                          <span className="badge badge--grey" style={{ fontSize: '0.6875rem' }}>
                            Weight: {dept.total_weight}%
                          </span>
                        </div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', marginBottom: '0.375rem' }}>
                          {Number(dept.progress_percent ?? 0).toFixed(1)}%
                        </div>
                        <div style={{ width: '100%', height: 8, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden', marginBottom: '0.5rem' }}>
                          <div
                            style={{
                              width: `${Math.min(100, dept.progress_percent ?? 0)}%`,
                              height: '100%',
                              background: color.bar,
                              borderRadius: 4,
                              transition: 'width 0.35s ease',
                            }}
                          />
                        </div>
                        <div style={{ fontSize: '0.6875rem', color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
                          <span>{dept.activity_count} Tasks</span>
                          <span>{dept.completed_count ?? 0} Done · {dept.in_progress_count ?? 0} Active</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 3. 100-Task Status Distribution Breakdown */}
                <div className="section-heading" style={{ marginBottom: '0.75rem' }}>
                  100-Task Status Distribution Graph
                </div>
                {(() => {
                  const completed = progressData?.completed_activities
                    ?? activities?.filter((a) => a.status === 'COMPLETED').length
                    ?? 0;
                  const inProgress = progressData?.in_progress_activities
                    ?? activities?.filter((a) => a.status === 'IN_PROGRESS').length
                    ?? 0;
                  const total = progressData?.total_activities || activities?.length || 100;
                  const pending = Math.max(0, total - completed - inProgress);
                  const completedPct = total > 0 ? Math.round((completed / total) * 100) : 0;
                  const inProgressPct = total > 0 ? Math.round((inProgress / total) * 100) : 0;
                  const pendingPct = Math.max(0, 100 - completedPct - inProgressPct);

                  return (
                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem' }}>
                      <div style={{ display: 'flex', width: '100%', height: 24, borderRadius: 6, overflow: 'hidden', marginBottom: '0.75rem' }}>
                        <div
                          style={{
                            width: `${completedPct}%`,
                            background: '#057a55',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '0.6875rem',
                            fontWeight: 700,
                          }}
                          title={`Completed: ${completed} tasks (${completedPct}%)`}
                        >
                          {completedPct > 5 ? `${completedPct}%` : ''}
                        </div>
                        <div
                          style={{
                            width: `${inProgressPct}%`,
                            background: '#1c64f2',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '0.6875rem',
                            fontWeight: 700,
                          }}
                          title={`In Progress: ${inProgress} tasks (${inProgressPct}%)`}
                        >
                          {inProgressPct > 5 ? `${inProgressPct}%` : ''}
                        </div>
                        <div
                          style={{
                            width: `${pendingPct}%`,
                            background: '#94a3b8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontSize: '0.6875rem',
                            fontWeight: 700,
                          }}
                          title={`Pending / Not Started: ${pending} tasks (${pendingPct}%)`}
                        >
                          {pendingPct > 5 ? `${pendingPct}%` : ''}
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ width: 12, height: 12, background: '#057a55', borderRadius: 2 }} />
                          <span style={{ fontSize: '0.75rem', color: '#0f172a', fontWeight: 600 }}>
                            Completed: <strong>{completed} Tasks</strong>
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ width: 12, height: 12, background: '#1c64f2', borderRadius: 2 }} />
                          <span style={{ fontSize: '0.75rem', color: '#0f172a', fontWeight: 600 }}>
                            In Progress: <strong>{inProgress} Tasks</strong>
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ width: 12, height: 12, background: '#94a3b8', borderRadius: 2 }} />
                          <span style={{ fontSize: '0.75rem', color: '#0f172a', fontWeight: 600 }}>
                            Pending / Not Started: <strong>{pending} Tasks</strong>
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ width: 12, height: 12, background: '#0f172a', borderRadius: 2 }} />
                          <span style={{ fontSize: '0.75rem', color: '#0f172a', fontWeight: 600 }}>
                            Total WBS Scope: <strong>{total} Tasks</strong>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* View: Budget Summary */}
      {currentView === 'budget-summary' && (() => {
        const contractCeiling = Number(progressData?.project?.total_budget || 0);
        const totalAllocated = liveBudgets.reduce((sum, b) => sum + Number(b.allocated_amount || 0), 0);
        const totalSpent = liveBudgets.reduce((sum, b) => sum + Number(b.spent_amount || 0), 0);
        const burnRatePct = totalAllocated > 0 ? ((totalSpent / totalAllocated) * 100).toFixed(2) : '0.00';
        const hasDepleted = liveBudgets.some((b) => Number(b.remaining_amount || 0) <= 0);
        const fmtCr = (v) => `₹${(Number(v || 0) / 1e7).toFixed(2)} Cr`;
        const fmtInr = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

        return (
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">
                  <DollarSign style={{ width: 18, height: 18, color: '#057a55' }} />
                  Budget Summary &amp; Burn Rate Analysis
                </div>
                <div className="card-subtitle">
                  Live database department envelopes vs. approved wage &amp; Purchase Order spend.
                </div>
              </div>
              <span className={`badge ${hasDepleted ? 'badge--red' : 'badge--green'}`}>
                Financial Health: {hasDepleted ? 'ENVELOPE_EXHAUSTED' : 'ON_TRACK'}
              </span>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '1.25rem' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>
                    Active Departmental Budget Envelopes
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a', margin: '0.25rem 0' }}>
                    {fmtCr(totalAllocated)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#057a55' }}>
                    Exact: {fmtInr(totalAllocated)}{contractCeiling > 0 ? ` · Contract Ceiling: ${fmtCr(contractCeiling)}` : ''}
                  </div>
                </div>

                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '1.25rem' }}>
                  <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 600, textTransform: 'uppercase' }}>
                    Total Approved Spend to Date
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 900, color: '#047857', margin: '0.25rem 0' }}>
                    {fmtInr(totalSpent)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 700 }}>
                    Burn Rate: {burnRatePct}% (Physical Progress: {overallPct}%)
                  </div>
                </div>
              </div>

              <div className="section-heading">Department Envelope Allocation Breakdown</div>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Department</th>
                      <th>Sanctioned Envelope</th>
                      <th>Committed Spend</th>
                      <th>Remaining Buffer</th>
                      <th>Utilization</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveBudgets.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1.5rem' }}>
                          No department budget rows found in database.
                        </td>
                      </tr>
                    ) : (
                      liveBudgets.map((b) => {
                        const allocated = Number(b.allocated_amount || 0);
                        const spent = Number(b.spent_amount || 0);
                        const remaining = Number(b.remaining_amount ?? (allocated - spent));
                        const util = allocated > 0 ? Math.min(100, (spent / allocated) * 100) : 0;
                        const statusLabel = remaining <= 0 ? 'DEPLETED' : remaining < 500000 ? 'LOW_BUFFER' : 'ON_TRACK';
                        const badgeClass = remaining <= 0 ? 'badge--red' : remaining < 500000 ? 'badge--amber' : 'badge--green';
                        return (
                          <tr key={b.department}>
                            <td className="td-primary">{b.department}</td>
                            <td>{fmtInr(allocated)} <span style={{ fontSize: '0.7rem', color: '#64748b' }}>({fmtCr(allocated)})</span></td>
                            <td className="td-amount">{fmtInr(spent)}</td>
                            <td style={{ fontWeight: 700, color: remaining <= 0 ? '#dc2626' : '#0f172a' }}>
                              {fmtInr(remaining)}
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div style={{ width: 60, height: 6, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
                                  <div style={{ width: `${util.toFixed(1)}%`, height: '100%', background: remaining <= 0 ? '#dc2626' : '#057a55', borderRadius: 3 }}></div>
                                </div>
                                <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>{util.toFixed(2)}%</span>
                              </div>
                            </td>
                            <td>
                              <span className={`badge ${badgeClass}`}>{statusLabel}</span>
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
        );
      })()}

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

            <div className="section-heading">Active, Completed &amp; Critical Path Activities Status</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[...activities]
                .sort((a, b) =>
                  ((b.actual_progress_percentage || 0) - (a.actual_progress_percentage || 0)) ||
                  (Number(Boolean(b.is_critical_path)) - Number(Boolean(a.is_critical_path))) ||
                  String(a.code || '').localeCompare(String(b.code || ''))
                )
                .slice(0, 8)
                .map((act) => {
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
                Department Budget Envelope Allocation &amp; Exhaustion Controls
              </div>
              <div className="card-subtitle">
                Allocate and monitor financial envelopes for Labour, Civil, Electrical, and HSE departments. Payouts automatically deduct and guard against depletion.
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
                    <option value="LABOUR">LABOUR — Labour Operations Envelope</option>
                    <option value="CIVIL">CIVIL — Civil &amp; Substructure</option>
                    <option value="ELECTRICAL">ELECTRICAL — Electrical &amp; Utilities</option>
                    <option value="HSE">HSE — Health, Safety &amp; Environment</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Additional Amount (₹)</label>
                  <input
                    type="number"
                    step="1000"
                    min="0"
                    onKeyDown={blockNegativeKey}
                    required
                    value={newBudgetAmt}
                    onChange={(e) => {
                      if (parseFloat(e.target.value) < 0) {
                        triggerNegativeAlert('Budget allocation amount cannot be negative.');
                        return;
                      }
                      setNewBudgetAmt(e.target.value);
                    }}
                    placeholder="e.g. 500000"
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
                    <th>Committed / Spent</th>
                    <th>Remaining Buffer</th>
                    <th>Depletion Guard Status</th>
                  </tr>
                </thead>
                <tbody>
                  {liveBudgets.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>
                        Loading live department budget envelopes from database...
                      </td>
                    </tr>
                  ) : liveBudgets.map((b) => {
                    const isLabour = b.department === 'LABOUR';
                    const isDepleted = (b.remaining_amount || 0) <= 0;
                    const isLow = (b.remaining_amount || 0) < 500000;
                    return (
                      <tr key={b.department}>
                        <td className="td-primary">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 800 }}>{b.department}</span>
                            {isLabour && (
                              <span className="badge badge--blue" style={{ fontSize: '0.6875rem' }}>
                                Wage Auto-Deducted
                              </span>
                            )}
                          </div>
                        </td>
                        <td>₹{Number(b.allocated_amount || 0).toLocaleString('en-IN')}</td>
                        <td className="td-amount">₹{Number(b.spent_amount || 0).toLocaleString('en-IN')}</td>
                        <td style={{ fontWeight: 800, color: isDepleted ? '#dc2626' : (isLow ? '#d97706' : '#057a55') }}>
                          ₹{Number(b.remaining_amount || 0).toLocaleString('en-IN')}
                        </td>
                        <td>
                          <span className={`badge ${isDepleted ? 'badge--red' : (isLow ? 'badge--amber' : 'badge--green')}`}>
                            {isDepleted ? 'EXHAUSTED / ZERO-FLOOR LOCKED' : (isLow ? 'LOW BALANCE WARNING' : 'ADEQUATE BUFFER')}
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
                    <th>Approved / PE Quantity</th>
                    <th>PE Schedule Notes</th>
                    <th>Estimated Cost</th>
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
                      const hasPeAdjustment = pr.pe_adjusted_quantity !== null && pr.pe_adjusted_quantity !== undefined;
                      return (
                        <tr key={pr.request_id}>
                          <td className="td-mono">{pr.request_id}</td>
                          <td className="td-primary">{pr.material_name || pr.material_id}</td>
                          <td>
                            <div style={{ fontWeight: 800 }}>
                              {hasPeAdjustment ? pr.pe_adjusted_quantity : pr.requested_quantity} MT / Bags
                            </div>
                            {hasPeAdjustment && (
                              <span className="badge badge--blue" style={{ fontSize: '0.625rem', marginTop: 2 }}>
                                PE Adjusted (Orig: {pr.requested_quantity})
                              </span>
                            )}
                          </td>
                          <td style={{ fontSize: '0.8125rem', color: '#475569', maxWidth: 220 }}>
                            {pr.pe_notes || (
                              <span style={{ fontStyle: 'italic', color: '#94a3b8' }}>Low-stock trigger</span>
                            )}
                          </td>
                          <td className="td-amount">
                            ₹{(pr.estimated_cost || 450000).toLocaleString('en-IN')}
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
                              <span style={{ fontSize: '0.75rem', color: '#057a55', fontWeight: 600 }}>
                                {pr.status === 'REJECTED' ? 'Rejected' : 'PO Dispatched'}
                              </span>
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
      {currentView === 'ai-review-inbox' && (() => {
        const pendingStatuses = new Set(['SUGGESTED', 'PENDING_PLANNER', 'LOW_CONFIDENCE', 'PENDING']);
        const pendingLogs = fieldLogs.filter((l) => pendingStatuses.has(l.verification_status));
        const processedLogs = fieldLogs.filter((l) => !pendingStatuses.has(l.verification_status));

        return (
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">
                  <Sparkles style={{ width: 18, height: 18, color: '#d97706' }} />
                  AI Progress Review &amp; Triage Inbox
                </div>
                <div className="card-subtitle">
                  Ground execution DPRs matched to the 100-task bridge WBS. Partial quantities await planner confirmation; full task completions auto-update progress &amp; remain auditable below.
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className="badge badge--amber">
                  Pending Verification: {pendingLogs.length}
                </span>
                <span className="badge badge--green">
                  Applied / Audited: {processedLogs.length}
                </span>
              </div>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {pendingLogs.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '1.75rem 1rem', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <Check style={{ width: 32, height: 32, color: '#057a55', margin: '0 auto 0.5rem' }} />
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>No Pending Field Reports in Triage Queue</div>
                    <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                      Partial quantities or low-confidence matches submitted by Site Supervisors appear here for 1-click schedule linking.
                    </div>
                  </div>
                ) : (
                  pendingLogs.map((log) => (
                    <div key={log.log_id} className="queue-item">
                      <div className="queue-item__header">
                        <div className="queue-item__title">
                          {log.activity_code ? `${log.activity_code}: ` : ''}{log.activity_title || 'Unlinked Field Report'}
                          {log.activity_department && (
                            <span style={{ marginLeft: 8, fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>
                              ({log.activity_department} · +{log.activity_weight ?? 1}% WBS Weight)
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '0.375rem', alignItems: 'center' }}>
                          <span className="badge badge--amber">{log.verification_status}</span>
                          <span className="badge badge--blue">
                            {Math.round((log.confidence_score ?? 0) * 100)}% AI Match
                          </span>
                        </div>
                      </div>
                      <div style={{ fontStyle: 'italic', color: '#334155', fontSize: '0.875rem', margin: '0.5rem 0', background: 'white', padding: '0.625rem', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                        "{log.raw_input_text}"
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#475569', marginBottom: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <span>Spatial Ref: <strong>{log.spatial_reference || log.extracted_entities?.location || 'Unassigned'}</strong></span>
                        {log.quantity_reported != null && (
                          <span>Reported Qty: <strong>{log.quantity_reported} {log.extracted_entities?.quantity_unit || ''}</strong></span>
                        )}
                        <span>Current Task %: <strong>{log.activity_progress ?? 0}%</strong></span>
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

              {processedLogs.length > 0 && (
                <div style={{ marginTop: '1.5rem' }}>
                  <div className="section-heading" style={{ marginBottom: '0.75rem' }}>
                    NLP Auto-Completed &amp; Audited Execution Logs ({processedLogs.length})
                  </div>
                  <div className="table-scroll">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Activity</th>
                          <th>Site Supervisor Report</th>
                          <th>Match / Status</th>
                          <th>Task %</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {processedLogs.map((log) => (
                          <tr key={log.log_id}>
                            <td className="td-primary">
                              <div><strong>{log.activity_code || '—'}</strong> · {log.activity_title || 'Unlinked'}</div>
                              <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                                {log.activity_department || 'General'} · Spatial: {log.spatial_reference || 'N/A'} · By {log.logged_by_name || log.logged_by}
                              </div>
                            </td>
                            <td style={{ maxWidth: 280, fontSize: '0.8125rem' }}>"{log.raw_input_text}"</td>
                            <td>
                              <span className={`badge ${log.verification_status === 'REJECTED' ? 'badge--red' : 'badge--green'}`}>
                                {log.verification_status}
                              </span>
                              <div style={{ fontSize: '0.6875rem', color: '#64748b', marginTop: 2 }}>
                                {Math.round((log.confidence_score ?? 0) * 100)}% NLP confidence
                              </div>
                            </td>
                            <td style={{ fontWeight: 800, color: '#057a55' }}>
                              {log.activity_progress ?? log.progress_reported_percent ?? 0}%
                            </td>
                            <td>
                              {log.verification_status !== 'REJECTED' && (
                                <button
                                  type="button"
                                  onClick={() => onVerifyLogDirectly(log.log_id, false)}
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: '#dc2626' }}
                                >
                                  Revert
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* View: Material Reorder Reviews (Planning Engineer Gate) */}
      {currentView === 'reorder-reviews' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <ShoppingCart style={{ width: 18, height: 18, color: '#d97706' }} />
                Material Reorder Reviews (Planning Engineer Gate)
              </div>
              <div className="card-subtitle">
                Two-stage reorder control: Intercept threshold-triggered material requests, adjust quantities to match WBS schedule demand, and forward to PM for financial authorization.
              </div>
            </div>
            <span className="badge badge--amber">
              Pending PE Review: {purchaseRequests.filter((p) => p.status === 'PENDING_PE_REVIEW').length}
            </span>
          </div>
          <div className="card-body">
            {/* Active Requests Requiring PE Triage */}
            <div className="section-heading" style={{ marginBottom: '1rem' }}>
              Pending Schedule Interception &amp; Quantity Adjustments
            </div>
            {purchaseRequests.filter((p) => p.status === 'PENDING_PE_REVIEW').length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
                <Check style={{ width: 32, height: 32, color: '#057a55', margin: '0 auto 0.5rem' }} />
                <div style={{ fontWeight: 700, color: '#0f172a' }}>All Low-Stock Purchase Requests Reviewed</div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                  When site inventory drops below threshold, requests will queue here for schedule verification.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                {purchaseRequests
                  .filter((p) => p.status === 'PENDING_PE_REVIEW')
                  .map((pr) => {
                    const currentAdjVal =
                      peAdjustedQuantities[pr.request_id] !== undefined
                        ? peAdjustedQuantities[pr.request_id]
                        : pr.requested_quantity;
                    const currentNote = peNotesMap[pr.request_id] || '';

                    return (
                      <div
                        key={pr.request_id}
                        style={{
                          background: '#ffffff',
                          border: '1.5px solid #fed7aa',
                          borderRadius: 8,
                          padding: '1.25rem',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                          <div>
                            <span className="badge badge--amber" style={{ marginRight: '0.5rem' }}>
                              LOW STOCK BREACH
                            </span>
                            <span className="td-mono" style={{ fontWeight: 700 }}>
                              {pr.request_id}
                            </span>
                            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '0.25rem' }}>
                              {pr.material_name || pr.material_id}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#64748b' }}>
                            <div>Requested: <strong>{pr.requested_quantity} Bags / MT</strong></div>
                            <div>Est. Cost: <strong>₹{(pr.estimated_cost || 450000).toLocaleString('en-IN')}</strong></div>
                          </div>
                        </div>

                        {/* PE Adjustment Form */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', background: '#fffbeb', padding: '1rem', borderRadius: 6, border: '1px solid #fef3c7', marginBottom: '1rem' }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ color: '#92400e', fontWeight: 700 }}>
                              Adjusted Quantity (Schedule Demand)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              onKeyDown={blockNegativeKey}
                              value={currentAdjVal}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                if (val < 0) {
                                  triggerNegativeAlert('Adjusted quantity cannot be negative.');
                                  return;
                                }
                                setPeAdjustedQuantities((prev) => ({
                                  ...prev,
                                  [pr.request_id]: e.target.value,
                                }));
                              }}
                              className="form-control"
                              placeholder="e.g. 400"
                            />
                          </div>

                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label" style={{ color: '#92400e', fontWeight: 700 }}>
                              Schedule Demand Notes &amp; Justification
                            </label>
                            <input
                              type="text"
                              value={currentNote}
                              onChange={(e) =>
                                setPeNotesMap((prev) => ({
                                  ...prev,
                                  [pr.request_id]: e.target.value,
                                }))
                              }
                              placeholder="e.g. Confirmed against Pier 15 pour schedule"
                              className="form-control"
                            />
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => handlePeSubmitReview(pr.request_id)}
                            className="btn btn-warning"
                          >
                            <ArrowRight style={{ width: 14, height: 14 }} /> Forward to PM for Financial Approval
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Audit Trail Table of Forwarded / Approved Requests */}
            <div className="section-heading">Two-Stage Reorder Audit Trail</div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>PR Number</th>
                    <th>Material</th>
                    <th>Original Qty</th>
                    <th>PE Adjusted Qty</th>
                    <th>PE Notes</th>
                    <th>Stage Status</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseRequests.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem', color: '#94a3b8' }}>
                        No purchase requests in audit history.
                      </td>
                    </tr>
                  ) : (
                    purchaseRequests.map((pr) => (
                      <tr key={pr.request_id}>
                        <td className="td-mono">{pr.request_id}</td>
                        <td className="td-primary">{pr.material_name || pr.material_id}</td>
                        <td>{pr.requested_quantity} Bags / MT</td>
                        <td style={{ fontWeight: 700, color: pr.pe_adjusted_quantity ? '#1c64f2' : '#64748b' }}>
                          {pr.pe_adjusted_quantity || pr.requested_quantity}
                        </td>
                        <td style={{ fontSize: '0.8125rem', color: '#475569' }}>
                          {pr.pe_notes || '—'}
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              pr.status === 'APPROVED_PO_CREATED'
                                ? 'badge--green'
                                : pr.status === 'PENDING_PM_APPROVAL'
                                ? 'badge--blue'
                                : 'badge--amber'
                            }`}
                          >
                            {pr.status}
                          </span>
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
                    <th>Inspection</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {drawings.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: '#64748b', padding: '1.25rem' }}>
                        No IFC drawings found in database.
                      </td>
                    </tr>
                  ) : drawings.map((d) => (
                    <tr key={d.drawing_id}>
                      <td className="td-mono">{d.code}</td>
                      <td className="td-primary">{d.title}</td>
                      <td><strong>{d.revision}</strong></td>
                      <td>{d.discipline}</td>
                      <td>{d.spatial_tag}</td>
                      <td>
                        <span className="badge badge--green">{d.status}</span>
                      </td>
                      <td>
                        <span className={`badge ${
                          d.inspection_status === 'CERTIFIED_COMPLIANT'
                            ? 'badge--green'
                            : d.inspection_status === 'ALIGNMENT_ISSUE_FLAGGED'
                              ? 'badge--red'
                              : 'badge--amber'
                        }`}>
                          {d.inspection_status || 'PENDING_REVIEW'}
                        </span>
                      </td>
                      <td>{d.issue_date}</td>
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
                Inspect field sheets against design tolerances and persist structural compliance verdicts in DB.
              </div>
            </div>
          </div>
          <div className="card-body">
            {drawings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                No drawing sheets queued for tolerance inspection.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                {drawings.slice(0, 4).map((d, idx) => (
                  <div key={d.drawing_id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', background: '#f8fafc' }}>
                    <div style={{ height: 120, background: '#cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontWeight: 600, padding: '0 1rem', textAlign: 'center' }}>
                      <Camera style={{ width: 22, height: 22, marginRight: 6, flexShrink: 0 }} />
                      {d.code} ({d.spatial_tag || 'Bridge Zone'})
                    </div>
                    <div style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{d.title}</div>
                        <span className={`badge ${
                          d.inspection_status === 'CERTIFIED_COMPLIANT'
                            ? 'badge--green'
                            : d.inspection_status === 'ALIGNMENT_ISSUE_FLAGGED'
                              ? 'badge--red'
                              : 'badge--amber'
                        }`}>
                          {d.inspection_status || 'PENDING_REVIEW'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0.75rem' }}>
                        Revision: <strong>{d.revision}</strong> · Discipline: {d.discipline} · Issued: {d.issue_date}
                        {d.inspection_notes ? ` · Note: ${d.inspection_notes}` : ''}
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => handleInspectDrawing(d.drawing_id, 'CERTIFIED_COMPLIANT', `${d.spatial_tag} certified structurally compliant (${d.revision})`)}
                          className="btn btn-success btn-sm"
                          style={{ flex: 1 }}
                        >
                          <Check style={{ width: 14, height: 14 }} /> {idx === 0 ? 'Certify Structural Compliance' : 'Certify Compliance'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInspectDrawing(d.drawing_id, 'ALIGNMENT_ISSUE_FLAGGED', `${d.spatial_tag} tolerance realignment flagged`)}
                          className="btn btn-ghost btn-sm"
                          style={{ flex: 1, borderColor: '#d97706', color: '#d97706' }}
                        >
                          {idx === 1 ? 'Flag Alignment Issue' : 'Flag Issue'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
                Resolve site engineering queries, provide official design clarifications, and persist addendums in DB.
              </div>
            </div>
            <span className="badge badge--blue">
              Open: {rfis.filter((r) => r.status === 'OPEN').length}
            </span>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {rfis.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#64748b', padding: '1.5rem' }}>
                  No technical RFIs found in database.
                </div>
              ) : rfis.map((rfi) => (
                <div key={rfi.rfi_id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem', background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.375rem' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.875rem', color: '#0f172a' }}>
                      {rfi.rfi_id}: {rfi.subject}
                    </span>
                    <span className={`badge ${rfi.status === 'ANSWERED' ? 'badge--green' : 'badge--amber'}`}>
                      {rfi.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.5rem' }}>
                    Raised by {rfi.raised_by_name} on {rfi.raised_date}
                  </div>

                  {rfi.status === 'ANSWERED' ? (
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '0.625rem', fontSize: '0.8125rem', color: '#065f46' }}>
                      <strong>Structural Response:</strong> {rfi.response_text}
                    </div>
                  ) : (
                    <div style={{ marginTop: '0.5rem' }}>
                      <textarea
                        rows={2}
                        value={rfiReplies[rfi.rfi_id] || ''}
                        onChange={(e) => setRfiReplies((prev) => ({ ...prev, [rfi.rfi_id]: e.target.value }))}
                        placeholder="Type structural engineering clarification / drawing reference..."
                        className="form-control"
                        style={{ marginBottom: '0.5rem' }}
                      />
                      <button onClick={() => handleAnswerRfi(rfi.rfi_id)} className="btn btn-primary btn-sm">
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
              <button type="button" onClick={() => loadPrompt(0)} className="badge badge--green" style={{ cursor: 'pointer' }}>
                "ACT-001: P1 Bored Piling Rig Drilling completed"
              </button>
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
                  placeholder="e.g. ACT-001: P1 Bored Piling Rig Drilling completed OR Aaj Pier 14 ka concrete pour complete ho gaya, 85 m3 done."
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
              <div style={{ marginTop: '1.25rem', background: lastExtraction.auto_completed ? '#f0fdf4' : '#eff6ff', border: `1px solid ${lastExtraction.auto_completed ? '#bbf7d0' : '#bfdbfe'}`, borderRadius: 8, padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ fontWeight: 700, color: lastExtraction.auto_completed ? '#065f46' : '#1e3a8a', fontSize: '0.875rem' }}>
                    AI Extraction Candidate
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    <span className={`badge ${lastExtraction.auto_completed ? 'badge--green' : 'badge--amber'}`}>
                      {lastExtraction.auto_completed ? 'AUTO-COMPLETED & ROLLED UP' : (lastExtraction.routing_status || 'QUEUED FOR PLANNER')}
                    </span>
                    <span className="badge badge--green">
                      {Math.round((lastExtraction.confidence_score ?? 0) * 100)}% Match
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#0f172a' }}>
                  Matched to:{' '}
                  <strong>
                    {lastExtraction.matched_activity
                      ? `${lastExtraction.matched_activity.code}: ${lastExtraction.matched_activity.title}`
                      : 'Unlinked WBS Entry'}
                  </strong>
                  {lastExtraction.matched_activity?.department && (
                    <span style={{ marginLeft: 6, color: '#475569' }}>
                      [{lastExtraction.matched_activity.department} · Weight {lastExtraction.matched_activity.weight_percentage ?? 1}%]
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#334155', marginTop: '0.35rem' }}>
                  Location: <strong>{lastExtraction.extracted_entities?.location || lastExtraction.matched_activity?.spatial_tag || 'Unassigned'}</strong>
                  {' · '}Task Progress: <strong>{lastExtraction.new_activity_progress_percent ?? 0}%</strong>
                  {lastExtraction.new_overall_progress_percent !== undefined && (
                    <> · Master Bridge Progress: <strong>{lastExtraction.new_overall_progress_percent}%</strong></>
                  )}
                </div>
              </div>
            )}

            {/* Submitted DPR Audit History for Supervisor */}
            <div style={{ marginTop: '1.5rem' }}>
              <div className="section-heading" style={{ marginBottom: '0.5rem' }}>
                Submitted Daily Progress Reports — DB Audit Trail ({fieldLogs.length})
              </div>
              {fieldLogs.length === 0 ? (
                <div style={{ fontSize: '0.8125rem', color: '#64748b', background: '#f8fafc', padding: '1rem', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  No daily progress reports submitted yet. Submit an activity above (e.g. ACT-001) to trigger NLP schedule linking &amp; department progress rollup.
                </div>
              ) : (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Matched WBS Task</th>
                        <th>Submitted DPR Text</th>
                        <th>Dept / Weight</th>
                        <th>Task %</th>
                        <th>Workflow Routing</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fieldLogs.slice(0, 12).map((log) => (
                        <tr key={log.log_id}>
                          <td className="td-primary">
                            <strong>{log.activity_code || '—'}</strong> · {log.activity_title || 'Unlinked'}
                            <div style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                              Spatial: {log.spatial_reference || 'N/A'}
                            </div>
                          </td>
                          <td style={{ maxWidth: 260, fontSize: '0.8125rem' }}>"{log.raw_input_text}"</td>
                          <td>
                            {log.activity_department || 'General'} ({log.activity_weight ?? 1}%)
                          </td>
                          <td style={{ fontWeight: 800, color: (log.activity_progress ?? 0) >= 100 ? '#057a55' : '#1c64f2' }}>
                            {log.activity_progress ?? log.progress_reported_percent ?? 0}%
                          </td>
                          <td>
                            <span className={`badge ${
                              log.verification_status === 'AUTO_VERIFIED_NLP' || log.verification_status === 'APPROVED'
                                ? 'badge--green'
                                : log.verification_status === 'REJECTED'
                                  ? 'badge--red'
                                  : 'badge--amber'
                            }`}>
                              {log.verification_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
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
                <label className="form-label">
                  Quantity Consumed
                  {(() => {
                    const activeMat = materials.find((m) => m.material_id === (consMatId || materials[0]?.material_id));
                    return activeMat ? (
                      <span style={{ marginLeft: 6, fontSize: '0.75rem', fontWeight: 700, color: '#057a55' }}>
                        (Available: {activeMat.current_stock} {activeMat.unit_of_measure})
                      </span>
                    ) : null;
                  })()}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  onKeyDown={blockNegativeKey}
                  required
                  value={consQty}
                  onChange={(e) => {
                    if (parseFloat(e.target.value) < 0) {
                      triggerNegativeAlert('Quantity consumed cannot be negative.');
                      return;
                    }
                    setConsQty(e.target.value);
                  }}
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
                  min="0"
                  onKeyDown={blockNegativeKey}
                  required
                  value={restockQty}
                  onChange={(e) => {
                    if (parseFloat(e.target.value) < 0) {
                      triggerNegativeAlert('Quantity received cannot be negative.');
                      return;
                    }
                    setRestockQty(e.target.value);
                  }}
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
                        <button onClick={() => onRespondSafetyAlert(alert.alert_id, 'RESOLVE_LOCALLY')} className="btn btn-success btn-sm">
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

              {/* Dynamic Custom Labor Type Blocks */}
              {customLaborList.map((cat) => {
                const key = cat.category_id || cat.trade_name;
                const cnt = customCounts[key] || 0;
                return (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.875rem 1rem',
                      background: '#f0f9ff',
                      border: '1.5px solid #bae6fd',
                      borderRadius: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0369a1' }}>
                        {cat.trade_name} (Custom Trade)
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#0284c7' }}>
                        ₹{Number(cat.daily_wage_rate || 0).toLocaleString('en-IN')} / day custom rate
                      </div>
                    </div>
                    <div className="counter-wrap">
                      <button
                        type="button"
                        onClick={() => handleCustomCountChange(key, -1)}
                        className="counter-btn"
                      >
                        −
                      </button>
                      <span className="counter-display">{cnt}</span>
                      <button
                        type="button"
                        onClick={() => handleCustomCountChange(key, 1)}
                        className="counter-btn"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Labor Type Form / Trigger */}
            <div style={{ marginBottom: '1.25rem' }}>
              {!showAddTradeForm ? (
                <button
                  type="button"
                  onClick={() => setShowAddTradeForm(true)}
                  className="btn btn-ghost btn-sm"
                  style={{ color: '#0284c7', border: '1px dashed #38bdf8', width: '100%', padding: '0.625rem' }}
                >
                  <Plus style={{ width: 14, height: 14 }} /> Add Custom Labor Type (e.g. Plumber, Welder, Electrician)
                </button>
              ) : (
                <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, padding: '1rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.8125rem', color: '#0f172a', marginBottom: '0.5rem' }}>
                    Define Custom Labor Category
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', alignItems: 'flex-end' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Trade / Specialty Name</label>
                      <input
                        type="text"
                        required
                        value={newTradeName}
                        onChange={(e) => setNewTradeName(e.target.value)}
                        placeholder="e.g. Certified Welder"
                        className="form-control"
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Daily Wage Rate (₹ / Day)</label>
                      <input
                        type="number"
                        min="0"
                        step="50"
                        onKeyDown={blockNegativeKey}
                        required
                        value={newTradeWage}
                        onChange={(e) => {
                          if (parseFloat(e.target.value) < 0) {
                            triggerNegativeAlert('Wage rate cannot be negative.');
                            return;
                          }
                          setNewTradeWage(e.target.value);
                        }}
                        placeholder="e.g. 1100"
                        className="form-control"
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button type="button" onClick={handleAddCustomTrade} className="btn btn-primary" style={{ height: 42 }}>
                        <Plus style={{ width: 14, height: 14 }} /> Save Trade
                      </button>
                      <button type="button" onClick={() => setShowAddTradeForm(false)} className="btn btn-ghost" style={{ height: 42 }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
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
                Live execution tasks from the 100-task WBS schedule assigned across site zones.
              </div>
            </div>
            <span className="badge badge--blue">Tasks: {activities.length}</span>
          </div>
          <div className="card-body">
            {activities.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                No execution tasks loaded from schedule.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {[...activities]
                  .sort((a, b) =>
                    ((b.actual_progress_percentage || 0) - (a.actual_progress_percentage || 0)) ||
                    (Number(Boolean(b.is_critical_path)) - Number(Boolean(a.is_critical_path))) ||
                    String(a.code || '').localeCompare(String(b.code || ''))
                  )
                  .slice(0, 12)
                  .map((act) => {
                    const statusBadge =
                      act.status === 'COMPLETED'
                        ? 'badge--green'
                        : act.status === 'IN_PROGRESS'
                          ? 'badge--blue'
                          : act.status === 'DELAYED'
                            ? 'badge--red'
                            : 'badge--grey';
                    return (
                      <div key={act.activity_id} className={`activity-row ${act.is_critical_path ? 'activity-row--critical' : ''}`}>
                        {act.status === 'COMPLETED' ? (
                          <CheckSquare style={{ width: 16, height: 16, color: '#057a55' }} />
                        ) : act.is_critical_path ? (
                          <Flame style={{ width: 16, height: 16, color: '#d97706' }} />
                        ) : (
                          <Clock style={{ width: 16, height: 16, color: '#94a3b8' }} />
                        )}
                        <div className="activity-row__info">
                          <div className="activity-row__code">
                            {act.code} · {act.spatial_tag || 'Site-Wide'} · {act.department || 'Civil'}
                          </div>
                          <div className="activity-row__title">{act.title}</div>
                          <div className="activity-row__dates">
                            Window: {act.planned_start} → {act.planned_finish} · Progress: <strong>{act.actual_progress_percentage ?? 0}%</strong>
                          </div>
                        </div>
                        <span className={`badge ${statusBadge}`}>{act.status || 'NOT_STARTED'}</span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}
        </>
      )}

      {/* Negative Value & Invalid Operation Alert Modal */}
      <NegativeValueAlertModal
        isOpen={isNegativeModalOpen}
        onClose={() => setIsNegativeModalOpen(false)}
        title={negativeModalTitle}
        message={negativeModalMsg}
      />
    </div>
  );
}
