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
  blackSpotData: {
    kind: 'blackspot_list',
    source: { publisher: 'Delhi Traffic Police list', measure: 'fatal crashes', period: '2025' },
    spots: [
      { name: 'ISBT Kashmere Gate', road: 'Ring Road', count: 8, precision: 'exact' },
      { name: 'Swaroop Nagar', road: 'Grand Trunk Road', count: 13, precision: 'approximate' },
    ],
  },
  weather: { rainfall: 'Heavy', visibility: 'Reduced' },
} as unknown as MobilityState;

describe('buildRiskBrief', () => {
  const brief = buildRiskBrief(state);

  it('keeps one entry per road, using its riskiest segment, sorted by score', () => {
    expect(brief.topRisks.map(r => r.road)).toEqual(['Ring Road', 'Quiet Lane']);
    expect(brief.topRisks[0].score).toBe(80);
  });

  it('leaves unnamed roads out of the answer', () => {
    const withUnnamed = buildRiskBrief({
      ...state,
      segments: [...state.segments, { id: 'u1', roadName: 'Unnamed road' }],
      incidentRisks: [...state.incidentRisks, { ...base, id: 'ru', roadId: 'u1', riskLevel: 'HIGH', score: 99, confidence: 0.5, contributingFactors: [] }],
    } as unknown as MobilityState);
    expect(withUnnamed.topRisks.map(r => r.road)).not.toContain('Unnamed road');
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
    expect(a).toMatch(/\(2025\): Swaroop Nagar \(Grand Trunk Road\): 13 fatal crashes; ISBT Kashmere Gate/);
    expect(a).toMatch(/Real data: Delhi Traffic Police list/);
    expect(answerOffline('ब्लैक स्पॉट कहाँ हैं?', brief)).toMatch(/वास्तविक डेटा: Delhi Traffic Police list/);
  });

  it('says "count not published" for name-only lists and labels crash logs as recent crashes', () => {
    const names = buildRiskBrief({ ...state, blackSpotData: { kind: 'blackspot_list', source: { publisher: 'BMC', measure: null, period: '2019–2021' }, spots: [{ name: 'Sion Circle', road: null, count: null, precision: 'exact' }] } } as unknown as MobilityState);
    expect(answerOffline('black spots?', names)).toMatch(/Sion Circle: listed \(count not published\)/);
    const log = buildRiskBrief({ ...state, blackSpotData: { kind: 'crash_log', source: { publisher: 'Kolkata Police', measure: 'killed in fatal crashes', period: 'Nov 2026' }, spots: [{ name: 'A.J.C. Bose Road at Minto Park', road: 'A.J.C. Bose Road', count: 1, precision: 'approximate' }] } } as unknown as MobilityState);
    expect(answerOffline('accident prone places?', log)).toMatch(/^Recent fatal crashes in delhi \(Nov 2026\): A\.J\.C\. Bose Road at Minto Park: 1 killed in fatal crashes/);
  });

  it('says plainly when a city has no published data', () => {
    const none = buildRiskBrief({ ...state, blackSpotData: null } as unknown as MobilityState);
    expect(answerOffline('black spots?', none)).toMatch(/No public, location-level accident list/);
  });
});
