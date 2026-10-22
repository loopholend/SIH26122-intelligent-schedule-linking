const BASE_URL = '';

async function fetchJson(url, options = {}) {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const errorText = await res.text();
    let errDetail = errorText;
    try {
      const errJson = JSON.parse(errorText);
      errDetail = errJson.detail || errorText;
    } catch {}
    throw new Error(errDetail || `Request failed with status ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Projects & Users
  getProjects: () => fetchJson('/api/projects'),
  getProject: (id) => fetchJson(`/api/projects/${id}`),
  getProgressSummary: (id) => fetchJson(`/api/projects/${id}/progress-summary`),
  getMembers: (id) => fetchJson(`/api/projects/${id}/members`),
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
  getWbs: (projectId) => fetchJson(`/api/projects/${projectId}/wbs`),
  getActivities: (projectId) => fetchJson(`/api/projects/${projectId}/activities`),
  getCommits: (projectId) => fetchJson(`/api/projects/${projectId}/schedule/commits`),
  getBaselines: (projectId) => fetchJson(`/api/projects/${projectId}/baselines`),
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
  getFieldLogs: (projectId) => fetchJson(`/api/projects/${projectId}/field-logs`),
  verifyFieldLog: (logId, verifyData) =>
    fetchJson(`/api/field-logs/${logId}/verify`, {
      method: 'POST',
      body: JSON.stringify(verifyData),
    }),

  // Materials & PRs
  getMaterials: (projectId) => fetchJson(`/api/projects/${projectId}/materials`),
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
  getPurchaseRequests: (projectId) => fetchJson(`/api/projects/${projectId}/purchase-requests`),
  approvePurchaseRequest: (requestId, approveData) =>
    fetchJson(`/api/purchase-requests/${requestId}/approve`, {
      method: 'POST',
      body: JSON.stringify(approveData),
    }),

  // Labour Musters
  getMusters: (projectId) => fetchJson(`/api/projects/${projectId}/labour/musters`),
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

  // Safety & Hindrances
  getSafetyAlerts: (projectId) => fetchJson(`/api/projects/${projectId}/safety/alerts`),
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
  getHindrances: (projectId) => fetchJson(`/api/projects/${projectId}/hindrances`),
  createHindrance: (projectId, hindranceData) =>
    fetchJson(`/api/projects/${projectId}/hindrances`, {
      method: 'POST',
      body: JSON.stringify(hindranceData),
    }),

  // Traceability 360
  getTraceability360: (activityId) => fetchJson(`/api/activities/${activityId}/traceability-360`),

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
