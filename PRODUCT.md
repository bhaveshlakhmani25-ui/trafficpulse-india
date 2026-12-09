# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: civic-tech contributors in India (developers, researchers, road-safety NGOs) who open the dashboard to explore the open data, check how the risk model works, and extend it to their own city. They mostly work on desktops and large screens.

Secondary: hackathon judges watching a short live demo, and later commuters and city traffic teams.

## Product Purpose

TrafficPulse AI is an open-source road-safety and mobility intelligence dashboard for Indian cities. It shows where road risk is building, why, and how much of that is real data versus simulation, so the community can trust it, reuse it and improve it.

Success: within seconds a visitor can (1) see the risk on a route ahead, (2) spot city-wide hotspots, and (3) tell what is real versus simulated and where each number came from.

## Positioning

Unlike Google Maps-style navigation, TrafficPulse explains *why* a road is risky (named factors, real police black spots, live weather) and labels the provenance of every number. It is open source and built for Indian cities and Indian data sources.

## Operating Context

- Multi-city: Delhi, Mumbai, Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad (real OSM road networks for Delhi, Mumbai, Bengaluru, Pune, Kolkata).
- Demo flow: pick a city, start the demo drive (an incident plays out), ask the Risk Co-Pilot, hear voice alerts.
- Used at a desk while reading code, docs and data files alongside it.

## Capabilities and Constraints

- Next.js App Router app, Mapbox map (needs `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`; without it the map area shows a setup message), Tailwind v4.
- Risk Co-Pilot answers in English and Hindi. The project owner will not use an Anthropic API key, so rule-based answers are the real path.
- Live weather from Open-Meteo; real accident data for Delhi, Mumbai, Pune (black-spot lists) and Kolkata (crash log); traffic, incidents, checkpoints and cameras are simulated.
- Data classes shown everywhere: OBSERVED, HISTORICAL, PREDICTED, SIMULATED.

## Brand Commitments

- Name: TrafficPulse AI. Tagline: "See the road ahead before you reach it."
- Existing logo assets in `public/brand/` and `trafficpulse-logo/`.
- Owner rules out neo-brutalism and excessive (display-heavy) typography. Candidates under consideration: web brutalism or an elevated dark UI.

## Evidence on Hand

- Real datasets and their sources in `lib/blackspots/data/` and `docs/FUTURE_SCOPE.md`.
- No users, testimonials, adoption numbers or partnerships exist yet; do not invent them.

## Product Principles

1. Never present simulated data as real; provenance is always visible.
2. Explain, don't just score: every risk shows its reasons.
3. Open by default: contributors should see how to add a city or a dataset.
4. Built for Indian cities, Indian data and Indian languages.

## Accessibility & Inclusion

Bilingual (English/Hindi) content in the Co-Pilot. No formal standard confirmed; WCAG 2.1 AA is the working target.
