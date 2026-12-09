import { TrafficSegment } from '../mobility/types';

export const SHEET_W = 1000;
export const SHEET_H = 640;
export const SHEET_COLS = 8;
export const SHEET_ROWS = Math.round(SHEET_COLS * SHEET_H / SHEET_W);

export interface Sheet {
  project: (lon: number, lat: number) => [number, number];
  /** Grid reference like "C3", matching the letters and numbers printed on the sheet. */
  gridRef: (lon: number, lat: number) => string;
  /** Grid reference of a point already on the sheet. */
  refAt: (x: number, y: number) => string;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

const cache = new WeakMap<TrafficSegment[], Sheet | null>();

/** One projection shared by the schematic map and the table, so grid refs always agree. */
export function sheetFor(segments: TrafficSegment[]): Sheet | null {
  if (cache.has(segments)) return cache.get(segments)!;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const s of segments) for (const [x, y] of s.coordinates) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  if (!segments.length || !isFinite(minX)) { cache.set(segments, null); return null; }
  const kx = Math.cos(((minY + maxY) / 2) * Math.PI / 180);
  const spanX = (maxX - minX) * kx || 1, spanY = maxY - minY || 1;
  const scale = Math.min((SHEET_W - 40) / spanX, (SHEET_H - 40) / spanY);
  const ox = (SHEET_W - spanX * scale) / 2, oy = (SHEET_H - spanY * scale) / 2;
  const project = (lon: number, lat: number): [number, number] => [ox + (lon - minX) * kx * scale, oy + (maxY - lat) * scale];
  const refAt = (x: number, y: number) => {
    const col = Math.min(SHEET_COLS - 1, Math.max(0, Math.floor(x / (SHEET_W / SHEET_COLS))));
    const row = Math.min(SHEET_ROWS - 1, Math.max(0, Math.floor(y / (SHEET_H / SHEET_ROWS))));
    return `${String.fromCharCode(65 + col)}${row + 1}`;
  };
  const gridRef = (lon: number, lat: number) => refAt(...project(lon, lat));
  const sheet = { project, gridRef, refAt, bounds: { minX, maxX, minY, maxY } };
  cache.set(segments, sheet);
  return sheet;
}

export const midpoint = (c: [number, number][]): [number, number] => c[Math.floor(c.length / 2)];

/**
 * Where each numbered road marker sits on the sheet. Roads sharing a junction are
 * fanned out sideways; the table reads its grid refs from these same positions.
 */
export function placeNumbers(sheet: Sheet, points: [number, number][]): { x: number; y: number; ref: string }[] {
  const placed: { x: number; y: number; ref: string }[] = [];
  for (const [lon, lat] of points) {
    const [x0, y] = sheet.project(lon, lat);
    let x = x0;
    while (placed.some(m => Math.abs(m.x - x) < 20 && Math.abs(m.y - y) < 20)) x += 20;
    placed.push({ x, y, ref: sheet.refAt(x, y) });
  }
  return placed;
}
