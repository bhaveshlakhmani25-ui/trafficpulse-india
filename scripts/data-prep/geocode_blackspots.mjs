// Geocodes a black-spot list with OpenStreetMap Nominatim (1 request/second, per its usage policy).
// Usage: node scripts/data-prep/geocode_blackspots.mjs <input.json> > output.json
// Input: [{ name, road, city, fatalCrashes, year, query? }]
import { readFileSync } from 'node:fs';

const spots = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = [];
for (const s of spots) {
  const query = s.query ?? `${s.name}, ${s.road}, ${s.city}`;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'TrafficPulse-data-prep/0.1 (open-source road safety demo)' } });
  const [hit] = res.ok ? await res.json() : [];
  out.push(hit
    ? { ...s, query, lon: Number(hit.lon), lat: Number(hit.lat), matched: hit.display_name, matchType: `${hit.category}/${hit.type}` }
    : { ...s, query, lon: null, lat: null, matched: null, matchType: null });
  await sleep(1100);
}
console.log(JSON.stringify(out, null, 2));
