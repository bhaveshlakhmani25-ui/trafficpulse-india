import { describe, it, expect, vi, afterEach } from 'vitest';
import { OpenMeteoWeatherSource, toWeatherImpact } from '../lib/dataSources/OpenMeteoWeatherSource';
import { WeatherImpact } from '../lib/mobility/types';
import { getDataSources } from '../lib/config/dataSourceStatus';

const simulated = { id: 'sim', rainfall: 'None', visibility: 'Clear', dataClass: 'SIMULATED', provenance: 'DEMO_SIMULATION' } as WeatherImpact;
const fallback = { getCurrentWeather: vi.fn().mockResolvedValue(simulated) };
const center = () => [77.21, 28.61] as [number, number];
const okResponse = (current: object) => new Response(JSON.stringify({ current }));

describe('toWeatherImpact', () => {
  it('maps live readings onto weather categories and marks them OBSERVED', () => {
    const w = toWeatherImpact('delhi', { time: 't', precipitation: 1.4, visibility: 800, weather_code: 63 });
    expect(w).toMatchObject({ rainfall: 'Heavy', visibility: 'Poor', dataClass: 'OBSERVED', provenance: 'OPEN_METEO', incidentRiskImpact: 'High' });
  });

  it('treats fog codes as reduced visibility and dry clear air as no impact', () => {
    expect(toWeatherImpact('d', { time: 't', precipitation: 0, visibility: 9000, weather_code: 45 }).visibility).toBe('Reduced');
    expect(toWeatherImpact('d', { time: 't', precipitation: 0, visibility: 9000, weather_code: 0 })).toMatchObject({ rainfall: 'None', visibility: 'Clear', incidentRiskImpact: 'None' });
  });
});

describe('OpenMeteoWeatherSource', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uses the live reading in the browser', async () => {
    vi.stubGlobal('window', {});
    const fetchImpl = vi.fn().mockResolvedValue(okResponse({ time: 't', precipitation: 0.2, visibility: 3000 }));
    const w = await new OpenMeteoWeatherSource(fallback, center, fetchImpl).getCurrentWeather('delhi');
    expect(w).toMatchObject({ rainfall: 'Light', visibility: 'Reduced', provenance: 'OPEN_METEO' });
    expect(fetchImpl.mock.calls[0][0]).toContain('latitude=28.61&longitude=77.21');
  });

  it('falls back to simulated weather on HTTP errors and bad payloads', async () => {
    vi.stubGlobal('window', {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const err = vi.fn().mockResolvedValue(new Response('down', { status: 503 }));
    expect(await new OpenMeteoWeatherSource(fallback, center, err).getCurrentWeather('delhi')).toBe(simulated);
    const bad = vi.fn().mockResolvedValue(okResponse({ nope: 1 }));
    expect(await new OpenMeteoWeatherSource(fallback, center, bad).getCurrentWeather('delhi')).toBe(simulated);
  });

  it('never hits the network on the server', async () => {
    const fetchImpl = vi.fn();
    expect(await new OpenMeteoWeatherSource(fallback, center, fetchImpl).getCurrentWeather('delhi')).toBe(simulated);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('data source panel', () => {
  it('shows weather as OBSERVED only when the live feed worked', () => {
    expect(getDataSources({ weatherLive: true }).find(s => s.name.startsWith('WEATHER'))!.dataClass).toBe('OBSERVED');
    expect(getDataSources({ weatherLive: false }).find(s => s.name.startsWith('WEATHER'))!.dataClass).toBe('SIMULATED');
  });
});
