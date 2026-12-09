import { describe, it, expect } from 'vitest';
import { buildSourceNotes, noteNumber } from '../lib/provenance/sources';
import { MobilityState } from '../lib/mobility/types';

const base = { weather: { provenance: 'OPEN_METEO' }, blackSpotData: null } as unknown as MobilityState;

describe('buildSourceNotes', () => {
  it('numbers notes in order and only lists sources that are loaded', () => {
    const notes = buildSourceNotes(base);
    expect(notes.map(n => [n.n, n.key, n.kind])).toEqual([[1, 'traffic', 'simulated'], [2, 'weather', 'live']]);
    expect(noteNumber(notes, 'blackspots')).toBeUndefined();
  });

  it('cites the black-spot publisher, measure and period when the city has data', () => {
    const withData = { ...base, blackSpotData: { source: { publisher: 'Pune City Police', measure: 'fatal or serious crashes', period: '2022–2024', url: 'https://x' } } } as unknown as MobilityState;
    const notes = buildSourceNotes(withData);
    expect(notes[1]).toMatchObject({ n: 2, key: 'blackspots', kind: 'real', text: 'Pune City Police, fatal or serious crashes, 2022–2024.' });
    expect(noteNumber(notes, 'weather')).toBe(3);
  });

  it('never calls simulated weather live', () => {
    const sim = buildSourceNotes({ ...base, weather: { provenance: 'DEMO_SIMULATION' } } as unknown as MobilityState);
    expect(sim.find(n => n.key === 'weather')).toMatchObject({ kind: 'simulated' });
  });
});
