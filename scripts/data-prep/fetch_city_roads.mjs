// Downloads the drivable OSM road network for a bounding box from the Overpass API.
// Usage: node scripts/data-prep/fetch_city_roads.mjs <south> <west> <north> <east> <out.json>
// Then:  node scripts/data-prep/preprocessOSM.js <out.json> <cityId>
// Service roads (driveways, parking aisles) are left out to keep the file small.
import { writeFileSync } from 'node:fs';

const [s, w, n, e, out] = process.argv.slice(2);
if (!out || [s, w, n, e].some(v => Number.isNaN(Number(v)))) {
  console.error('usage: fetch_city_roads.mjs <south> <west> <north> <east> <out.json>');
  process.exit(1);
}
const query = `[out:json][timeout:180];
way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential)(_link)?$"](${s},${w},${n},${e});
out body; >; out skel qt;`;

// The public servers are often at capacity: alternate mirrors with exponential backoff, as Overpass asks.
const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter'];
let data;
for (let attempt = 0; attempt < 6 && !data; attempt++) {
  const url = MIRRORS[attempt % MIRRORS.length];
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'TrafficPulse-data-prep/0.1 (open-source road safety demo)' },
    body: new URLSearchParams({ data: query }),
  });
  if (res.ok) { data = await res.json(); break; }
  const wait = 5000 * 2 ** attempt;
  console.error(`${url} -> ${res.status}; retrying in ${wait / 1000}s`);
  await new Promise(r => setTimeout(r, wait));
}
if (!data) throw new Error('Overpass unavailable after retries');
writeFileSync(out, JSON.stringify(data));
console.log(`Saved ${data.elements.length} elements to ${out}`);
