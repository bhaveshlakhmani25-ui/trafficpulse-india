import { describe, it, expect } from 'vitest';
import { blackSpotPriors, allBlackSpotDatasets, BlackSpot, BlackSpotDataset } from '../lib/blackspots/blackSpots';
import { CityRegistry } from '../lib/config/CityRegistry';
import { getDistanceMeters } from '../lib/mobility/selectors';
import { TrafficSegment } from '../lib/mobility/types';

const spot = (over: Partial<BlackSpot>): BlackSpot => ({
  id: 's', name: 'Spot', road: 'Road', city: 'x', count: 5, lon: 77.2, lat: 28.6,
  precision: 'exact', geocode: { service: 'test', query: '', matched: '', matchType: '' }, ...over,
});
const dataset = (spots: BlackSpot[], kind: BlackSpotDataset['kind'] = 'blackspot_list'): BlackSpotDataset => ({
  kind, provenance: 'OFFICIAL_BLACKSPOT_LIST', spots,
  source: { publisher: 'p', url: 'https://x', publishedAt: '2026', coverage: '', measure: 'fatal crashes', period: '2025' },
});
const seg = (id: string, coords: [number, number][]) => ({ id, roadName: id, coordinates: coords }) as TrafficSegment;

describe('blackSpotPriors', () => {
  const spots = [
    spot({ id: 'big', name: 'Big Junction', count: 10, lat: 28.6 }),
    spot({ id: 'small', name: 'Small Junction', count: 2, lat: 28.7 }),
    spot({ id: 'approx', count: 50, lat: 28.8, precision: 'approximate' }),
    spot({ id: 'uncounted', count: null, lat: 28.9 }),
  ];

  it('gives segments within 500 m the spot rank within the whole city list, with a readable reason', () => {
    const p = blackSpotPriors([seg('near-big', [[77.2, 28.6025]]), seg('near-small', [[77.2, 28.7]])], dataset(spots));
    // 'approx' (50) outranks 'big' (10) even though only 'big' can be placed on a road
    expect(p['near-big']).toMatchObject({ prior: 2 / 3, provenance: 'OFFICIAL_BLACKSPOT_LIST' });
    expect(p['near-big'].detail).toMatch(/Big Junction \(10 fatal crashes, 2025\)/);
    expect(p['near-small'].prior).toBeLessThan(1);
  });

  it('ignores far segments, approximate points and spots without a published count', () => {
    const segs = [seg('far', [[77.2, 28.65]]), seg('at-approx', [[77.2, 28.8]]), seg('at-uncounted', [[77.2, 28.9]])];
    expect(blackSpotPriors(segs, dataset(spots))).toEqual({});
  });

  it('never scores roads from a crash log', () => {
    expect(blackSpotPriors([seg('near-big', [[77.2, 28.6]])], dataset(spots, 'crash_log'))).toEqual({});
  });
});

describe('published datasets', () => {
  for (const [cityId, ds] of allBlackSpotDatasets()) {
    it(`${cityId}: cites its source, stays near the city, and holds no personal data`, () => {
      expect(ds.source.url).toMatch(/^https:\/\//);
      expect(ds.source.period).toBeTruthy();
      expect(ds.spots.length).toBeGreaterThan(0);
      const center = CityRegistry.getCityConfig(cityId).centerCoordinates;
      for (const s of ds.spots) {
        expect(s.city).toBe(cityId);
        // a bad geocode (e.g. a same-named place in another state) cannot slip through
        expect(getDistanceMeters(center, [s.lon, s.lat])).toBeLessThan(40_000);
        if (s.count !== null) expect(ds.source.measure).toBeTruthy();
        expect(Object.keys(s).sort()).toEqual(['city', 'count', 'geocode', 'id', 'lat', 'lon', 'name', 'precision', 'road']);
      }
    });
  }
});
