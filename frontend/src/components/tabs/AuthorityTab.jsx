import React from 'react';
import { UserPlus, Upload } from 'lucide-react';
import { ROLE_DEFINITIONS } from '../../constants/roles';

export default function AuthorityTab({
  members,
  currentRole,
  onOpenAddMember,
  onOpenBulkUpload,
}) {
  const isAdminRole = currentRole === 'PROJECT_MANAGER' || currentRole === 'PLANNING_ENGINEER';

  return (
    <div className="tab-content">
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0f172a' }}>
            Capability-Based Authority &amp; Project Membership
          </h2>
          <p style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}>
            Authority is NOT a flat hierarchy. It is capability-scoped: <strong>ROLE → CAPABILITIES → PROJECT / DEPARTMENT / PACKAGE</strong>.
          </p>
        </div>

        {isAdminRole && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button onClick={onOpenAddMember} className="btn btn-primary btn-sm">
              <UserPlus style={{ width: 14, height: 14 }} />
              Add Team Member
            </button>
            <button onClick={onOpenBulkUpload} className="btn btn-ghost btn-sm">
              <Upload style={{ width: 14, height: 14 }} />
              Bulk Upload Roster
            </button>
          </div>
        )}
      </div>

      {/* 3-Tier Provisioning Chain Visual */}
      <div className="card card--info" style={{ marginBottom: '1.25rem' }}>
        <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'flex-start' }}>
          <div className="chain-step">
            <div className="chain-step__badge chain-step__badge--govt">GOV IT</div>
            <div className="chain-step__content">
              <div className="chain-step__title">Platform Super-Admin</div>
              <div className="chain-step__desc">
                Creates Project Space on tender award. Provisions Project Manager &amp; Minister/Client accounts.
              </div>
            </div>
          </div>

          <div className="chain-arrow-h">→</div>

          <div className="chain-step">
            <div className="chain-step__badge chain-step__badge--pm">PM</div>
            <div className="chain-step__content">
              <div className="chain-step__title">Project Manager (PROJECT_ADMIN)</div>
              <div className="chain-step__desc">
                Provisions Planning Engineer, Safety Officer, Structural Engineer.
              </div>
            </div>
          </div>

          <div className="chain-arrow-h">→</div>

          <div className="chain-step">
            <div className="chain-step__badge chain-step__badge--pe">PE / PM</div>
            <div className="chain-step__content">
              <div className="chain-step__title">Planning Engineer / Project Manager</div>
              <div className="chain-step__desc">
                Adds Site Supervisors &amp; Gang Leaders, assigns them to Pier/Section.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Memberships Table */}
      <div className="card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Designation</th>
                <th>Role</th>
                <th>Department</th>
                <th>Work Package Scope</th>
                <th>Capabilities Granted</th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                    Loading project memberships...
                  </td>
                </tr>
              ) : (
                members.map((m, i) => {
                  const def = ROLE_DEFINITIONS[m.role] || {};
                  const perms = def.capabilities || m.custom_permissions || [];
                  const tier = def.tier || 'Project Staff';

                  return (
                    <tr key={i}>
                      <td className="td-primary">
                        <div>{m.user_name}</div>
                        <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#94a3b8' }}>
                          {m.user_id}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.8125rem', color: '#475569' }}>
                        {m.designation || 'Staff'}
                      </td>
                      <td>
                        <span className="badge badge--blue" style={{ fontSize: 10 }}>
                          {m.role}
                        </span>
                        <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{tier}</div>
                      </td>
                      <td style={{ fontSize: '0.8125rem', color: '#475569' }}>
                        {m.department || 'All'}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {m.work_package_scope || 'General'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', maxWidth: 280 }}>
                          {perms.slice(0, 4).map((p) => (
                            <span key={p} className="capability-badge">
                              {p}
                            </span>
                          ))}
                          {perms.length > 4 && (
                            <span className="text-muted">+{perms.length - 4} more</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
