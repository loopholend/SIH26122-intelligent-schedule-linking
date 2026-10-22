import React, { useState } from 'react';
import { Bot, Send, Cpu, Target, CheckCircle, History } from 'lucide-react';

export default function FieldTab({
  fieldLogs,
  lastExtraction,
  onSubmitFieldReport,
  onConfirmPlannerMatch,
}) {
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  const presets = [
    { label: 'Pier 14 Shuttering', text: 'Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua.' },
    { label: 'Pile P1 Concrete', text: 'Pile P1 tremie concrete pouring 40 m3 complete ho gaya, mixer pump mast chal raha tha.' },
    { label: 'Pier 15 Staging', text: 'Pier 15 shuttering formwork started at 9 am, 5 helpers and 3 carpenters on site.' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    setLoading(true);
    try {
      await onSubmitFieldReport(inputText.trim());
    } finally {
      setLoading(false);
    }
  };

  const top = lastExtraction?.matched_activity;
  const scorePct = Math.round((lastExtraction?.confidence_score || 0) * 100);

  let confidenceBadgeClass = 'badge--grey';
  if (scorePct >= 85) confidenceBadgeClass = 'badge--green';
  else if (scorePct >= 50) confidenceBadgeClass = 'badge--amber';
  else if (top) confidenceBadgeClass = 'badge--red';

  return (
    <div className="tab-content">
      {/* AI Ingestion Banner */}
      <div className="card card--info" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#1e40af', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Bot style={{ width: 18, height: 18 }} />
          Field Data Capture &amp; AI Schedule Linking
        </h2>
        <p style={{ fontSize: '0.8125rem', color: '#1e3a8a', marginTop: '0.375rem' }}>
          Site supervisors submit reports in everyday Hinglish — voice notes, WhatsApp text, or direct entry. The AI extracts location, activity, and progress, then matches it to the correct WBS activity for planner review.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Step 1: Input */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span style={{ width: 22, height: 22, background: '#1c64f2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                1
              </span>
              Enter Field Report (Voice Transcription / Hinglish Text)
            </div>
          </div>
          <div className="card-body">
            <textarea
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="form-control"
              placeholder="e.g. Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua."
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginTop: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>Quick Presets:</span>
                {presets.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setInputText(p.text)}
                    className="btn btn-ghost btn-sm"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <button onClick={handleSubmit} disabled={loading} className="btn btn-primary">
                <Send style={{ width: 16, height: 16 }} />
                {loading ? 'Processing...' : 'Process & AI Match'}
              </button>
            </div>
          </div>
        </div>

        {/* Step 2: AI Extraction */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span style={{ width: 22, height: 22, background: '#1c64f2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                2
              </span>
              <Cpu style={{ width: 15, height: 15, color: '#1c64f2' }} />
              AI Extraction — Structured Entities
            </div>
          </div>
          <div className="card-body">
            <pre style={{ fontFamily: "'Courier New', monospace", fontSize: '0.75rem', color: '#334155', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '0.875rem', maxHeight: 160, overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
              {lastExtraction?.extracted_entities
                ? JSON.stringify(lastExtraction.extracted_entities, null, 2)
                : '// Awaiting supervisor input...'}
            </pre>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
        {/* Step 3: Match Candidate */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span style={{ width: 22, height: 22, background: '#057a55', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                3
              </span>
              <Target style={{ width: 15, height: 15, color: '#057a55' }} />
              Top AI Schedule Match
            </div>
            <span className={`badge ${confidenceBadgeClass}`}>
              {top ? `${scorePct}% Confidence Match` : 'Awaiting Input'}
            </span>
          </div>
          <div className="card-body">
            {top ? (
              <div style={{ fontSize: '0.875rem', color: '#64748b', padding: '1rem', background: '#f8fafc', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong style={{ fontSize: '0.9375rem', color: '#0f172a' }}>
                      {top.code}: {top.title}
                    </strong>
                    <span className="wbs-node__tag">{top.spatial_tag || 'Site'}</span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#475569' }}>
                    <div>
                      WBS Section: <strong style={{ color: '#0f172a' }}>{top.wbs_title}</strong>
                    </div>
                    <div>
                      Method: <strong>{top.measurement_method}</strong> · Target: <strong>{top.planned_quantity} {top.quantity_unit}</strong>
                    </div>
                    <div>
                      Current Verified Progress:{' '}
                      <strong style={{ color: '#057a55', fontSize: '1rem' }}>{top.current_progress}%</strong>
                    </div>
                  </div>
                  {top.matching_reasons?.length > 0 && (
                    <div style={{ padding: '0.75rem', background: '#eff6ff', borderRadius: 6, fontSize: '0.8125rem' }}>
                      <strong style={{ color: '#1e40af' }}>Semantic Matching Reasons:</strong>
                      <ul style={{ margin: '0.375rem 0 0 1rem', color: '#1e3a8a' }}>
                        {top.matching_reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                  <button
                    onClick={() => onConfirmPlannerMatch(true)}
                    className="btn btn-success"
                    style={{ flex: 1 }}
                  >
                    <CheckCircle style={{ width: 16, height: 16 }} />
                    Accept &amp; Update Progress
                  </button>
                  <button
                    onClick={() => onConfirmPlannerMatch(false)}
                    className="btn btn-ghost"
                    style={{ color: '#c81e1e', borderColor: '#fca5a5' }}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '0.875rem', color: '#64748b', padding: '1rem', background: '#f8fafc', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                Submit a field report above to see the AI match the report to a WBS activity.
              </div>
            )}
          </div>
        </div>

        {/* Step 4: Field Log History */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span style={{ width: 22, height: 22, background: '#475569', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                4
              </span>
              <History style={{ width: 15, height: 15, color: '#475569' }} />
              Field Log History &amp; Planner Inbox
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 320, overflowY: 'auto' }}>
              {fieldLogs.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state__title">No field logs submitted yet.</div>
                  <div className="empty-state__body">
                    Use the form above to submit a Hinglish site report and test the AI pipeline.
                  </div>
                </div>
              ) : (
                fieldLogs.map((l) => {
                  const statusMap = {
                    APPROVED: 'badge--green',
                    REJECTED: 'badge--red',
                    PENDING: 'badge--amber',
                  };
                  const labelMap = {
                    APPROVED: 'Verified & Applied',
                    REJECTED: 'Rejected',
                    PENDING: 'Pending Review',
                  };
                  return (
                    <div key={l.log_id} className="field-log-item">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#0f172a' }}>{l.activity_title || 'Unlinked Report'}</strong>
                        <span className={`badge ${statusMap[l.verification_status] || 'badge--grey'}`}>
                          {labelMap[l.verification_status] || l.verification_status}
                        </span>
                      </div>
                      <div className="field-log-item__text">"{l.raw_input_text}"</div>
                      <div className="queue-item__meta">
                        <span>By: <strong>{l.logged_by_name || l.logged_by}</strong></span>
                        <span>{new Date(l.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
                        {l.confidence_score && (
                          <span>AI Confidence: <strong>{Math.round(l.confidence_score * 100)}%</strong></span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
