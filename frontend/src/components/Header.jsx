import React, { useState, useRef, useEffect } from 'react';
import { LogOut, Bell, Check, CheckCheck, AlertTriangle, AlertOctagon, Info } from 'lucide-react';
import { PROJECTS, CANONICAL_ROLES, ROLE_DEFINITIONS, toCanonicalRole } from '../constants/roles';

export default function Header({
  currentProjectId,
  onProjectChange,
  currentRole,
  onSelectRole,
  onOpenSidebar,
  currentRoleDef,
  lang,
  onToggleLang,
  onSignOut,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  isSwitchingRole = false,
}) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const canonical = toCanonicalRole(currentRole);
  const activeDef = ROLE_DEFINITIONS[canonical] || currentRoleDef || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;

  useEffect(() => {
    setIsNotifOpen(false);
  }, [canonical]);

  const unreadNotifications = notifications.filter((n) => !n.is_read);
  const unreadCount = unreadNotifications.length;

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    }
    if (isNotifOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNotifOpen]);

  return (
    <header className="app-header">
      <div
        className="app-header__top app-container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          minHeight: 64,
          padding: '0 1rem',
          position: 'relative',
        }}
      >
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
            <span
              style={{
                fontSize: 9.5,
                fontWeight: 700,
                letterSpacing: '.06em',
                textTransform: 'uppercase',
                color: '#94a3b8',
              }}
            >
              SIH26122 · National Infrastructure
            </span>
            <select
              value={currentProjectId}
              onChange={(e) => onProjectChange(e.target.value)}
              className="app-header__project-select"
              style={{
                fontWeight: 800,
                fontSize: '0.875rem',
                color: '#f8fafc',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
              }}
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
            {activeDef.displayRole || activeDef.name || canonical}
          </span>
        </div>

        {/* RIGHT: Quick-Switch + Notifications Bell + Lang + Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexShrink: 0 }}>
          {/* Quick-Switch Role Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '.04em',
              }}
            >
              Role:
            </span>
            <select
              value={canonical}
              disabled={isSwitchingRole}
              aria-label="Role selector"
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
                maxWidth: 185,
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

          {/* Notification Bell with Badge & Dropdown */}
          <div style={{ position: 'relative' }} ref={notifRef}>
            <button
              onClick={() => setIsNotifOpen((prev) => !prev)}
              className="btn btn-ghost"
              style={{
                position: 'relative',
                width: 38,
                height: 38,
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: isNotifOpen ? '#334155' : '#1e293b',
                border: '1px solid #475569',
                borderRadius: 8,
                cursor: 'pointer',
                color: unreadCount > 0 ? '#f87171' : '#cbd5e1',
              }}
              title={unreadCount > 0 ? `${unreadCount} Unread Notifications` : 'Notifications'}
              aria-label="Open notifications"
            >
              <Bell style={{ width: 18, height: 18 }} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: '0.625rem',
                    fontWeight: 800,
                    borderRadius: 9999,
                    minWidth: 18,
                    height: 18,
                    padding: '0 4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 8px rgba(239, 68, 68, 0.8)',
                    border: '1.5px solid #0f172a',
                  }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Popover Dropdown */}
            {isNotifOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 48,
                  right: 0,
                  width: 360,
                  maxHeight: 450,
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: 10,
                  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.6)',
                  zIndex: 1200,
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                {/* Popover Header */}
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid #1e293b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#1e293b',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Bell style={{ width: 14, height: 14, color: '#60a5fa' }} />
                    <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: '#f8fafc' }}>
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span
                        style={{
                          fontSize: '0.6875rem',
                          background: '#dc2626',
                          color: '#fff',
                          padding: '1px 6px',
                          borderRadius: 10,
                          fontWeight: 700,
                        }}
                      >
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => onMarkAllNotificationsRead && onMarkAllNotificationsRead()}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#60a5fa',
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <CheckCheck style={{ width: 12, height: 12 }} />
                      Mark all read
                    </button>
                  )}
                </div>

                {/* Popover List */}
                <div style={{ overflowY: 'auto', flex: 1, maxHeight: 380 }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#64748b', fontSize: '0.8125rem' }}>
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((n) => {
                      const isCrit = n.severity === 'CRITICAL';
                      const isWarn = n.severity === 'WARNING';
                      return (
                        <div
                          key={n.notification_id}
                          style={{
                            padding: '0.75rem 1rem',
                            borderBottom: '1px solid #1e293b',
                            background: n.is_read ? 'transparent' : 'rgba(30, 41, 59, 0.6)',
                            display: 'flex',
                            gap: 10,
                            alignItems: 'flex-start',
                            transition: 'background 0.2s',
                          }}
                        >
                          <div style={{ marginTop: 2 }}>
                            {isCrit ? (
                              <AlertOctagon style={{ width: 16, height: 16, color: '#ef4444' }} />
                            ) : isWarn ? (
                              <AlertTriangle style={{ width: 16, height: 16, color: '#f59e0b' }} />
                            ) : (
                              <Info style={{ width: 16, height: 16, color: '#3b82f6' }} />
                            )}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                              <span
                                style={{
                                  fontSize: '0.78125rem',
                                  fontWeight: n.is_read ? 600 : 800,
                                  color: isCrit ? '#fca5a5' : '#f8fafc',
                                  lineHeight: 1.3,
                                }}
                              >
                                {n.title}
                              </span>
                              {!n.is_read && (
                                <button
                                  onClick={() => onMarkNotificationRead && onMarkNotificationRead(n.notification_id)}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#94a3b8',
                                    cursor: 'pointer',
                                    padding: 2,
                                  }}
                                  title="Mark as read"
                                >
                                  <Check style={{ width: 13, height: 13 }} />
                                </button>
                              )}
                            </div>
                            <div style={{ fontSize: '0.71875rem', color: '#94a3b8', marginTop: 3, lineHeight: 1.35 }}>
                              {n.message}
                            </div>
                            <div style={{ fontSize: '0.625rem', color: '#64748b', marginTop: 4 }}>
                              {n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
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
