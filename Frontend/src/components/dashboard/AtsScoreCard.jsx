import React, { useState } from 'react';
import Card from '../ui/Card';
import ProgressGauge from '../ui/ProgressGauge';
import './AtsScoreCard.css';

const BREAKDOWN = [
  { key: 'skills_match', label: 'Skills Match',        weight: '60%', color: 'var(--accent-color)' },
  { key: 'experience',   label: 'Experience Relevance', weight: '25%', color: '#8faa9e' },
  { key: 'keywords',     label: 'Keyword Density',      weight: '15%', color: '#b5c9c1' },
];

function scoreLabel(s) {
  if (s >= 80) return { text: 'Excellent', color: '#3d8a6a' };
  if (s >= 60) return { text: 'Good',      color: '#5a7f72' };
  if (s >= 40) return { text: 'Fair',      color: '#c2884e' };
  return           { text: 'Needs Work', color: '#c0504e' };
}

const PRIORITY_COLORS = { High: '#c0504e', Medium: '#c2884e', Low: '#5a7f72' };

export default function AtsScoreCard({ score, breakdown, isLoading, hasUploaded, rawText, topJobRole }) {
  const [suggestions, setSuggestions]       = useState(null);
  const [isFetching, setIsFetching]         = useState(false);
  const [fetchError, setFetchError]         = useState('');
  const [checkedItems, setCheckedItems]     = useState({});

  const toggleCheck = (i) =>
    setCheckedItems(prev => ({ ...prev, [i]: !prev[i] }));

  const fetchSuggestions = async () => {
    if (!rawText || !topJobRole) return;
    setIsFetching(true);
    setFetchError('');
    try {
      const res = await fetch('http://localhost:8000/api/resume/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume_text: rawText, target_role: topJobRole }),
      });
      if (!res.ok) throw new Error('Request failed');
      const data = await res.json();
      setSuggestions(data);
      setCheckedItems({});
    } catch {
      setFetchError('Could not fetch suggestions. Check that the backend is running.');
    } finally {
      setIsFetching(false);
    }
  };

  /* ── Loading ── */
  if (isLoading) {
    return (
      <Card title="ATS Score Prediction">
        <div className="score-card-body">
          <div className="gauge-skeleton" />
          <div className="ats-breakdown" style={{ marginTop: 16 }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="breakdown-row">
                <div className="breakdown-meta">
                  <div className="sk-bar" style={{ width: '50%' }} />
                </div>
                <div className="breakdown-track">
                  <div className="sk-bar" style={{ width: '70%', height: '100%', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  /* ── Empty state ── */
  if (!hasUploaded) {
    return (
      <Card title="ATS Score Prediction">
        <div className="score-card-body">
          <div className="ats-empty-state">
            <div className="ats-ghost-gauge">
              <svg width="140" height="140" viewBox="0 0 140 140">
                <circle cx="70" cy="70" r="50" fill="none" stroke="var(--border-color)" strokeWidth="12" />
                <text x="70" y="78" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--border-color)">?</text>
              </svg>
            </div>
            <p className="empty-title">Upload to see your score</p>
            <p className="empty-sub">ATS compatibility score and improvement tips will appear after analysis.</p>
          </div>
        </div>
      </Card>
    );
  }

  /* ── Score loaded ── */
  const label = scoreLabel(score);
  const checkedCount = Object.values(checkedItems).filter(Boolean).length;
  const totalItems = suggestions?.improvements?.length ?? 0;

  return (
    <Card title="ATS Score Prediction">
      <div className="score-card-body">
        <ProgressGauge percentage={score} />

        <div className="score-label-row">
          <span className="score-label" style={{ color: label.color }}>{label.text}</span>
          <span className="score-sub">ATS compatibility score</span>
        </div>

        {breakdown && (
          <div className="ats-breakdown">
            <p className="breakdown-title">Score breakdown</p>
            {BREAKDOWN.map(({ key, label: barLabel, weight, color }) => {
              const val = breakdown[key] ?? 0;
              return (
                <div key={key} className="breakdown-row">
                  <div className="breakdown-meta">
                    <span className="breakdown-label">{barLabel}</span>
                    <span className="breakdown-weight">{weight}</span>
                  </div>
                  <div className="breakdown-track">
                    <div className="breakdown-fill" style={{ width: `${val}%`, backgroundColor: color }} />
                  </div>
                  <span className="breakdown-value">{val}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Improve Score button ── */}
        {!suggestions && (
          <button
            className="improve-btn"
            onClick={fetchSuggestions}
            disabled={isFetching || !topJobRole}
            title={!topJobRole ? 'Waiting for job recommendations…' : ''}
          >
            {isFetching ? (
              <><span className="sb-spinner sb-spinner--sm" style={{ borderTopColor: '#fff' }} /> Analysing gaps…</>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                Improve My ATS Score
              </>
            )}
          </button>
        )}

        {fetchError && <p className="suggest-error">{fetchError}</p>}

        {/* ── Suggestions panel ── */}
        {suggestions && (
          <div className="suggestions-panel">

            {/* Gain banner */}
            <div className="gain-banner">
              <span className="gain-icon">🎯</span>
              <div>
                <p className="gain-title">Potential gain: <strong>+{suggestions.estimated_gain} points</strong></p>
                <p className="gain-sub">Apply these changes for role: <em>{topJobRole}</em></p>
              </div>
            </div>

            {/* Priority section alert */}
            {suggestions.priority_section && (
              <div className="priority-alert">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                Focus area: <strong>{suggestions.priority_section}</strong> section needs the most improvement
              </div>
            )}

            {/* Missing keywords */}
            {suggestions.missing_keywords?.length > 0 && (
              <div className="suggest-section">
                <p className="suggest-section-label">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                  Missing ATS keywords
                </p>
                <div className="missing-keywords-row">
                  {suggestions.missing_keywords.map((kw, i) => (
                    <span key={i} className="missing-kw-chip">{kw}</span>
                  ))}
                </div>
                <p className="suggest-note">Add these naturally in your Skills or Experience sections.</p>
              </div>
            )}

            {/* Improvement checklist */}
            {suggestions.improvements?.length > 0 && (
              <div className="suggest-section">
                <div className="suggest-checklist-header">
                  <p className="suggest-section-label">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 11 12 14 22 4"/>
                      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                    </svg>
                    Action checklist
                  </p>
                  {totalItems > 0 && (
                    <span className="checklist-progress">
                      {checkedCount}/{totalItems} done
                    </span>
                  )}
                </div>
                <ol className="improvement-list">
                  {suggestions.improvements.map((item, i) => (
                    <li
                      key={i}
                      className={`improvement-item ${checkedItems[i] ? 'improvement-item--done' : ''}`}
                      onClick={() => toggleCheck(i)}
                    >
                      <span className={`check-box ${checkedItems[i] ? 'check-box--checked' : ''}`}>
                        {checkedItems[i] && (
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        )}
                      </span>
                      <span className="improvement-text">{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Re-analyze nudge */}
            <p className="reanalyze-nudge">
              ✏️ Apply changes in the sidebar editor and click <strong>Re-analyze</strong> to see your updated score.
            </p>

            <button className="refresh-suggestions-btn" onClick={() => setSuggestions(null)}>
              ↩ Get fresh suggestions
            </button>
          </div>
        )}
      </div>
    </Card>
  );
}
