/** Road id (or road name) -> 0..1 share of accident history, from real records. */
export type HistoricalPriors = Record<string, number>;

/**
 * Turns raw accident counts per road into 0..1 percentile ranks.
 * Rank-based so one outlier road cannot flatten everyone else, and roads with
 * zero recorded accidents get 0 (no extra risk), not an invented number.
 */
export function priorsFromCounts(counts: Record<string, number>): HistoricalPriors {
  const entries = Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => a[1] - b[1]);
  const priors: HistoricalPriors = {};
  entries.forEach(([id], i) => {
    priors[id] = entries.length === 1 ? 1 : (i + 1) / entries.length;
  });
  for (const id of Object.keys(counts)) if (!(id in priors)) priors[id] = 0;
  return priors;
}
