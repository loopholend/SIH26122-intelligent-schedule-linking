import React from 'react';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export default function Toasts({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  const iconMap = {
    success: <CheckCircle style={{ width: 18, height: 18, color: '#057a55', flexShrink: 0 }} />,
    error: <AlertCircle style={{ width: 18, height: 18, color: '#c81e1e', flexShrink: 0 }} />,
    warning: <AlertTriangle style={{ width: 18, height: 18, color: '#d97706', flexShrink: 0 }} />,
    info: <Info style={{ width: 18, height: 18, color: '#1c64f2', flexShrink: 0 }} />,
  };

  const classMap = {
    success: 'toast--success',
    error: 'toast--error',
    warning: 'toast--warning',
    info: 'toast--info',
  };

  return (
    <div id="toastContainer">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${classMap[t.type] || 'toast--info'}`}>
          {iconMap[t.type] || iconMap.info}
          <span className="toast__body">{t.message}</span>
          <button className="toast__close" onClick={() => onDismiss(t.id)}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        </div>
      ))}
    </div>
  );
}
