import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AlertOctagon } from 'lucide-react';
import Header from './components/Header';
import SidebarDrawer from './components/SidebarDrawer';
import SingleTaskWorkspace from './components/SingleTaskWorkspace';
import LoginGateway from './components/LoginGateway';
import Toasts from './components/Toasts';

import AddMemberModal from './components/modals/AddMemberModal';
import BulkUploadModal from './components/modals/BulkUploadModal';
import ScheduleCommitModal from './components/modals/ScheduleCommitModal';
import ImportScheduleModal from './components/modals/ImportScheduleModal';
import Traceability360Modal from './components/modals/Traceability360Modal';
import LowStockThresholdModal from './components/modals/LowStockThresholdModal';

import { api } from './api/client';
import { ROLE_DEFINITIONS, ROLE_MENU_ITEMS, toCanonicalRole } from './constants/roles';
import { translations } from './i18n';

export default function App() {
  // Authentication & Signed-Cookie Session State
  const [authChecking, setAuthChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const [sessionEpoch, setSessionEpoch] = useState(0);

  const [currentRole, setCurrentRole] = useState(
    () => toCanonicalRole(sessionStorage.getItem('sih_role')) || 'SCHEDULE_CONTROLLER'
  );
  const [serverPermittedViews, setServerPermittedViews] = useState(null);

  // Active Single-Task Functional View
  const [currentView, setCurrentView] = useState(() => {
    const hashView = window.location.hash.replace(/^#\/?/, '').trim();
    if (hashView) return hashView;
    const roleKey = toCanonicalRole(sessionStorage.getItem('sih_role')) || 'SCHEDULE_CONTROLLER';
    return ROLE_MENU_ITEMS[roleKey]?.[0]?.id || 'master-schedule';
  });

  const sessionEpochRef = useRef(0);
  const fetchAbortRef = useRef(null);
  const pendingLowStockPopupRef = useRef(false);

  const [currentProjectId, setCurrentProjectId] = useState('proj-nh48-bridge');
  const [lang, setLang] = useState(() => localStorage.getItem('sih_lang') || 'en');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Modals state
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isCommitModalOpen, setIsCommitModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isTraceabilityOpen, setIsTraceabilityOpen] = useState(false);
  const [traceData, setTraceData] = useState(null);

  // Notifications & Priority Safety Alerts State
  const [notifications, setNotifications] = useState([]);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [isLowStockModalOpen, setIsLowStockModalOpen] = useState(false);
  const [dismissedSafetyAlertIds, setDismissedSafetyAlertIds] = useState(() => {
    try {
      const stored = sessionStorage.getItem('sih_dismissed_safety_alerts');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  // Data state
  const [progressData, setProgressData] = useState(null);
  const [wbsTree, setWbsTree] = useState([]);
  const [activities, setActivities] = useState([]);
  const [commits, setCommits] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [purchaseRequests, setPurchaseRequests] = useState([]);
  const [musters, setMusters] = useState([]);
  const [safetyAlerts, setSafetyAlerts] = useState([]);
  const [hindrances, setHindrances] = useState([]);
  const [members, setMembers] = useState([]);
  const [fieldLogs, setFieldLogs] = useState([]);
  const [lastExtraction, setLastExtraction] = useState(null);

  // Toasts
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const isHi = lang === 'hi';

  const handleDismissSafetyAlert = (alertId) => {
    if (!alertId) return;
    setDismissedSafetyAlertIds((prev) => {
      const updated = prev.includes(alertId) ? prev : [...prev, alertId];
      try {
        sessionStorage.setItem('sih_dismissed_safety_alerts', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const handleToggleLang = (newLang) => {
    setLang(newLang);
    localStorage.setItem('sih_lang', newLang);
    showToast(newLang === 'hi' ? 'भाषा बदलकर हिन्दी कर दी गई है' : 'Language switched to English', 'info');
  };

  const currentRoleDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;

  const closeAllModals = useCallback(() => {
    setIsTraceabilityOpen(false);
    setTraceData(null);
    setIsAddMemberOpen(false);
    setIsBulkUploadOpen(false);
    setIsCommitModalOpen(false);
    setIsImportModalOpen(false);
    setIsLowStockModalOpen(false);
  }, []);

  const clearRoleScopedData = useCallback(() => {
    setProgressData(null);
    setWbsTree([]);
    setActivities([]);
    setCommits([]);
    setMaterials([]);
    setPurchaseRequests([]);
    setMusters([]);
    setSafetyAlerts([]);
    setHindrances([]);
    setMembers([]);
    setFieldLogs([]);
    setNotifications([]);
    setLowStockAlerts([]);
    setLastExtraction(null);
  }, []);

  const getPermittedViewsForRole = useCallback((roleKey, overrideViews = null) => {
    const canonical = toCanonicalRole(roleKey);
    const localViews = (ROLE_MENU_ITEMS[canonical] || []).map((i) => i.id);
    if (Array.isArray(overrideViews) && overrideViews.length > 0) {
      return localViews.filter((v) => overrideViews.includes(v));
    }
    return localViews;
  }, []);

  // Guarded View Navigation: blocks unauthorized views at the navigation boundary
  const handleSelectView = useCallback((viewId) => {
    const allowed = getPermittedViewsForRole(currentRole, serverPermittedViews);
    if (!allowed.includes(viewId)) {
      showToast(
        `Access Denied: Role ${toCanonicalRole(currentRole)} is not authorized to open '${viewId}'.`,
        'error'
      );
      return;
    }
    setCurrentView(viewId);
    window.location.hash = `#/${viewId}`;
  }, [currentRole, serverPermittedViews, getPermittedViewsForRole, showToast]);

  // Verify backend HttpOnly cookie session on initial load
  useEffect(() => {
    let active = true;
    if (window.location.pathname === '/login') {
      setIsAuthenticated(false);
      setAuthChecking(false);
      return;
    }
    api.getSessionMe()
      .then((sess) => {
        if (!active) return;
        const canonicalKey = toCanonicalRole(sess.role);
        setCurrentRole(canonicalKey);
        setServerPermittedViews(sess.permitted_views || null);
        setIsAuthenticated(true);
        sessionStorage.setItem('sih_auth', '1');
        sessionStorage.setItem('sih_role', canonicalKey);
        const hashView = window.location.hash.replace(/^#\/?/, '').trim();
        const allowed = getPermittedViewsForRole(canonicalKey, sess.permitted_views);
        if (hashView) {
          setCurrentView(hashView);
        } else {
          const defView = sess.default_view || allowed[0] || 'macro-progress';
          setCurrentView(defView);
          window.location.hash = `#/${defView}`;
        }
        if (canonicalKey === 'SCHEDULE_CONTROLLER' || canonicalKey === 'PROJECT_ADMIN') {
          pendingLowStockPopupRef.current = true;
        }
      })
      .catch(() => {
        if (!active) return;
        setIsAuthenticated(false);
        sessionStorage.removeItem('sih_auth');
        sessionStorage.removeItem('sih_role');
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => { active = false; };
  }, [getPermittedViewsForRole]);

  // Sync manual URL hash changes (allows testing URL tampering against CBAC Guard)
  useEffect(() => {
    if (!isAuthenticated) return;
    const onHashChange = () => {
      const requested = window.location.hash.replace(/^#\/?/, '').trim();
      if (requested && requested !== currentView) {
        setCurrentView(requested);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isAuthenticated, currentView]);

  // Switch Role: rotates backend signed HttpOnly cookie, revokes old session, purges state & remounts workspace
  const handleSelectRole = async (roleKey) => {
    const canonicalKey = toCanonicalRole(roleKey);
    if (isSwitchingRole) return;
    setIsSwitchingRole(true);
    closeAllModals();
    setIsSidebarOpen(false);
    fetchAbortRef.current?.abort();
    clearRoleScopedData();

    try {
      const sess = await api.switchSessionRole(canonicalKey, currentProjectId);
      const nextEpoch = sessionEpochRef.current + 1;
      sessionEpochRef.current = nextEpoch;
      setSessionEpoch(nextEpoch);

      setCurrentRole(canonicalKey);
      setServerPermittedViews(sess.permitted_views || null);
      sessionStorage.setItem('sih_role', canonicalKey);

      const allowed = getPermittedViewsForRole(canonicalKey, sess.permitted_views);
      const firstView = sess.default_view || allowed[0] || 'macro-progress';
      setCurrentView(firstView);
      window.location.hash = `#/${firstView}`;

      pendingLowStockPopupRef.current =
        canonicalKey === 'SCHEDULE_CONTROLLER' || canonicalKey === 'PROJECT_ADMIN';

      const def = ROLE_DEFINITIONS[canonicalKey] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
      showToast(`Active Persona: ${def.displayRole || def.name} (${canonicalKey})`, 'info');
    } catch (err) {
      if (err.status === 401) {
        setIsAuthenticated(false);
        sessionStorage.removeItem('sih_auth');
      }
      showToast(`Role switch failed: ${err.message}`, 'error');
    } finally {
      setIsSwitchingRole(false);
    }
  };

  // Login handler: creates backend signed HttpOnly cookie session
  const handleLoginSuccess = async (roleKey) => {
    closeAllModals();
    setIsSidebarOpen(false);
    fetchAbortRef.current?.abort();
    clearRoleScopedData();

    const canonicalKey = toCanonicalRole(roleKey);
    try {
      const sess = await api.sessionLogin({ role: canonicalKey, project_id: currentProjectId });
      const activeRole = toCanonicalRole(sess.role || canonicalKey);
      const nextEpoch = sessionEpochRef.current + 1;
      sessionEpochRef.current = nextEpoch;
      setSessionEpoch(nextEpoch);

      setCurrentRole(activeRole);
      setServerPermittedViews(sess.permitted_views || null);
      setIsAuthenticated(true);
      sessionStorage.setItem('sih_auth', '1');
      sessionStorage.setItem('sih_role', activeRole);

      const allowed = getPermittedViewsForRole(activeRole, sess.permitted_views);
      const firstView = sess.default_view || allowed[0] || 'macro-progress';
      setCurrentView(firstView);
      window.location.hash = `#/${firstView}`;

      pendingLowStockPopupRef.current =
        activeRole === 'SCHEDULE_CONTROLLER' || activeRole === 'PROJECT_ADMIN';

      const def = ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
      showToast(`Signed in as ${def.name} (${def.displayRole || def.designation})`, 'success');
    } catch (err) {
      showToast(`Authentication failed: ${err.message}`, 'error');
    }
  };

  // Sign out: revokes backend cookie session & purges all state
  const handleSignOut = async () => {
    closeAllModals();
    fetchAbortRef.current?.abort();
    clearRoleScopedData();
    try {
      await api.sessionLogout();
    } catch {}
    sessionEpochRef.current += 1;
    setSessionEpoch(sessionEpochRef.current);
    setIsAuthenticated(false);
    setServerPermittedViews(null);
    sessionStorage.removeItem('sih_auth');
    sessionStorage.removeItem('sih_role');
    window.location.hash = '';
    setIsSidebarOpen(false);
    showToast('Signed out of project portal', 'info');
  };

  // Switch Project
  const handleProjectChange = (newProjectId) => {
    setCurrentProjectId(newProjectId);
    showToast(`Switched project workspace`, 'info');
  };

  // Role-Scoped Data Fetching guarded by AbortController + sessionEpoch
  const refreshAllData = useCallback(async () => {
    if (!isAuthenticated) return;
    const role = toCanonicalRole(currentRole);
    const epoch = sessionEpochRef.current;

    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    const { signal } = controller;

    const tasks = {};
    const add = (key, fn) => {
      tasks[key] = fn();
    };

    // Always scoped by active role jurisdiction matching backend endpoints
    add('safetyAlerts', () => api.getSafetyAlerts(currentProjectId, signal));
    add('notifications', () => api.getNotifications(currentProjectId, role, currentRoleDef.user_id, false, signal));

    if (role === 'EXECUTIVE_AUDITOR') {
      add('progress', () => api.getProgressSummary(currentProjectId, signal));
      add('hindrances', () => api.getHindrances(currentProjectId, signal));
    } else if (role === 'PROJECT_ADMIN') {
      add('progress', () => api.getProgressSummary(currentProjectId, signal));
      add('activities', () => api.getActivities(currentProjectId, signal));
      add('purchaseRequests', () => api.getPurchaseRequests(currentProjectId, signal));
      add('members', () => api.getMembers(currentProjectId, signal));
      add('lowStock', () => api.getLowStockAlerts(currentProjectId, signal));
    } else if (role === 'SCHEDULE_CONTROLLER') {
      add('progress', () => api.getProgressSummary(currentProjectId, signal));
      add('wbs', () => api.getWbs(currentProjectId, signal));
      add('activities', () => api.getActivities(currentProjectId, signal));
      add('commits', () => api.getCommits(currentProjectId, signal));
      add('materials', () => api.getMaterials(currentProjectId, signal));
      add('purchaseRequests', () => api.getPurchaseRequests(currentProjectId, signal));
      add('musters', () => api.getMusters(currentProjectId, signal));
      add('hindrances', () => api.getHindrances(currentProjectId, signal));
      add('members', () => api.getMembers(currentProjectId, signal));
      add('fieldLogs', () => api.getFieldLogs(currentProjectId, signal));
      add('lowStock', () => api.getLowStockAlerts(currentProjectId, signal));
    } else if (role === 'DESIGN_AUTHORITY') {
      add('progress', () => api.getProgressSummary(currentProjectId, signal));
      add('wbs', () => api.getWbs(currentProjectId, signal));
    } else if (role === 'FIELD_REPORTER') {
      add('activities', () => api.getActivities(currentProjectId, signal));
      add('materials', () => api.getMaterials(currentProjectId, signal));
      add('fieldLogs', () => api.getFieldLogs(currentProjectId, signal));
    } else if (role === 'CREW_LEAD') {
      add('activities', () => api.getActivities(currentProjectId, signal));
      add('musters', () => api.getMusters(currentProjectId, signal));
    }

    try {
      const keys = Object.keys(tasks);
      const settled = await Promise.allSettled(Object.values(tasks));
      if (signal.aborted || epoch !== sessionEpochRef.current) return;

      const results = {};
      keys.forEach((k, idx) => {
        if (settled[idx].status === 'fulfilled') {
          results[k] = settled[idx].value;
        }
      });

      if (results.progress !== undefined) setProgressData(results.progress);
      if (results.wbs !== undefined) setWbsTree(results.wbs || []);
      if (results.activities !== undefined) setActivities(results.activities || []);
      if (results.commits !== undefined) setCommits(results.commits || []);
      if (results.materials !== undefined) setMaterials(results.materials || []);
      if (results.purchaseRequests !== undefined) setPurchaseRequests(results.purchaseRequests || []);
      if (results.musters !== undefined) setMusters(results.musters || []);
      if (results.safetyAlerts !== undefined) setSafetyAlerts(results.safetyAlerts || []);
      if (results.hindrances !== undefined) setHindrances(results.hindrances || []);
      if (results.members !== undefined) setMembers(results.members || []);
      if (results.fieldLogs !== undefined) setFieldLogs(results.fieldLogs || []);
      if (results.notifications !== undefined) setNotifications(results.notifications || []);
      if (results.lowStock !== undefined) {
        const ls = results.lowStock || [];
        setLowStockAlerts(ls);
        if (pendingLowStockPopupRef.current && ls.length > 0) {
          pendingLowStockPopupRef.current = false;
          setIsLowStockModalOpen(true);
        }
      }
    } catch (err) {
      if (!signal.aborted) {
        console.error('Error refreshing data:', err);
      }
    }
  }, [isAuthenticated, currentProjectId, currentRole, currentRoleDef.user_id]);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData, sessionEpoch]);

  // Demo Tours
  const handleRunDemo = async (wfNum) => {
    showToast(`Starting Demo Tour ${wfNum}...`, 'info');
    try {
      const data = await api.runDemoWorkflow(currentProjectId, wfNum);
      if (data.completed_successfully) {
        let summary = `✅ ${data.workflow}\n\n`;
        data.steps?.forEach((s) => {
          summary += `Step ${s.step}: [${s.actor}] ${s.action}\n`;
        });
        alert(summary);

        if (wfNum === 1) {
          await handleSelectRole('PROJECT_ADMIN');
          setCurrentView('reorder-approvals');
        } else if (wfNum === 2) {
          await handleSelectRole('FIELD_REPORTER');
          setCurrentView('safety-alerts-inbox');
        } else if (wfNum === 3) {
          await handleSelectRole('SCHEDULE_CONTROLLER');
          setCurrentView('wage-approvals');
        }

        await refreshAllData();
        showToast(`Tour ${wfNum} completed successfully!`, 'success');
      }
    } catch (err) {
      showToast(`Error running tour ${wfNum}: ${err.message}`, 'error');
    }
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all project data and re-seed clean baseline?')) return;
    try {
      await api.resetDemoData();
      await refreshAllData();
      showToast('Project database reset and baseline re-seeded successfully!', 'success');
    } catch (err) {
      showToast(`Reset failed: ${err.message}`, 'error');
    }
  };

  // Supervisor Field Log Submission
  const handleSubmitSupervisorReport = async (rawText) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.FIELD_REPORTER;
    try {
      const res = await api.submitFieldLog(currentProjectId, {
        project_id: currentProjectId,
        raw_input_text: rawText,
        logged_by: currentDef.user_id,
        spatial_reference: null,
      });
      setLastExtraction(res);
      if (res.auto_completed && res.matched_activity) {
        showToast(
          `Completed ${res.matched_activity.code} (${res.matched_activity.title}) -> 100%! Master Progress updated to ${res.new_overall_progress_percent}%.`,
          'success'
        );
      } else if (res.matched_activity) {
        showToast(
          `Field log matched '${res.matched_activity.code}: ${res.matched_activity.title}' (${parseInt((res.confidence_score || 0) * 100)}% confidence). Queued for Planning Engineer review.`,
          'info'
        );
      } else {
        showToast('Report logged. No high-confidence WBS match found; queued for Planning Engineer triage.', 'warning');
      }
      await refreshAllData();
    } catch (err) {
      showToast(`Log submission failed: ${err.message}`, 'error');
    }
  };

  // Planner 1-Click Verification of Field Log
  const handleVerifyLogDirectly = async (logId, approved, overrideActId = null) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
    try {
      const res = await api.verifyFieldLog(logId, {
        log_id: logId,
        verified_by: currentDef.user_id,
        approved,
        override_activity_id: overrideActId,
      });
      showToast(
        approved
          ? `Progress verified! Task updated to ${res.new_progress_percentage}%. Master progress bar rolled up.`
          : 'Field log rejected.',
        approved ? 'success' : 'info'
      );
      await refreshAllData();
    } catch (err) {
      showToast(`Verification failed: ${err.message}`, 'error');
    }
  };

  // Materials & Restock Handlers
  const handleSubmitConsumption = async (matId, qty, txDate, ref) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.FIELD_REPORTER;
    try {
      const res = await api.recordMaterialTransaction(currentProjectId, {
        material_id: matId,
        project_id: currentProjectId,
        transaction_type: 'CONSUMPTION',
        quantity: qty,
        recorded_by: currentDef.user_id,
        transaction_date: txDate || new Date().toISOString().split('T')[0],
        reason_or_reference: ref || 'Daily Consumption',
      });

      if (res.purchase_request_triggered) {
        showToast(
          `Consumption recorded! Minimum stock breached. Purchase request ${res.purchase_request_triggered.request_id} automatically forwarded to Planning Engineer.`,
          'warning'
        );
      } else {
        showToast(`Logged ${qty} units consumed. New stock: ${res.new_stock}`, 'success');
      }
      await refreshAllData();
    } catch (err) {
      showToast(`Invalid operation: ${err.message}`, 'error');
      await refreshAllData();
      throw err;
    }
  };

  const handleSubmitRestock = async (matId, qty, challan, supplierName) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.FIELD_REPORTER;
    try {
      const res = await api.recordMaterialRestock(currentProjectId, {
        material_id: matId,
        quantity: qty,
        challan_no: challan,
        supplier_name: supplierName || 'UltraTech Cement Depot',
        supervisor_id: currentDef.user_id,
      });
      showToast(`Restock confirmed! New stock balance: ${res.new_stock}`, 'success');
      await refreshAllData();
    } catch (err) {
      showToast(`Restock failed: ${err.message}`, 'error');
    }
  };

  // Two-Stage Material Reorder: Planning Engineer review and forward
  const handlePeReviewPR = async (requestId, adjustedQuantity, peNotes) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
    try {
      await api.peReviewPurchaseRequest(requestId, {
        request_id: requestId,
        planning_engineer_id: currentDef.user_id,
        adjusted_quantity: adjustedQuantity,
        pe_notes: peNotes || 'Adjusted according to upcoming schedule demands',
      });
      showToast('Purchase Request adjusted & forwarded to Project Manager for PO approval!', 'success');
      await refreshAllData();
    } catch (err) {
      showToast(`Review failed: ${err.message}`, 'error');
    }
  };

  // Two-Stage Material Reorder: Project Manager 1-click PO Approval
  const handleApprovePR = async (requestId, approved) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.PROJECT_ADMIN;
    try {
      await api.approvePurchaseRequest(requestId, {
        request_id: requestId,
        approved_by: currentDef.user_id,
        approved,
        pm_notes: 'Approved under civil operations budget envelope',
      });
      showToast('Purchase Request approved! Formal PO dispatched to supplier.', 'success');
      await refreshAllData();
    } catch (err) {
      showToast(`PR approval failed: ${err.message}`, 'error');
    }
  };

  // Labour Musters
  const handleSubmitMuster = async (gangName, u, ss, s, customWorkers = []) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.CREW_LEAD;
    try {
      const res = await api.submitMuster(currentProjectId, {
        project_id: currentProjectId,
        gang_leader_id: currentDef.user_id,
        gang_name: gangName,
        muster_date: new Date().toISOString().split('T')[0],
        unskilled_count: u,
        semi_skilled_count: ss,
        skilled_count: s,
        custom_workers: customWorkers,
      });
      showToast(
        `Muster submitted! ${res.total_workers} workers. Total wage: ₹${res.calculated_total_wage}`,
        'success'
      );
      await refreshAllData();
    } catch (err) {
      showToast(`Muster submission failed: ${err.message}`, 'error');
    }
  };

  const handleVerifyMuster = async (musterId, approved) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
    try {
      const res = await api.verifyMuster(musterId, {
        muster_id: musterId,
        verified_by: currentDef.user_id,
        approved,
      });
      showToast(
        `Muster verified: ₹${res.total_wage_amount} payout authorized from Labor budget.`,
        'success'
      );
      await refreshAllData();
    } catch (err) {
      showToast(`Muster sign-off failed: ${err.message}`, 'error');
    }
  };

  // Safety & Hindrances
  const handleSubmitSafetyAlert = async (location, severity, description) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SAFETY_INSPECTOR;
    try {
      const res = await api.createSafetyAlert(currentProjectId, {
        project_id: currentProjectId,
        safety_officer_id: currentDef.user_id,
        description,
        severity,
        location_tag: location,
      });
      showToast(
        `Stop-Work Notice ${res.alert_id} dispatched directly to Site Supervisor!`,
        'warning'
      );
      await refreshAllData();
    } catch (err) {
      showToast(`Dispatch failed: ${err.message}`, 'error');
    }
  };

  const handleRespondSafetyAlert = async (alertId, action) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.FIELD_REPORTER;
    try {
      const res = await api.respondSafetyAlert(alertId, {
        alert_id: alertId,
        supervisor_id: currentDef.user_id,
        action,
        supervisor_notes:
          action === 'ESCALATE_TO_PLANNER'
            ? 'Work halted. Scaffolding team needs 48 hours for rectification.'
            : 'Resolved on site. Equipment inspected and certified safe.',
      });

      if (res.escalated) {
        showToast(
          'Alert escalated. Statutory Hindrance Register updated for Extension of Time (EoT) claim.',
          'warning'
        );
        await api.createHindrance(currentProjectId, {
          project_id: currentProjectId,
          activity_id: activities[0]?.activity_id || 'ACT-P15-SHUT',
          source_safety_alert_id: alertId,
          start_datetime: new Date().toISOString(),
          reason: 'Safety Stop Work Notice',
          description: 'Execution stopped due to safety defect.',
          reported_by: currentDef.user_id,
          affected_location: 'Pier 15',
          estimated_delay_days: 2.0,
        });
      } else {
        showToast('Alert marked resolved on site.', 'success');
      }
      await refreshAllData();
    } catch (err) {
      showToast(`Response failed: ${err.message}`, 'error');
    }
  };

  // Notifications Handlers
  const handleMarkNotificationRead = async (notificationId) => {
    try {
      await api.markNotificationRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.notification_id === notificationId ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
    try {
      await api.markAllNotificationsRead(currentProjectId, currentRole, currentDef.user_id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      showToast('All notifications marked as read', 'info');
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  };

  // Traceability 360
  const handleOpenTraceability = async (activityId) => {
    try {
      const data = await api.getTraceability360(activityId);
      setTraceData(data);
      setIsTraceabilityOpen(true);
    } catch (err) {
      showToast(`Traceability failed: ${err.message}`, 'error');
    }
  };

  // Git Diff & Blame Helpers
  const handleViewDiff = async (commitId) => {
    try {
      const diff = await api.getCommitDiff(commitId);
      let summary = `Commit: ${diff.commit_id}\nAuthor: ${diff.author_name}\nMessage: ${diff.commit_message}\n\n`;
      diff.diffs?.forEach((d) => {
        summary += `[${d.activity_code}] ${d.field_changed}: ${d.old_value} -> ${d.new_value}\n`;
      });
      alert(summary);
    } catch (err) {
      showToast(`Failed to load diff: ${err.message}`, 'error');
    }
  };

  const handleInspectBlame = async (activityId) => {
    try {
      const blame = await api.getActivityBlame(activityId);
      let summary = `Activity: ${blame.title} (${blame.code})\nTarget: ${blame.planned_finish} (${blame.planned_duration_days} days)\n\nAudit Commit Trail:\n`;
      blame.commits?.forEach((c) => {
        summary += `• ${c.committed_at}: [${c.author_name}] ${c.commit_message} (Reason: ${c.reason})\n`;
      });
      alert(summary);
    } catch (err) {
      showToast(`Failed to load blame: ${err.message}`, 'error');
    }
  };

  // Active Critical Safety Alert check (dismissal persists across role switches)
  const activeCriticalAlert = safetyAlerts.find(
    (a) =>
      a.severity === 'CRITICAL_STOP_WORK' &&
      (a.status === 'SENT_TO_SUPERVISOR' || a.status === 'OPEN') &&
      !dismissedSafetyAlertIds.includes(a.alert_id)
  );

  // Wait for signed session cookie check
  if (authChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#e2e8f0', fontSize: '0.9375rem', fontWeight: 600 }}>
        Verifying session credentials...
      </div>
    );
  }

  // Authentication check
  if (!isAuthenticated) {
    return <LoginGateway onLoginSuccess={handleLoginSuccess} />;
  }

  const canonicalUserRole = toCanonicalRole(currentRole);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f1f5f9' }}>
      {/* Top Header: ☰ Left, Project Name, Role Badge, Notification Bell & Right Quick-Switch */}
      <Header
        currentProjectId={currentProjectId}
        onProjectChange={handleProjectChange}
        currentRole={currentRole}
        onSelectRole={handleSelectRole}
        onOpenSidebar={() => setIsSidebarOpen(true)}
        currentRoleDef={currentRoleDef}
        lang={lang}
        onToggleLang={handleToggleLang}
        onRunDemo={handleRunDemo}
        onResetDemo={handleResetDemo}
        onSignOut={handleSignOut}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        isSwitchingRole={isSwitchingRole}
      />

      {/* Post-Login / Role-Switch Critical Safety Alert Sticky Red Banner */}
      {activeCriticalAlert && (
        <div
          style={{
            position: 'sticky',
            top: 64,
            background: '#7f1d1d',
            borderBottom: '2px solid #ef4444',
            color: '#fef2f2',
            padding: '0.75rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            zIndex: 900,
            boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
            <AlertOctagon style={{ width: 22, height: 22, color: '#fca5a5', flexShrink: 0 }} />
            <div>
              <span style={{ fontWeight: 800, fontSize: '0.875rem', letterSpacing: '.03em', textTransform: 'uppercase', color: '#ffffff' }}>
                CRITICAL STOP-WORK NOTICE ACTIVE:
              </span>{' '}
              <span style={{ fontSize: '0.84375rem', fontWeight: 600, color: '#fee2e2' }}>
                {activeCriticalAlert.location_tag ? `[${activeCriticalAlert.location_tag}] ` : ''}
                {activeCriticalAlert.description}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {canonicalUserRole === 'FIELD_REPORTER' ? (
              <button
                type="button"
                onClick={() => handleSelectView('safety-alerts-inbox')}
                className="btn btn-sm"
                style={{ background: '#ef4444', color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
              >
                Resolve in Safety Inbox
              </button>
            ) : canonicalUserRole === 'SAFETY_INSPECTOR' ? (
              <button
                type="button"
                onClick={() => handleSelectView('my-sent-alerts')}
                className="btn btn-sm"
                style={{ background: '#ef4444', color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
              >
                View Sent Alerts
              </button>
            ) : canonicalUserRole === 'SCHEDULE_CONTROLLER' ? (
              <button
                type="button"
                onClick={() => handleSelectView('hindrance-register')}
                className="btn btn-sm"
                style={{ background: '#ef4444', color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
              >
                View Hindrance Register
              </button>
            ) : canonicalUserRole === 'PROJECT_ADMIN' ? (
              <button
                type="button"
                onClick={() => handleSelectView('project-health')}
                className="btn btn-sm"
                style={{ background: '#ef4444', color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
              >
                View Project Health
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => handleDismissSafetyAlert(activeCriticalAlert.alert_id)}
              className="btn btn-ghost btn-sm"
              style={{ color: '#fca5a5', padding: '0.25rem 0.5rem', fontSize: '0.75rem', cursor: 'pointer' }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 3-Bar Slide-Out Drawer (☰) */}
      <SidebarDrawer
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentRole={currentRole}
        currentView={currentView}
        onSelectView={handleSelectView}
        onSelectRole={handleSelectRole}
        onSignOut={handleSignOut}
      />

      {/* Main Workspace Area: SHOWS ONLY ONE FUNCTIONAL VIEW AT A TIME */}
      <main className="app-body" style={{ flex: 1, padding: '1.5rem 1rem' }}>
        <div className="app-container" style={{ maxWidth: 1100, margin: '0 auto' }}>
          <SingleTaskWorkspace
            key={`${canonicalUserRole}-${sessionEpoch}`}
            currentRole={currentRole}
            currentView={currentView}
            permittedViewsOverride={serverPermittedViews}
            isHi={isHi}
            currentProjectId={currentProjectId}
            progressData={progressData}
            wbsTree={wbsTree}
            activities={activities}
            commits={commits}
            materials={materials}
            purchaseRequests={purchaseRequests}
            musters={musters}
            safetyAlerts={safetyAlerts}
            hindrances={hindrances}
            members={members}
            fieldLogs={fieldLogs}
            lastExtraction={lastExtraction}
            onVerifyLogDirectly={handleVerifyLogDirectly}
            onVerifyMuster={handleVerifyMuster}
            onRespondSafetyAlert={handleRespondSafetyAlert}
            onPeReviewPR={handlePeReviewPR}
            onApprovePR={handleApprovePR}
            onSubmitSupervisorReport={handleSubmitSupervisorReport}
            onSubmitRoleMaterialConsumption={handleSubmitConsumption}
            onSubmitRestock={handleSubmitRestock}
            onSubmitRoleSafetyAlert={handleSubmitSafetyAlert}
            onSubmitGangMuster={handleSubmitMuster}
            onOpenCommitModal={() => canonicalUserRole === 'SCHEDULE_CONTROLLER' && setIsCommitModalOpen(true)}
            onOpenImportModal={() => canonicalUserRole === 'SCHEDULE_CONTROLLER' && setIsImportModalOpen(true)}
            onOpenTraceability={handleOpenTraceability}
            onOpenAddMember={() => (canonicalUserRole === 'PROJECT_ADMIN' || canonicalUserRole === 'SCHEDULE_CONTROLLER') && setIsAddMemberOpen(true)}
            onOpenBulkUpload={() => (canonicalUserRole === 'PROJECT_ADMIN' || canonicalUserRole === 'SCHEDULE_CONTROLLER') && setIsBulkUploadOpen(true)}
            onViewDiff={handleViewDiff}
            onInspectBlame={handleInspectBlame}
            onSelectView={handleSelectView}
            refreshAllData={refreshAllData}
            showToast={showToast}
          />
        </div>
      </main>

      {/* Modals */}
      <LowStockThresholdModal
        isOpen={isLowStockModalOpen}
        onClose={() => setIsLowStockModalOpen(false)}
        lowStockItems={lowStockAlerts}
        currentRole={currentRole}
        onNavigateToReorder={() => {
          if (canonicalUserRole === 'SCHEDULE_CONTROLLER') {
            handleSelectView('reorder-reviews');
          } else {
            handleSelectView('reorder-approvals');
          }
        }}
      />

      <AddMemberModal
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        projectId={currentProjectId}
        currentRole={currentRole}
        onMemberAdded={refreshAllData}
        showToast={showToast}
      />

      <BulkUploadModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        projectId={currentProjectId}
        onMembersAdded={refreshAllData}
        showToast={showToast}
      />

      <ScheduleCommitModal
        isOpen={isCommitModalOpen}
        onClose={() => setIsCommitModalOpen(false)}
        projectId={currentProjectId}
        activities={activities}
        currentRole={currentRole}
        onCommitCreated={refreshAllData}
        showToast={showToast}
      />

      <ImportScheduleModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        projectId={currentProjectId}
        onScheduleImported={refreshAllData}
        showToast={showToast}
      />

      <Traceability360Modal
        isOpen={isTraceabilityOpen}
        onClose={() => setIsTraceabilityOpen(false)}
        traceData={traceData}
      />

      {/* Toast Notifications */}
      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
