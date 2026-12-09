import { MobilityState, RiskLevel } from '../mobility/types';

/** The only facts the Co-Pilot may talk about. Small, so it is cheap to send to an LLM. */
export interface RiskBrief {
  city: string;
  dataNote: string;
  weather: { rainfall: string; visibility: string } | null;
  activeIncidents: { road: string; type: string; severity: string }[];
  topRisks: { road: string; score: number; level: RiskLevel; confidence: number; factors: string[] }[];
}

const LEVEL_ORDER: RiskLevel[] = ['HIGH', 'ELEVATED', 'MODERATE', 'LOW'];

export function buildRiskBrief(state: MobilityState, maxRoads = 5): RiskBrief {
  const roadName = new Map(state.segments.map(s => [s.id, s.roadName]));
  // Many segments share one road name; keep each road's riskiest segment.
  const byRoad = new Map<string, RiskBrief['topRisks'][number]>();
  for (const r of state.incidentRisks) {
    const road = roadName.get(r.roadId);
    if (!road) continue;
    const prev = byRoad.get(road);
    if (!prev || r.score > prev.score) {
      byRoad.set(road, { road, score: r.score, level: r.riskLevel, confidence: r.confidence, factors: r.contributingFactors });
    }
  }
  const topRisks = [...byRoad.values()]
    .sort((a, b) => b.score - a.score || LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level))
    .slice(0, maxRoads);

  return {
    city: state.cityId,
    dataNote: 'Traffic, weather and incidents are SIMULATED for this demo; risk weights are uncalibrated assumptions.',
    weather: state.weather ? { rainfall: state.weather.rainfall, visibility: state.weather.visibility } : null,
    activeIncidents: state.incidents.filter(i => i.status === 'active').map(i => ({ road: i.roadName, type: i.type, severity: i.severity })),
    topRisks,
  };
}

const describe = (r: RiskBrief['topRisks'][number]) =>
  `${r.road}: ${r.level} risk (${r.score}/100, confidence ${Math.round(r.confidence * 100)}%)` +
  (r.factors.length ? ` because of ${r.factors.join(', ').toLowerCase()}` : '');

/** Deterministic answer built only from the brief. Used when no LLM key is set or the call fails. */
export function answerOffline(question: string, brief: RiskBrief): string {
  const q = question.toLowerCase();
  const note = ` (${brief.dataNote})`;
  const named = brief.topRisks.find(r => q.includes(r.road.toLowerCase()));

  if (named) return `${describe(named)}.${note}`;
  if (/rain|weather|wet|fog|visib|mausam|baarish/.test(q)) {
    return brief.weather
      ? `Right now: ${brief.weather.rainfall.toLowerCase()} rain, ${brief.weather.visibility.toLowerCase()} visibility in ${brief.city}. Rain and poor visibility raise the risk score on every road.${note}`
      : `No weather data is loaded for ${brief.city}.${note}`;
  }
  if (/incident|accident|crash|durghatna/.test(q)) {
    return brief.activeIncidents.length
      ? `Active incidents: ${brief.activeIncidents.map(i => `${i.type} (${i.severity}) on ${i.road}`).join('; ')}.${note}`
      : `No active incidents in ${brief.city} right now.${note}`;
  }
  if (!brief.topRisks.length) return `No risk scores are available for ${brief.city} yet.${note}`;
  if (/safe|avoid|worst|danger|risk|khatar|surakshit|highest/.test(q)) {
    return `Highest-risk roads in ${brief.city}: ${brief.topRisks.slice(0, 3).map(describe).join('; ')}.${note}`;
  }
  return `Top risk in ${brief.city}: ${describe(brief.topRisks[0])}. Ask about a specific road, the weather, or incidents.${note}`;
}
