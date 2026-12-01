import React, { useState } from 'react';
import {
  HardHat,
  Mic,
  Layers,
  GitBranch,
  Package,
  Lock,
  Mail,
  Phone,
  Hash,
  LogIn,
  Zap,
  Shield,
  Laptop,
  Smartphone,
  Eye,
  Briefcase,
  CalendarRange,
  Ruler,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { ROLE_DEFINITIONS, toCanonicalRole } from '../constants/roles';

export default function LoginGateway({ onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('office'); // 'office' | 'field'

  // Office form state
  const [officeEmail, setOfficeEmail] = useState('ananya.deshmukh@ltengineering.com');
  const [officePassword, setOfficePassword] = useState('demo1234');

  // Field form state
  const [fieldPhone, setFieldPhone] = useState('9876501001');
  const [fieldPin, setFieldPin] = useState('5678');

  const [errorMsg, setErrorMsg] = useState('');

  const handleOfficeSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const emailLower = officeEmail.trim().toLowerCase();

    const matchedRole = Object.keys(ROLE_DEFINITIONS).find(
      (k) => ROLE_DEFINITIONS[k].email?.toLowerCase() === emailLower
    );

    if (matchedRole) {
      onLoginSuccess(toCanonicalRole(matchedRole));
    } else {
      // Default to Planning Engineer if not exact match for demo
      onLoginSuccess('SCHEDULE_CONTROLLER');
    }
  };

  const handleFieldSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanPhone = fieldPhone.trim();

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number (starts with 6-9)');
      return;
    }

    const matchedRole = Object.keys(ROLE_DEFINITIONS).find(
      (k) => ROLE_DEFINITIONS[k].phone === cleanPhone
    );

    if (matchedRole) {
      onLoginSuccess(toCanonicalRole(matchedRole));
    } else {
      // Default to Site Supervisor for demo if not found
      onLoginSuccess('FIELD_REPORTER');
    }
  };

  return (
    <div className="gateway">
      {/* LEFT PANEL: System Identity & Architecture */}
      <div className="gateway__left">
        <div className="gateway__emblem">
          <div className="gateway__emblem-badge">
            <HardHat style={{ width: 28, height: 28, color: 'white' }} />
          </div>
          <div>
            <div className="gateway__emblem-code">SIH26122</div>
            <div className="gateway__emblem-name">National Infrastructure Portal</div>
          </div>
        </div>

        <div className="gateway__headline">
          Infrastructure Execution &amp;
          <br />
          Schedule-Linking System
        </div>
        <div className="gateway__tagline">
          Planning-to-Execution Bridge for India's Critical Infrastructure Projects
        </div>

        <div className="gateway__capabilities">
          <div className="gateway__cap-item">
            <div className="gateway__cap-icon">
              <Mic style={{ width: 18, height: 18, color: '#1c64f2' }} />
            </div>
            <div>
              <div className="gateway__cap-title">Multimodal Field Ingestion</div>
              <div className="gateway__cap-body">
                Hinglish voice transcripts, DPR text, photo proof — captured on site and auto-structured.
              </div>
            </div>
          </div>

          <div className="gateway__cap-item">
            <div className="gateway__cap-icon">
              <Layers style={{ width: 18, height: 18, color: '#1c64f2' }} />
            </div>
            <div>
              <div className="gateway__cap-title">Semantic L1–L6 WBS Auto-Linking</div>
              <div className="gateway__cap-body">
                AI extracts location, activity, and progress — linking to the correct WBS node with confidence scoring.
              </div>
            </div>
          </div>

          <div className="gateway__cap-item">
            <div className="gateway__cap-icon">
              <GitBranch style={{ width: 18, height: 18, color: '#1c64f2' }} />
            </div>
            <div>
              <div className="gateway__cap-title">Git-Style Schedule Version Control</div>
              <div className="gateway__cap-body">
                Immutable revisions with author, reason, and variation order references. Complete blame history.
              </div>
            </div>
          </div>

          <div className="gateway__cap-item">
            <div className="gateway__cap-icon">
              <Package style={{ width: 18, height: 18, color: '#1c64f2' }} />
            </div>
            <div>
              <div className="gateway__cap-title">Statutory Hindrance &amp; Material Tally</div>
              <div className="gateway__cap-body">
                Auto-triggered purchase requests, safety stop-work dispatch, and contractual EoT hindrance registers.
              </div>
            </div>
          </div>
        </div>

        <div className="gateway__restricted">
          <Lock style={{ width: 13, height: 13, flexShrink: 0, color: '#475569', marginTop: 2 }} />
          <span>
            Restricted Enterprise System. Accounts are provisioned by your Project Administrator (EPC Head Office / NHAI IT Cell). No public self-registration.
          </span>
        </div>

        {/* Provisioning Chain Visual */}
        <div className="gateway__chain">
          <div className="gateway__chain-title">Account Provisioning Chain</div>
          <div className="gateway__chain-steps">
            <div className="gateway__chain-step">
              <div className="gateway__chain-step__badge gateway__chain-step__badge--govt">GOV</div>
              <div>
                <div className="gateway__chain-step__role">Platform Super-Admin (Gov IT Cell)</div>
                <div className="gateway__chain-step__creates">
                  Creates Project Space on tender award → Provisions Project Manager &amp; Minister accounts
                </div>
              </div>
            </div>

            <div className="gateway__chain-arrow">↓</div>

            <div className="gateway__chain-step">
              <div className="gateway__chain-step__badge gateway__chain-step__badge--pm">PM</div>
              <div>
                <div className="gateway__chain-step__role">Project Manager (PROJECT_ADMIN)</div>
                <div className="gateway__chain-step__creates">
                  Provisions Planning Engineer, Structural Engineer &amp; Safety Officer
                </div>
              </div>
            </div>

            <div className="gateway__chain-arrow">↓</div>

            <div className="gateway__chain-step">
              <div className="gateway__chain-step__badge gateway__chain-step__badge--pe">PE</div>
              <div>
                <div className="gateway__chain-step__role">Planning Engineer / Project Manager</div>
                <div className="gateway__chain-step__creates">
                  Onboards Site Supervisors (Pier P1–P5) &amp; Gang Leaders (Piling Crew)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Login & 1-Click Demo */}
      <div className="gateway__right">
        <div className="login-box">
          <div className="login-box__header">
            <div className="login-box__title">Secure Portal Access</div>
            <div className="login-box__subtitle">Sign in to your project workspace</div>
          </div>

          {/* Login Tabs */}
          <div className="login-tabs">
            <button
              onClick={() => {
                setActiveTab('office');
                setErrorMsg('');
              }}
              className={`login-tab ${activeTab === 'office' ? 'login-tab--active' : ''}`}
            >
              <Laptop style={{ width: 14, height: 14 }} />
              Office Login
            </button>
            <button
              onClick={() => {
                setActiveTab('field');
                setErrorMsg('');
              }}
              className={`login-tab ${activeTab === 'field' ? 'login-tab--active' : ''}`}
            >
              <Smartphone style={{ width: 14, height: 14 }} />
              Field OTP Login
            </button>
          </div>

          {errorMsg && (
            <div style={{ margin: '0.75rem 1.75rem 0', padding: '0.5rem 0.75rem', background: '#fdf2f2', border: '1px solid #fca5a5', borderRadius: 6, fontSize: '0.75rem', color: '#c81e1e' }}>
              {errorMsg}
            </div>
          )}

          {/* Office Login Form */}
          {activeTab === 'office' && (
            <form onSubmit={handleOfficeSubmit} className="login-form">
              <div className="login-form__notice">
                <Laptop style={{ width: 13, height: 13, color: '#1c64f2', flexShrink: 0, marginTop: 2 }} />
                <span>For: Minister, Project Manager, Planning Engineer, Structural Engineer (Corporate / Gov Email)</span>
              </div>
              <div className="form-group-login">
                <label className="form-label-login">Official Email Address</label>
                <div className="input-icon-wrap">
                  <Mail className="input-icon" style={{ width: 16, height: 16 }} />
                  <input
                    type="email"
                    required
                    value={officeEmail}
                    onChange={(e) => setOfficeEmail(e.target.value)}
                    className="form-input-login"
                    placeholder="yourname@ltengineering.com"
                  />
                </div>
              </div>
              <div className="form-group-login">
                <label className="form-label-login">Password</label>
                <div className="input-icon-wrap">
                  <Lock className="input-icon" style={{ width: 16, height: 16 }} />
                  <input
                    type="password"
                    required
                    value={officePassword}
                    onChange={(e) => setOfficePassword(e.target.value)}
                    className="form-input-login"
                    placeholder="••••••••"
                  />
                </div>
              </div>
              <button type="submit" className="login-btn">
                <LogIn style={{ width: 16, height: 16 }} />
                Sign In to Portal
              </button>
            </form>
          )}

          {/* Field Login Form */}
          {activeTab === 'field' && (
            <form onSubmit={handleFieldSubmit} className="login-form">
              <div className="login-form__notice login-form__notice--green">
                <Smartphone style={{ width: 13, height: 13, color: '#057a55', flexShrink: 0, marginTop: 2 }} />
                <span>For: Site Supervisor, Safety Officer, Gang Leader — Mobile Number + 4-Digit PIN (No email needed)</span>
              </div>
              <div className="form-group-login">
                <label className="form-label-login">10-Digit Mobile Number</label>
                <div className="input-icon-wrap">
                  <Phone className="input-icon" style={{ width: 16, height: 16 }} />
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={fieldPhone}
                    onChange={(e) => setFieldPhone(e.target.value)}
                    className="form-input-login"
                    placeholder="9876501001"
                  />
                </div>
              </div>
              <div className="form-group-login">
                <label className="form-label-login">4-Digit PIN</label>
                <div className="input-icon-wrap">
                  <Hash className="input-icon" style={{ width: 16, height: 16 }} />
                  <input
                    type="password"
                    required
                    maxLength={4}
                    value={fieldPin}
                    onChange={(e) => setFieldPin(e.target.value)}
                    className="form-input-login"
                    placeholder="••••"
                  />
                </div>
              </div>
              <button type="submit" className="login-btn login-btn--green">
                <LogIn style={{ width: 16, height: 16 }} />
                Verify &amp; Sign In
              </button>
            </form>
          )}

          {/* Divider */}
          <div className="login-divider">
            <span className="login-divider__line"></span>
            <span className="login-divider__text">HACKATHON DEMO — INSTANT ROLE LOGIN</span>
            <span className="login-divider__line"></span>
          </div>

          {/* 1-Click Demo Quick Switch Panel */}
          <div className="demo-switcher">
            <div className="demo-switcher__label">
              <Zap style={{ width: 13, height: 13, color: '#d97706', flexShrink: 0 }} />
              <span>Click any role below to launch the dashboard instantly:</span>
            </div>
            <div className="demo-switcher__grid">
              <button
                type="button"
                onClick={() => onLoginSuccess('EXECUTIVE_AUDITOR')}
                className="demo-role-btn demo-role-btn--exec"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Eye style={{ width: 13, height: 13 }} />
                  <span>Minister / NHAI</span>
                </div>
                <small>Rajesh Sharma</small>
              </button>

              <button
                type="button"
                onClick={() => onLoginSuccess('PROJECT_ADMIN')}
                className="demo-role-btn demo-role-btn--pm"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Briefcase style={{ width: 13, height: 13 }} />
                  <span>Project Manager</span>
                </div>
                <small>Vikram Malhotra</small>
              </button>

              <button
                type="button"
                onClick={() => onLoginSuccess('SCHEDULE_CONTROLLER')}
                className="demo-role-btn demo-role-btn--pe"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <CalendarRange style={{ width: 13, height: 13 }} />
                  <span>Planning Engineer</span>
                </div>
                <small>Ananya Deshmukh</small>
              </button>

              <button
                type="button"
                onClick={() => onLoginSuccess('DESIGN_AUTHORITY')}
                className="demo-role-btn demo-role-btn--de"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Ruler style={{ width: 13, height: 13 }} />
                  <span>Structural Engr.</span>
                </div>
                <small>Dr. S. K. Roy</small>
              </button>

              <button
                type="button"
                onClick={() => onLoginSuccess('FIELD_REPORTER')}
                className="demo-role-btn demo-role-btn--ss"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <HardHat style={{ width: 13, height: 13 }} />
                  <span>Site Supervisor</span>
                </div>
                <small>Amit Verma</small>
              </button>

              <button
                type="button"
                onClick={() => onLoginSuccess('SAFETY_INSPECTOR')}
                className="demo-role-btn demo-role-btn--so"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <ShieldAlert style={{ width: 13, height: 13 }} />
                  <span>Safety Officer</span>
                </div>
                <small>Rakesh Singh</small>
              </button>

              <button
                type="button"
                onClick={() => onLoginSuccess('CREW_LEAD')}
                className="demo-role-btn demo-role-btn--gl"
                style={{ gridColumn: '1 / -1' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Users style={{ width: 13, height: 13 }} />
                  <span>Gang Leader / Crew Lead</span>
                </div>
                <small>Ramdas Manjhi · Headcount &amp; Wage Muster</small>
              </button>
            </div>
          </div>

          {/* Footer Notice */}
          <div className="login-box__footer">
            <Shield style={{ width: 12, height: 12, color: '#64748b', flexShrink: 0, marginTop: 1 }} />
            <span>Authorized access only. All actions logged under NHAI Information Security Policy.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
