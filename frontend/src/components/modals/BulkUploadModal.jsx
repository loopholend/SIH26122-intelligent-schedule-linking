import React, { useState, useEffect } from 'react';
import { Upload, Download, CheckCircle, AlertTriangle, X, Check } from 'lucide-react';
import { api } from '../../api/client';
import { ROLE_DEFINITIONS } from '../../constants/roles';

export default function BulkUploadModal({
  isOpen,
  onClose,
  projectId,
  onMembersAdded,
  showToast,
}) {
  const [step, setStep] = useState(1); // 1: Download Template, 2: Upload, 3: Review Preview
  const [parsedRows, setParsedRows] = useState([]);
  const [hasErrors, setHasErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validRoles = [
    'SITE_SUPERVISOR',
    'GANG_LEADER',
    'PLANNING_ENGINEER',
    'SAFETY_OFFICER',
    'DESIGN_ENGINEER',
  ];

  const handleDownloadTemplate = () => {
    const csvContent =
      'full_name,phone,email,role,department,spatial_tag\n' +
      'Manoj Kumar,9876543211,manoj.k@site.com,SITE_SUPERVISOR,Civil,Pier P1-P5\n' +
      'Karan Singh,9876543212,,GANG_LEADER,Labour,Rebar Gang #2\n' +
      'Dinesh Verma,9876543213,dinesh.v@site.com,SAFETY_OFFICER,HSE,Pier 10-20\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'official_roster_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Downloaded official_roster_template.csv', 'info');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text !== 'string') return;
      validateAndParseCSV(text);
    };
    reader.readAsText(file);
  };

  const validateAndParseCSV = (csvText) => {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) {
      showToast('CSV file is empty or has no data rows', 'error');
      return;
    }

    // Step 2: Header-Name Parsing (read by exact header string)
    const headerLine = lines[0].toLowerCase();
    const headers = headerLine.split(',').map((h) => h.trim().replace(/['"]/g, ''));

    const requiredHeaders = ['full_name', 'phone', 'role'];
    const missing = requiredHeaders.filter((rh) => !headers.includes(rh));
    if (missing.length > 0) {
      showToast(`Invalid template: Missing required column(s): ${missing.join(', ')}`, 'error');
      return;
    }

    const roleMap = {
      FIELD_REPORTER: 'SITE_SUPERVISOR',
      SITE_SUPERVISOR: 'SITE_SUPERVISOR',
      CREW_LEAD: 'GANG_LEADER',
      GANG_LEADER: 'GANG_LEADER',
      SAFETY_INSPECTOR: 'SAFETY_OFFICER',
      SAFETY_OFFICER: 'SAFETY_OFFICER',
      SCHEDULE_CONTROLLER: 'PLANNING_ENGINEER',
      PLANNING_ENGINEER: 'PLANNING_ENGINEER',
      DESIGN_AUTHORITY: 'DESIGN_ENGINEER',
      DESIGN_ENGINEER: 'DESIGN_ENGINEER',
      PROJECT_ADMIN: 'PROJECT_MANAGER',
      PROJECT_MANAGER: 'PROJECT_MANAGER',
      EXECUTIVE_AUDITOR: 'EXECUTIVE_CLIENT',
      EXECUTIVE_CLIENT: 'EXECUTIVE_CLIENT',
    };

    const rows = [];
    let anyError = false;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = line.split(',').map((v) => v.trim().replace(/^["']|["']$/g, ''));
      const rowObj = {};
      headers.forEach((h, idx) => {
        rowObj[h] = values[idx] || '';
      });

      const errors = [];

      // Validate phone: Indian 10-digit regex ^[6-9]\d{9}$
      const phoneClean = rowObj['phone']?.trim();
      if (!phoneClean) {
        errors.push("Missing phone number");
      } else if (!/^[6-9]\d{9}$/.test(phoneClean)) {
        if (phoneClean.length !== 10) {
          errors.push(`Phone number '${phoneClean}' is only ${phoneClean.length} digits (must be 10 digits starting with 6-9)`);
        } else {
          errors.push(`Phone number '${phoneClean}' must start with 6, 7, 8, or 9`);
        }
      }

      // Validate role
      const rawRole = rowObj['role']?.trim().toUpperCase();
      let canonicalRole = roleMap[rawRole];

      if (!rawRole) {
        errors.push("Missing role");
      } else if (!canonicalRole) {
        if (rawRole.includes('SUPERVISOR')) {
          errors.push(`Role '${rawRole}' invalid — did you mean 'FIELD_REPORTER'?`);
        } else if (rawRole.includes('GANG') || rawRole.includes('CREW') || rawRole.includes('LEADER')) {
          errors.push(`Role '${rawRole}' invalid — did you mean 'CREW_LEAD'?`);
        } else if (rawRole.includes('SAFETY') || rawRole.includes('HSE')) {
          errors.push(`Role '${rawRole}' invalid — did you mean 'SAFETY_INSPECTOR'?`);
        } else if (rawRole.includes('PLAN')) {
          errors.push(`Role '${rawRole}' invalid — did you mean 'SCHEDULE_CONTROLLER'?`);
        } else if (rawRole.includes('STRUCT') || rawRole.includes('DESIGN')) {
          errors.push(`Role '${rawRole}' invalid — did you mean 'DESIGN_AUTHORITY'?`);
        } else {
          errors.push(`Role '${rawRole}' invalid. Allowed: FIELD_REPORTER, CREW_LEAD, SAFETY_INSPECTOR, SCHEDULE_CONTROLLER, DESIGN_AUTHORITY`);
        }
      }

      // Validate name
      const nameClean = rowObj['full_name']?.trim();
      if (!nameClean) {
        errors.push("Missing full name");
      }

      const isValid = errors.length === 0;
      if (!isValid) anyError = true;

      rows.push({
        rowNumber: i + 1,
        fullName: nameClean,
        phone: phoneClean,
        email: rowObj['email'] || '',
        role: rawRole,
        canonicalRole: canonicalRole || rawRole,
        department: rowObj['department'] || 'Civil',
        spatialTag: rowObj['spatial_tag'] || 'Site-Wide',
        isValid,
        errors,
      });
    }

    setParsedRows(rows);
    setHasErrors(anyError);
    setStep(3);
  };

  const handleConfirmSave = async () => {
    const validRows = parsedRows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      showToast('No valid rows to save.', 'error');
      return;
    }

    setSaving(true);
    try {
      for (const row of validRows) {
        const roleKey = row.canonicalRole || row.role;
        const userPrefix = roleKey.split('_').map((w) => w[0]).join('');
        const userId = `${userPrefix}-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 90 + 10)}`;

        await api.createUser({
          user_id: userId,
          name: row.fullName,
          email: row.email || `${userId.toLowerCase()}@site.local`,
          phone: row.phone,
          designation: ROLE_DEFINITIONS[roleKey]?.designation || roleKey,
          org_id: 'org-lt-const',
        });

        await api.addProjectMember(projectId, {
          user_id: userId,
          role: roleKey,
          department: row.department,
          work_package_scope: row.spatialTag,
          custom_permissions: ROLE_DEFINITIONS[roleKey]?.capabilities || [],
        });
      }

      showToast(`Successfully onboarded ${validRows.length} team members!`, 'success');
      if (onMembersAdded) onMembersAdded();
      onClose();
      setStep(1);
      setParsedRows([]);
    } catch (err) {
      showToast(`Error saving roster: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 2000 }}>
      <div className="modal-box" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">
              <Upload style={{ width: 16, height: 16, display: 'inline', verticalAlign: 'middle', color: '#057a55', marginRight: 6 }} />
              Bulk Roster Upload (Zero-Shift Architecture)
            </div>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              Header-name parsed and strictly validated before database commit.
            </p>
          </div>
          <button onClick={onClose} className="modal-close">
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Step Indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 600 }}>
            <span className={`step-badge ${step === 1 ? 'step-badge--active' : step > 1 ? 'step-badge--done' : ''}`}>
              1. Download Template
            </span>
            <span style={{ color: '#cbd5e1' }}>→</span>
            <span className={`step-badge ${step === 2 ? 'step-badge--active' : step > 2 ? 'step-badge--done' : ''}`}>
              2. Upload File
            </span>
            <span style={{ color: '#cbd5e1' }}>→</span>
            <span className={`step-badge ${step === 3 ? 'step-badge--active' : ''}`}>
              3. Review &amp; Confirm
            </span>
          </div>

          {/* STEP 1: Download Locked Template */}
          {step === 1 && (
            <div>
              <div style={{ background: '#f0fdf4', border: '1px solid #6ee7b7', borderRadius: 8, padding: '1rem' }}>
                <div style={{ fontWeight: 700, color: '#065f46', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                  Step 1: Download Official Locked Template
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', background: '#fff', border: '1px solid #bbf7d0', borderRadius: 4, padding: '0.625rem', color: '#1e293b' }}>
                  full_name, phone, email, role, department, spatial_tag
                </div>
                <div style={{ marginTop: '0.75rem', fontSize: '0.8125rem', color: '#065f46', lineHeight: 1.5 }}>
                  • <strong>phone</strong>: 10-digit Indian mobile number (e.g. 9876543210)<br />
                  • <strong>role</strong>: SITE_SUPERVISOR, GANG_LEADER, SAFETY_OFFICER, PLANNING_ENGINEER, DESIGN_ENGINEER<br />
                  • <strong>spatial_tag</strong>: Assigned pier/package (e.g. Pier-14, Pier P1-P5)
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="btn btn-success"
                  style={{ marginTop: '0.875rem' }}
                >
                  <Download style={{ width: 15, height: 15 }} />
                  Download Official Roster Template (.csv)
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" onClick={() => setStep(2)} className="btn btn-primary btn-sm">
                  Next: Upload Filled File →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Upload CSV */}
          {step === 2 && (
            <div>
              <div className="form-group">
                <label className="form-label">Select Roster File (.csv)</label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="form-control"
                  style={{ padding: '0.5rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>
                <button type="button" onClick={() => setStep(1)} className="btn btn-ghost btn-sm">
                  ← Back to Template
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Dry-Run Staging Preview */}
          {step === 3 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#334155' }}>
                  Staging Preview ({parsedRows.length} rows parsed)
                </div>
                {hasErrors ? (
                  <span className="badge badge--red">
                    <AlertTriangle style={{ width: 11, height: 11 }} /> Validation Errors Found
                  </span>
                ) : (
                  <span className="badge badge--green">
                    <CheckCircle style={{ width: 11, height: 11 }} /> All Rows Valid
                  </span>
                )}
              </div>

              <div style={{ maxHeight: 260, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 6 }}>
                <table className="bulk-preview-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Full Name</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Dept</th>
                      <th>Spatial Tag</th>
                      <th>Validation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRows.map((r, i) => (
                      <tr key={i} className={r.isValid ? 'row-valid' : 'row-error'}>
                        <td>{r.rowNumber}</td>
                        <td style={{ fontWeight: 600 }}>{r.fullName || <span className="cell-error">Missing</span>}</td>
                        <td className={r.isValid ? '' : 'cell-error'}>{r.phone || 'Missing'}</td>
                        <td>{r.role}</td>
                        <td>{r.department}</td>
                        <td>{r.spatialTag}</td>
                        <td>
                          {r.isValid ? (
                            <span style={{ color: '#057a55', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 2 }}>
                              <Check style={{ width: 12, height: 12 }} /> Ready
                            </span>
                          ) : (
                            <span className="cell-error">{r.errors.join('; ')}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                <button type="button" onClick={() => setStep(2)} className="btn btn-ghost btn-sm">
                  ← Upload Different File
                </button>

                <button
                  type="button"
                  onClick={handleConfirmSave}
                  disabled={hasErrors || saving || parsedRows.length === 0}
                  className="btn btn-success"
                >
                  <Check style={{ width: 14, height: 14 }} />
                  {saving ? 'Saving...' : 'Confirm & Save All Valid Rows'}
                </button>
              </div>
            </div>
          )}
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
