# TrafficPulse AI

> **See the road ahead before you reach it.**

An open-source road-safety dashboard for Indian cities. It shows which roads on your route carry the most accident risk, explains why, and is honest about which numbers are real and which are simulated.

**Live:** https://trafficpulse-india.vercel.app

---

## What it does

- **Riskiest roads on your route.** Every road segment gets a risk score from named, additive factors (congestion, speed, weather, time of day, past accidents). Click a score to see how it was built.
- **Real accident locations.** Official police black-spot lists for Delhi, Mumbai and Pune, and a police log of recent fatal crashes for Kolkata, geocoded and cited spot by spot.
- **Live weather.** Rain and visibility from Open-Meteo (free, no key) feed the risk score; it falls back to simulated weather and says so.
- **Risk Co-Pilot.** Ask about road risk in English or Hindi. Answers are built only from the computed numbers and always say when data is simulated. Works fully offline with rule-based answers; Claude can be plugged in optionally with `ANTHROPIC_API_KEY`.
- **Voice alerts.** Speaks the most important new road-ahead warning using the browser's own speech engine. Off by default.
- **Every figure footnoted.** The dashboard is laid out like a statistical yearbook: numbered footnotes tell you where each number came from.

## Honest data

| Class | Meaning |
|---|---|
| `OBSERVED` | Received from a live source (e.g. weather) |
| `HISTORICAL` | Official records (black-spot lists, crash logs) |
| `PREDICTED` | Model output |
| `SIMULATED` | Deterministic demo data, always labelled |

Traffic flow is currently simulated; it is never presented as live.

## Cities

Delhi, Mumbai, Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad. Accident data is loaded where a public location-level source exists; the gaps and blockers are listed in [docs/FUTURE_SCOPE.md](docs/FUTURE_SCOPE.md).

## Run it locally

```bash
git clone https://github.com/bhaveshlakhmani25-ui/trafficpulse-india.git
cd trafficpulse-india
npm install
npm run dev
```

Open http://localhost:3000. No keys are needed: without a Mapbox token the app draws its own schematic map sheet.

Optional `.env.local` (never commit it):

```env
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=your_public_mapbox_token   # real basemap
ANTHROPIC_API_KEY=your_key                                 # Claude answers in the Co-Pilot
```

```bash
npm test       # Vitest unit tests
npm run lint   # ESLint
npm run build  # production build
```

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Mapbox GL (optional), Vitest. Road geometry from OpenStreetMap via Overpass; data-prep scripts are in `scripts/data-prep/`.

## Project layout

```text
app/                 pages and the /api/copilot route
components/          cockpit panels, dashboard shell, map
lib/risk/            the risk model and historical priors
lib/blackspots/      accident datasets with sources
lib/copilot/         Risk Co-Pilot (offline answers + optional Claude)
lib/simulation/      per-city scenarios
docs/                ADRs and future scope
```

## Contributing

Issues and pull requests are welcome, especially new official accident datasets for more cities. Please include the source URL and period for any data you add.

## License

[MIT](LICENSE) © 2026 Bhavesh Lakhmani.

Map data © OpenStreetMap contributors, under the ODbL. Accident datasets keep the terms of their original publishers, cited in each file.
