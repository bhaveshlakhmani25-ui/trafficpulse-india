---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["components/dashboard/CommandCenterLayout.tsx"]
---

# Surface brief: TrafficPulse dashboard

Scope: the single-page dashboard (app/page.tsx and everything it mounts). Mode: Operate.
Audience: civic-tech contributors on desktop; hackathon judges in a short demo. Jobs in the first seconds: see risk on a route, spot city hotspots, tell real from simulated and where each number came from.
Constraints: Mapbox map may be absent (no token) and must degrade to an honest placeholder; Co-Pilot is rule-based; Hindi appears in the Co-Pilot and nav. No neo-brutalism, no display-heavy typography (owner).

## Direction contract

THESIS: The dashboard is set like an official Indian data table: ruled, dense, bilingual, and every number footnoted to its source. It refuses the dark neon command centre with glowing cards.

OWN-WORLD: Cool paper ground #f3f4f1 (scene: a contributor at a daylit desk, the map read like a printed sheet), iron ink #1a1d21, rule grey #c9ccc6, one ink-blue #1f3a93 used only for things you can press and for footnote marks, red #c2362f and amber #b7740f for risk only. Noto Sans + Noto Sans Devanagari, tabular figures. One-device-pixel rules, square corners, no shadows except the map's floating legend; English headings paired with Hindi in muted ink.

STORY: The visitor sees which roads are risky in this city right now, reads why, and checks the footnote to see whether that fact is a police record, a live reading, or a simulation, then knows how to add their own city.

FIRST VIEWPORT: 56px header rule (wordmark + tagline, city tabs, data-class legend, ink-blue "Start demo drive"). 232px left nav: bilingual section list, a DATA group (Sources, Add your city). Centre: map as a ruled sheet with a 64px reference grid and grid labels, key box bottom-left. 440px right column: "Riskiest roads, now" ruled table (road, score, level) with superscript source marks, three summary cells above, footnote strip at the bottom naming every source. Route strip along the bottom edge.

FORM: Statistical Yearbook, candidate 5 of 7 on my ordered list (night highway, kilometre stones, Survey of India toposheet, railway boards, official data publications, hazard boards, truck art). seed:2698fb8eadd78834. Raises: action colour only on pressables; 1px rules and three ink values; fixed record line (source · period · count) per road; one 8px module, visible as the map grid. Signature interaction: hovering or focusing a footnote mark highlights its footnote line and every other number from the same source.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
