import React from 'react';
import { TrendingUp } from 'lucide-react';

export default function ProgressRibbon({ progressData, t }) {
  const overallPct = (progressData?.overall_progress_percent || 0).toFixed(1);
  const sections = progressData?.section_breakdown || [];

  return (
    <section className="progress-ribbon">
      <div className="progress-ribbon__inner app-container">
        <div className="progress-ribbon__main">
          <div className="progress-ribbon__label">
            <TrendingUp style={{ width: 14, height: 14, color: '#057a55' }} />
            <span>Master Physical Progress</span>
            <span style={{ fontWeight: 800, color: '#057a55', fontSize: '0.875rem' }}>
              {overallPct}%
            </span>
          </div>
          <div className="progress-bar-track">
            <div
              className="progress-bar-fill"
              style={{ width: `${Math.min(overallPct, 100)}%` }}
            ></div>
          </div>
        </div>

        <div className="progress-ribbon__sections">
          {sections.map((s, idx) => (
            <div key={idx} className="section-pill">
              <span>{s.section_title}</span>
              <span className="section-pill__pct">{s.progress_percent}%</span>
              <div className="section-pill__bar">
                <div
                  className="section-pill__bar-fill"
                  style={{ width: `${Math.min(s.progress_percent, 100)}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
