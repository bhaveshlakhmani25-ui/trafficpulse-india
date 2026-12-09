import { MobilityState, RiskLevel } from '../mobility/types';

/** The only facts the Co-Pilot may talk about. Small, so it is cheap to send to an LLM. */
export interface RiskBrief {
  city: string;
  dataNote: string;
  weather: { rainfall: string; visibility: string; live: boolean } | null;
  activeIncidents: { road: string; type: string; severity: string }[];
  topRisks: { road: string; score: number; level: RiskLevel; confidence: number; factors: string[] }[];
  /** real police black spots (fatal crashes), most dangerous first */
  blackSpots: { name: string; road: string | null; fatalCrashes: number; year: number; locationApproximate: boolean }[];
}

const LEVEL_ORDER: RiskLevel[] = ['HIGH', 'ELEVATED', 'MODERATE', 'LOW'];

export function buildRiskBrief(state: MobilityState, maxRoads = 5): RiskBrief {
  const roadName = new Map(state.segments.map(s => [s.id, s.roadName]));
  // Many segments share one road name; keep each road's riskiest segment.
  const byRoad = new Map<string, RiskBrief['topRisks'][number]>();
  for (const r of state.incidentRisks) {
    const road = roadName.get(r.roadId);
    if (!road) continue;
    const prev = byRoad.get(road);
    if (!prev || r.score > prev.score) {
      byRoad.set(road, { road, score: r.score, level: r.riskLevel, confidence: r.confidence, factors: r.contributingFactors });
    }
  }
  const topRisks = [...byRoad.values()]
    .sort((a, b) => b.score - a.score || LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level))
    .slice(0, maxRoads);

  const weatherLive = state.weather?.dataClass === 'OBSERVED';
  return {
    city: state.cityId,
    dataNote: `Traffic and incidents are SIMULATED for this demo; weather is ${weatherLive ? 'LIVE (Open-Meteo)' : 'SIMULATED'}; risk weights are uncalibrated assumptions.`,
    weather: state.weather ? { rainfall: state.weather.rainfall, visibility: state.weather.visibility, live: weatherLive } : null,
    activeIncidents: state.incidents.filter(i => i.status === 'active').map(i => ({ road: i.roadName, type: i.type, severity: i.severity })),
    topRisks,
    blackSpots: [...(state.blackSpots ?? [])]
      .sort((a, b) => b.fatalCrashes - a.fatalCrashes)
      .slice(0, 5)
      .map(b => ({ name: b.name, road: b.road, fatalCrashes: b.fatalCrashes, year: b.year, locationApproximate: b.precision !== 'exact' })),
  };
}

const LEVEL_HI: Record<RiskLevel, string> = { HIGH: 'उच्च', ELEVATED: 'बढ़ा हुआ', MODERATE: 'मध्यम', LOW: 'कम' };

function describe(r: RiskBrief['topRisks'][number], hi: boolean) {
  if (hi) {
    return `${r.road}: ${LEVEL_HI[r.level]} जोखिम (${r.score}/100, भरोसा ${Math.round(r.confidence * 100)}%)` +
      (r.factors.length ? `, कारण: ${r.factors.join(', ').toLowerCase()}` : '');
  }
  return `${r.road}: ${r.level} risk (${r.score}/100, confidence ${Math.round(r.confidence * 100)}%)` +
    (r.factors.length ? ` because of ${r.factors.join(', ').toLowerCase()}` : '');
}

/** Deterministic answer built only from the brief. Used when no LLM key is set or the call fails. */
export function answerOffline(question: string, brief: RiskBrief): string {
  const q = question.toLowerCase();
  const hi = /[\u0900-\u097F]/.test(question); // Devanagari script -> answer in Hindi
  const note = hi
    ? (brief.weather?.live ? ' (डेमो डेटा: ट्रैफ़िक सिम्युलेटेड है, मौसम लाइव है।)' : ' (डेमो डेटा: ट्रैफ़िक और मौसम सिम्युलेटेड हैं।)')
    : ` (${brief.dataNote})`;
  const d = (r: RiskBrief['topRisks'][number]) => describe(r, hi);
  const named = brief.topRisks.find(r => q.includes(r.road.toLowerCase()));

  if (named) return `${d(named)}.${note}`;
  if (/black ?spot|accident.?prone|history|histor|past|record|ब्लैक|इतिहास|पिछल/.test(q)) {
    const spots = brief.blackSpots ?? [];
    if (!spots.length) return hi ? `${brief.city} के लिए अभी कोई पुलिस ब्लैक-स्पॉट डेटा लोड नहीं है।` : `No police black-spot data is loaded for ${brief.city} yet.`;
    const list = spots.map(b => `${b.name}${b.road ? ` (${b.road})` : ''}: ${b.fatalCrashes} ${hi ? 'घातक दुर्घटनाएँ' : 'fatal crashes'}, ${b.year}`).join('; ');
    return hi
      ? `पुलिस रिकॉर्ड के अनुसार ${brief.city} के सबसे खतरनाक ब्लैक स्पॉट: ${list}। (वास्तविक डेटा: दिल्ली ट्रैफ़िक पुलिस सूची।)`
      : `Most dangerous police-listed black spots in ${brief.city}: ${list}. (Real data: Delhi Traffic Police list, as reported in the news.)`;
  }
  if (/rain|weather|wet|fog|visib|mausam|baarish|मौसम|बारिश|कोहरा/.test(q)) {
    if (!brief.weather) return hi ? `${brief.city} के लिए मौसम डेटा उपलब्ध नहीं है।${note}` : `No weather data is loaded for ${brief.city}.${note}`;
    return hi
      ? `अभी ${brief.city} में बारिश: ${brief.weather.rainfall}, दृश्यता: ${brief.weather.visibility}। बारिश और कम दृश्यता हर सड़क का जोखिम बढ़ाती है।${note}`
      : `Right now: ${brief.weather.rainfall.toLowerCase()} rain, ${brief.weather.visibility.toLowerCase()} visibility in ${brief.city}. Rain and poor visibility raise the risk score on every road.${note}`;
  }
  if (/incident|accident|crash|durghatna|दुर्घटना|हादसा/.test(q)) {
    if (!brief.activeIncidents.length) return hi ? `${brief.city} में अभी कोई सक्रिय दुर्घटना नहीं है।${note}` : `No active incidents in ${brief.city} right now.${note}`;
    const list = brief.activeIncidents.map(i => hi ? `${i.road} पर ${i.type} (${i.severity})` : `${i.type} (${i.severity}) on ${i.road}`).join('; ');
    return hi ? `सक्रिय घटनाएँ: ${list}।${note}` : `Active incidents: ${list}.${note}`;
  }
  if (!brief.topRisks.length) return hi ? `${brief.city} के लिए अभी कोई जोखिम स्कोर नहीं है।${note}` : `No risk scores are available for ${brief.city} yet.${note}`;
  if (/safe|avoid|worst|danger|risk|khatar|surakshit|highest|खतर|सुरक्षित|जोखिम/.test(q)) {
    const top = brief.topRisks.slice(0, 3).map(d).join('; ');
    return hi ? `${brief.city} की सबसे जोखिम भरी सड़कें: ${top}।${note}` : `Highest-risk roads in ${brief.city}: ${top}.${note}`;
  }
  return hi
    ? `${brief.city} में सबसे बड़ा जोखिम: ${d(brief.topRisks[0])}। किसी सड़क, मौसम या दुर्घटना के बारे में पूछें।${note}`
    : `Top risk in ${brief.city}: ${d(brief.topRisks[0])}. Ask about a specific road, the weather, or incidents.${note}`;
}
