import React, { useEffect } from 'react';
import { AlertOctagon, X } from 'lucide-react';

export default function NegativeValueAlertModal({
  isOpen,
  onClose,
  title = 'Negative Value Blocked',
  message = 'Invalid Numeric Input: Values and quantities cannot be negative. Please enter a valid non-negative number (≥ 0).',
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" style={{ zIndex: 2200 }} onClick={onClose}>
      <div
        className="modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 440,
          background: '#1e1b18',
          border: '1.5px solid #ef4444',
          borderRadius: 12,
          padding: '1.5rem',
          boxShadow: '0 20px 50px rgba(0,0,0,0.85), 0 0 25px rgba(239,68,68,0.3)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid #ef4444',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ef4444',
            margin: '0 auto 1rem auto',
          }}
        >
          <AlertOctagon style={{ width: 28, height: 28 }} />
        </div>

        <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#fecaca', margin: '0 0 0.5rem 0' }}>
          {title}
        </h3>

        <p style={{ fontSize: '0.84375rem', color: '#cbd5e1', lineHeight: 1.45, margin: '0 0 1.25rem 0' }}>
          {message}
        </p>

        <button
          onClick={onClose}
          className="btn btn-primary"
          style={{
            background: '#ef4444',
            color: '#ffffff',
            fontWeight: 800,
            fontSize: '0.84375rem',
            padding: '0.625rem 1.5rem',
            width: '100%',
          }}
        >
          Got It, Correct Input
        </button>
      </div>
    </div>
  );
}
