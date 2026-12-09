import { describe, it, expect, vi } from 'vitest';
import { calculateHotspot } from '../lib/hotspots/calculateHotspot';
import { scoreRoute } from '../lib/routing/scoreRoute';
import { Incident, TrafficSegment, Route } from '../lib/mobility/types';
import { demoScenarioEngine } from '../lib/simulation/ScenarioEngine';

describe('Deterministic Intelligence', () => {
  it('calculates hotspot score correctly based on severity and traffic', () => {
    const incident: Incident = {
      id: 'test', type: 'accident', severity: 'high', location: [0, 0], roadName: 'Test',
      description: '', reportedAt: '', status: 'active', sourceType: 'simulation', provenance: 'DEMO_SIMULATION', dataClass: 'OBSERVED'
    };
    const segments: TrafficSegment[] = [
      { id: '1', roadName: 'Test', coordinates: [], currentSpeedKmh: 10, freeFlowSpeedKmh: 60, trafficState: 'severe', lengthKm: 2, laneCount: 3, estimatedDensityVehPerKmPerLane: 50, estimatedFlowVehPerHour: 1500, direction: 'forward', trend: 'worsening', sourceType: 'simulation', provenance: 'DEMO_SIMULATION', dataClass: 'OBSERVED', timestamp: '' }
    ];

    const hotspot = calculateHotspot(incident, segments);
    
    // Severity weight (high = 50) + Traffic weight (severe = 35) = 85
    expect(hotspot.score).toBe(85);
    expect(hotspot.severity).toBe('high');
    expect(hotspot.affectedRoadIds).toContain('1');
  });

  it('scores routes deterministically', () => {
    const route: Route = {
      id: 'r1', name: 'R1', geometry: [], baseTimeSeconds: 300, distanceMeters: 2000,
      congestionPenalty: 60, incidentPenalty: 300, forecastPenalty: 0, overallCost: 0, hasAlternatives: true, sourceType: 'simulation', provenance: 'DEMO_SIMULATION', dataClass: 'OBSERVED'
    };
    
    const scored = scoreRoute(route);
    expect(scored.overallCost).toBe(660); // 300 + 60 + 300 + 0
  });

  it('scenario engine transitions correctly', async () => {
    vi.useFakeTimers();
    demoScenarioEngine.resetScenario();
    let state = demoScenarioEngine.getScenarioState();
    
    // Trigger incident
    demoScenarioEngine.triggerIncident();
    state = demoScenarioEngine.getScenarioState();
    
    expect(state.scenarioState).toBe('INCIDENT_DETECTED');
    expect(state.incidents.length).toBe(1);
    expect(state.forecasts.length).toBeGreaterThan(0); // Engine runs on state transition

    // Fast forward to recommendation (7500ms)
    vi.advanceTimersByTime(7500);
    
    state = demoScenarioEngine.getScenarioState();
    expect(state.scenarioState).toBe('RECOMMENDATION');
    expect(state.hotspots.length).toBeGreaterThan(0);
    expect(state.recommendedRouteId).toBe('route-blr-alt');

    vi.useRealTimers();
  });
});

import { distanceAlongRouteMeters } from '../lib/mobility/selectors';

describe('distanceAlongRouteMeters', () => {
  // ~111 m per 0.001 degree of latitude
  const route: [number, number][] = [[77.2, 28.6], [77.2, 28.601], [77.2, 28.602], [77.2, 28.603]];

  it('measures distance from the route start to the nearest vertex', () => {
    expect(distanceAlongRouteMeters(route, [77.2, 28.602])).toBeCloseTo(222, -1);
    expect(distanceAlongRouteMeters(route, [77.2, 28.6])).toBe(0);
  });

  it('returns undefined for points far off the route', () => {
    expect(distanceAlongRouteMeters(route, [77.3, 28.7])).toBeUndefined();
  });
});

import { TrafficForecastEngine } from '../lib/intelligence/TrafficForecastEngine';
import { MobilityState } from '../lib/mobility/types';

describe('TrafficForecastEngine ids', () => {
  it('gives the same forecast the same id across runs, so voice alerts are not repeated', () => {
    const state = {
      segments: [{ id: 'seg1', roadName: 'R', trafficState: 'severe', freeFlowSpeedKmh: 50 }],
      incidents: [{ id: 'i1', roadName: 'R', status: 'active', dataClass: 'SIMULATED' }],
      checkpoints: [],
    } as unknown as MobilityState;
    const a = TrafficForecastEngine.calculateForecast(state);
    const b = TrafficForecastEngine.calculateForecast(state);
    expect(a.forecasts[0].id).toBe(b.forecasts[0].id);
    expect(a.evidence.map(e => e.id)).toEqual(b.evidence.map(e => e.id));
  });
});
