import { MobilityState, TrafficForecast, Evidence, Provenance } from '../mobility/types';

export class TrafficForecastEngine {
  public static calculateForecast(state: MobilityState): { forecasts: TrafficForecast[], evidence: Evidence[] } {
    const forecasts: TrafficForecast[] = [];
    const newEvidence: Evidence[] = [];
    const PROV: Provenance = 'SYSTEM_GENERATED';

    for (const segment of state.segments) {
      // Start with optimistic forecast
      let predictedState = segment.trafficState;
      let expectedDelay = 0;
      let confidence = 0.5; // Base confidence
      const forecastHorizon = 15; // default 15 min
      const contributingFactors: string[] = [];
      const evidenceIds: string[] = [];

      // Check for active incidents on this road
      const activeIncidents = state.incidents.filter(i => i.roadName === segment.roadName && i.status === 'active');
      if (activeIncidents.length > 0) {
        const evId = `ev-fc-${segment.id}-incident`;
        newEvidence.push({
          id: evId,
          type: 'active_incident',
          source: activeIncidents[0].id,
          observedAt: new Date().toISOString(),
          value: 'Active incident on road',
          contribution: 'Increases delay and congestion',
          provenance: PROV,
          dataClass: activeIncidents[0].dataClass
        });
        evidenceIds.push(evId);
        contributingFactors.push('Incident upstream');
        predictedState = 'severe';
        expectedDelay += 300; // 5 min base
        confidence += 0.2;
      }

      // Check related checkpoints for density/queues
      const checkpoints = state.checkpoints.filter(c => c.roadId === segment.id);
      for (const chk of checkpoints) {
        if (chk.queueLengthMeters > 100 || chk.trafficDensity === 'high' || chk.trafficDensity === 'critical') {
          const evId = `ev-fc-${segment.id}-queue-${chk.id}`;
          newEvidence.push({
            id: evId,
            type: 'queue_growth',
            source: chk.id,
            observedAt: new Date().toISOString(),
            value: `Queue length: ${chk.queueLengthMeters}m`,
            contribution: 'Indicates compounding traffic',
            provenance: PROV,
            dataClass: chk.dataClass
          });
          evidenceIds.push(evId);
          contributingFactors.push('Queue length increasing');
          predictedState = predictedState === 'severe' ? 'severe' : 'congested';
          expectedDelay += 180;
          confidence += 0.1;
        }

        if (chk.averageSpeedKmph < segment.freeFlowSpeedKmh * 0.5) {
          const evId = `ev-fc-${segment.id}-speed-${chk.id}`;
          newEvidence.push({
            id: evId,
            type: 'speed_decline',
            source: chk.id,
            observedAt: new Date().toISOString(),
            value: `Speed dropped to ${chk.averageSpeedKmph} km/h`,
            contribution: 'Significantly below free flow',
            provenance: PROV,
            dataClass: chk.dataClass
          });
          evidenceIds.push(evId);
          contributingFactors.push('Average speed declining');
          confidence += 0.1;
        }
      }

      // Final bounds
      confidence = Math.min(0.95, confidence);

      forecasts.push({
        id: `fc-${segment.id}`, // stable id: alerts derived from it must not look new on every engine run
        segmentId: segment.id,
        currentState: segment.trafficState,
        predictedState,
        forecastHorizon,
        expectedDelay,
        confidence,
        contributingFactors,
        evidenceIds,
        generatedAt: new Date().toISOString(),
        sourceType: 'simulation', // The engine itself is part of simulation system right now
        provenance: PROV,
        dataClass: 'PREDICTED'
      });
    }

    return { forecasts, evidence: newEvidence };
  }
}
