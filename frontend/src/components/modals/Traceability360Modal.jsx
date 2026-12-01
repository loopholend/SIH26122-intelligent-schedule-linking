import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Traceability360Modal({
  isOpen,
  onClose,
  traceData,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !traceData) return null;

  const act = traceData.activity || {};
  const p = traceData.planned_summary || {};
  const a = traceData.actual_summary || {};
  const fieldLogs = traceData.field_execution_logs || [];
  const hindrances = traceData.hindrance_records || [];

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 2000 }}>
      <div className="modal-box" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#1c64f2', marginBottom: 4 }}>
              Central Traceability — Activity 360°
            </div>
            <div className="modal-title">
              {act.code}: {act.title}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              WBS: {act.wbs_title} ({act.wbs_code}) · {act.spatial_tag || 'Site-Wide'} · {act.project_name}
            </div>
          </div>
          <button onClick={onClose} className="modal-close">
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            {/* Box 1: Planned */}
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '1rem' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: '#1e40af', marginBottom: '0.5rem' }}>
                1. What Was Planned?
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.375rem', fontSize: '0.875rem' }}>
                <span style={{ color: '#1e3a8a' }}>Schedule:</span>
                <strong>{p.planned_start} → {p.planned_finish} ({p.planned_duration_days}d)</strong>

                <span style={{ color: '#1e3a8a' }}>Measurement:</span>
                <strong>{p.measurement_method}</strong>

                <span style={{ color: '#1e3a8a' }}>Target Quantity:</span>
                <strong>{p.planned_quantity} {p.quantity_unit}</strong>

                <span style={{ color: '#1e3a8a' }}>Critical Path:</span>
                <strong style={{ color: p.is_critical_path ? '#d97706' : '#64748b' }}>
                  {p.is_critical_path ? 'YES — Master Milestone' : 'No'}
                </strong>
              </div>
            </div>

            {/* Box 2: Actual */}
            <div style={{ background: '#f0fdf4', border: '1px solid #6ee7b7', borderRadius: 8, padding: '1rem' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: '#065f46', marginBottom: '0.5rem' }}>
                2. What Actually Happened?
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.375rem', fontSize: '0.875rem' }}>
                <span style={{ color: '#065f46' }}>Physical Progress:</span>
                <strong style={{ fontSize: '1.25rem', color: '#047857' }}>
                  {a.actual_progress_percentage}%
                </strong>

                <span style={{ color: '#065f46' }}>Qty Completed:</span>
                <strong>{a.actual_quantity_completed} {p.quantity_unit}</strong>

                <span style={{ color: '#065f46' }}>Actual Start:</span>
                <strong>{a.actual_start || 'Pending'}</strong>

                <span style={{ color: '#065f46' }}>Status:</span>
                <strong>{a.status}</strong>
              </div>
            </div>

            {/* Box 3: Linked Field Logs */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '1rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: '#64748b', marginBottom: '0.5rem' }}>
                Linked Field Execution Logs ({fieldLogs.length})
              </div>
              {fieldLogs.length === 0 ? (
                <p style={{ fontSize: '0.8125rem', color: '#94a3b8', fontStyle: 'italic' }}>
                  No verified field logs yet for this activity.
                </p>
              ) : (
                fieldLogs.map((l, i) => (
                  <div key={i} className="field-log-item" style={{ marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.8125rem' }}>{l.logged_by_name || l.logged_by}</strong>
                      <span className={`badge ${l.verification_status === 'APPROVED' ? 'badge--green' : 'badge--amber'}`}>
                        {l.verification_status}
                      </span>
                    </div>
                    <div className="field-log-item__text">"{l.raw_input_text}"</div>
                    <div className="queue-item__meta">
                      <span>AI Confidence: {Math.round((l.confidence_score || 0) * 100)}%</span>
                      <span>Verified by: {l.verified_by_name || 'Planner'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Box 4: Hindrances & Delays */}
            <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 8, padding: '1rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: '#92400e', marginBottom: '0.5rem' }}>
                Delays &amp; Statutory Hindrances ({hindrances.length})
              </div>
              {hindrances.length === 0 ? (
                <p style={{ fontSize: '0.8125rem', color: '#94a3b8', fontStyle: 'italic' }}>
                  No delays or stoppages recorded for this activity.
                </p>
              ) : (
                hindrances.map((h, i) => (
                  <div key={i} className="queue-item" style={{ marginBottom: '0.375rem' }}>
                    <div className="queue-item__header">
                      <strong style={{ color: '#9b1c1c' }}>{h.reason}</strong>
                      <span style={{ color: '#d97706', fontWeight: 700 }}>{h.estimated_delay_days} days</span>
                    </div>
                    <div className="queue-item__body">{h.description}</div>
                    <div className="queue-item__meta">
                      <span>Responsibility: {h.responsibility_classification}</span>
                      <span>Status: {h.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
