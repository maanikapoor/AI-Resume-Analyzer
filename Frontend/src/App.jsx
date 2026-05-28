import React, { useState } from 'react';
import Header from './components/dashboard/Header';
import Sidebar from './components/layout/Sidebar';
import ExtractedSkills from './components/dashboard/ExtractedSkills';
import AtsScoreCard from './components/dashboard/AtsScoreCard';
import JobRecsList from './components/dashboard/JobRecsList';
import './styles/index.css';

const INITIAL_STATE = {
  skills: [],
  skill_evidence: {},
  atsScore: 0,
  ats_breakdown: null,
  recommendations: [],
  raw_text: '',
  candidate_name: '',
  experience_level: '',
};

export default function App() {
  const [analysis, setAnalysis] = useState(INITIAL_STATE);
  const [isLoading, setIsLoading] = useState(false);

  const handleAnalysisStart = () => setIsLoading(true);

  const handleAnalysisComplete = (data) => {
    setAnalysis(data);
    setIsLoading(false);
  };

  const handleAnalysisError = () => setIsLoading(false);

  const hasUploaded = !!analysis.raw_text;

  return (
    <div className="app-shell">
      <Header
        candidateName={analysis.candidate_name}
        experienceLevel={analysis.experience_level}
        hasUploaded={hasUploaded}
      />

      <div className="app-body">
        <Sidebar
          analysis={analysis}
          isLoading={isLoading}
          onAnalysisStart={handleAnalysisStart}
          onAnalysisComplete={handleAnalysisComplete}
          onAnalysisError={handleAnalysisError}
        />

        <main className="main-content">
          <div className="main-grid">
            <ExtractedSkills
              skills={analysis.skills}
              skillEvidence={analysis.skill_evidence}
              isLoading={isLoading}
              hasUploaded={hasUploaded}
            />

            <AtsScoreCard
              score={analysis.atsScore}
              breakdown={analysis.ats_breakdown}
              isLoading={isLoading}
              hasUploaded={hasUploaded}
              rawText={analysis.raw_text}
              topJobRole={analysis.recommendations?.[0]?.role || ''}
            />

            <div className="full-row">
              <JobRecsList
                recommendations={analysis.recommendations}
                rawText={analysis.raw_text}
                isLoading={isLoading}
                hasUploaded={hasUploaded}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
