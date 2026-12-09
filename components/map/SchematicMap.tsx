'use client';

import React, { useMemo } from 'react';
import { MobilityState, RiskLevel } from '../../lib/mobility/types';
import { sheetFor, midpoint, placeNumbers, SHEET_W as W, SHEET_H as H, SHEET_COLS, SHEET_ROWS } from '../../lib/map/sheet';
import { buildRiskBrief } from '../../lib/copilot/riskBrief';
import { RISKIEST_ROWS } from '../cockpit/RiskiestRoads';

/**
 * The map without Mapbox: the real OSM road network drawn as a ruled sheet with a
 * lettered reference grid, the active route, risky roads, black spots, and the
 * table's riskiest roads numbered in place. One <path> per class keeps it fast.
 */
export default function SchematicMap({ mobilityState }: { mobilityState: MobilityState }) {
  const drawing = useMemo(() => {
    const sheet = sheetFor(mobilityState.segments);
    if (!sheet) return null;
    const { project, bounds } = sheet;
    const p = (lon: number, lat: number) => project(lon, lat).map(v => v.toFixed(1)).join(' ');
    const line = (c: [number, number][]) => 'M' + c.map(([x, y]) => p(x, y)).join('L');

    const levelOf = new Map<string, RiskLevel>(mobilityState.incidentRisks.map(r => [r.roadId, r.riskLevel]));
    const base: string[] = [], major: string[] = [], elevated: string[] = [], high: string[] = [];
    for (const s of mobilityState.segments) {
      const lvl = levelOf.get(s.id);
      const d = line(s.coordinates);
      if (lvl === 'HIGH') high.push(d);
      else if (lvl === 'ELEVATED') elevated.push(d);
      else if (['motorway', 'trunk', 'primary'].includes(s.roadClass ?? '')) major.push(d);
      else base.push(d);
    }
    const inBounds = (lon: number, lat: number) => lon >= bounds.minX && lon <= bounds.maxX && lat >= bounds.minY && lat <= bounds.maxY;
    const spots = (mobilityState.blackSpotData?.spots ?? [])
      .filter(b => inBounds(b.lon, b.lat))
      .map(b => { const [x, y] = project(b.lon, b.lat); return { id: b.id, name: b.name, x, y, exact: b.precision === 'exact' }; });
    const route = mobilityState.routes.find(r => r.id === mobilityState.recommendedRouteId)?.geometry;
    const segById = new Map(mobilityState.segments.map(s => [s.id, s]));
    const top = buildRiskBrief(mobilityState, RISKIEST_ROWS).topRisks.filter(r => segById.has(r.segmentId));
    const numbered = placeNumbers(sheet, top.map(r => midpoint(segById.get(r.segmentId)!.coordinates)))
      .map((pos, i) => ({ n: i + 1, road: top[i].road, x: pos.x, y: pos.y }));
    const routeStart = route && route.length > 1 ? project(...route[0]) : null;
    const synthetic = mobilityState.routes.find(r => r.id === mobilityState.recommendedRouteId)?.name.toLowerCase().includes('synthetic');
    return {
      base: base.join(''), major: major.join(''), elevated: elevated.join(''), high: high.join(''),
      route: route && route.length > 1 ? line(route) : null, routeStart, synthetic, spots, numbered,
    };
  }, [mobilityState]);

  const cellW = W / SHEET_COLS, cellH = H / SHEET_ROWS;

  return (
    <div className="schematic">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img"
        aria-label={`Schematic road map of ${mobilityState.cityId}: route, risky roads, black spots, and the riskiest roads numbered as in the table`}>
        <g className="schematic-grid">
          {Array.from({ length: SHEET_COLS + 1 }, (_, i) => <line key={`v${i}`} x1={i * cellW} y1={0} x2={i * cellW} y2={H} />)}
          {Array.from({ length: SHEET_ROWS + 1 }, (_, i) => <line key={`h${i}`} x1={0} y1={i * cellH} x2={W} y2={i * cellH} />)}
          {Array.from({ length: SHEET_COLS }, (_, i) => <text key={`c${i}`} x={i * cellW + 6} y={16}>{String.fromCharCode(65 + i)}</text>)}
          {Array.from({ length: SHEET_ROWS }, (_, i) => <text key={`r${i}`} x={6} y={i * cellH + 32}>{i + 1}</text>)}
        </g>
        {drawing && (
          <>
            <path className="sch-base" d={drawing.base} />
            <path className="sch-major" d={drawing.major} />
            {drawing.route && <path className={drawing.synthetic ? 'sch-route synthetic' : 'sch-route'} d={drawing.route} />}
            {drawing.routeStart && drawing.synthetic && (
              <text className="sch-route-label" x={drawing.routeStart[0] + 8} y={drawing.routeStart[1] - 8}>Synthetic demo route</text>
            )}
            <path className="sch-elevated" d={drawing.elevated} />
            <path className="sch-high" d={drawing.high} />
            {drawing.spots.map(s => (
              <circle key={s.id} className={s.exact ? 'sch-spot exact' : 'sch-spot'} cx={s.x} cy={s.y} r={7}>
                <title>{s.name}</title>
              </circle>
            ))}
            {drawing.numbered.map(m => (
              <g key={m.n} className="sch-num" transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`}>
                <title>{`${m.n}. ${m.road}`}</title>
                <rect x={-9} y={-9} width={18} height={18} />
                <text y={4.5}>{m.n}</text>
              </g>
            ))}
          </>
        )}
      </svg>
      <p className="schematic-note">Schematic from OpenStreetMap roads. Numbers match the riskiest-roads table.</p>
    </div>
  );
}
