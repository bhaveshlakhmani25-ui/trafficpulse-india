import { Provenance, TrafficSegment } from '../mobility/types';
import { getDistanceMeters } from '../mobility/selectors';
import { HistoricalPriors, priorsFromCounts } from '../risk/historicalPriors';
import delhi from './data/delhi-2025.json';
import mumbai from './data/mumbai-2019-2021.json';
import pune from './data/pune-2022-2024.json';
import kolkata from './data/kolkata-2026-crash-log.json';

export interface BlackSpot {
  id: string;
  name: string;
  road: string | null;
  city: string;
  /** per-location count in the dataset's `measure`; null when the source published names only */
  count: number | null;
  lon: number;
  lat: number;
  /** exact = geocoded to a junction/stop/flyover; approximate = locality centroid (map only, never scores roads) */
  precision: 'exact' | 'approximate';
  geocode: { service: string; query: string; matched: string; matchType: string };
}

export interface BlackSpotDataset {
  /** blackspot_list = official list of dangerous locations; crash_log = recent individual crashes (never scores roads) */
  kind: 'blackspot_list' | 'crash_log';
  provenance: Provenance;
  source: { publisher: string; url: string; publishedAt: string; coverage: string; measure: string | null; period: string };
  spots: BlackSpot[];
}

// Cities with no dataset (Bengaluru, Hyderabad, Chennai, Ahmedabad): no current, readable,
// location-level public list was found. See docs/FUTURE_SCOPE.md.
const DATASETS: Record<string, BlackSpotDataset> = {
  delhi: delhi as BlackSpotDataset,
  mumbai: mumbai as BlackSpotDataset,
  pune: pune as BlackSpotDataset,
  kolkata: kolkata as BlackSpotDataset,
};

export const getBlackSpotDataset = (cityId: string): BlackSpotDataset | undefined => DATASETS[cityId];
export const allBlackSpotDatasets = () => Object.entries(DATASETS);

/** Police definition used across Indian cities: a black spot covers about 500 m. */
export const BLACK_SPOT_RADIUS_M = 500;

/**
 * Per-segment historical priors: a segment within the radius of an exact, counted
 * black spot gets that spot's rank (0..1) within its own city's list.
 * Crash logs, uncounted names and approximate points never score roads.
 */
export function blackSpotPriors(segments: TrafficSegment[], dataset: BlackSpotDataset | undefined, radiusM = BLACK_SPOT_RADIUS_M): HistoricalPriors {
  if (!dataset || dataset.kind !== 'blackspot_list') return {};
  const counted = dataset.spots.filter(s => s.count !== null && s.count > 0);
  // Rank within the city's whole list; geocode precision decides only whether a spot can be placed on a road.
  const rank = priorsFromCounts(Object.fromEntries(counted.map(s => [s.id, s.count as number])), dataset.provenance);
  const usable = counted.filter(s => s.precision === 'exact');
  if (!usable.length) return {};
  const { measure, period } = dataset.source;
  const priors: HistoricalPriors = {};
  for (const seg of segments) {
    let best: BlackSpot | undefined;
    for (const spot of usable) {
      const near = seg.coordinates.some(c => getDistanceMeters(c, [spot.lon, spot.lat]) <= radiusM);
      if (near && (!best || (spot.count as number) > (best.count as number))) best = spot;
    }
    if (best) {
      priors[seg.id] = {
        ...rank[best.id],
        detail: `Within ${radiusM} m of official black spot ${best.name} (${best.count} ${measure}, ${period})`,
      };
    }
  }
  return priors;
}
