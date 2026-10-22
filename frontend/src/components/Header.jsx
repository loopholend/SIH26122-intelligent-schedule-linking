import React from 'react';
import { LogOut, Play, AlertTriangle, Users } from 'lucide-react';
import { PROJECTS, CANONICAL_ROLES } from '../constants/roles';

export default function Header({
  currentProjectId,
  onProjectChange,
  currentRole,
  onSelectRole,
  onOpenSidebar,
  currentRoleDef,
  lang,
  onToggleLang,
  onRunDemo,
  onResetDemo,
  onSignOut,
}) {
  return (
    <header className="app-header">
      <div className="app-header__top app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', minHeight: 64, padding: '0 1rem' }}>
        {/* LEFT: 3-Bar Hamburger Icon (☰) + Project Name + Role Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
          {/* Prominent 3-Bar Hamburger Button */}
          <button
            onClick={onOpenSidebar}
            className="hamburger-btn"
            title="Open 3-Bar Navigation Menu (☰)"
            aria-label="Open 3-Bar navigation menu"
            style={{
              width: 44,
              height: 44,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 4.5,
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: 8,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <span style={{ display: 'block', width: 20, height: 2.5, background: '#f8fafc', borderRadius: 2 }}></span>
            <span style={{ display: 'block', width: 20, height: 2.5, background: '#f8fafc', borderRadius: 2 }}></span>
            <span style={{ display: 'block', width: 20, height: 2.5, background: '#f8fafc', borderRadius: 2 }}></span>
          </button>

          {/* Project Name Selector */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: '#94a3b8' }}>
              SIH26122 · National Infrastructure
            </span>
            <select
              value={currentProjectId}
              onChange={(e) => onProjectChange(e.target.value)}
              className="app-header__project-select"
              style={{ fontWeight: 800, fontSize: '0.875rem', color: '#f8fafc', background: 'transparent', border: 'none', padding: 0, cursor: 'pointer' }}
            >
              {PROJECTS.map((p) => (
                <option key={p.id} value={p.id} style={{ background: '#0f172a', color: '#fff' }}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* User's Role Badge */}
          <span
            className="badge badge--blue"
            style={{
              fontSize: '0.6875rem',
              fontWeight: 700,
              padding: '0.25rem 0.5rem',
              background: '#1e3a8a',
              color: '#bfdbfe',
              border: '1px solid #3b82f6',
              borderRadius: 6,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#60a5fa' }}></span>
            {currentRoleDef.displayRole || currentRole}
          </span>
        </div>

        {/* RIGHT: Demo Quick-Switch Role Dropdown + Language + Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          {/* Quick-Switch Role Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.04em' }}>
              Switch Role:
            </span>
            <select
              value={currentRole}
              onChange={(e) => onSelectRole(e.target.value)}
              style={{
                height: 36,
                fontSize: '0.75rem',
                fontWeight: 600,
                background: '#1e293b',
                color: '#f8fafc',
                border: '1px solid #475569',
                borderRadius: 6,
                padding: '0 0.5rem',
                cursor: 'pointer',
                maxWidth: 190,
              }}
              title="Demo Quick-Switch: test any of the 7 roles instantly"
            >
              {CANONICAL_ROLES.map((r) => (
                <option key={r.key} value={r.key} style={{ background: '#0f172a', color: '#fff' }}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Language Toggle */}
          <div className="lang-toggle" style={{ height: 32 }}>
            <button
              onClick={() => onToggleLang('en')}
              className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
              style={{ padding: '0 0.5rem', fontSize: 11 }}
            >
              EN
            </button>
            <button
              onClick={() => onToggleLang('hi')}
              className={`lang-btn ${lang === 'hi' ? 'active' : ''}`}
              style={{ padding: '0 0.5rem', fontSize: 11 }}
            >
              हिन्दी
            </button>
          </div>

          {/* Logout Button */}
          <button
            onClick={onSignOut}
            className="btn btn-ghost"
            style={{
              height: 36,
              padding: '0 0.625rem',
              color: '#f87171',
              borderColor: '#7f1d1d',
              background: '#450a0a',
              fontSize: '0.75rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
            title="Sign out of portal"
          >
            <LogOut style={{ width: 13, height: 13 }} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
