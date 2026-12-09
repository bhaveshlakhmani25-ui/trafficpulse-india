import { describe, it, expect } from 'vitest';
import { blackSpotPriors, getBlackSpotDataset, BlackSpot } from '../lib/blackspots/blackSpots';
import { TrafficSegment } from '../lib/mobility/types';

const spot = (over: Partial<BlackSpot>): BlackSpot => ({
  id: 's', name: 'Spot', road: 'Road', city: 'delhi', fatalCrashes: 5, year: 2025, lon: 77.2, lat: 28.6,
  precision: 'exact', geocode: { service: 'test', query: '', matched: '', matchType: '' }, ...over,
});
const seg = (id: string, coords: [number, number][]) => ({ id, roadName: id, coordinates: coords }) as TrafficSegment;

describe('blackSpotPriors', () => {
  const spots = [
    spot({ id: 'big', name: 'Big Junction', fatalCrashes: 10, lat: 28.6 }),
    spot({ id: 'small', name: 'Small Junction', fatalCrashes: 2, lat: 28.7 }),
    spot({ id: 'approx', name: 'Somewhere', fatalCrashes: 50, lat: 28.8, precision: 'approximate' }),
  ];

  it('gives segments within 500 m the spot rank, with a readable reason', () => {
    const p = blackSpotPriors([seg('near-big', [[77.2, 28.6025]]), seg('near-small', [[77.2, 28.7]])], spots);
    expect(p['near-big']).toMatchObject({ prior: 1, provenance: 'DTP_BLACKSPOT_LIST' });
    expect(p['near-big'].detail).toMatch(/Big Junction \(10 fatal crashes, 2025\)/);
    expect(p['near-small'].prior).toBeLessThan(1);
  });

  it('ignores segments beyond the radius and approximate locations', () => {
    const p = blackSpotPriors([seg('far', [[77.2, 28.65]]), seg('at-approx', [[77.2, 28.8]])], spots);
    expect(p).toEqual({});
  });
});

describe('Delhi dataset', () => {
  const ds = getBlackSpotDataset('delhi')!;

  it('cites its source and only holds geocoded, counted spots', () => {
    expect(ds.source.url).toMatch(/^https:\/\//);
    expect(ds.spots.length).toBe(10);
    for (const s of ds.spots) {
      expect(s.fatalCrashes).toBeGreaterThan(0);
      // inside greater Delhi, so a bad geocode cannot slip through
      expect(s.lat).toBeGreaterThan(28.4); expect(s.lat).toBeLessThan(28.9);
      expect(s.lon).toBeGreaterThan(76.8); expect(s.lon).toBeLessThan(77.4);
    }
  });
});
