import { describe, it, expect } from 'vitest';
import { getDataSources } from '../lib/config/dataSourceStatus';

describe('getDataSources', () => {
  it('marks Mapbox unavailable without a token', () => {
    const mapbox = getDataSources().find(s => s.name === 'MAPBOX')!;
    expect(mapbox.status).toBe('UNAVAILABLE');
  });

  it('marks Mapbox active with a token', () => {
    const mapbox = getDataSources({ mapboxToken: 'pk.test' }).find(s => s.name === 'MAPBOX')!;
    expect(mapbox.status).toBe('ACTIVE');
  });

  it('never labels simulated feeds as observed', () => {
    for (const s of getDataSources()) {
      if (['SIMULATION ENGINE', 'INTELLIGENCE NODES', 'WEATHER'].includes(s.name)) {
        expect(s.dataClass).toBe('SIMULATED');
      }
    }
  });
});
