import React from 'react';
import { MobilityState, Alert } from '../../lib/mobility/types';
import { useCityContext } from '../../lib/contexts/CityContext';
import { Button, Icon, DataClassBadge } from '../ui/FigmaShared';
import CameraPreviewPanel from './CameraPreviewPanel';
import CheckpointPanel from './CheckpointPanel';
import CopilotPanel from './CopilotPanel';
import RiskiestRoads from './RiskiestRoads';
import VoiceAlertsToggle from './VoiceAlertsToggle';
import { getDataSources } from '../../lib/config/dataSourceStatus';

const SECTION_NAMES: Record<string, string> = {
  overview: 'overview', roadAhead: 'road ahead', traffic: 'traffic', incidents: 'incidents', risk: 'risk and forecast',
  roadQuality: 'road quality', cameras: 'cameras', checkpoints: 'checkpoints', weather: 'weather', routes: 'routes',
  copilot: 'Risk Co-Pilot', dataSources: 'data sources',
};

interface ContextRailProps {
  mobilityState: MobilityState;
}

function AlertCard({ alert }: { alert?: Alert }) {
  if (!alert) {
    return (
      <section className="alert-card quiet">
        <div className="alert-top"><span><Icon name="alert" size={16} /> No active alerts</span></div>
        <div className="alert-copy">Network is currently clear</div>
      </section>
    );
  }

  const isSevere = alert.severity === 'high' || alert.severity === 'critical';
  const delay = alert.expectedDelaySeconds ? Math.round(alert.expectedDelaySeconds/60) : 0;

  return (
    <section className={`alert-card ${isSevere ? 'severe' : ''}`}>
      <div className="alert-top"><span className={isSevere ? "severe-text" : "moderate-text"}><Icon name="alert" size={16} /> Active alert</span><span>Now</span></div>
      <div className="alert-copy">{alert.title}</div>
      <div className="alert-road">{alert.roadName}</div>
      <div className="alert-stats">
        <div><small>Impact</small><strong className={delay > 0 ? "severe-text" : ""}>+{delay} min</strong></div>
        <div><small>Type</small><strong>{alert.alertClass.replace(/_/g, ' ').toLowerCase()}</strong></div>
        <div><small>Severity</small><strong>{alert.severity}</strong></div>
      </div>
    </section>
  );
}

export default function ContextRail({ mobilityState }: ContextRailProps) {
  const { activeSection, selectedFeature, setSelectedFeature } = useCityContext();

  const renderSectionHeader = (title: string, subtitle?: string, dataClass: "Observed" | "Predicted" | "Historical" | "Simulated" = "Simulated") => (
    <div className="section-heading" style={{ padding: "16px 20px" }}>
      <span>{title}</span>
      <DataClassBadge type={dataClass} />
    </div>
  );

  const renderDataSources = () => (
    <div className="flex flex-col h-full bg-[var(--tp-bg)] w-full">
      {renderSectionHeader('Data Sources', 'System provenance and integrations', "Historical")}
      <div className="p-4 overflow-y-auto no-scrollbar flex flex-col gap-3">
        {getDataSources({ mapboxToken: process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN, weatherLive: mobilityState.weather?.provenance === 'OPEN_METEO' }).map((src, i) => (
          <div key={i} className="rail-section" style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <div className="flex justify-between items-center">
              <span className="text-[13px] font-bold text-[var(--tp-text-primary)]">{src.name}</span>
              <span className={`text-[12px] px-2 py-0.5 rounded-none font-bold border ${src.status === 'ACTIVE' ? 'bg-[var(--ok-tint)] text-[var(--ok)] border-[var(--ok)]' : 'bg-[var(--risk-high-tint)] text-[var(--risk-high)] border-[var(--risk-high)]'}`}>{src.status}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Type</span><span className="text-[var(--tp-text-secondary)] font-medium">{src.type}</span></div>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Data Class</span>
                {src.dataClass === 'SIMULATED' ? (
                   <span className="text-[var(--risk-elev)] font-semibold text-[12px] bg-[var(--risk-elev-tint)] self-start px-1.5 py-0.5 rounded-none">{src.dataClass}</span>
                ) : (
                   <span className="text-[var(--ok)] font-semibold text-[12px] bg-[var(--ok-tint)] self-start px-1.5 py-0.5 rounded-none">{src.dataClass}</span>
                )}
              </div>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Freshness</span><span className="text-[var(--tp-text-secondary)] font-medium">{src.freshness}</span></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderFeatureDetails = () => {
    if (!selectedFeature) return null;

    if (selectedFeature.type === 'camera') {
      const camera = mobilityState.cameras.find(c => c.id === selectedFeature.id);
      if (camera) return (
        <div className="flex flex-col h-full bg-[var(--tp-bg)] w-full">
          {renderSectionHeader('Camera Details', undefined, "Observed")}
          <div className="p-4"><CameraPreviewPanel camera={camera} /></div>
        </div>
      );
    }
    if (selectedFeature.type === 'checkpoint') {
      const chk = mobilityState.checkpoints.find(c => c.id === selectedFeature.id);
      if (chk) return (
        <div className="flex flex-col h-full bg-[var(--tp-bg)] w-full">
          {renderSectionHeader('Intelligence Node', undefined, "Simulated")}
          <div className="p-4"><CheckpointPanel checkpoint={chk} /></div>
        </div>
      );
    }
    if (selectedFeature.type === 'incident') {
      const inc = mobilityState.incidents.find(i => i.id === selectedFeature.id);
      if (inc) return (
        <div className="flex flex-col h-full bg-[var(--tp-bg)] w-full">
          {renderSectionHeader('Incident Details', undefined, "Simulated")}
          <div className="p-4 space-y-4">
            <div className="rail-section" style={{ borderColor: 'rgba(255, 60, 60, 0.4)', backgroundColor: 'rgba(255, 60, 60, 0.05)', padding: '16px' }}>
              <p className="text-[13px] text-[var(--risk-high)] font-bold mb-2"><Icon name="alert" size={14} /> {inc.type.replace('_', ' ')}</p>
              <p className="text-[var(--tp-text-primary)] text-[14px] font-medium mb-3 leading-snug">{inc.description}</p>
              <p className="text-[12px] text-[var(--tp-text-muted)] font-medium truncate">{inc.roadName}</p>
            </div>
            
            <div className="rail-section" style={{ padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 8px' }}>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Severity</span><span className="text-[var(--tp-traffic-severe)] font-bold">{inc.severity}</span></div>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Status</span><span className="text-[var(--tp-text-primary)] font-medium">{inc.status}</span></div>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Data Class</span><span className="text-[var(--tp-accent)] font-medium bg-[var(--tp-accent-dim)] px-1.5 py-0.5 rounded-none self-start">{inc.dataClass}</span></div>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Provenance</span><span className="text-[var(--tp-text-secondary)] font-medium">{inc.provenance}</span></div>
            </div>
          </div>
        </div>
      );
    }
    
    if (selectedFeature.type === 'route') {
      const seg = mobilityState.segments.find(s => s.id === selectedFeature.id);
      if (seg) return (
        <div className="flex flex-col h-full bg-[var(--tp-bg)] w-full">
          {renderSectionHeader('Road Segment', undefined, "Simulated")}
          <div className="p-4 space-y-4 text-xs">
            <div className="rail-section" style={{ padding: '16px' }}>
              <p className="text-[14px] font-bold text-[var(--tp-text-primary)] mb-1">{seg.roadName || 'Unnamed Road'}</p>
              <p className="text-[12px] text-[var(--tp-text-muted)] font-medium">Class: <span className="uppercase text-[var(--tp-text-secondary)]">{seg.roadClass || 'unclassified'}</span></p>
            </div>
            <div className="rail-section" style={{ padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px 8px' }}>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Traffic State</span><span className={`font-bold ${
                  seg.trafficState === 'free-flow' ? 'text-[var(--tp-traffic-free)]' :
                  seg.trafficState === 'moderate' ? 'text-[var(--tp-traffic-moderate)]' :
                  seg.trafficState === 'congested' ? 'text-[var(--tp-traffic-heavy)]' :
                  seg.trafficState === 'severe' ? 'text-[var(--tp-traffic-severe)]' : 'text-[var(--tp-text-secondary)]'
              }`}>{seg.trafficState}</span></div>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Speed</span><span className="text-[13px] text-[var(--tp-text-primary)] font-medium">{Math.round(seg.currentSpeedKmh)} km/h</span></div>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Density</span><span className="text-[13px] text-[var(--tp-text-primary)] font-medium">{Math.round(seg.estimatedDensityVehPerKmPerLane)} veh/km/ln</span></div>
              <div className="flex flex-col gap-0.5"><span className="text-[12px] font-semibold text-[var(--tp-text-muted)]">Flow</span><span className="text-[13px] text-[var(--tp-text-primary)] font-medium">{seg.estimatedFlowVehPerHour} veh/h</span></div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full bg-[var(--tp-bg)] w-full">
        {renderSectionHeader('Feature Selected', undefined, "Observed")}
        <div className="p-4 text-xs text-[var(--tp-text-muted)]">Feature ID: {selectedFeature.id}</div>
      </div>
    );
  };

  const renderContent = () => {
    if (selectedFeature) {
      return renderFeatureDetails();
    }

    switch(activeSection) {
      case 'copilot':
        return <CopilotPanel />;
      case 'dataSources':
        return renderDataSources();
      case 'overview':
      case 'roadAhead':
      case 'traffic':
      case 'incidents':
      case 'cameras':
      case 'checkpoints':
      case 'weather':
      case 'roadQuality':
      case 'risk':
      case 'routes':
      default:
        return (
          <>
            <RiskiestRoads mobilityState={mobilityState} />
            <AlertCard alert={mobilityState.alerts[0]} />
          </>
        );
    }
  };

  return (
    <aside className="context-rail">
      <div className="rail-title">
        <div>
          <span>Details</span>
          <small>{selectedFeature ? "selected feature" : SECTION_NAMES[activeSection] ?? activeSection}</small>
        </div>
        <VoiceAlertsToggle />
      </div>
      
      {selectedFeature && (
        <div className="p-3 border-b border-[var(--tp-border)] bg-[var(--tp-surface)] shrink-0 z-30 flex">
          <Button 
            onClick={() => setSelectedFeature(null)}
            className="w-full justify-center"
          >
            ← Back to {SECTION_NAMES[activeSection] ?? activeSection}
          </Button>
        </div>
      )}
      
      <div className="flex-1 flex flex-col w-full h-full overflow-y-auto no-scrollbar">
        {renderContent()}
      </div>
    </aside>
  );
}
