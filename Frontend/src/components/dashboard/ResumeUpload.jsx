import React, { useState } from 'react';
import Card from '../ui/Card';
import './ResumeUpload.css';

export default function ResumeUpload({ onUploadSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');

  const processFile = async (file) => {
    if (!file) return;
    
    // 1. Basic validation
    if (file.type !== 'application/pdf') {
      setError('Please upload a valid PDF file.');
      return;
    }

    setFileName(file.name);
    setIsUploading(true);
    setError('');

    // 2. Prepare the file for the API
    const formData = new FormData();
    formData.append('file', file);

    try {
      // 3. Send to your Python Backend
      const response = await fetch('http://localhost:8000/api/resume/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to analyze the resume. Backend returned an error.');
      }

      const data = await response.json();
      
      // 4. Send the real backend data up to the App layout
      onUploadSuccess(data);
      
    } catch (err) {
      console.error(err);
      setError('Error connecting to the AI backend. Is the server running?');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <Card title="Analyze Your Resume">
      <div 
        className={`dropzone ${isDragging ? 'dragging' : ''} ${isUploading ? 'uploading' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <div className="upload-icon-container">
          {isUploading ? (
            // A simple loading SVG when processing
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--accent-color)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="upload-svg spinner">
              <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
            </svg>
          ) : (
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="upload-svg">
              <path d="M12 2v14M19 9l-7-7-7 7M2 22h20"/>
            </svg>
          )}
        </div>
        
        <p className="dropzone-text">
          {isUploading ? 'Analyzing with AI...' : 'Drag & Drop or Click to Upload'}
        </p>
        
        <label className="upload-btn" style={{ opacity: isUploading ? 0.6 : 1, pointerEvents: isUploading ? 'none' : 'auto' }}>
          {isUploading ? 'Processing...' : 'Upload Resume (PDF)'}
          <input 
            type="file" 
            accept=".pdf" 
            style={{ display: 'none' }} 
            onChange={handleChange} 
            disabled={isUploading}
          />
        </label>
        
        {error ? (
          <p className="file-hint error-text" style={{ color: '#d9534f', marginTop: '8px' }}>{error}</p>
        ) : (
          <p className="file-hint">{fileName ? `Selected: ${fileName}` : 'Supported format: PDF only, max 5MB'}</p>
        )}
      </div>
    </Card>
  );
}