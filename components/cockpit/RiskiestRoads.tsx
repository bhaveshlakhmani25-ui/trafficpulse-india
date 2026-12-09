'use client';

import React, { useState } from 'react';
import { MobilityState, RiskLevel } from '../../lib/mobility/types';
import { buildRiskBrief } from '../../lib/copilot/riskBrief';
import { calculateMobilityIndex } from '../../lib/mobility/selectors';
import { buildSourceNotes, noteNumber, SourceNote } from '../../lib/provenance/sources';
import { sheetFor, midpoint, placeNumbers } from '../../lib/map/sheet';
import { getDistanceMeters } from '../../lib/mobility/selectors';
import { BLACK_SPOT_RADIUS_M } from '../../lib/blackspots/blackSpots';

const LEVEL_LABEL: Record<RiskLevel, string> = { HIGH: 'High', ELEVATED: 'Elevated', MODERATE: 'Moderate', LOW: 'Low' };
const HISTORY = 'Historical accident concentration';
export const RISKIEST_ROWS = 4;

/**
 * "Riskiest roads, now" set like an official data table. Every figure carries a
 * footnote mark for each source that went into it; hovering or focusing a mark
 * lights its footnote and every other figure that used the same source.
 */
export default function RiskiestRoads({ mobilityState }: { mobilityState: MobilityState }) {
  const [lit, setLit] = useState<number | null>(null);
  const notes = buildSourceNotes(mobilityState);
  const brief = buildRiskBrief(mobilityState, RISKIEST_ROWS);
  const sheet = sheetFor(mobilityState.segments);
  const segById = new Map(mobilityState.segments.map(s => [s.id, s]));
  const nTraffic = noteNumber(notes, 'traffic')!;
  const nSpots = noteNumber(notes, 'blackspots');
  const nWeather = noteNumber(notes, 'weather')!;
  const bs = mobilityState.blackSpotData;
  const rows = brief.topRisks.filter(r => segById.has(r.segmentId));
  const refs = sheet ? placeNumbers(sheet, rows.map(r => midpoint(segById.get(r.segmentId)!.coordinates))).map(p => p.ref) : [];
  const spotsNear = (segId: string) => {
    const seg = segById.get(segId);
    return (bs?.spots ?? []).filter(b => seg?.coordinates.some(c => getDistanceMeters(c, [b.lon, b.lat]) <= BLACK_SPOT_RADIUS_M)).length;
  };
  const asOf = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' }).format(new Date());

  const mark = (n: number) => (
    <button
      key={n}
      type="button"
      className={`fn-mark ${lit === n ? 'lit' : ''}`}
      aria-label={`Source ${n}: ${notes[n - 1].text}`}
      onMouseEnter={() => setLit(n)} onMouseLeave={() => setLit(null)}
      onFocus={() => setLit(n)} onBlur={() => setLit(null)}
    >{n}</button>
  );
  const isLit = (...ns: (number | undefined)[]) => (lit !== null && ns.includes(lit) ? 'lit' : '');
  const spotCount = bs?.spots.length ?? 0;

  return (
    <section className="rail-section riskiest">
      <div className="fn-caption">
        <h2>Riskiest roads, now <span lang="hi">सबसे जोखिम भरी सड़कें</span></h2>
        <p>{brief.city.charAt(0).toUpperCase() + brief.city.slice(1)} · as of {asOf} IST</p>
      </div>

      <div className="fn-summary">
        <div className={isLit(nTraffic)}><span>Mobility index <span lang="hi">गतिशीलता</span></span><strong>{calculateMobilityIndex(mobilityState)}{mark(nTraffic)}</strong></div>
        <div className={isLit(nSpots)}><span>Black spots <span lang="hi">ब्लैक स्पॉट</span></span><strong>{spotCount === 0 ? 'Nil' : spotCount}{nSpots && mark(nSpots)}</strong></div>
        <div className={isLit(nWeather)}><span>Rain now <span lang="hi">बारिश</span></span><strong>{mobilityState.weather?.rainfall === 'None' ? 'Nil' : (mobilityState.weather?.rainfall ?? '–')}{mark(nWeather)}</strong></div>
      </div>

      {rows.length === 0 ? (
        <p className="fn-empty">No risk scores for {brief.city} yet. They appear once the road network loads.</p>
      ) : (
        <table className="fn-table">
          <thead>
            <tr>
              <th scope="col" className="num">No.</th>
              <th scope="col">Road <span lang="hi">सड़क</span></th>
              <th scope="col">Grid</th>
              <th scope="col" className="num">Score <span lang="hi">अंक</span></th>
              <th scope="col">Level <span lang="hi">स्तर</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const history = r.factors.includes(HISTORY) && nSpots !== undefined;
              const ref = refs[i] ?? '–';
              const near = history ? spotsNear(r.segmentId) : 0;
              const why = r.factors.join(', ').toLowerCase();
              // A score is a composite: it always cites the simulated model, and the police list too when history went in.
              const record = history
                ? `${near} police black spot${near === 1 ? '' : 's'} within 500 m, ${bs!.source.period} · model, simulated`
                : 'Model, simulated traffic';
              return (
                <tr key={r.road} className={isLit(nTraffic, history ? nSpots : undefined)} title={`Why: ${why}`}>
                  <td className="num">{i + 1}</td>
                  <td>{r.road}<span className="fn-record">{record}</span></td>
                  <td className="grid-ref">{ref}</td>
                  <td className="num">{r.score}{mark(nTraffic)}{history && mark(nSpots!)}</td>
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
