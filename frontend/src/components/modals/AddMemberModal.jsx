import React, { useState, useEffect } from 'react';
import { UserPlus, Info, CheckCircle, X } from 'lucide-react';
import { api } from '../../api/client';
import { ROLE_DEFINITIONS } from '../../constants/roles';

export default function AddMemberModal({
  isOpen,
  onClose,
  projectId,
  currentRole,
  onMemberAdded,
  showToast,
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('SITE_SUPERVISOR');
  const [department, setDepartment] = useState('Civil');
  const [spatialTag, setSpatialTag] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentRoleDef = ROLE_DEFINITIONS[currentRole] || ROLE_DEFINITIONS.PROJECT_MANAGER;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      setErrorMsg('Full Name is required.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg("Phone must be a valid 10-digit Indian mobile number (starts with 6, 7, 8, or 9).");
      return;
    }

    if (!role) {
      setErrorMsg('Please select a role.');
      return;
    }

    setLoading(true);
    try {
      // Generate standard ID
      const userPrefix = role.split('_').map((w) => w[0]).join('');
      const userId = `${userPrefix}-${Date.now().toString().slice(-4)}`;

      // 1. Create User
      await api.createUser({
        user_id: userId,
        name: cleanName,
        email: email.trim() || `${userId.toLowerCase()}@site.local`,
        phone: cleanPhone,
        designation: ROLE_DEFINITIONS[role]?.designation || role,
        org_id: 'org-lt-const',
      });

      // 2. Add Project Membership
      await api.addProjectMember(projectId, {
        user_id: userId,
        role: role,
        department: department,
        work_package_scope: spatialTag.trim() || 'Site-Wide',
        custom_permissions: ROLE_DEFINITIONS[role]?.capabilities || [],
      });

      setSuccessMsg(`Successfully provisioned ${cleanName} (${userId}) as ${role} for ${projectId}!`);
      showToast(`User ${cleanName} onboarded and granted ${role} permissions.`, 'success');

      // Reset form
      setName('');
      setPhone('');
      setEmail('');
      setSpatialTag('');

      if (onMemberAdded) onMemberAdded();
      setTimeout(() => {
        onClose();
        setSuccessMsg('');
      }, 1500);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to onboard team member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 2000 }}>
      <div className="modal-box" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">
              <UserPlus style={{ width: 16, height: 16, display: 'inline', verticalAlign: 'middle', color: '#1c64f2', marginRight: 6 }} />
              Add Team Member to Project
            </div>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              Provision lower-tier site personnel and assign them to specific bridge piers / sections.
            </p>
          </div>
          <button onClick={onClose} className="modal-close">
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {/* Provisioning Authority Notice */}
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 6,
                padding: '0.75rem 1rem',
                fontSize: '0.8125rem',
                color: '#1e40af',
                display: 'flex',
                gap: '0.5rem',
                alignItems: 'flex-start',
              }}
            >
              <Info style={{ width: 14, height: 14, flexShrink: 0, marginTop: 2 }} />
              <span>
                Authorized Onboarding: You are provisioning as <strong>{currentRoleDef.designation}</strong>. In accordance with the 3-tier invite chain, accounts are restricted to the selected project workspace.
              </span>
            </div>

            {errorMsg && (
              <div style={{ background: '#fdf2f2', border: '1px solid #fca5a5', borderRadius: 6, padding: '0.625rem 0.875rem', fontSize: '0.8125rem', color: '#c81e1e' }}>
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div style={{ background: '#f0fdf4', border: '1px solid #6ee7b7', borderRadius: 6, padding: '0.625rem 0.875rem', fontSize: '0.8125rem', color: '#065f46', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle style={{ width: 15, height: 15 }} />
                <span>{successMsg}</span>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">
                  Full Name <span style={{ color: '#e02424' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Suresh Kumar Sharma"
                  className="form-control"
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  10-Digit Mobile Number <span style={{ color: '#e02424' }}>*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="form-control"
                />
                <span style={{ fontSize: '0.6875rem', color: '#64748b', marginTop: '0.25rem' }}>
                  Required for Field OTP/PIN login
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Email Address <span style={{ color: '#94a3b8', fontWeight: 400 }}>(Optional for field)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="suresh@site.com"
                  className="form-control"
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Role <span style={{ color: '#e02424' }}>*</span>
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="form-control"
                >
                  <option value="SITE_SUPERVISOR">Site Supervisor (FIELD_REPORTER)</option>
                  <option value="GANG_LEADER">Gang Leader / Mate (CREW_LEAD)</option>
                  <option value="SAFETY_OFFICER">Safety Officer (SAFETY_INSPECTOR)</option>
                  <option value="PLANNING_ENGINEER">Planning Engineer (SCHEDULE_CONTROLLER)</option>
                  <option value="DESIGN_ENGINEER">Structural Engineer (DESIGN_AUTHORITY)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Department <span style={{ color: '#e02424' }}>*</span>
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="form-control"
                >
                  <option value="Civil">Civil / Substructure</option>
                  <option value="Piping">Piping &amp; Utilities</option>
                  <option value="Electrical">Electrical</option>
                  <option value="HSE">HSE / Safety</option>
                  <option value="Planning">Planning &amp; Controls</option>
                  <option value="Structural">Structural Engineering</option>
                  <option value="Labour">Labour / Rebar Gang</option>
                </select>
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">
                  Assigned WBS / Spatial Tag <span style={{ color: '#94a3b8', fontWeight: 400 }}>(e.g. Pier-14, Pier P1–P5, Foundation)</span>
                </label>
                <input
                  type="text"
                  value={spatialTag}
                  onChange={(e) => setSpatialTag(e.target.value)}
                  placeholder="Pier-14"
                  className="form-control"
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              <UserPlus style={{ width: 15, height: 15 }} />
              {loading ? 'Provisioning...' : 'Provision & Add to Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
