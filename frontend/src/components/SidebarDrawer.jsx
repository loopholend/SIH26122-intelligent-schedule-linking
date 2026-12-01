import React from 'react';
import {
  X,
  LogOut,
  ChevronRight,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Activity,
  PieChart,
  ShoppingCart,
  UserPlus,
  CalendarRange,
  GitBranch,
  Sparkles,
  Package,
  BadgeCheck,
  FileWarning,
  Users,
  FileText,
  Camera,
  MessageSquare,
  AlertOctagon,
  ShieldAlert,
  Mic,
  MinusCircle,
  PlusCircle,
  BellRing,
  ClipboardList,
  Receipt,
  CheckSquare,
  BarChart3,
} from 'lucide-react';
import { ROLE_DEFINITIONS, ROLE_MENU_ITEMS, CANONICAL_ROLES, toCanonicalRole } from '../constants/roles';

// Icon map helper
const ICON_MAP = {
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Activity,
  PieChart,
  ShoppingCart,
  UserPlus,
  CalendarRange,
  GitBranch,
  Sparkles,
  Package,
  BadgeCheck,
  FileWarning,
  Users,
  FileText,
  Camera,
  MessageSquare,
  AlertOctagon,
  ShieldAlert,
  Mic,
  MinusCircle,
  PlusCircle,
  BellRing,
  ClipboardList,
  Receipt,
  CheckSquare,
  BarChart3,
};

export default function SidebarDrawer({
  isOpen,
  onClose,
  currentRole,
  currentView,
  onSelectView,
  onSelectRole,
  onSignOut,
}) {
  const canonical = toCanonicalRole(currentRole);
  const currentDef = ROLE_DEFINITIONS[canonical] || ROLE_DEFINITIONS.SCHEDULE_CONTROLLER;
  const menuItems = ROLE_MENU_ITEMS[canonical] || [];

  return (
    <>
      {/* Backdrop Overlay */}
      <div
        className={`sidebar-overlay ${isOpen ? '' : 'hidden'}`}
        onClick={onClose}
        style={{ zIndex: 998 }}
      />

      {/* Slide-Out Drawer (from Left) */}
      <aside
        className={`sidebar-drawer ${isOpen ? 'sidebar-drawer--open' : 'sidebar-drawer--closed'}`}
        style={{ zIndex: 999, left: 0, right: 'auto', transform: isOpen ? 'translateX(0)' : 'translateX(-100%)' }}
      >
        {/* Drawer Header: Active User Info */}
        <div className="sidebar-drawer__header" style={{ borderBottom: '1px solid #334155', background: '#0f172a' }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#60a5fa' }}>
              {currentDef.tier}
            </div>
            <div style={{ fontSize: '1.0625rem', fontWeight: 800, color: '#f8fafc', marginTop: 2 }}>
              {currentDef.name}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              {currentDef.displayRole || currentDef.designation} · {currentDef.dept}
            </div>
          </div>
          <button
            onClick={onClose}
            className="sidebar-close-btn"
            aria-label="Close menu"
            style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1e293b', border: '1px solid #334155', borderRadius: 6, color: '#e2e8f0', cursor: 'pointer' }}
          >
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        {/* Navigation Menu: Strict List per Role */}
        <div className="sidebar-scroll" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#94a3b8', marginBottom: '0.5rem', paddingLeft: '0.5rem' }}>
            Functions Permitted for {currentDef.displayRole || currentDef.name}
          </div>

          {menuItems.map((item) => {
            const Icon = ICON_MAP[item.icon] || CheckSquare;
            const isActive = currentView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectView(item.id);
                  onClose();
                }}
                className={`sidebar-menu-btn ${isActive ? 'sidebar-menu-btn--active' : ''}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  width: '100%',
                  padding: '0.75rem 0.875rem',
                  borderRadius: 8,
                  border: isActive ? '1px solid #3b82f6' : '1px solid #334155',
                  background: isActive ? '#1e3a8a' : '#1e293b',
                  color: isActive ? '#ffffff' : '#e2e8f0',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: '0.875rem',
                  transition: 'all 0.15s ease',
                  minHeight: 44,
                }}
              >
                <Icon style={{ width: 18, height: 18, color: isActive ? '#60a5fa' : '#94a3b8', flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {isActive && (
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#60a5fa' }}></span>
                )}
              </button>
            );
          })}

          {/* Demo Persona Switch in drawer */}
          <div style={{ marginTop: '1.5rem', borderTop: '1px solid #334155', paddingTop: '1rem' }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#94a3b8', marginBottom: '0.5rem', paddingLeft: '0.5rem' }}>
              Switch Persona (Hackathon Testing)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {CANONICAL_ROLES.map((r) => {
                const isCur = r.key === canonical;
                return (
                  <button
                    key={r.key}
                    onClick={() => {
                      onSelectRole(r.key);
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem 0.75rem',
                      borderRadius: 6,
                      background: isCur ? '#1e40af' : 'transparent',
                      color: isCur ? '#fff' : '#94a3b8',
                      border: 'none',
                      fontSize: '0.75rem',
                      fontWeight: isCur ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span>{r.label}</span>
                    {isCur && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#93c5fd' }}></span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer: Sign Out */}
        <div className="sidebar-footer" style={{ borderTop: '1px solid #334155', padding: '0.875rem 1rem', background: '#0f172a' }}>
          <button
            onClick={() => {
              onSignOut();
              onClose();
            }}
            className="sidebar-signout-btn"
            style={{ width: '100%', height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: '#450a0a', border: '1px solid #7f1d1d', color: '#f87171', borderRadius: 8, fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer' }}
          >
            <LogOut style={{ width: 16, height: 16 }} />
            <span>Sign Out of Portal</span>
          </button>
        </div>
      </aside>
    </>
  );
}
