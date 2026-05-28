import React from 'react';
import './Header.css';

export default function Header({ candidateName, experienceLevel, hasUploaded }) {
  return (
    <header className="dashboard-header">
      <div className="header-left">
        <h1 className="header-title">AI Resume Analyzer</h1>
        <span className="header-subtitle">NLP · ATS Scoring · Job Recommendations · Explainability</span>
      </div>

      <div className="header-right">
        {hasUploaded && candidateName ? (
          <div className="candidate-pill">
            <div className="candidate-avatar">
              {candidateName.charAt(0).toUpperCase()}
            </div>
            <div className="candidate-info">
              <span className="candidate-name">{candidateName}</span>
              {experienceLevel && (
                <span className="candidate-level">{experienceLevel} Level</span>
              )}
            </div>
          </div>
        ) : (
          <div className="header-status">
            <span className="status-dot" />
            <span className="status-text">Ready to analyze</span>
          </div>
        )}
      </div>
    </header>
  );
}
