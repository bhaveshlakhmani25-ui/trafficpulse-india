# TrafficPulse AI — Future Scope

Roadmap for the next open-innovation hackathon. Ordered by what makes the
accident-prevention idea more *credible*, not more *shiny*.

## Where we are

| Area | State |
|---|---|
| Road geometry | Real OSM networks for Delhi, Mumbai, Bengaluru, Pune, Kolkata |
| Traffic state | Simulated, clearly labelled `SIMULATED` everywhere |
| Weather | **Live** from Open-Meteo (no key), simulated fallback |
| Risk model | Transparent factor score (`lib/risk`), **assumed** weights, accepts real history |
| Real accident data | 4 of 8 cities: Delhi, Mumbai, Pune black-spot lists and a Kolkata crash log. **Pune's black spots now change real road scores.** See the city table below |
| Cameras | UI preview only; no live feeds |
| Incidents | Simulated scenario, played by *Start demo drive* |
| AI | Risk Co-Pilot (Claude, grounded, offline fallback) and voice road-ahead alerts |

## Phase 1: Make the risk real (highest value)

### Done

- Delhi Traffic Police black spots: the 10 of 153 named in
  [news coverage of the 2025 list](https://swarajyamag.com/news-brief/delhi-traffic-police-identifies-153-accident-prone-spots-grand-trunk-road-records-13-fatal-crashes-at-swaroop-nagar),
  in `lib/blackspots/data/delhi-2025.json`, geocoded with Nominatim
  (`scripts/data-prep/geocode_blackspots.mjs`). Five are exact (stations, stops,
  flyover); five are locality centroids and are map-only.
- Segments within the police 500 m definition of an exact spot get a
  historical prior. **Limit:** the loaded Delhi network covers central Delhi
  only, and the nearest exact spot (ISBT Kashmere Gate) is 1.4 km outside it,
  so no road score changes yet. Spots still show on the map and in the Co-Pilot.

### Accident data by city (searched 9 Dec 2026)

| City | Dataset | Located | Scores roads? | Source |
|---|---|---|---|---|
| Delhi | Police black spots, fatal crashes 2025 | 10 of 153 named (5 exact) | No: exact spots are 1.4–9.6 km outside the central-Delhi network | [Swarajya](https://swarajyamag.com/news-brief/delhi-traffic-police-identifies-153-accident-prone-spots-grand-trunk-road-records-13-fatal-crashes-at-swaroop-nagar) |
| Mumbai | BMC high-risk intersections 2019–2021, **no counts published** | 6 of 20 (3 exact) | No: names only, so never ranked | [Free Press Journal](https://www.freepressjournal.in/mumbai/redesigning-deadliest-places-of-mumbai-bmc-identifies-20-black-spots-in-city) |
| Pune | Police black spots, fatal or serious crashes 2022–2024 | top 5 of 20 (Katraj Chowk and Warje flyover exact) | **Yes**: ~470 road segments within 500 m of Katraj Chowk and the Warje flyover | [Punekar News](https://www.punekarnews.in/pune-police-release-road-safety-report-fatal-accidents-dip-in-2025-but-black-spots-and-night-traffic-remain-major-concerns/) |
| Kolkata | Police log of recent fatal crashes, 14 Nov–5 Dec 2026 | 5 of 7 locations | Never: individual crashes are not black spots (real road network now loaded) | [Kolkata Police Traffic](https://kolkatatrafficpolice.net/KTPGOVIN/Show_Accidents.aspx) |
| Bengaluru | none | — | — | The 64/102-spot list is only on Deccan Herald and OpenCity, both of which block automated reading; other sources are 2012–14 area totals |
| Hyderabad | none | — | — | Only counts of black spots (20 / 54 / 99, sources disagree), no per-location list |
| Chennai | none | — | — | Only corridor totals with unclear years |
| Ahmedabad | none | — | — | 2019 list without counts; 20 of 22 spots were de-listed in 2021 |

Rules every dataset follows: per-spot source and geocode query recorded; points more than 40 km from the city centre are rejected; only *exact, counted* spots on a *real* road network can change a road's score; no personal data (names, ages, house numbers) is stored.

### Blocked, and how to unblock

| Need | Status | Unblock |
|---|---|---|
| Full Delhi list (153 spots) | Only 10 named publicly | Delhi Open Data "Accident Prone Areas" PDF, or an RTI request |
| Bengaluru black spots (64 → 102) + BTP 2024 crash data | Deccan Herald and data.opencity.in block automated access | Open them in a browser and save the list/CSV into `data/raw/` |
| Mumbai counts, Pune's other 15 spots, Hyderabad/Chennai/Ahmedabad lists | Not published at location level | Police annual reports or RTI requests |
| Road networks for Hyderabad, Chennai, Ahmedabad | Delhi, Mumbai, Bengaluru, Pune, Kolkata have OSM road files | `node scripts/data-prep/fetch_city_roads.mjs <S> <W> <N> <E> raw.json` then `node scripts/data-prep/preprocessOSM.js raw.json <cityId>` |
| Per-location records over several years | iRAD / e-DAR are not public | Needed before any honest back-test |
| Bigger Delhi network | Current OSM extract is central Delhi only | Re-run `scripts/data-prep` with a wider bbox to cover GT Road and Outer Ring Road |

1. **Calibrate the risk model.** Once per-location records exist, feed them in
   through `priorsFromCounts` / `blackSpotPriors`.
2. **Back-test (not possible yet: needs multi-year per-location data).** Hold out the latest year, predict, and report the hit rate
   (for example: "top 10% of roads by score hold X% of next-year accidents").
   Replace the guessed weights in `riskModel.ts` with fitted ones (start with
   logistic regression; it stays explainable).
3. **Publish the numbers.** One slide with the back-test result beats any
   amount of UI polish.

## Phase 2: Real signals instead of simulation

- Traffic speeds from one real source (Mapbox Traffic if licensed, an open
  city feed, or probe data from partners). Keep the simulator as the fallback.
- ~~Real weather~~: done (Open-Meteo). Next: per-route weather, not just the city centre. Open-Meteo's free tier is for non-commercial use; a product launch needs their paid API or another provider.
- Operator and citizen incident reports (ADR-005's lifecycle) with a
  confidence score that rises when reports agree.

## Phase 3: Cameras and computer vision

- Start with **consented, public, or partner** cameras only; never scrape.
- Run a lightweight detector on sampled frames (vehicle counts, stopped
  vehicles, wrong-way driving) and feed results in as `OBSERVED` evidence.
- Store counts, not video, to keep privacy simple.

## Phase 4: Reach people

- Road-ahead alerts ("accident-prone stretch in 800 m, wet road") on mobile.
- Offline-friendly PWA for patchy networks; Hindi plus one regional language.
- Safer-route option that trades a few minutes for a lower risk score.

## Phase 5: Open platform

- Open API and open dataset of per-segment risk for researchers and NGOs.
- Operator dashboard for traffic police: ranked black spots, before/after of
  interventions (new signage, speed breakers).
- More cities through the existing `CityRegistry`.

## Pitch checklist for the next hackathon

- [ ] One city with **real** historical accident data wired in (partly: 10 Delhi black spots, outside the current network)
- [ ] Back-test result on one slide
- [x] One live signal (speed or weather) that is not simulated: live weather
- [ ] Every number on screen carries a provenance badge
- [ ] Co-Pilot demo: judge asks a question out loud, answer cites real risk factors
- [ ] 90-second demo: pick a route, see risk ahead, see *why*
- [ ] Honest limits slide: what is simulated, what is calibrated

## Principles to keep

- Never present simulated data as live.
- Explainable beats clever: every score shows its factors.
- Deterministic core, AI only for explanation.
