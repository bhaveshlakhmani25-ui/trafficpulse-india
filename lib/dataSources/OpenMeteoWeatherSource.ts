import { WeatherImpact } from '../mobility/types';
import { WeatherSource } from './interfaces';

/** Open-Meteo "current" block: precipitation/rain are mm over the last interval (15 min), visibility in metres. */
export interface OpenMeteoCurrent {
  time: string;
  precipitation: number;
  rain?: number;
  visibility?: number;
  weather_code?: number;
}

const FOG_CODES = new Set([45, 48]);

/** Maps live readings onto the app's weather categories. Thresholds are per 15-minute interval. */
export function toWeatherImpact(cityId: string, c: OpenMeteoCurrent): WeatherImpact {
  const mm = Math.max(c.precipitation ?? 0, c.rain ?? 0);
  const rainfall: WeatherImpact['rainfall'] = mm >= 1 ? 'Heavy' : mm > 0 ? 'Light' : 'None'; // 1 mm / 15 min ≈ 4 mm/h
  const vis = c.visibility ?? Infinity;
  let visibility: WeatherImpact['visibility'] = vis < 1000 ? 'Poor' : vis < 4000 ? 'Reduced' : 'Clear';
  if (visibility === 'Clear' && FOG_CODES.has(c.weather_code ?? -1)) visibility = 'Reduced';

  const severe = rainfall === 'Heavy' || visibility === 'Poor';
  const mild = rainfall === 'Light' || visibility === 'Reduced';
  const impact = severe ? 'High' : mild ? 'Elevated' : 'None';

  return {
    id: `wx-${cityId}-${c.time}`,
    rainfall,
    visibility,
    floodingIndicators: rainfall === 'Heavy',
    trafficImpact: severe ? 'Major' : mild ? 'Minor' : 'None',
    incidentRiskImpact: impact,
    roadRiskImpact: rainfall === 'Heavy' ? 'High' : rainfall === 'Light' ? 'Elevated' : 'None',
    confidence: 'High',
    sourceType: 'open-meteo',
    provenance: 'OPEN_METEO',
    dataClass: 'OBSERVED',
  };
}

/**
 * Live weather from Open-Meteo (free, no API key). Falls back to the given
 * source (the simulation) on the server, on timeout, or on any error, so the
 * demo never depends on the network.
 */
export class OpenMeteoWeatherSource implements WeatherSource {
  constructor(
    private fallback: WeatherSource,
    private centerOf: (cityId: string) => [number, number] | undefined, // [lon, lat]
    private fetchImpl: typeof fetch = (...args) => fetch(...args),
    private timeoutMs = 5000
  ) {}

  async getCurrentWeather(cityId: string): Promise<WeatherImpact> {
    const center = this.centerOf(cityId);
    if (!center || typeof window === 'undefined') return this.fallback.getCurrentWeather(cityId);
    const [lon, lat] = center;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=precipitation,rain,visibility,weather_code`;
      const res = await this.fetchImpl(url, { signal: AbortSignal.timeout(this.timeoutMs) });
      if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
      const data = await res.json();
      if (typeof data?.current?.precipitation !== 'number') throw new Error('unexpected Open-Meteo response');
      return toWeatherImpact(cityId, data.current);
    } catch (e) {
      console.warn('Live weather unavailable, using simulated weather:', e);
      return this.fallback.getCurrentWeather(cityId);
    }
  }
}
