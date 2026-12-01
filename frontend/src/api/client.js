const BASE_URL = '';

async function fetchJson(url, options = {}) {
  const { headers, ...restOptions } = options;
  const res = await fetch(`${BASE_URL}${url}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    ...restOptions,
  });

  if (!res.ok) {
    const errorText = await res.text();
    let errDetail = errorText;
    try {
      const errJson = JSON.parse(errorText);
      errDetail = errJson.detail || errorText;
    } catch {}
    const err = new Error(errDetail || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

export const api = {
  // Signed Cookie Session Auth
  sessionLogin: (loginData) =>
    fetchJson('/api/auth/session/login', {
      method: 'POST',
      body: JSON.stringify(loginData),
    }),
  switchSessionRole: (role, projectId = 'proj-nh48-bridge') =>
    fetchJson('/api/auth/session/switch-role', {
      method: 'POST',
      body: JSON.stringify({ role, project_id: projectId }),
    }),
  getSessionMe: () => fetchJson('/api/auth/session/me'),
  sessionLogout: () =>
    fetchJson('/api/auth/session/logout', {
      method: 'POST',
    }),

  // Projects & Users
  getProjects: (signal) => fetchJson('/api/projects', { signal }),
  getProject: (id, signal) => fetchJson(`/api/projects/${id}`, { signal }),
  getProgressSummary: (id, signal) => fetchJson(`/api/projects/${id}/progress-summary`, { signal }),
  getMembers: (id, signal) => fetchJson(`/api/projects/${id}/members`, { signal }),
  createUser: (userData) =>
    fetchJson('/api/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),
  addProjectMember: (projectId, memberData) =>
    fetchJson(`/api/projects/${projectId}/members`, {
      method: 'POST',
      body: JSON.stringify(memberData),
    }),

  // Schedule & Baseline
  getWbs: (projectId, signal) => fetchJson(`/api/projects/${projectId}/wbs`, { signal }),
  getActivities: (projectId, signal) => fetchJson(`/api/projects/${projectId}/activities`, { signal }),
  getCommits: (projectId, signal) => fetchJson(`/api/projects/${projectId}/schedule/commits`, { signal }),
  getBaselines: (projectId, signal) => fetchJson(`/api/projects/${projectId}/baselines`, { signal }),
  createCommit: (projectId, commitData) =>
    fetchJson(`/api/projects/${projectId}/schedule/commit`, {
      method: 'POST',
      body: JSON.stringify(commitData),
    }),
  getCommitDiff: (commitId) => fetchJson(`/api/schedule/commits/${commitId}/diff`),
  getActivityBlame: (activityId) => fetchJson(`/api/schedule/activities/${activityId}/blame`),
  importSchedule: (projectId, format, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return fetch(`/api/projects/${projectId}/schedule/import/${format}`, {
      method: 'POST',
      credentials: 'include',
      body: fd,
    }).then((res) => {
      if (!res.ok) throw new Error('Failed to import schedule');
      return res.json();
    });
  },

  // Field & AI
  submitFieldLog: (projectId, logData) =>
    fetchJson(`/api/projects/${projectId}/field-logs`, {
      method: 'POST',
      body: JSON.stringify(logData),
    }),
  getFieldLogs: (projectId, signal) => fetchJson(`/api/projects/${projectId}/field-logs`, { signal }),
  verifyFieldLog: (logId, verifyData) =>
    fetchJson(`/api/field-logs/${logId}/verify`, {
      method: 'POST',
      body: JSON.stringify(verifyData),
    }),

  // Materials & PRs
  getMaterials: (projectId, signal) => fetchJson(`/api/projects/${projectId}/materials`, { signal }),
  getLowStockAlerts: (projectId, signal) => fetchJson(`/api/projects/${projectId}/materials/low-stock-alerts`, { signal }),
  recordMaterialTransaction: (projectId, txData) =>
    fetchJson(`/api/projects/${projectId}/materials/transaction`, {
      method: 'POST',
      body: JSON.stringify(txData),
    }),
  recordMaterialRestock: (projectId, restockData) =>
    fetchJson(`/api/projects/${projectId}/materials/restock`, {
      method: 'POST',
      body: JSON.stringify(restockData),
    }),
  getPurchaseRequests: (projectId, signal) => fetchJson(`/api/projects/${projectId}/purchase-requests`, { signal }),
  peReviewPurchaseRequest: (requestId, reviewData) =>
    fetchJson(`/api/purchase-requests/${requestId}/pe-review`, {
      method: 'POST',
      body: JSON.stringify(reviewData),
    }),
  approvePurchaseRequest: (requestId, approveData) =>
    fetchJson(`/api/purchase-requests/${requestId}/approve`, {
      method: 'POST',
      body: JSON.stringify(approveData),
    }),

  // Labour Musters, Custom Categories & Budgets
  getMusters: (projectId, signal) => fetchJson(`/api/projects/${projectId}/labour/musters`, { signal }),
  submitMuster: (projectId, musterData) =>
    fetchJson(`/api/projects/${projectId}/labour/muster`, {
      method: 'POST',
      body: JSON.stringify(musterData),
    }),
  verifyMuster: (musterId, verifyData) =>
    fetchJson(`/api/labour/muster/${musterId}/verify`, {
      method: 'POST',
      body: JSON.stringify(verifyData),
    }),
  getCustomLaborCategories: (projectId, gangLeaderId, signal) =>
    fetchJson(`/api/projects/${projectId}/labour/custom-categories${gangLeaderId ? `?gang_leader_id=${gangLeaderId}` : ''}`, { signal }),
  createCustomLaborCategory: (projectId, categoryData) =>
    fetchJson(`/api/projects/${projectId}/labour/custom-categories`, {
      method: 'POST',
      body: JSON.stringify(categoryData),
    }),
  getDepartmentBudgets: (projectId, signal) => fetchJson(`/api/projects/${projectId}/department-budgets`, { signal }),
  allocateDepartmentBudget: (projectId, budgetData) =>
    fetchJson(`/api/projects/${projectId}/department-budgets/allocate`, {
      method: 'POST',
      body: JSON.stringify(budgetData),
    }),

  // Notifications
  getNotifications: (projectId, role, userId, unreadOnly = false, signal) => {
    const q = new URLSearchParams();
    if (unreadOnly) q.append('unread_only', 'true');
    const qs = q.toString();
    return fetchJson(`/api/projects/${projectId}/notifications${qs ? `?${qs}` : ''}`, { signal });
  },
  markNotificationRead: (notificationId) =>
    fetchJson(`/api/notifications/${notificationId}/mark-read`, {
      method: 'POST',
    }),
  markAllNotificationsRead: (projectId) =>
    fetchJson(`/api/projects/${projectId}/notifications/mark-all-read`, {
      method: 'POST',
    }),

  // Safety & Hindrances
  getSafetyAlerts: (projectId, signal) => fetchJson(`/api/projects/${projectId}/safety/alerts`, { signal }),
  createSafetyAlert: (projectId, alertData) =>
    fetchJson(`/api/projects/${projectId}/safety/alerts`, {
      method: 'POST',
      body: JSON.stringify(alertData),
    }),
  respondSafetyAlert: (alertId, responseData) =>
    fetchJson(`/api/safety/alerts/${alertId}/respond`, {
      method: 'POST',
      body: JSON.stringify(responseData),
    }),
  getHindrances: (projectId, signal) => fetchJson(`/api/projects/${projectId}/hindrances`, { signal }),
  createHindrance: (projectId, hindranceData) =>
    fetchJson(`/api/projects/${projectId}/hindrances`, {
      method: 'POST',
      body: JSON.stringify(hindranceData),
    }),

  // Traceability 360
  getTraceability360: (activityId) => fetchJson(`/api/activities/${activityId}/traceability-360`),

  // Drawings & RFIs
  getDrawings: (projectId, signal) => fetchJson(`/api/projects/${projectId}/drawings`, { signal }),
  createDrawing: (projectId, drawingData) =>
    fetchJson(`/api/projects/${projectId}/drawings`, {
      method: 'POST',
      body: JSON.stringify(drawingData),
    }),
  inspectDrawing: (drawingId, inspectData) =>
    fetchJson(`/api/drawings/${drawingId}/inspect`, {
      method: 'PATCH',
      body: JSON.stringify(inspectData),
    }),
  getRfis: (projectId, signal) => fetchJson(`/api/projects/${projectId}/rfis`, { signal }),
  createRfi: (projectId, rfiData) =>
    fetchJson(`/api/projects/${projectId}/rfis`, {
      method: 'POST',
      body: JSON.stringify(rfiData),
    }),
  respondRfi: (rfiId, responseText) =>
    fetchJson(`/api/rfis/${rfiId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ response_text: responseText }),
    }),

  // Demo Tours & Reset
  runDemoWorkflow: (projectId, wfNum) =>
    fetchJson(`/api/demo/run-workflow-${wfNum}?project_id=${projectId}`, {
      method: 'POST',
    }),
  resetDemoData: () =>
    fetchJson('/api/demo/reset', {
      method: 'POST',
    }),
};
