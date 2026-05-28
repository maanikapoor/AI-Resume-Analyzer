import React, { useState } from 'react';
import ActionButtons from '../ActionButtons';
import './JobRecsList.css';

const RANK_ICONS = ['🥇', '🥈', '🥉', '🏅'];

function matchColor(score) {
  if (score >= 80) return { bg: '#d4ede2', text: '#2e6e4c' };
  if (score >= 60) return { bg: '#d4e8f5', text: '#2c5f7a' };
  if (score >= 40) return { bg: '#fdf1d8', text: '#7a5c1e' };
  return                 { bg: '#fde8e8', text: '#7a2e2e' };
}

export default function JobRecsList({ recommendations, rawText, isLoading, hasUploaded }) {
  const [expandedIndex, setExpandedIndex] = useState(null);

  /* ── Loading ── */
  if (isLoading) {
    return (
      <div className="recs-list">
        <div className="recs-header">
          <h3 className="recs-title">Job Recommendations & Skill Matching</h3>
          <p className="recs-subtitle">AI is generating personalized matches…</p>
        </div>
        {[1, 2, 3].map(i => (
          <div key={i} className="rec-card rec-card--skeleton">
            <div className="rec-main">
              <div className="sk-circle" />
              <div className="sk-lines">
                <div className="sk-line sk-line--long" />
                <div className="sk-line sk-line--short" />
              </div>
              <div className="sk-badge" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  /* ── Empty state (before upload) ── */
  if (!hasUploaded) {
    return (
      <div className="recs-empty-hero">
        <div className="hero-icon">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
          </svg>
        </div>
        <h3 className="hero-title">Job recommendations will appear here</h3>
        <p className="hero-sub">
          Upload your resume and the AI will match you with relevant roles, explain why each fits, and highlight skill gaps to close.
        </p>
        <div className="hero-features">
          <span>✅ Match reasoning</span>
          <span>⚠️ Skill gap analysis</span>
          <span>📄 Cover letter generation</span>
          <span>🚀 ATS-optimized resume</span>
        </div>
      </div>
    );
  }

  /* ── No recommendations ── */
  if (!recommendations || recommendations.length === 0) {
    return (
      <div className="recs-list">
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>
          No recommendations generated. Try editing the resume text and re-analyzing.
        </p>
      </div>
    );
  }

  /* ── Results ── */
  return (
    <div className="recs-list">
      <div className="recs-header">
        <h3 className="recs-title">Job Recommendations & Skill Matching</h3>
        <p className="recs-subtitle">Ranked by AI match score · click a card for explainability</p>
      </div>

      {recommendations.map((job, index) => {
        const isExpanded = expandedIndex === index;
        const { bg, text } = matchColor(job.raw_score);

        return (
          <div key={index} className={`rec-card animate-row ${isExpanded ? 'rec-card--expanded' : ''}`}
            style={{ animationDelay: `${index * 0.06}s` }}>

            {/* ── Main row ── */}
            <div className="rec-main" onClick={() => setExpandedIndex(isExpanded ? null : index)}>
              <span className="rec-rank">{RANK_ICONS[index] || '•'}</span>

              <div className="rec-info">
                <span className="rec-role">{job.role}</span>
                <span className="rec-company">{job.company}</span>
              </div>

              <div className="rec-right">
                <span className="match-badge" style={{ backgroundColor: bg, color: text }}>
                  {job.match}
                </span>
                <span className="explain-caret">{isExpanded ? '▲' : '▼'} {isExpanded ? 'Less' : 'Why?'}</span>
              </div>
            </div>

            {/* ── Explainability drawer ── */}
            {isExpanded && (
              <div className="rec-explain">
                {job.match_reasons?.length > 0 && (
                  <div className="explain-section">
                    <p className="explain-heading"><span>✅</span> Why this role fits you</p>
                    <ul className="explain-list">
                      {job.match_reasons.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}

                {job.missing_skills?.length > 0 && (
                  <div className="explain-section">
                    <p className="explain-heading"><span>⚠️</span> Skills gap to close</p>
                    <div className="missing-chips">
                      {job.missing_skills.map((s, i) => (
                        <span key={i} className="missing-chip">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="explain-section">
                  <p className="explain-heading"><span>📚</span> Recommended next step</p>
                  <p className="explain-course">{job.course}</p>
                </div>

                <div className="explain-actions">
                  <ActionButtons resumeText={rawText} recommendedJob={job.role} company={job.company} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
