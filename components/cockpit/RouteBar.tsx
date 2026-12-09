'use client';

import React from 'react';
import { useCityContext } from '../../lib/contexts/CityContext';
import { Button, Icon } from '../ui/FigmaShared';
import { RiskLevel } from '../../lib/mobility/types';

const LEVEL_ORDER: RiskLevel[] = ['LOW', 'MODERATE', 'ELEVATED', 'HIGH'];

export default function RouteBar() {
  const { isDemoDriveActive, activeCity, mobilityState, setActiveSection } = useCityContext();

  if (!mobilityState || !activeCity) {
    return null;
  }

  const route = mobilityState.routes.find(r => r.id === mobilityState.recommendedRouteId) || mobilityState.routes[0];
  const etaMinutes = route ? Math.round(route.baseTimeSeconds / 60) : 0;
  const delayMinutes = route ? Math.round((route.incidentPenalty + route.congestionPenalty + route.forecastPenalty) / 60) : 0;
  // Highest risk level the model currently reports in this city.
  const topLevel = mobilityState.incidentRisks.reduce<RiskLevel>((top, r) =>
    LEVEL_ORDER.indexOf(r.riskLevel) > LEVEL_ORDER.indexOf(top) ? r.riskLevel : top, 'LOW');
  const levelClass = topLevel === 'HIGH' ? 'severe-text' : topLevel === 'ELEVATED' ? 'moderate-text' : '';

  return (
    <footer className="route-bar">
      <div className="route-path">
        <div className="route-node">
          <span />
          <div><small>From</small><strong>Central {activeCity.name}</strong></div>
        </div>
        <div className="route-connector"><span /></div>
        <div className="route-node end">
          <span />
          <div><small>To</small><strong>{route ? route.name : 'No route'}</strong></div>
        </div>
      </div>

      <div className="route-summary">
        <div><strong>{etaMinutes + delayMinutes}</strong><small>min</small></div>
        <span>+{delayMinutes} min delay</span>
        <span className={levelClass}>Highest risk in {activeCity.name}: {topLevel.toLowerCase()}</span>
      </div>

      {isDemoDriveActive && (
        <div className="current-road" role="status">
          <small>Demo drive</small>
          <strong>Incident scenario playing</strong>
        </div>
      )}

      <div className="route-actions">
        <Button className="route-options" onClick={() => setActiveSection('routes')}>
          <Icon name="route" size={16} />
          Compare routes
        </Button>
      </div>
    </footer>
  );
}
