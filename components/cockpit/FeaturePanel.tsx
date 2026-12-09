'use client';

import React from 'react';
import { DataClassBadge, Button, Icon } from '../ui/FigmaShared';
import { useCityContext } from '../../lib/contexts/CityContext';
import { calculateAverageSpeed, getNetworkTrafficState } from '../../lib/mobility/selectors';

export default function FeaturePanel({ view }: { view: string }) {
  const { mobilityState, activeCity } = useCityContext();
  
  if (!mobilityState || !activeCity) return null;

  let title = '';
  let intro = '';
  let facts: Array<[string, string]> = [];
  let badgeType: 'Observed' | 'Simulated' | 'Historical' | 'Predicted' = 'Simulated';

  switch (view) {
    case "roadAhead":
      title = "Road Ahead";
      intro = "A sequenced view of conditions you are about to experience.";
      const activeRoute = mobilityState.routes.find(r => r.id === mobilityState.recommendedRouteId) || mobilityState.routes[0];
      facts = [
        ["Route", activeRoute ? activeRoute.name : "None"],
        ["Distance", activeRoute ? `${(activeRoute.distanceMeters / 1000).toFixed(1)} km` : "--"],
        ["ETA", activeRoute ? `${Math.round(activeRoute.baseTimeSeconds / 60)} min` : "--"]
      ];
      break;
    case "traffic":
      title = "Traffic Network";
      intro = "Live mobility performance across the simulated city road network.";
      const flow = mobilityState.segments.reduce((acc, seg) => acc + seg.estimatedFlowVehPerHour, 0);
      facts = [
        ["Network state", getNetworkTrafficState(mobilityState)],
        ["Avg. speed", `${calculateAverageSpeed(mobilityState)} km/h`],
        ["Flow", `${flow.toLocaleString()} veh/h`]
      ];
      break;
    case "incidents":
      title = "Active Incidents";
      intro = "Verified events currently influencing city mobility.";
      const criticalIncidents = mobilityState.incidents.filter(i => i.severity === 'critical' || i.severity === 'high').length;
      facts = [
        ["Open events", mobilityState.incidents.length.toString().padStart(2, '0')],
        ["Critical", criticalIncidents.toString().padStart(2, '0')],
        ["Priority", criticalIncidents > 0 ? "Elevated" : "Normal"]
      ];
      break;
    case "risk":
      title = "Risk & Forecast";
      intro = "Predicted network conditions for the next fifteen minutes.";
      const highRisk = mobilityState.incidentRisks.filter(r => r.riskLevel === 'HIGH').length;
      badgeType = "Predicted";
      facts = [
        ["High risks", highRisk.toString().padStart(2, '0')],
        ["Confidence", mobilityState.incidentRisks.length ? `${Math.round(100 * mobilityState.incidentRisks.reduce((a, b) => a + b.confidence, 0) / mobilityState.incidentRisks.length)}%` : "--"],
        ["Avg score", `${Math.round(mobilityState.incidentRisks.reduce((a, b) => a + b.score, 0) / (mobilityState.incidentRisks.length || 1))}/100`]
      ];
      break;
    case "roadQuality":
      title = "Road Quality";
      intro = "Surface quality and ride consistency on the active route.";
      badgeType = mobilityState.roadConditions[0]?.dataClass === 'SIMULATED' ? "Simulated" : "Observed";
      const poorRoads = mobilityState.roadConditions.filter(r => r.surfaceQuality === 'Poor').length;
      facts = [
        ["Monitored", mobilityState.roadConditions.length.toString().padStart(2, '0')],
        ["Poor surfaces", poorRoads.toString().padStart(2, '0')],
        ["Condition", poorRoads > 0 ? "Needs Attention" : "Good"]
      ];
      break;
    case "cameras":
      title = "Camera Network";
      intro = "Roadside vision feeds available along the current route.";
      facts = [
        ["Available", mobilityState.cameras.length.toString().padStart(2, '0')],
        ["Active", mobilityState.cameras.filter(c => c.status === 'ACTIVE').length.toString().padStart(2, '0')],
        ["Status", mobilityState.cameras.length > 0 ? "Operational" : "Offline"]
      ];
      break;
    case "checkpoints":
      title = "Checkpoints";
      intro = "Verified traffic and safety checkpoints across the network.";
      facts = [
        ["Active", mobilityState.checkpoints.length.toString().padStart(2, '0')],
        ["City", activeCity.name],
        ["Coverage", "Network-wide"]
      ];
      break;
    case "weather":
      title = "Weather Context";
      intro = "Local atmospheric conditions and their effect on road mobility.";
      const weather = mobilityState.weather;
      facts = [
        ["Condition", weather ? weather.rainfall : "Clear"],
        ["Visibility", weather ? weather.visibility : "Good"],
        ["Road effect", weather ? weather.trafficImpact : "Low"]
      ];
      break;
    case "routes":
      title = "Route Alternatives";
      intro = "Route strategies balance arrival time, risk and consistency.";
      facts = [
        ["Available", mobilityState.routes.length.toString().padStart(2, '0')],
        ["Fastest", mobilityState.routes.length > 0 ? `${Math.round(mobilityState.routes[0].baseTimeSeconds / 60)} min` : "--"],
        ["Safest", mobilityState.routes.length > 1 ? `${Math.round(mobilityState.routes[1].baseTimeSeconds / 60)} min` : "--"]
      ];
      break;
    case "dataSources":
      title = "Data Sources";
      intro = "Transparent provenance for every layer in the current network view.";
      facts = [
        ["OSM geometry", "Loaded"],
        ["Routing", process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ? "Mapbox Directions" : "Simulated routes"],
        ["Traffic model", "Simulated"],
        ["Weather", mobilityState.weather?.provenance === 'OPEN_METEO' ? "Open-Meteo (live)" : "Simulated"],
        ["Accident data", mobilityState.blackSpotData ? `${mobilityState.blackSpotData.spots.length} ${mobilityState.blackSpotData.kind === 'crash_log' ? 'recent fatal crashes' : 'official black spots'}` : "None published"]
      ];
      break;
    default:
      return null;
  }

  return (
    <section className="feature-panel">
      <div className="feature-title">
        <div>{title}</div>
        <p>{intro}</p>
      </div>
      <div className="feature-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="feature-actions">
        <DataClassBadge type={badgeType} />
        <Button>
          View details <Icon name="arrow" size={14} />
        </Button>
      </div>
    </section>
  );
}
