import React, { useState } from 'react';
import { MinusCircle, PlusCircle, Minus, Plus, ShoppingCart, AlertTriangle, Check } from 'lucide-react';

export default function MaterialsTab({
  materials,
  purchaseRequests,
  onSubmitConsumption,
  onSubmitRestock,
  onApprovePR,
}) {
  const [consMatId, setConsMatId] = useState(materials[0]?.material_id || '');
  const [consQty, setConsQty] = useState('');
  const [consRef, setConsRef] = useState('Pier 14 Pour');

  const [restockMatId, setRestockMatId] = useState(materials[0]?.material_id || '');
  const [restockQty, setRestockQty] = useState('');
  const [challanNo, setChallanNo] = useState('CH-8921');

  const handleConsSubmit = (e) => {
    e.preventDefault();
    const qty = parseFloat(consQty);
    if (!qty || qty <= 0) return;
    onSubmitConsumption(consMatId || materials[0]?.material_id, qty, consRef);
    setConsQty('');
  };

  const handleRestockSubmit = (e) => {
    e.preventDefault();
    const qty = parseFloat(restockQty);
    if (!qty || qty <= 0) return;
    onSubmitRestock(restockMatId || materials[0]?.material_id, qty, challanNo);
    setRestockQty('');
  };

  return (
    <div className="tab-content">
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0f172a' }}>
            Materials Inventory &amp; Threshold Watch
          </h2>
          <p style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}>
            Current stock is calculated strictly from the immutable transaction ledger. Auto purchase request generated when stock ≤ minimum threshold.
          </p>
        </div>
        <span className="badge badge--amber">Auto PR on Stock ≤ Min Threshold</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
        {/* Materials Table */}
        <div className="card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Planned Qty</th>
                  <th>Current Stock</th>
                  <th>Min Threshold</th>
                  <th>Reorder Qty</th>
                  <th>Unit Rate (₹)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((m) => {
                  const isLow = m.is_below_threshold;
                  const pct = Math.min((m.current_stock / m.planned_quantity) * 100, 100).toFixed(0);

                  return (
                    <tr key={m.material_id}>
                      <td className="td-primary">
                        <div>{m.name}</div>
                        <div style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>
                          {m.code}
                        </div>
                      </td>
                      <td>{m.planned_quantity} {m.unit_of_measure}</td>
                      <td className={isLow ? 'td-critical' : 'td-amount'} style={{ whiteSpace: 'nowrap' }}>
                        {m.current_stock} {m.unit_of_measure}
                        <div style={{ width: 60, height: 4, background: '#e2e8f0', borderRadius: 2, marginTop: 4, overflow: 'hidden' }}>
                          <div style={{ height: '100%', background: isLow ? '#e02424' : '#059669', width: `${pct}%`, borderRadius: 2 }}></div>
                        </div>
                      </td>
                      <td>{m.minimum_threshold} {m.unit_of_measure}</td>
                      <td>{m.reorder_quantity} {m.unit_of_measure}</td>
                      <td>₹{m.unit_rate?.toLocaleString()}</td>
                      <td>
                        {isLow ? (
                          <span className="badge badge--red">
                            <AlertTriangle style={{ width: 11, height: 11 }} /> Below Threshold
                          </span>
                        ) : (
                          <span className="badge badge--green">
                            <Check style={{ width: 11, height: 11 }} /> Adequate
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Panels */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
          {/* Consume Form */}
          <div className="card card--info">
            <div className="card-header">
              <div className="card-title">
                <MinusCircle style={{ width: 15, height: 15, color: '#1e40af' }} />
                Record Daily Material Consumption
              </div>
            </div>
            <form onSubmit={handleConsSubmit} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <select
                value={consMatId || materials[0]?.material_id || ''}
                onChange={(e) => setConsMatId(e.target.value)}
                className="form-control"
              >
                {materials.map((m) => (
                  <option key={m.material_id} value={m.material_id}>
                    {m.name} ({m.unit_of_measure}) — Stock: {m.current_stock}
                  </option>
                ))}
              </select>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input
                  type="number"
                  required
                  value={consQty}
                  onChange={(e) => setConsQty(e.target.value)}
                  placeholder="Quantity consumed"
                  className="form-control"
                />
                <input
                  type="text"
                  value={consRef}
                  onChange={(e) => setConsRef(e.target.value)}
                  placeholder="Ref (e.g. Pier 14 pour)"
                  className="form-control"
                />
              </div>

              <button type="submit" className="btn btn-primary">
                <Minus style={{ width: 15, height: 15 }} />
                Record Consumption
              </button>
            </form>
          </div>

          {/* Restock Form */}
          <div className="card card--success">
            <div className="card-header">
              <div className="card-title">
                <PlusCircle style={{ width: 15, height: 15, color: '#057a55' }} />
                Record Incoming Restock (Challan)
              </div>
            </div>
            <form onSubmit={handleRestockSubmit} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <select
                value={restockMatId || materials[0]?.material_id || ''}
                onChange={(e) => setRestockMatId(e.target.value)}
                className="form-control"
              >
                {materials.map((m) => (
                  <option key={m.material_id} value={m.material_id}>
                    {m.name} ({m.unit_of_measure})
                  </option>
                ))}
              </select>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input
                  type="number"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  placeholder="Qty delivered"
                  className="form-control"
                />
                <input
                  type="text"
                  value={challanNo}
                  onChange={(e) => setChallanNo(e.target.value)}
                  placeholder="Challan No. (e.g. CH-8921)"
                  className="form-control"
                />
              </div>

              <button type="submit" className="btn btn-success">
                <Plus style={{ width: 15, height: 15 }} />
                Confirm Restock &amp; Receipt
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Purchase Requests Queue */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <div className="card-title">
            <ShoppingCart style={{ width: 16, height: 16, color: '#d97706' }} />
            Purchase Requests Queue
          </div>
          <div className="card-subtitle">
            Threshold-triggered PRs require Project Manager financial sign-off before supplier dispatch.
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Material</th>
                <th>Quantity</th>
                <th>Est. Cost (₹)</th>
                <th>Trigger Reason</th>
                <th>Status</th>
                <th>PM Action</th>
              </tr>
            </thead>
            <tbody>
              {purchaseRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                    No active purchase requests. Trigger by recording material consumption below threshold.
                  </td>
                </tr>
              ) : (
                purchaseRequests.map((r) => {
                  const isPending = r.status === 'PENDING_PM_APPROVAL';
                  const isApproved = r.status === 'APPROVED_BY_PM';
                  const isDelivered = r.status === 'DELIVERED';

                  let badge = <span className="badge badge--amber">Pending PM Approval</span>;
                  if (isApproved) badge = <span className="badge badge--blue">PO Dispatched</span>;
                  if (isDelivered) badge = <span className="badge badge--green">Delivered</span>;

                  return (
                    <tr key={r.request_id}>
                      <td className="td-mono">{r.request_id}</td>
                      <td className="td-primary">{r.material_name}</td>
                      <td>{r.requested_quantity} {r.unit_of_measure}</td>
                      <td className="td-amount">₹{r.estimated_cost?.toLocaleString()}</td>
                      <td style={{ maxWidth: 200, fontSize: '0.8125rem', color: '#475569' }} title={r.trigger_reason}>
                        {r.trigger_reason}
                      </td>
                      <td>{badge}</td>
                      <td>
                        {isPending ? (
                          <button
                            onClick={() => onApprovePR(r.request_id, true)}
                            className="btn btn-success btn-sm"
                          >
                            Approve &amp; Issue PO
                          </button>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>—</span>
                        )}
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
