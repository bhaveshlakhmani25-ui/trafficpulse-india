export type SourceStatus = 'ACTIVE' | 'UNAVAILABLE';
export type SourceDataClass = 'OBSERVED' | 'HISTORICAL' | 'SIMULATED';

export interface DataSourceInfo {
  name: string;
  type: string;
  status: SourceStatus;
  dataClass: SourceDataClass;
  freshness: string;
}

/** What the Data Sources panel shows. Only claims "live" for things that really are. */
export function getDataSources(opts: { mapboxToken?: string; weatherLive?: boolean } = {}): DataSourceInfo[] {
  const hasMapbox = !!opts.mapboxToken;
  return [
    { name: 'OPENSTREETMAP', type: 'Geometry', status: 'ACTIVE', dataClass: 'HISTORICAL', freshness: 'Static cache' },
    { name: 'SIMULATION ENGINE', type: 'Traffic state', status: 'ACTIVE', dataClass: 'SIMULATED', freshness: 'Generated' },
    { name: 'MAPBOX', type: 'Base map + routing', status: hasMapbox ? 'ACTIVE' : 'UNAVAILABLE', dataClass: 'OBSERVED', freshness: hasMapbox ? 'Live' : 'No token configured' },
    { name: 'INTELLIGENCE NODES', type: 'Sensors', status: 'ACTIVE', dataClass: 'SIMULATED', freshness: 'Generated' },
    opts.weatherLive
      ? { name: 'WEATHER (OPEN-METEO)', type: 'Environment', status: 'ACTIVE', dataClass: 'OBSERVED', freshness: 'Live, 15-min readings' }
      : { name: 'WEATHER', type: 'Environment', status: 'ACTIVE', dataClass: 'SIMULATED', freshness: 'Generated (live feed unavailable)' },
  ];
}
