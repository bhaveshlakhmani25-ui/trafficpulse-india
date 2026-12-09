'use client';

import React, { useMemo } from 'react';
import { MobilityState, RiskLevel } from '../../lib/mobility/types';

const W = 1000;
const H = 640;
const GRID = 8; // columns of the reference grid; rows follow the aspect

/**
 * The map without Mapbox: the real OSM road network drawn as a ruled sheet with a
 * reference grid, risky roads and black spots on top. One <path> per class keeps it
 * fast with tens of thousands of segments.
 */
export default function SchematicMap({ mobilityState }: { mobilityState: MobilityState }) {
  const drawing = useMemo(() => {
    const segs = mobilityState.segments;
    if (!segs.length) return null;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const s of segs) for (const [x, y] of s.coordinates) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    // Equirectangular with a cos(lat) correction is plenty at city scale.
    const kx = Math.cos(((minY + maxY) / 2) * Math.PI / 180);
    const spanX = (maxX - minX) * kx || 1, spanY = maxY - minY || 1;
    const scale = Math.min((W - 40) / spanX, (H - 40) / spanY);
    const ox = (W - spanX * scale) / 2, oy = (H - spanY * scale) / 2;
    const px = (x: number) => (ox + (x - minX) * kx * scale).toFixed(1);
    const py = (y: number) => (oy + (maxY - y) * scale).toFixed(1);
    const line = (c: [number, number][]) => 'M' + c.map(([x, y]) => `${px(x)} ${py(y)}`).join('L');

    const levelOf = new Map<string, RiskLevel>(mobilityState.incidentRisks.map(r => [r.roadId, r.riskLevel]));
    const base: string[] = [], major: string[] = [], elevated: string[] = [], high: string[] = [];
    for (const s of segs) {
      const lvl = levelOf.get(s.id);
      const d = line(s.coordinates);
      if (lvl === 'HIGH') high.push(d);
      else if (lvl === 'ELEVATED') elevated.push(d);
      else if (['motorway', 'trunk', 'primary'].includes(s.roadClass ?? '')) major.push(d);
      else base.push(d);
    }
    const spots = (mobilityState.blackSpotData?.spots ?? [])
      .filter(b => b.lon >= minX && b.lon <= maxX && b.lat >= minY && b.lat <= maxY)
      .map(b => ({ id: b.id, name: b.name, x: px(b.lon), y: py(b.lat), exact: b.precision === 'exact' }));
    return { base: base.join(''), major: major.join(''), elevated: elevated.join(''), high: high.join(''), spots };
  }, [mobilityState.segments, mobilityState.incidentRisks, mobilityState.blackSpotData]);

  const rows = Math.round(GRID * H / W);
  const cell = W / GRID;

  return (
    <div className="schematic">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img"
        aria-label={`Schematic road map of ${mobilityState.cityId} with risky roads and black spots`}>
        <g className="schematic-grid">
          {Array.from({ length: GRID + 1 }, (_, i) => <line key={`v${i}`} x1={i * cell} y1={0} x2={i * cell} y2={H} />)}
          {Array.from({ length: rows + 1 }, (_, i) => <line key={`h${i}`} x1={0} y1={i * (H / rows)} x2={W} y2={i * (H / rows)} />)}
          {Array.from({ length: GRID }, (_, i) => <text key={`c${i}`} x={i * cell + 6} y={16}>{String.fromCharCode(65 + i)}</text>)}
          {Array.from({ length: rows }, (_, i) => <text key={`r${i}`} x={6} y={i * (H / rows) + 32}>{i + 1}</text>)}
        </g>
        {drawing && (
          <>
            <path className="sch-base" d={drawing.base} />
            <path className="sch-major" d={drawing.major} />
            <path className="sch-elevated" d={drawing.elevated} />
            <path className="sch-high" d={drawing.high} />
            {drawing.spots.map(s => (
              <circle key={s.id} className={s.exact ? 'sch-spot exact' : 'sch-spot'} cx={s.x} cy={s.y} r={7}>
                <title>{s.name}</title>
              </circle>
            ))}
          </>
        )}
      </svg>
      <p className="schematic-note">
        Schematic from OpenStreetMap roads. Add <code>NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN</code> for the interactive map.
      </p>
    </div>
  );
}
