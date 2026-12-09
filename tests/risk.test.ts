import { describe, it, expect } from 'vitest';
import { scoreRisk, levelFromScore, RiskInputs } from '../lib/risk/riskModel';
import { priorsFromCounts } from '../lib/risk/historicalPriors';

const calm: RiskInputs = {
  roadClass: 'residential', speedRatio: 1, trend: 'stable', hourOfDay: 12,
  rainfall: 'None', visibility: 'Clear', poorRoadCondition: false, activeIncident: false,
};

describe('scoreRisk', () => {
  it('a calm daytime road is LOW and has no blanket historical bonus', () => {
    const r = scoreRisk(calm);
    expect(r.level).toBe('LOW');
    expect(r.factors.find(f => f.key === 'historical')).toBeUndefined();
  });

  it('stacks real hazards into a higher level', () => {
    const r = scoreRisk({ ...calm, roadClass: 'primary', speedRatio: 0.3, trend: 'worsening', rainfall: 'Heavy', hourOfDay: 23, activeIncident: true });
    expect(r.level).toBe('HIGH');
    expect(r.factors.map(f => f.key)).toContain('speed_collapse');
  });

  it('real history raises both score and confidence; missing history does not', () => {
    const without = scoreRisk(calm);
    const withHist = scoreRisk({ ...calm, historicalPrior: 1 });
    expect(withHist.score).toBeGreaterThan(without.score);
    expect(withHist.confidence).toBeGreaterThan(without.confidence);
  });

  it('is deterministic and capped at 100', () => {
    const wild: RiskInputs = { ...calm, roadClass: 'motorway', speedRatio: 0.1, trend: 'worsening', rainfall: 'Heavy', visibility: 'Poor', hourOfDay: 2, poorRoadCondition: true, activeIncident: true, historicalPrior: 1 };
    expect(scoreRisk(wild)).toEqual(scoreRisk(wild));
    expect(scoreRisk(wild).score).toBe(100);
  });

  it('maps score bands to levels', () => {
    expect([29, 30, 50, 70].map(levelFromScore)).toEqual(['LOW', 'MODERATE', 'ELEVATED', 'HIGH']);
  });
});

describe('priorsFromCounts', () => {
  it('ranks roads by accident count and gives zero-accident roads no prior', () => {
    const p = priorsFromCounts({ a: 1, b: 5, c: 20, d: 0 }, 'OFFICIAL_BLACKSPOT_LIST');
    expect(p.c.prior).toBe(1);
    expect(p.a.prior).toBeLessThan(p.b.prior);
    expect(p.d.prior).toBe(0);
    expect(p.c.provenance).toBe('OFFICIAL_BLACKSPOT_LIST');
  });
});
