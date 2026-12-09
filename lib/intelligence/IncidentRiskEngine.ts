import { MobilityState, IncidentRisk, Evidence, Provenance, DataClass } from '../mobility/types';
import { scoreRisk } from '../risk/riskModel';
import { HistoricalPriors } from '../risk/historicalPriors';

export class IncidentRiskEngine {
  /**
   * @param priors real per-road accident priors; when absent, risk is computed
   *   without any historical contribution and confidence stays lower.
   * @param now injectable clock so results are deterministic in tests.
   */
  public static calculateRisk(
    state: MobilityState,
    priors?: HistoricalPriors,
    now: Date = new Date()
  ): { risks: IncidentRisk[], evidence: Evidence[] } {
    const risks: IncidentRisk[] = [];
    const evidence: Evidence[] = [];
    const generatedAt = now.toISOString();

    for (const segment of state.segments) {
      const roadCondition = state.roadConditions.find(rc => rc.roadName === segment.roadName);
      const prior = priors?.[segment.id] ?? priors?.[segment.roadName];
      const incident = state.incidents.find(i => i.roadName === segment.roadName && i.status === 'active');
      // Evidence inherits the data class of the input it came from, so simulated inputs never show as observed.
      const inputClass: Record<string, DataClass | undefined> = {
        speed_collapse: segment.dataClass, stop_go: segment.dataClass,
        rain: state.weather?.dataClass, visibility: state.weather?.dataClass,
        road_condition: roadCondition?.dataClass, active_incident: incident?.dataClass,
      };

      const result = scoreRisk({
        roadClass: segment.roadClass,
        speedRatio: segment.freeFlowSpeedKmh > 0 ? segment.currentSpeedKmh / segment.freeFlowSpeedKmh : 1,
        trend: segment.trend,
        hourOfDay: now.getHours(),
        rainfall: state.weather?.rainfall ?? 'None',
        visibility: state.weather?.visibility ?? 'Clear',
        poorRoadCondition: !!roadCondition && (roadCondition.surfaceQuality === 'Poor' || roadCondition.potholeRisk === 'High' || roadCondition.safetyRisk === 'High'),
        activeIncident: !!incident,
        historicalPrior: prior?.prior,
        historicalDetail: prior?.detail,
      });

      const evidenceIds: string[] = [];
      for (const f of result.factors) {
        const id = `ev-risk-${segment.id}-${f.key}`;
        const historical = f.key === 'historical';
        const provenance: Provenance = historical && prior ? prior.provenance : 'SYSTEM_GENERATED';
        evidence.push({
          id, type: f.key, source: segment.id, observedAt: generatedAt,
          value: f.detail, contribution: `${f.label} (+${f.points})`,
          provenance, dataClass: historical ? 'HISTORICAL' : f.dataBacked ? (inputClass[f.key] ?? 'OBSERVED') : 'PREDICTED',
        });
        evidenceIds.push(id);
      }

      risks.push({
        id: `risk-${segment.id}`,
        roadId: segment.id,
        riskLevel: result.level,
        score: result.score,
        forecastWindow: 30,
        confidence: result.confidence,
        contributingFactors: result.factors.map(f => f.label),
        evidenceIds,
        generatedAt,
        sourceType: 'simulation',
        provenance: 'SYSTEM_GENERATED',
        dataClass: 'PREDICTED',
      });
    }

    return { risks, evidence };
  }
}
