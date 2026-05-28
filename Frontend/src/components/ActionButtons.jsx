import React, { useState } from 'react';


export default function ActionButtons({ resumeText, recommendedJob, company }) {
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [isGeneratingATS, setIsGeneratingATS] = useState(false);

  // Helper function to trigger a file download in the browser
  const downloadFile = (filename, content) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

const handleDownloadCoverLetter = async () => {
    setIsGeneratingCover(true);
    try {
      const response = await fetch('http://localhost:8000/api/resume/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resume_text: resumeText,
          job_role: recommendedJob,
          company: company
        })
      });
      
      const data = await response.json();
      
      // Open a new printable window with the AI's HTML!
      const printWindow = window.open('', '', 'width=800,height=900');
      printWindow.document.write(`
        <html>
          <head>
            <title>Cover Letter</title>
            <style>body { padding: 40px; }</style>
          </head>
          <body>
            ${data.cover_letter}
            <script>window.print();</script>
          </body>
        </html>
      `);
      printWindow.document.close();

    } catch (error) {
      console.error("Error generating cover letter:", error);
    } finally {
      setIsGeneratingCover(false);
    }
  };

const handleDownloadATSBypass = async () => {
    setIsGeneratingATS(true);
    try {
      const response = await fetch('http://localhost:8000/api/resume/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume_text: resumeText, job_role: recommendedJob })
      });
      
      const data = await response.json();
      
      // Open the AI's HTML in a new window and trigger the native PDF Save dialog
      const printWindow = window.open('', '', 'width=800,height=900');
      printWindow.document.write(`
        <html>
        <head>
            <title>ATS Optimized Resume</title>
            <style>
                @page { size: Letter; margin: 1in; }
                body { font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.3; color: #000; padding: 20px; }
                h1 { text-align: center; border-bottom: 2px solid #000; margin-bottom: 5px; font-size: 20pt; padding-bottom: 5px; }
                h3 { font-size: 13pt; margin-top: 15px; margin-bottom: 5px; text-transform: uppercase; border-bottom: 1px solid #ccc; padding-bottom: 2px; }
                ul { margin-top: 5px; padding-left: 20px; }
                li { margin-bottom: 4px; text-align: justify; }
            </style>
        </head>
        <body>
            ${data.optimized_resume}
            <script>
               // Automatically prompts the user to "Save as PDF"
               window.print();
            </script>
        </body>
        </html>
      `);
      printWindow.document.close();
      
    } catch (error) {
      console.error("Error generating ATS resume:", error);
      alert("Failed to generate ATS optimized resume.");
    } finally {
      setIsGeneratingATS(false);
    }
  };

  return (
    <div className="action-buttons-container">
      <h3>Take Action for {recommendedJob} @ {company}</h3>
      <div className="button-group">
        <button 
          onClick={handleDownloadCoverLetter} 
          disabled={isGeneratingCover || !recommendedJob}
          className="btn-primary"
        >
          {isGeneratingCover ? 'Writing Letter...' : '📄 Download Cover Letter'}
        </button>

        <button 
          onClick={handleDownloadATSBypass} 
          disabled={isGeneratingATS || !recommendedJob}
          className="btn-secondary"
        >
          {isGeneratingATS ? 'Optimizing...' : '🚀 Download ATS-Bypass Resume'}
        </button>
      </div>
    </div>
  );
}