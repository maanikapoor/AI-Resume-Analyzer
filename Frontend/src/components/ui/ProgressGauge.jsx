import React from 'react';
import './ProgressGauge.css';

export default function ProgressGauge({ percentage }) {
  const radius = 70;
  const stroke = 12;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="gauge-wrapper">
      <svg height={radius * 2} width={radius * 2} className="gauge-svg">
        <circle
          className="gauge-track"
          stroke="var(--border-color)"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <circle
          className="gauge-indicator"
          stroke="var(--accent-color)"
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={circumference + ' ' + circumference}
          style={{ strokeDashoffset }}
          strokeLinecap="round"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
      <div className="gauge-text">
        <span className="gauge-percentage">{percentage}%</span>
      </div>
    </div>
  );
}