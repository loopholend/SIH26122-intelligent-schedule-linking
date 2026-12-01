import React, { useState, useEffect } from 'react';
import { GitCommit, X } from 'lucide-react';
import { api } from '../../api/client';
import { ROLE_DEFINITIONS } from '../../constants/roles';

export default function ScheduleCommitModal({
  isOpen,
  onClose,
  projectId,
  activities,
  currentRole,
  onCommitCreated,
  showToast,
}) {
  const [activityId, setActivityId] = useState(activities[0]?.activity_id || '');
  const [field, setField] = useState('planned_finish');
  const [newValue, setNewValue] = useState('2026-10-25');
  const [message, setMessage] = useState('');
  const [reason, setReason] = useState('Monsoon adjustment');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activities?.length > 0 && !activityId) {
      setActivityId(activities[0].activity_id);
    }
  }, [activities, activityId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentRoleDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.PLANNING_ENGINEER;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activityId || !newValue || !message) {
      showToast('Please fill all required fields.', 'error');
      return;
    }

    setLoading(true);
    try {
      const baselines = await api.getBaselines(projectId);
      const baselineId = baselines[0]?.baseline_id || 'base-v1';

      const res = await api.createCommit(projectId, {
        project_id: projectId,
        baseline_id: baselineId,
        author_id: currentRoleDef.user_id,
        author_name: `${currentRoleDef.name} (${currentRole})`,
        commit_message: message,
        reason: reason || 'Schedule revision',
        variation_order_ref: 'VO-REVISION',
        changes: [
          {
            activity_id: activityId,
            field: field,
            new_value: newValue,
          },
        ],
      });

      showToast(`Revision committed: ${res.commit_id} (${res.diff_count} change)`, 'success');
      if (onCommitCreated) onCommitCreated();
      onClose();
    } catch (err) {
      showToast(`Commit failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 2000 }}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">
              <GitCommit style={{ width: 16, height: 16, display: 'inline', verticalAlign: 'middle', color: '#d97706', marginRight: 6 }} />
              Create Schedule Revision (Git Commit)
            </div>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              Every revision is recorded with author, changed value, and variation order reference.
            </p>
          </div>
          <button onClick={onClose} className="modal-close">
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div className="form-group">
              <label className="form-label">Target Activity to Revise</label>
              <select
                value={activityId || activities[0]?.activity_id || ''}
                onChange={(e) => setActivityId(e.target.value)}
                className="form-control"
              >
                {activities.map((a) => (
                  <option key={a.activity_id} value={a.activity_id}>
                    {a.code} — {a.title} {a.spatial_tag ? `(${a.spatial_tag})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label className="form-label">Field to Change</label>
                <select
                  value={field}
                  onChange={(e) => setField(e.target.value)}
                  className="form-control"
                >
                  <option value="planned_finish">Planned Finish Date</option>
                  <option value="planned_start">Planned Start Date</option>
                  <option value="planned_duration_days">Planned Duration (Days)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">New Value</label>
                <input
                  type="text"
                  required
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  placeholder="e.g. 2026-10-25"
                  className="form-control"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Commit Message</label>
              <input
                type="text"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. Shift Pier 14 Concreting by 3 days due to heavy rain"
                className="form-control"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Reason / Variation Order Reference</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Rain delay — VO-RAIN-001"
                className="form-control"
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              <GitCommit style={{ width: 14, height: 14 }} />
              {loading ? 'Committing...' : 'Commit Revision'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
