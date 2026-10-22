import React, { useState } from 'react';
import { ClipboardList, Send, BadgeCheck } from 'lucide-react';

export default function LabourTab({
  musters,
  onSubmitMuster,
  onVerifyMuster,
}) {
  const [gangName, setGangName] = useState('Raj Structural Formwork Gang #1');
  const [unskilled, setUnskilled] = useState(12);
  const [semiSkilled, setSemiSkilled] = useState(6);
  const [skilled, setSkilled] = useState(4);
  const [loading, setLoading] = useState(false);

  const totalHeadcount = unskilled + semiSkilled + skilled;
  const calculatedWage = unskilled * 650 + semiSkilled * 850 + skilled * 1200;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmitMuster(gangName, unskilled, semiSkilled, skilled);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tab-content">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
        {/* Muster Form */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <ClipboardList style={{ width: 16, height: 16, color: '#1c64f2' }} />
              Gang Leader Daily Muster Form
            </div>
          </div>
          <form onSubmit={handleSubmit} className="card-body">
            <div className="form-group">
              <label className="form-label">Gang / Subcontractor Name</label>
              <input
                type="text"
                required
                value={gangName}
                onChange={(e) => setGangName(e.target.value)}
                className="form-control"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem', marginBottom: '1rem' }}>
              {/* Unskilled */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a' }}>
                    Unskilled — Mazdoor / Beldar
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹650 / day</div>
                </div>
                <div className="counter-wrap">
                  <button
                    type="button"
                    onClick={() => setUnskilled(Math.max(0, unskilled - 1))}
                    className="counter-btn"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    value={unskilled}
                    onChange={(e) => setUnskilled(Math.max(0, parseInt(e.target.value) || 0))}
                    style={{ width: 56, textAlign: 'center', fontSize: '1.25rem', fontWeight: 800, border: '1px solid #cbd5e1', borderRadius: 6, padding: '0.375rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setUnskilled(unskilled + 1)}
                    className="counter-btn"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Semi-Skilled */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a' }}>
                    Semi-Skilled — Helper / Shuttering
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹850 / day</div>
                </div>
                <div className="counter-wrap">
                  <button
                    type="button"
                    onClick={() => setSemiSkilled(Math.max(0, semiSkilled - 1))}
                    className="counter-btn"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    value={semiSkilled}
                    onChange={(e) => setSemiSkilled(Math.max(0, parseInt(e.target.value) || 0))}
                    style={{ width: 56, textAlign: 'center', fontSize: '1.25rem', fontWeight: 800, border: '1px solid #cbd5e1', borderRadius: 6, padding: '0.375rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setSemiSkilled(semiSkilled + 1)}
                    className="counter-btn"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Skilled */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a' }}>
                    Skilled — Mistri / Bar-Bender / Crane Op.
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>₹1,200 / day</div>
                </div>
                <div className="counter-wrap">
                  <button
                    type="button"
                    onClick={() => setSkilled(Math.max(0, skilled - 1))}
                    className="counter-btn"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    value={skilled}
                    onChange={(e) => setSkilled(Math.max(0, parseInt(e.target.value) || 0))}
                    style={{ width: 56, textAlign: 'center', fontSize: '1.25rem', fontWeight: 800, border: '1px solid #cbd5e1', borderRadius: 6, padding: '0.375rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setSkilled(skilled + 1)}
                    className="counter-btn"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Wage Summary */}
            <div style={{ background: '#f0fdf4', border: '1px solid #6ee7b7', borderRadius: 8, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 600 }}>Total Headcount</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 800, color: '#065f46' }}>
                  {totalHeadcount} Workers
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 600 }}>Calculated Daily Wage</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#047857' }}>
                  ₹{calculatedWage.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-success" style={{ width: '100%' }}>
              <Send style={{ width: 16, height: 16 }} />
              {loading ? 'Submitting...' : 'Submit Daily Muster to Planning Engineer'}
            </button>
          </form>
        </div>

        {/* Muster Verification Queue */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <BadgeCheck style={{ width: 16, height: 16, color: '#057a55' }} />
              Muster Verification &amp; Wage Sign-Off
            </div>
            <div className="card-subtitle">
              Planning Engineer verifies physical output before releasing wage disbursement.
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Muster ID</th>
                  <th>Gang Name</th>
                  <th>Date</th>
                  <th>Breakdown (U / SS / S)</th>
                  <th>Calculated Wage</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {musters.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                      No muster records.
                    </td>
                  </tr>
                ) : (
                  musters.map((m) => {
                    const approved = m.status === 'APPROVED_FOR_PAYMENT';
                    return (
                      <tr key={m.muster_id}>
                        <td className="td-mono">{m.muster_id}</td>
                        <td className="td-primary">{m.gang_name}</td>
                        <td>{m.muster_date}</td>
                        <td>{m.unskilled_count}U / {m.semi_skilled_count}SS / {m.skilled_count}S</td>
                        <td className="td-amount">₹{m.total_wage_amount?.toLocaleString()}</td>
                        <td>
                          {approved ? (
                            <span className="badge badge--green">Payment Approved</span>
                          ) : (
                            <span className="badge badge--amber">Pending Sign-Off</span>
                          )}
                        </td>
                        <td>
                          {!approved ? (
                            <button
                              onClick={() => onVerifyMuster(m.muster_id, true)}
                              className="btn btn-success btn-sm"
                            >
                              Sign-Off Payment
                            </button>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>Done</span>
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
    </div>
  );
}
