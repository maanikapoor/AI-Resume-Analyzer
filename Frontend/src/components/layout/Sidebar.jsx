import React, { useState, useEffect, useRef } from 'react';
import './Sidebar.css';

const API = 'http://localhost:8000/api';

export default function Sidebar({ analysis, isLoading, onAnalysisStart, onAnalysisComplete, onAnalysisError }) {
  const { raw_text, candidate_name, experience_level } = analysis;
  const hasUploaded = !!raw_text;

  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName]     = useState('');
  const [error, setError]           = useState('');
  const [editedText, setEditedText] = useState('');
  const [isEditing, setIsEditing]   = useState(false);
  const [isBusy, setIsBusy]         = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setEditedText(raw_text);
    setIsEditing(false);
  }, [raw_text]);

  /* ── Upload PDF ── */
  const processFile = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('Only PDF files are supported.');
      return;
    }
    setError('');
    setFileName(file.name);
    setIsBusy(true);
    onAnalysisStart();

    const form = new FormData();
    form.append('file', file);

    try {
      const res = await fetch(`${API}/resume/upload`, { method: 'POST', body: form });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      onAnalysisComplete(data);
    } catch (err) {
      setError('Failed to connect to AI backend. Is the server running?');
      onAnalysisError();
    } finally {
      setIsBusy(false);
    }
  };

  /* ── Re-analyze edited text ── */
  const handleReanalyze = async () => {
    if (!editedText.trim()) return;
    setIsBusy(true);
    onAnalysisStart();
    try {
      const res = await fetch(`${API}/resume/reanalyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume_text: editedText }),
      });
      if (!res.ok) throw new Error('Reanalysis failed');
      const data = await res.json();
      onAnalysisComplete(data);
      setIsEditing(false);
    } catch (err) {
      setError('Re-analysis failed. Please try again.');
      onAnalysisError();
    } finally {
      setIsBusy(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]);
  };

  const levelColors = { Entry: '#c2884e', Mid: '#5a7f72', Senior: '#3d5a6e' };
  const levelColor  = levelColors[experience_level] || '#7a8a81';

  return (
    <aside className="sidebar">

      {/* ── Logo mark ── */}
      <div className="sb-brand">
        <div className="sb-brand-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
        </div>
        <span className="sb-brand-text">Resume AI</span>
      </div>

      {/* ── Upload section ── */}
      <div className="sb-section">
        <p className="sb-label">Upload Resume</p>

        {!hasUploaded ? (
          <div
            className={`sb-dropzone ${isDragging ? 'sb-dropzone--active' : ''} ${isBusy ? 'sb-dropzone--busy' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => !isBusy && fileInputRef.current?.click()}
          >
            <input ref={fileInputRef} type="file" accept=".pdf" style={{ display: 'none' }}
              onChange={(e) => e.target.files[0] && processFile(e.target.files[0])} />

            {isBusy ? (
              <>
                <div className="sb-spinner" />
                <p className="sb-drop-text">Analyzing with AI…</p>
                <p className="sb-drop-hint">This may take 30–60 seconds</p>
              </>
            ) : (
              <>
                <div className="sb-upload-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v14M19 9l-7-7-7 7"/>
                    <path d="M2 20h20"/>
                  </svg>
                </div>
                <p className="sb-drop-text">Drop PDF here</p>
                <p className="sb-drop-hint">or click to browse</p>
              </>
            )}
          </div>
        ) : (
          <div className="sb-file-card">
            <div className="sb-file-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
            </div>
            <div className="sb-file-meta">
              <span className="sb-file-name">{fileName || 'Resume.pdf'}</span>
              <label className="sb-change-link">
                Change file
                <input type="file" accept=".pdf" style={{ display: 'none' }}
                  onChange={(e) => e.target.files[0] && processFile(e.target.files[0])} />
              </label>
            </div>
          </div>
        )}

        {error && <p className="sb-error">{error}</p>}
      </div>

      {/* ── Candidate info ── */}
      {hasUploaded && candidate_name && (
        <div className="sb-section">
          <p className="sb-label">Candidate</p>
          <div className="sb-candidate">
            <div className="sb-avatar">
              {candidate_name.trim().charAt(0).toUpperCase()}
            </div>
            <div className="sb-candidate-info">
              <span className="sb-cname">{candidate_name}</span>
              {experience_level && (
                <span className="sb-level-badge" style={{ backgroundColor: levelColor + '22', color: levelColor, borderColor: levelColor + '44' }}>
                  {experience_level} Level
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Resume text editor ── */}
      {hasUploaded && (
        <div className="sb-section sb-section--grow">
          <div className="sb-editor-header">
            <p className="sb-label" style={{ marginBottom: 0 }}>Resume Text</p>
            <button
              className={`sb-edit-toggle ${isEditing ? 'sb-edit-toggle--cancel' : ''}`}
              onClick={() => { setIsEditing(v => !v); setEditedText(raw_text); }}
            >
              {isEditing ? 'Cancel' : 'Edit'}
            </button>
          </div>

          {isEditing && (
            <p className="sb-editor-hint">Edit the text below and click Re-analyze to update results.</p>
          )}

          <textarea
            className={`sb-textarea ${isEditing ? 'sb-textarea--active' : ''}`}
            value={editedText}
            onChange={(e) => setEditedText(e.target.value)}
            readOnly={!isEditing}
            spellCheck={isEditing}
            placeholder="Extracted resume text will appear here…"
          />

          <button
            className="sb-reanalyze-btn"
            onClick={handleReanalyze}
            disabled={isBusy || isLoading}
          >
            {isBusy ? (
              <><span className="sb-spinner sb-spinner--sm" /> Re-analyzing…</>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 4 23 10 17 10"/>
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                </svg>
                Re-analyze Resume
              </>
            )}
          </button>
        </div>
      )}

      {/* ── How it works (before upload) ── */}
      {!hasUploaded && (
        <div className="sb-section sb-section--grow sb-tips">
          <p className="sb-label">How it works</p>
          <ol className="sb-steps">
            <li><span>Upload</span> your resume PDF</li>
            <li><span>AI extracts</span> skills via NLP</li>
            <li><span>View</span> ATS score & job matches</li>
            <li><span>Edit</span> text & re-analyze anytime</li>
            <li><span>Download</span> a tailored cover letter</li>
          </ol>
        </div>
      )}

      {/* ── Footer ── */}
      <div className="sb-footer">
        <span>Powered by Ollama · llama3.2:1b</span>
      </div>
    </aside>
  );
}
