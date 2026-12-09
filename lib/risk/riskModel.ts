import { RiskLevel } from '../mobility/types';

/**
 * Transparent, additive accident-risk score for one road segment.
 * Every point comes from a named factor, so the UI can say exactly why.
 * Point values are ASSUMPTIONS until calibrated against real accident records
 * (see docs/FUTURE_SCOPE.md, "Calibrate the risk model").
 */
export interface RiskInputs {
  roadClass?: string;
  speedRatio: number; // current speed / free-flow speed
  trend: 'improving' | 'stable' | 'worsening';
  hourOfDay: number; // 0-23 local time
  rainfall: 'None' | 'Light' | 'Heavy';
  visibility: 'Clear' | 'Reduced' | 'Poor';
  poorRoadCondition: boolean;
  activeIncident: boolean;
  /** 0-1 share of accidents on this road vs. the city, from REAL data. Omit when unknown. */
  historicalPrior?: number;
  /** why the prior applies, e.g. the black spot name and its crash count */
  historicalDetail?: string;
}

export interface RiskFactor {
  key: string;
  label: string;
  points: number;
  detail: string;
  /** true if backed by a measurement/record, false if it is a model assumption */
  dataBacked: boolean;
}

export interface RiskResult {
  score: number;
  level: RiskLevel;
  confidence: number;
  factors: RiskFactor[];
}

const BASE_SCORE = 10;
const ROAD_CLASS_POINTS: Record<string, number> = {
  motorway: 8, trunk: 8, primary: 6, secondary: 4, tertiary: 2,
};

export function levelFromScore(score: number): RiskLevel {
  if (score >= 70) return 'HIGH';
  if (score >= 50) return 'ELEVATED';
  if (score >= 30) return 'MODERATE';
  return 'LOW';
}

export function scoreRisk(input: RiskInputs): RiskResult {
  const factors: RiskFactor[] = [];
  const add = (f: RiskFactor) => { if (f.points > 0) factors.push(f); };

  const classPts = ROAD_CLASS_POINTS[input.roadClass ?? ''] ?? 0;
  add({ key: 'road_class', label: 'Higher-speed road class', points: classPts, detail: `${input.roadClass} road`, dataBacked: false });

  if (input.speedRatio < 0.4 && input.trend === 'worsening') {
    add({ key: 'speed_collapse', label: 'Speed collapsing (hard-braking proxy)', points: 25, detail: `${Math.round(input.speedRatio * 100)}% of free flow and falling`, dataBacked: true });
  } else if (input.speedRatio < 0.7) {
    add({ key: 'stop_go', label: 'Stop-and-go traffic', points: 8, detail: `${Math.round(input.speedRatio * 100)}% of free flow`, dataBacked: true });
  }

  if (input.hourOfDay >= 22 || input.hourOfDay < 5) {
    add({ key: 'night', label: 'Night-time driving', points: 8, detail: `Hour ${input.hourOfDay}:00`, dataBacked: false });
  }

  add({ key: 'rain', label: 'Rainfall', points: input.rainfall === 'Heavy' ? 15 : input.rainfall === 'Light' ? 6 : 0, detail: `${input.rainfall} rain`, dataBacked: true });
  add({ key: 'visibility', label: 'Reduced visibility', points: input.visibility === 'Poor' ? 12 : input.visibility === 'Reduced' ? 5 : 0, detail: `${input.visibility} visibility`, dataBacked: true });
  add({ key: 'road_condition', label: 'Poor road surface', points: input.poorRoadCondition ? 15 : 0, detail: 'Poor surface, potholes or safety risk', dataBacked: true });
  add({ key: 'active_incident', label: 'Active incident nearby (secondary-crash risk)', points: input.activeIncident ? 20 : 0, detail: 'Active incident on this road', dataBacked: true });

  if (input.historicalPrior !== undefined) {
    const prior = Math.min(1, Math.max(0, input.historicalPrior));
    add({ key: 'historical', label: 'Historical accident concentration', points: Math.round(prior * 30), detail: input.historicalDetail ?? `Top ${Math.round((1 - prior) * 100)}% of locations by recorded accidents`, dataBacked: true });
  }

  const score = Math.min(100, BASE_SCORE + factors.reduce((a, f) => a + f.points, 0));
  // Confidence rises with data-backed evidence and, most of all, with real history.
  let confidence = 0.3 + 0.08 * factors.filter(f => f.dataBacked).length;
  if (input.historicalPrior !== undefined) confidence += 0.15;
  return { score, level: levelFromScore(score), confidence: Math.min(0.9, Number(confidence.toFixed(2))), factors };
}
