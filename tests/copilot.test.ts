import { describe, it, expect } from 'vitest';
import { buildRiskBrief, answerOffline, RiskBrief } from '../lib/copilot/riskBrief';
import { MobilityState } from '../lib/mobility/types';

const base = { sourceType: 'simulation', provenance: 'SYSTEM_GENERATED', dataClass: 'PREDICTED' } as const;

const state = {
  cityId: 'delhi',
  segments: [
    { id: 's1', roadName: 'Ring Road' }, { id: 's2', roadName: 'Ring Road' }, { id: 's3', roadName: 'Quiet Lane' },
  ],
  incidentRisks: [
    { ...base, id: 'r1', roadId: 's1', riskLevel: 'ELEVATED', score: 55, confidence: 0.6, contributingFactors: ['Rainfall'] },
    { ...base, id: 'r2', roadId: 's2', riskLevel: 'HIGH', score: 80, confidence: 0.7, contributingFactors: ['Rainfall', 'Night-time driving'] },
    { ...base, id: 'r3', roadId: 's3', riskLevel: 'LOW', score: 12, confidence: 0.4, contributingFactors: [] },
  ],
  incidents: [{ roadName: 'Ring Road', type: 'accident', severity: 'high', status: 'active' }],
  blackSpots: [
    { name: 'Swaroop Nagar', road: 'Grand Trunk Road', fatalCrashes: 13, year: 2025, precision: 'approximate' },
    { name: 'ISBT Kashmere Gate', road: 'Ring Road', fatalCrashes: 8, year: 2025, precision: 'exact' },
  ],
  weather: { rainfall: 'Heavy', visibility: 'Reduced' },
} as unknown as MobilityState;

describe('buildRiskBrief', () => {
  const brief = buildRiskBrief(state);

  it('keeps one entry per road, using its riskiest segment, sorted by score', () => {
    expect(brief.topRisks.map(r => r.road)).toEqual(['Ring Road', 'Quiet Lane']);
    expect(brief.topRisks[0].score).toBe(80);
  });

  it('always says the data is simulated', () => {
    expect(brief.dataNote).toMatch(/SIMULATED/);
  });

  it('reports live weather only when the weather really is observed', () => {
    expect(brief.dataNote).toMatch(/weather is SIMULATED/);
    const live = buildRiskBrief({ ...state, weather: { ...state.weather!, dataClass: 'OBSERVED' } });
    expect(live.dataNote).toMatch(/weather is LIVE \(Open-Meteo\)/);
  });
});

describe('answerOffline', () => {
  const brief = buildRiskBrief(state);

  it('answers about a named road with its factors', () => {
    const a = answerOffline('Is Ring Road safe at night?', brief);
    expect(a).toMatch(/Ring Road: HIGH risk \(80\/100/);
    expect(a).toMatch(/night-time driving/);
  });

  it('answers weather and incident questions from the brief', () => {
    expect(answerOffline('what about the rain', brief)).toMatch(/heavy rain/);
    expect(answerOffline('any accidents?', brief)).toMatch(/accident \(high\) on Ring Road/);
  });

  it('never invents numbers when there is no data', () => {
    const empty: RiskBrief = { ...brief, topRisks: [], activeIncidents: [], weather: null };
    expect(answerOffline('which road is worst', empty)).toMatch(/No risk scores/);
  });

  it('answers Devanagari questions in Hindi, including the suggestion chip', () => {
    const a = answerOffline('क्या सबसे खतरनाक सड़क कौन सी है?', brief);
    expect(a).toMatch(/सबसे जोखिम भरी सड़कें/);
    expect(a).toMatch(/Ring Road: उच्च जोखिम \(80\/100/);
    expect(answerOffline('बारिश में क्या हाल है?', brief)).toMatch(/बारिश: Heavy/);
  });

  it('lists real police black spots, worst first, in English and Hindi', () => {
    const a = answerOffline('Where are the accident black spots?', brief);
    expect(a).toMatch(/Swaroop Nagar \(Grand Trunk Road\): 13 fatal crashes, 2025; ISBT Kashmere Gate/);
    expect(answerOffline('ब्लैक स्पॉट कहाँ हैं?', brief)).toMatch(/13 घातक दुर्घटनाएँ/);
  });
});
