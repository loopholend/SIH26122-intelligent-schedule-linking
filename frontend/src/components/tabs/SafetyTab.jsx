import React, { useState } from 'react';
import { AlertOctagon, BellRing, Inbox, BookOpen } from 'lucide-react';

export default function SafetyTab({
  safetyAlerts,
  hindrances,
  onSubmitSafetyAlert,
  onRespondSafetyAlert,
}) {
  const [loc, setLoc] = useState('Pier 15');
  const [severity, setSeverity] = useState('CRITICAL_STOP_WORK');
  const [desc, setDesc] = useState('Frayed staging wire rope and missing mid-rails on Pier 15 formwork. Immediate fall hazard.');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!desc.trim()) return;
    setLoading(true);
    try {
      await onSubmitSafetyAlert(loc, severity, desc.trim());
      setDesc('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tab-content">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Stop-Work Notice Form */}
        <div className="stopwork-card">
          <div className="stopwork-header">
            <div className="stopwork-header__icon">
              <AlertOctagon style={{ width: 22, height: 22, color: 'white' }} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#c81e1e' }}>
                Safety Officer — Hazard Notice
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#7f1d1d' }}>
                Dispatch a digital stop-work alert directly to the Site Supervisor's queue.
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
            <div>
              <label className="form-label">Affected Location / Pier</label>
              <input
                type="text"
                required
                value={loc}
                onChange={(e) => setLoc(e.target.value)}
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">Hazard Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="form-control"
                style={{ fontWeight: 700 }}
              >
                <option value="CRITICAL_STOP_WORK">CRITICAL — Immediate Stop Work</option>
                <option value="MEDIUM">MEDIUM — Staging / Equipment Risk</option>
                <option value="LOW">LOW — PPE Warning / Minor Risk</option>
              </select>
            </div>

            <div>
              <label className="form-label">Description of Defect / Hazard</label>
              <textarea
                rows={3}
                required
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="form-control"
                placeholder="e.g. Frayed staging wire rope and missing mid-rails on Pier 15 formwork. Immediate fall hazard."
              />
            </div>

            <button type="submit" disabled={loading} className="btn-stop-work" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', width: '100%', fontFamily: 'inherit', cursor: 'pointer' }}>
              <BellRing style={{ width: 20, height: 20 }} />
              {loading ? 'Dispatching...' : 'Dispatch Stop-Work Notice to Site Supervisor'}
            </button>
          </form>
        </div>

        {/* Active Alerts Inbox */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <Inbox style={{ width: 16, height: 16, color: '#1c64f2' }} />
              Site Supervisor Alert Inbox
            </div>
            <div className="card-subtitle">
              Supervisor can resolve locally or escalate to Planning Engineer.
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: 400, overflowY: 'auto' }}>
              {safetyAlerts.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state__title">No safety alerts recorded.</div>
                  <div className="empty-state__body">All clear. Site is in a safe condition.</div>
                </div>
              ) : (
                safetyAlerts.map((a) => {
                  const isPending = a.status === 'SENT_TO_SUPERVISOR';
                  const bc =
                    a.severity === 'CRITICAL_STOP_WORK'
                      ? 'badge--red'
                      : a.severity === 'MEDIUM'
                      ? 'badge--amber'
                      : 'badge--grey';

                  const statusLabel =
                    {
                      SENT_TO_SUPERVISOR: 'Awaiting Supervisor Response',
                      ESCALATED_TO_PLANNER: 'Escalated to Planner',
                      RESOLVED_LOCALLY: 'Resolved Locally',
                    }[a.status] || a.status;

                  return (
                    <div
                      key={a.alert_id}
                      className={`queue-item ${a.severity === 'CRITICAL_STOP_WORK' && isPending ? 'queue-item--urgent' : ''}`}
                    >
                      <div className="queue-item__header">
                        <div className="queue-item__title">
                          {a.alert_id} — @ {a.location_tag || 'Site'}
                        </div>
                        <span className={`badge ${bc}`}>{a.severity.replace(/_/g, ' ')}</span>
                      </div>
                      <div className="queue-item__body">{a.description}</div>
                      <div className="queue-item__meta">
                        <span>Status: <strong>{statusLabel}</strong></span>
                        <span>{new Date(a.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
                      </div>
                      {isPending && (
                        <div className="queue-item__actions">
                          <button
                            onClick={() => onRespondSafetyAlert(a.alert_id, 'RESOLVE_LOCALLY')}
                            className="btn btn-ghost btn-sm"
                          >
                            Resolve on Site
                          </button>
                          <button
                            onClick={() => onRespondSafetyAlert(a.alert_id, 'ESCALATE_TO_PLANNER')}
                            className="btn btn-danger btn-sm"
                          >
                            Escalate to Planner
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Statutory Hindrance Register */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <BookOpen style={{ width: 16, height: 16, color: '#d97706' }} />
            Statutory Hindrance Register
          </div>
          <div className="card-subtitle">
            Contractual delay records linked to activities. Fault classification supports Extension of Time (EoT) claims.
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hindrance ID</th>
                <th>Activity Impacted</th>
                <th>Reason</th>
                <th>Start Date &amp; Time</th>
                <th>Est. Delay (days)</th>
                <th>Schedule Impact</th>
                <th>Responsibility</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {hindrances.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                    No hindrance records. Trigger by escalating a safety alert.
                  </td>
                </tr>
              ) : (
                hindrances.map((h) => (
                  <tr key={h.hindrance_id}>
                    <td className="td-mono">{h.hindrance_id}</td>
                    <td className="td-primary">{h.activity_title || 'General Works'}</td>
                    <td>{h.reason}</td>
                    <td style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                      {h.start_datetime?.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td style={{ fontWeight: 700, color: '#d97706' }}>{h.estimated_delay_days} days</td>
                    <td style={{ fontSize: '0.8125rem', color: '#475569' }}>
                      {h.schedule_impact_summary || '—'}
                    </td>
                    <td style={{ fontSize: '0.8125rem', color: '#475569' }}>
                      {h.responsibility_classification}
                    </td>
                    <td><span className="badge badge--red">{h.status}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
