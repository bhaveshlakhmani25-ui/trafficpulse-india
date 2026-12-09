'use client';

import React from 'react';
import { DataClassBadge } from '../ui/FigmaShared';
import { useCityContext } from '../../lib/contexts/CityContext';

export default function RoadQualityCard() {
  const { mobilityState } = useCityContext();
  
  let score = 86;
  let label = "GOOD";
  let events = "0 surface events";
  
  if (mobilityState) {
    const total = mobilityState.roadConditions.length;
    if (total > 0) {
      const poor = mobilityState.roadConditions.filter(r => r.surfaceQuality === 'Poor').length;
      const moderate = mobilityState.roadConditions.filter(r => r.surfaceQuality === 'Moderate').length;
      
      score = Math.max(0, 100 - (poor * 15) - (moderate * 5));
      if (score >= 80) label = "GOOD";
      else if (score >= 50) label = "MODERATE";
      else label = "POOR";
      
      events = `${poor + moderate} minor surface events`;
    }
  }

  return (
    <section className="analytics-card quality-card">
      <div className="analytics-head">
        <div>
          <span>Road quality <span lang="hi">सड़क की हालत</span></span>
          <small>Active route</small>
        </div>
        <DataClassBadge type={mobilityState?.roadConditions[0]?.dataClass === "OBSERVED" ? "Observed" : "Simulated"} />
      </div>
      <div className="quality-score">
        <span>{score}<small>/100</small></span>
        <div>
          <strong>{label}</strong>
          <small>{events}</small>
        </div>
      </div>
      <div className="quality-line">
        <span />
        <i />
        <i />
      </div>
    </section>
  );
}
