import React, { useState } from 'react';
import Card from '../ui/Card';
import './ExtractedSkills.css';

export default function ExtractedSkills({ skills, skillEvidence, isLoading, hasUploaded }) {
  const [selectedSkill, setSelectedSkill] = useState(null);

  const handleSkillClick = (skill) => {
    setSelectedSkill(prev => (prev === skill ? null : skill));
  };

  /* ── Loading state ── */
  if (isLoading) {
    return (
      <Card title="Extracted Skills (NLP)">
        <p className="card-hint">Extracting skills from resume…</p>
        <div className="skeleton-container">
          {[90, 60, 75, 45, 80, 55].map((w, i) => (
            <div key={i} className="skeleton-bar" style={{ width: `${w}%`, animationDelay: `${i * 0.1}s` }} />
          ))}
        </div>
      </Card>
    );
  }

  /* ── Empty state (before upload) ── */
  if (!hasUploaded) {
    return (
      <Card title="Extracted Skills (NLP)">
        <div className="empty-state">
          <div className="empty-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
              <line x1="7" y1="7" x2="7.01" y2="7"/>
            </svg>
          </div>
          <p className="empty-title">Skills will appear here</p>
          <p className="empty-sub">Upload your resume and the AI will extract all your technical and professional skills automatically.</p>
        </div>
      </Card>
    );
  }

  /* ── No skills found ── */
  if (!skills || skills.length === 0) {
    return (
      <Card title="Extracted Skills (NLP)">
        <div className="empty-state">
          <p className="empty-title">No skills detected</p>
          <p className="empty-sub">Try editing the resume text in the sidebar and re-analyzing.</p>
        </div>
      </Card>
    );
  }

  /* ── Skills loaded ── */
  const evidence = selectedSkill && skillEvidence?.[selectedSkill];

  return (
    <Card title={`Extracted Skills (NLP) · ${skills.length} found`}>
      <p className="card-hint">Click any skill to see where it was found in your resume</p>
      <div className="skills-grid">
        {skills.map((skill, i) => (
          <button
            key={i}
            className={`skill-chip ${selectedSkill === skill ? 'skill-chip--active' : ''}`}
            onClick={() => handleSkillClick(skill)}
          >
            {skill}
          </button>
        ))}
      </div>

      {selectedSkill && (
        <div className="evidence-drawer">
          <div className="evidence-header">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <strong>{selectedSkill}</strong>
            <span>— found in resume:</span>
          </div>
          <p className="evidence-text">
            "{evidence || 'Identified from overall resume context.'}"
          </p>
        </div>
      )}
    </Card>
  );
}
