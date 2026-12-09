import { MobilityState } from '../mobility/types';

export type SourceKind = 'real' | 'live' | 'simulated';
export interface SourceNote { n: number; key: 'traffic' | 'blackspots' | 'weather'; kind: SourceKind; text: string; url?: string }

/**
 * The footnotes for the current view, numbered in reading order. Built from the
 * loaded state, so a note can never claim a source the data did not come from.
 */
export function buildSourceNotes(state: MobilityState): SourceNote[] {
  const notes: Omit<SourceNote, 'n'>[] = [
    { key: 'traffic', kind: 'simulated', text: 'Simulated traffic from the TrafficPulse model on OpenStreetMap roads. Not observed.' },
  ];
  const bs = state.blackSpotData;
  if (bs) {
    notes.push({
      key: 'blackspots', kind: 'real', url: bs.source.url,
      text: `${bs.source.publisher}${bs.source.measure ? `, ${bs.source.measure}` : ''}, ${bs.source.period}.`,
    });
  }
  const live = state.weather?.provenance === 'OPEN_METEO';
  notes.push({
    key: 'weather', kind: live ? 'live' : 'simulated',
    text: live ? 'Open-Meteo, live 15-minute reading for the city centre.' : 'Simulated weather; the live feed was unavailable.',
    url: live ? 'https://open-meteo.com/' : undefined,
  });
  return notes.map((note, i) => ({ ...note, n: i + 1 }));
}

export const noteNumber = (notes: SourceNote[], key: SourceNote['key']) => notes.find(n => n.key === key)?.n;
