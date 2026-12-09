import { Provenance } from '../mobility/types';

export interface HistoricalPrior {
  /** 0..1 rank of this location's accident history within the city */
  prior: number;
  /** human-readable reason, shown as evidence */
  detail?: string;
  /** where the record came from (e.g. a police black-spot list) */
  provenance: Provenance;
}

/** Road/segment id (or road name) -> prior from REAL records. */
export type HistoricalPriors = Record<string, HistoricalPrior>;

/**
 * Turns raw accident counts per location into 0..1 percentile ranks.
 * Rank-based so one outlier cannot flatten everyone else, and locations with
 * zero recorded accidents get 0 (no extra risk), not an invented number.
 */
export function priorsFromCounts(counts: Record<string, number>, provenance: Provenance): HistoricalPriors {
  const entries = Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => a[1] - b[1]);
  const priors: HistoricalPriors = {};
  entries.forEach(([id], i) => {
    priors[id] = { prior: entries.length === 1 ? 1 : (i + 1) / entries.length, provenance };
  });
  for (const id of Object.keys(counts)) if (!(id in priors)) priors[id] = { prior: 0, provenance };
  return priors;
}
