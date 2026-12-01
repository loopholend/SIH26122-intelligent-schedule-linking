import React, { useEffect } from 'react';
import { AlertTriangle, Package, ArrowRight, X } from 'lucide-react';

export default function LowStockThresholdModal({
  isOpen,
  onClose,
  lowStockItems = [],
  currentRole,
  onNavigateToReorder,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || lowStockItems.length === 0) return null;

  const isPE = currentRole === 'SCHEDULE_CONTROLLER' || currentRole === 'PLANNING_ENGINEER';

  return (
    <div className="modal-overlay" style={{ zIndex: 2000 }} onClick={onClose}>
      <div
        className="modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 640,
          background: '#0f172a',
          border: '1px solid #eab308',
          boxShadow: '0 20px 50px rgba(0,0,0,0.8), 0 0 25px rgba(234,179,8,0.2)',
          padding: '1.5rem',
          borderRadius: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: 'rgba(234, 179, 8, 0.15)',
                border: '1px solid #eab308',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#eab308',
              }}
            >
              <AlertTriangle style={{ width: 20, height: 20 }} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.0625rem', fontWeight: 800, color: '#fef08a', margin: 0 }}>
                Low-Stock Threshold Alert
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '2px 0 0 0' }}>
                Inventory items have reached or breached their mandatory reorder threshold
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost"
            style={{ padding: 6, color: '#94a3b8' }}
            title="Dismiss"
          >
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        <div style={{ maxHeight: 260, overflowY: 'auto', marginBottom: '1.25rem', border: '1px solid #1e293b', borderRadius: 8 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
            <thead>
              <tr style={{ background: '#1e293b', color: '#94a3b8', textAlign: 'left' }}>
                <th style={{ padding: '0.625rem 0.75rem' }}>Material Name</th>
                <th style={{ padding: '0.625rem 0.75rem' }}>Current Stock</th>
                <th style={{ padding: '0.625rem 0.75rem' }}>Threshold</th>
                <th style={{ padding: '0.625rem 0.75rem' }}>Reorder Qty</th>
              </tr>
            </thead>
            <tbody>
              {lowStockItems.map((item) => (
                <tr key={item.material_id} style={{ borderBottom: '1px solid #1e293b', background: 'rgba(15, 23, 42, 0.6)' }}>
                  <td style={{ padding: '0.625rem 0.75rem', fontWeight: 700, color: '#f8fafc' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Package style={{ width: 14, height: 14, color: '#eab308' }} />
                      {item.name}
                    </div>
                  </td>
                  <td style={{ padding: '0.625rem 0.75rem', fontWeight: 800, color: '#ef4444' }}>
                    {item.current_stock} {item.unit_of_measure}
                  </td>
                  <td style={{ padding: '0.625rem 0.75rem', color: '#94a3b8' }}>
                    {item.minimum_threshold} {item.unit_of_measure}
                  </td>
                  <td style={{ padding: '0.625rem 0.75rem', color: '#60a5fa', fontWeight: 700 }}>
                    +{item.reorder_quantity} {item.unit_of_measure}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            onClick={onClose}
            className="btn btn-secondary"
            style={{ fontSize: '0.8125rem', padding: '0.5rem 1rem' }}
          >
            Dismiss
          </button>
          <button
            onClick={() => {
              onClose();
              if (onNavigateToReorder) onNavigateToReorder();
            }}
            className="btn btn-primary"
            style={{
              fontSize: '0.8125rem',
              padding: '0.5rem 1.125rem',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: '#eab308',
              color: '#0f172a',
              fontWeight: 800,
            }}
          >
            <span>{isPE ? 'Review & Adjust Quantity' : 'Review Purchase Requests'}</span>
            <ArrowRight style={{ width: 15, height: 15 }} />
          </button>
        </div>
      </div>
    </div>
  );
}
