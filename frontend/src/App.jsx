import React, { useState, useEffect, useCallback } from 'react';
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

import { api } from './api/client';
import { ROLE_DEFINITIONS, ROLE_MENU_ITEMS } from './constants/roles';
import { translations } from './i18n';

export default function App() {
  // Authentication & Session
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (window.location.pathname === '/login') return false;
    return sessionStorage.getItem('sih_auth') === '1';
  });

  const [currentRole, setCurrentRole] = useState(
    () => sessionStorage.getItem('sih_role') || 'SCHEDULE_CONTROLLER'
  );

  // Active Single-Task Functional View
  const [currentView, setCurrentView] = useState(() => {
    const roleKey = sessionStorage.getItem('sih_role') || 'SCHEDULE_CONTROLLER';
    return ROLE_MENU_ITEMS[roleKey]?.[0]?.id || 'master-schedule';
  });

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

  const handleToggleLang = (newLang) => {
    setLang(newLang);
    localStorage.setItem('sih_lang', newLang);
    showToast(newLang === 'hi' ? 'भाषा बदलकर हिन्दी कर दी गई है' : 'Language switched to English', 'info');
  };

  // Switch Role & set default view for that role
  const handleSelectRole = (roleKey) => {
    setCurrentRole(roleKey);
    sessionStorage.setItem('sih_role', roleKey);
    const firstView = ROLE_MENU_ITEMS[roleKey]?.[0]?.id || 'macro-progress';
    setCurrentView(firstView);
    const def = ROLE_DEFINITIONS[roleKey] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
    showToast(`Active Persona: ${def.displayRole || def.name} (${roleKey})`, 'info');
  };

  // Login handler
  const handleLoginSuccess = (roleKey) => {
    setCurrentRole(roleKey);
    setIsAuthenticated(true);
    sessionStorage.setItem('sih_auth', '1');
    sessionStorage.setItem('sih_role', roleKey);
    const firstView = ROLE_MENU_ITEMS[roleKey]?.[0]?.id || 'macro-progress';
    setCurrentView(firstView);
    const def = ROLE_DEFINITIONS[roleKey] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
    showToast(`Signed in as ${def.name} (${def.displayRole || def.designation})`, 'success');
  };

  // Sign out
  const handleSignOut = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('sih_auth');
    setIsSidebarOpen(false);
    showToast('Signed out of project portal', 'info');
  };

  // Switch Project
  const handleProjectChange = (newProjectId) => {
    setCurrentProjectId(newProjectId);
    showToast(`Switched project workspace`, 'info');
  };

  // Data Fetching
  const refreshAllData = useCallback(async () => {
    try {
      const [
        progRes,
        wbsRes,
        actRes,
        comRes,
        matRes,
        prRes,
        mustRes,
        safeRes,
        hindRes,
        memRes,
        logsRes,
      ] = await Promise.allSettled([
        api.getProgressSummary(currentProjectId),
        api.getWbs(currentProjectId),
        api.getActivities(currentProjectId),
        api.getCommits(currentProjectId),
        api.getMaterials(currentProjectId),
        api.getPurchaseRequests(currentProjectId),
        api.getMusters(currentProjectId),
        api.getSafetyAlerts(currentProjectId),
        api.getHindrances(currentProjectId),
        api.getMembers(currentProjectId),
        api.getFieldLogs(currentProjectId),
      ]);

      if (progRes.status === 'fulfilled') setProgressData(progRes.value);
      if (wbsRes.status === 'fulfilled') setWbsTree(wbsRes.value || []);
      if (actRes.status === 'fulfilled') setActivities(actRes.value || []);
      if (comRes.status === 'fulfilled') setCommits(comRes.value || []);
      if (matRes.status === 'fulfilled') setMaterials(matRes.value || []);
      if (prRes.status === 'fulfilled') setPurchaseRequests(prRes.value || []);
      if (mustRes.status === 'fulfilled') setMusters(mustRes.value || []);
      if (safeRes.status === 'fulfilled') setSafetyAlerts(safeRes.value || []);
      if (hindRes.status === 'fulfilled') setHindrances(hindRes.value || []);
      if (memRes.status === 'fulfilled') setMembers(memRes.value || []);
      if (logsRes.status === 'fulfilled') setFieldLogs(logsRes.value || []);
    } catch (err) {
      console.error('Error refreshing data:', err);
    }
  }, [currentProjectId]);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData]);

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
          handleSelectRole('PROJECT_ADMIN');
          setCurrentView('reorder-approvals');
        } else if (wfNum === 2) {
          handleSelectRole('SITE_SUPERVISOR');
          setCurrentView('safety-alerts-inbox');
        } else if (wfNum === 3) {
          handleSelectRole('SCHEDULE_CONTROLLER');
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
    if (!window.confirm('Reset database and re-seed the NH-48 Bridge sample project?')) return;
    try {
      await api.resetDemoData();
      showToast('Database reset and re-seeded successfully!', 'success');
      await refreshAllData();
    } catch (err) {
      showToast(`Error resetting: ${err.message}`, 'error');
    }
  };

  // Supervisor Field Log submission
  const handleSubmitSupervisorReport = async (rawText) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
    try {
      const data = await api.submitFieldLog(currentProjectId, {
        project_id: currentProjectId,
        raw_input_text: rawText,
        logged_by: currentDef.user_id,
      });
      setLastExtraction(data);
      showToast('AI extraction complete! Matched to WBS activity.', 'success');
      await refreshAllData();
    } catch (err) {
      showToast(`Submission failed: ${err.message}`, 'error');
    }
  };

  const handleVerifyLogDirectly = async (logId, approved) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
    try {
      const data = await api.verifyFieldLog(logId, {
        log_id: logId,
        verified_by: currentDef.user_id,
        approved,
      });
      showToast(
        approved
          ? `Verified! Activity updated to ${data.new_progress_percentage}%`
          : 'Field report rejected.',
        approved ? 'success' : 'info'
      );
      await refreshAllData();
    } catch (err) {
      showToast(`Verification failed: ${err.message}`, 'error');
    }
  };

  // Materials & PRs
  const handleSubmitConsumption = async (matId, qty, ref) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.FIELD_REPORTER;
    try {
      const res = await api.recordMaterialTransaction(currentProjectId, {
        material_id: matId,
        project_id: currentProjectId,
        transaction_type: 'CONSUMPTION',
        quantity: qty,
        recorded_by: currentDef.user_id,
        transaction_date: new Date().toISOString().split('T')[0],
        reason_or_reference: ref,
      });

      if (res.purchase_request_triggered) {
        showToast(
          `Consumption recorded! Current stock: ${res.new_stock}. Threshold breached — Auto Purchase Request generated for PM!`,
          'warning'
        );
      } else {
        showToast(`Consumption recorded. Current stock: ${res.new_stock}`, 'success');
      }
      await refreshAllData();
    } catch (err) {
      showToast(`Consumption failed: ${err.message}`, 'error');
    }
  };

  const handleSubmitRestock = async (matId, qty, challan) => {
    const currentDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.FIELD_REPORTER;
    try {
      const res = await api.recordMaterialRestock(currentProjectId, {
        material_id: matId,
        quantity: qty,
        challan_no: challan,
        supplier_name: 'UltraTech Cement Depot',
        supervisor_id: currentDef.user_id,
      });
      showToast(`Restock confirmed! New stock balance: ${res.new_stock}`, 'success');
      await refreshAllData();
    } catch (err) {
      showToast(`Restock failed: ${err.message}`, 'error');
    }
  };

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
  const handleSubmitMuster = async (gangName, u, ss, s) => {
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
        `Muster verified: ₹${res.total_wage_amount} payout authorized.`,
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
      let summary = `Activity: ${blame.activity_code} — ${blame.title}\nCurrent Version: ${blame.current_version}\n\nRevision History:\n`;
      blame.history?.forEach((h) => {
        summary += `v${h.version} | ${h.commit_id} by ${h.author_name} (${h.committed_at})\nMsg: ${h.commit_message}\nChange: ${h.change_description}\n\n`;
      });
      alert(summary);
    } catch (err) {
      showToast(`Failed to load blame: ${err.message}`, 'error');
    }
  };

  const currentRoleDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;

  // If unauthenticated, show the Clean Enterprise Command Gateway
  if (!isAuthenticated) {
    return <LoginGateway onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f1f5f9' }}>
      {/* Top Header: ☰ Left, Project Name, Role Badge, Right Quick-Switch Role & Logout */}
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
      />

      {/* 3-Bar Slide-Out Drawer (☰) */}
      <SidebarDrawer
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentRole={currentRole}
        currentView={currentView}
        onSelectView={(viewId) => setCurrentView(viewId)}
        onSelectRole={handleSelectRole}
        onSignOut={handleSignOut}
      />

      {/* Main Workspace Area: SHOWS ONLY ONE FUNCTIONAL VIEW AT A TIME */}
      <main className="app-body" style={{ flex: 1, padding: '1.5rem 1rem' }}>
        <div className="app-container" style={{ maxWidth: 1100, margin: '0 auto' }}>
          <SingleTaskWorkspace
            currentRole={currentRole}
            currentView={currentView}
            isHi={isHi}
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
            onApprovePR={handleApprovePR}
            onSubmitSupervisorReport={handleSubmitSupervisorReport}
            onSubmitRoleMaterialConsumption={handleSubmitConsumption}
            onSubmitRestock={handleSubmitRestock}
            onSubmitRoleSafetyAlert={handleSubmitSafetyAlert}
            onSubmitGangMuster={handleSubmitMuster}
            onOpenCommitModal={() => setIsCommitModalOpen(true)}
            onOpenImportModal={() => setIsImportModalOpen(true)}
            onOpenTraceability={handleOpenTraceability}
            onOpenAddMember={() => setIsAddMemberOpen(true)}
            onOpenBulkUpload={() => setIsBulkUploadOpen(true)}
            onViewDiff={handleViewDiff}
            onInspectBlame={handleInspectBlame}
            showToast={showToast}
          />
        </div>
      </main>

      {/* Modals */}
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
