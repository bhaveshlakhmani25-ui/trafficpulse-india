'use client';

import React, { useState } from 'react';
import { MobilityState, RiskLevel } from '../../lib/mobility/types';
import { buildRiskBrief } from '../../lib/copilot/riskBrief';
import { calculateMobilityIndex } from '../../lib/mobility/selectors';
import { buildSourceNotes, noteNumber, SourceNote } from '../../lib/provenance/sources';

const LEVEL_LABEL: Record<RiskLevel, string> = { HIGH: 'High', ELEVATED: 'Elevated', MODERATE: 'Moderate', LOW: 'Low' };
const HISTORY = 'Historical accident concentration';

/**
 * "Riskiest roads, now" set like an official data table. Every figure carries a
 * footnote mark; hovering or focusing a mark lights its footnote and every other
 * figure that came from the same source.
 */
export default function RiskiestRoads({ mobilityState }: { mobilityState: MobilityState }) {
  const [lit, setLit] = useState<number | null>(null);
  const notes = buildSourceNotes(mobilityState);
  const brief = buildRiskBrief(mobilityState, 6);
  const nTraffic = noteNumber(notes, 'traffic')!;
  const nSpots = noteNumber(notes, 'blackspots');
  const nWeather = noteNumber(notes, 'weather')!;

  const mark = (n: number) => (
    <button
      type="button"
      className={`fn-mark ${lit === n ? 'lit' : ''}`}
      aria-label={`Source ${n}: ${notes[n - 1].text}`}
      onMouseEnter={() => setLit(n)} onMouseLeave={() => setLit(null)}
      onFocus={() => setLit(n)} onBlur={() => setLit(null)}
    >{n}</button>
  );
  const cell = (n: number | undefined) => (n !== undefined && lit === n ? 'lit' : '');

  return (
    <section className="rail-section riskiest">
      <div className="section-heading"><span>Riskiest roads, now <span lang="hi">सबसे जोखिम भरी सड़कें</span></span></div>

      <div className="fn-summary">
        <div className={cell(nTraffic)}><span>Mobility index</span><strong>{calculateMobilityIndex(mobilityState)}{mark(nTraffic)}</strong></div>
        <div className={cell(nSpots)}><span>Black spots</span><strong>{mobilityState.blackSpotData?.spots.length ?? 0}{nSpots && mark(nSpots)}</strong></div>
        <div className={cell(nWeather)}><span>Rain now</span><strong>{mobilityState.weather?.rainfall ?? '–'}{mark(nWeather)}</strong></div>
      </div>

      {brief.topRisks.length === 0 ? (
        <p className="fn-empty">No risk scores for {brief.city} yet. They appear once the road network loads.</p>
      ) : (
        <table className="fn-table">
          <thead>
            <tr>
              <th scope="col">Road <span lang="hi">सड़क</span></th>
              <th scope="col" className="num">Score <span lang="hi">अंक</span></th>
              <th scope="col">Level <span lang="hi">स्तर</span></th>
            </tr>
          </thead>
          <tbody>
            {brief.topRisks.map(r => {
              const n = r.factors.includes(HISTORY) && nSpots ? nSpots : nTraffic;
              const why = r.factors.filter(f => f !== HISTORY).slice(0, 2).join(', ').toLowerCase();
              return (
                <tr key={r.road} className={cell(n)}>
                  <td>{r.road}<span className="fn-record">{r.factors.includes(HISTORY) ? 'Near a police black spot' : 'Model'}{why ? ` · ${why}` : ''}</span></td>
                  <td className="num">{r.score}{mark(n)}</td>
                  <td><span className={`lv lv-${r.level.toLowerCase()}`}>{LEVEL_LABEL[r.level]}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <ol className="fn-notes" aria-label="Sources">
        {notes.map((note: SourceNote) => (
          <li key={note.n} className={lit === note.n ? 'lit' : ''}>
            <b>{note.n}</b>
            <span className={`src-dot src-${note.kind}`} aria-hidden="true" />
            <span>
              {note.text}
              {note.url && <> <a href={note.url} target="_blank" rel="noreferrer">Source</a></>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
