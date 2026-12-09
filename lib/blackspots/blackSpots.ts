import { TrafficSegment } from '../mobility/types';
import { getDistanceMeters } from '../mobility/selectors';
import { HistoricalPriors, priorsFromCounts } from '../risk/historicalPriors';
import delhi2025 from './data/delhi-2025.json';

export interface BlackSpot {
  id: string;
  name: string;
  road: string | null;
  city: string;
  fatalCrashes: number;
  year: number;
  lon: number;
  lat: number;
  /** exact = geocoded to a station/stop/flyover; approximate = locality centroid (map only, never scores roads) */
  precision: 'exact' | 'approximate';
  geocode: { service: string; query: string; matched: string; matchType: string };
}

export interface BlackSpotDataset {
  source: { publisher: string; url: string; publishedAt: string; coverage: string };
  spots: BlackSpot[];
}

const DATASETS: Record<string, BlackSpotDataset> = {
  delhi: delhi2025 as BlackSpotDataset,
};

export const getBlackSpotDataset = (cityId: string): BlackSpotDataset | undefined => DATASETS[cityId];

/** Police definition used in Delhi and Bengaluru: a black spot covers about 500 m. */
export const BLACK_SPOT_RADIUS_M = 500;

/**
 * Per-segment historical priors from black spots: a segment within the radius
 * of an exact black spot gets that spot's rank (0..1) among the city's spots.
 * Approximate points are ignored so a locality centroid never marks the wrong road.
 */
export function blackSpotPriors(segments: TrafficSegment[], spots: BlackSpot[], radiusM = BLACK_SPOT_RADIUS_M): HistoricalPriors {
  const exact = spots.filter(s => s.precision === 'exact');
  if (!exact.length) return {};
  const rank = priorsFromCounts(Object.fromEntries(exact.map(s => [s.id, s.fatalCrashes])), 'DTP_BLACKSPOT_LIST');
  const priors: HistoricalPriors = {};
  for (const seg of segments) {
    let best: BlackSpot | undefined;
    for (const spot of exact) {
      const near = seg.coordinates.some(c => getDistanceMeters(c, [spot.lon, spot.lat]) <= radiusM);
      if (near && (!best || spot.fatalCrashes > best.fatalCrashes)) best = spot;
    }
    if (best) {
      priors[seg.id] = {
        ...rank[best.id],
        detail: `Within ${radiusM} m of police black spot ${best.name} (${best.fatalCrashes} fatal crashes, ${best.year})`,
      };
    }
  }
  return priors;
}
