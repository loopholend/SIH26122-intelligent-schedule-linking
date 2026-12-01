import React, { useState, useEffect } from 'react';
import { Upload, X } from 'lucide-react';
import { api } from '../../api/client';

export default function ImportScheduleModal({
  isOpen,
  onClose,
  projectId,
  onScheduleImported,
  showToast,
}) {
  const [format, setFormat] = useState('csv');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      showToast('Please select a file to import.', 'error');
      return;
    }

    setLoading(true);
    try {
      const data = await api.importSchedule(projectId, format, file);
      showToast(
        `Imported successfully! Created ${data.imported_activities || data.imported_tasks || 0} activities.`,
        'success'
      );
      if (onScheduleImported) onScheduleImported();
      onClose();
    } catch (err) {
      showToast(`Import failed: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 2000 }}>
      <div className="modal-box" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Upload style={{ width: 16, height: 16, display: 'inline', verticalAlign: 'middle', color: '#1c64f2', marginRight: 6 }} />
            Import External Schedule
          </div>
          <button onClick={onClose} className="modal-close">
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <p style={{ fontSize: '0.875rem', color: '#475569' }}>
              Normalize a Primavera P6 (.XER) or Excel/CSV schedule into the internal WBS model.
            </p>

            <div className="form-group">
              <label className="form-label">Import Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="form-control"
              >
                <option value="csv">Excel / CSV Schedule Template</option>
                <option value="xer">Primavera P6 (.XER)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Schedule File</label>
              <input
                type="file"
                required
                accept={format === 'xer' ? '.xer' : '.csv,.xlsx'}
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="form-control"
                style={{ padding: '0.5rem' }}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              <Upload style={{ width: 15, height: 15 }} />
              {loading ? 'Importing...' : 'Import & Normalize'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
