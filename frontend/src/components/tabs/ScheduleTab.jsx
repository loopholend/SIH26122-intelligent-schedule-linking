import React from 'react';
import {
  Lock,
  Upload,
  GitCommit,
  GitBranch,
  Flame,
  CheckSquare,
  Eye,
  GitPullRequest,
  Folder,
  Layers,
  CornerDownRight,
  Minus,
} from 'lucide-react';

function WbsNodeItem({ node, depth = 0, onOpenTraceability, onInspectBlame }) {
  const progress = node.aggregated_progress_percent || 0;
  const indent = depth * 16;

  const levelIcons = [Folder, Layers, CornerDownRight, Minus];
  const IconComponent = levelIcons[Math.min(depth, levelIcons.length - 1)];

  return (
    <div className="wbs-node" style={{ marginLeft: `${indent}px` }}>
      <div className="wbs-node__header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <IconComponent style={{ width: 15, height: 15, color: '#1c64f2', flexShrink: 0 }} />
          <span className="wbs-node__title">
            {node.wbs_code} — {node.title}
          </span>
          {node.spatial_tag && <span className="wbs-node__tag">{node.spatial_tag}</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ width: 80, height: 6, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', background: '#059669', width: `${progress}%`, borderRadius: 3 }}></div>
          </div>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#057a55' }}>
            {progress}%
          </span>
        </div>
      </div>

      <div className="wbs-node__body">
        {/* Activities */}
        {node.activities?.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', padding: '0.5rem 0 0.25rem', borderTop: '1px solid #e2e8f0', marginTop: '0.375rem' }}>
            {node.activities.map((act) => {
              const isComplete = act.status === 'COMPLETED';
              const isDelayed = act.status === 'DELAYED';
              const inProgress = act.actual_progress_percentage > 0 && !isComplete;

              let badgeClass = 'badge--grey';
              let badgeLabel = 'Not Started';
              if (isComplete) {
                badgeClass = 'badge--green';
                badgeLabel = 'Completed';
              } else if (isDelayed) {
                badgeClass = 'badge--red';
                badgeLabel = 'Delayed';
              } else if (inProgress) {
                badgeClass = 'badge--blue';
                badgeLabel = 'In Progress';
              }

              const isCritical = act.is_critical_path;
              const qtyText =
                act.measurement_method === 'QUANTITY'
                  ? ` — ${act.actual_quantity_completed || 0}/${act.planned_quantity} ${act.quantity_unit}`
                  : '';

              return (
                <div key={act.activity_id} className={`activity-row ${isCritical ? 'activity-row--critical' : ''}`}>
                  <div style={{ flexShrink: 0 }}>
                    {isCritical ? (
                      <Flame style={{ width: 15, height: 15, color: '#d97706' }} />
                    ) : (
                      <CheckSquare style={{ width: 15, height: 15, color: '#94a3b8' }} />
                    )}
                  </div>
                  <div className="activity-row__info">
                    <div className="activity-row__code">{act.code}</div>
                    <div
                      className="activity-row__title"
                      onClick={() => onOpenTraceability(act.activity_id)}
                      title="Click for 360° traceability"
                    >
                      {act.title}
                      {qtyText}
                    </div>
                    <div className="activity-row__dates">
                      {act.planned_start} → {act.planned_finish}
                      {act.spatial_tag ? ` · @ ${act.spatial_tag}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                    <div className="activity-row__pct" style={isComplete ? { color: '#057a55' } : {}}>
                      {act.actual_progress_percentage}%
                    </div>
                    <span className={`badge ${badgeClass}`}>{badgeLabel}</span>
                    <button
                      onClick={() => onOpenTraceability(act.activity_id)}
                      className="icon-btn"
                      title="360° Traceability"
                    >
                      <Eye style={{ width: 13, height: 13 }} />
                    </button>
                    <button
                      onClick={() => onInspectBlame(act.activity_id)}
                      className="icon-btn"
                      title="Git Blame History"
                    >
                      <GitCommit style={{ width: 13, height: 13 }} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Child WBS nodes */}
        {node.children?.map((child) => (
          <WbsNodeItem
            key={child.node_id}
            node={child}
            depth={depth + 1}
            onOpenTraceability={onOpenTraceability}
            onInspectBlame={onInspectBlame}
          />
        ))}
      </div>
    </div>
  );
}

export default function ScheduleTab({
  wbsTree,
  commits,
  onOpenCommitModal,
  onOpenImportModal,
  onOpenTraceability,
  onViewDiff,
  onInspectBlame,
}) {
  return (
    <div className="tab-content">
      {/* Header Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0f172a' }}>
            Work Breakdown Structure (WBS) &amp; Schedule
          </h2>
          <p style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}>
            L1–L6 hierarchy with verified actual progress. Click any activity title for 360° traceability.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge--green">
            <Lock style={{ width: 11, height: 11 }} /> Baseline V1.0 Frozen
          </span>
          <button onClick={onOpenImportModal} className="btn btn-ghost btn-sm">
            <Upload style={{ width: 14, height: 14 }} /> Import Schedule
          </button>
          <button onClick={onOpenCommitModal} className="btn btn-primary btn-sm">
            <GitCommit style={{ width: 14, height: 14 }} /> Revise Schedule
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
        {/* WBS Tree */}
        <div style={{ minWidth: 0 }}>
          <div className="section-heading">WBS Tree &amp; Activity Progress</div>
          <div id="wbsTreeContainer" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {wbsTree?.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state__title">No WBS nodes defined.</div>
              </div>
            ) : (
              wbsTree.map((rootNode) => (
                <WbsNodeItem
                  key={rootNode.node_id}
                  node={rootNode}
                  depth={0}
                  onOpenTraceability={onOpenTraceability}
                  onInspectBlame={onInspectBlame}
                />
              ))
            )}
          </div>
        </div>

        {/* Git Audit Log */}
        <div>
          <div className="section-heading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>
              <GitBranch style={{ width: 13, height: 13, display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
              Schedule Revision History (Git Log)
            </span>
            <span className="badge badge--blue" style={{ fontSize: 9 }}>Immutable Audit</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.75rem' }}>
            Every schedule change is recorded with author, reason, and variation order reference.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 400, overflowY: 'auto' }}>
            {commits?.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state__title">No revisions committed yet.</div>
              </div>
            ) : (
              commits.map((c) => (
                <div key={c.commit_id} className="commit-item">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span className="commit-item__hash">{c.commit_id}</span>
                    <span className="text-muted">
                      {new Date(c.committed_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </div>
                  <div className="commit-item__msg">{c.commit_message}</div>
                  <div className="commit-item__meta">
                    <span>
                      By: <strong style={{ color: '#334155' }}>{c.author_name}</strong>
                    </span>
                    {c.diff_count > 0 && (
                      <button
                        onClick={() => onViewDiff(c.commit_id)}
                        className="btn btn-ghost btn-sm"
                        style={{ height: 'auto', minHeight: 'unset', padding: '0.125rem 0.5rem', fontSize: 11 }}
                      >
                        <GitPullRequest style={{ width: 12, height: 12 }} /> View Diff ({c.diff_count} changes)
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
