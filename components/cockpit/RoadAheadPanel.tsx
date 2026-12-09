import React from 'react';
import { MobilityState, TrafficSegment, Alert, FocusedFeature } from '../../lib/mobility/types';
import SeeWhyPopover from './SeeWhyPopover';
import { Icon, IconName } from '../ui/FigmaShared';

interface RoadAheadPanelProps {
  mobilityState: MobilityState;
  onFeatureClick?: (feature: FocusedFeature) => void;
}

export default function RoadAheadPanel({ mobilityState, onFeatureClick }: RoadAheadPanelProps) {
  const getAlertIcon = (type: string): IconName => {
    switch(type) {
      case 'accident': return 'incident';
      case 'congestion': return 'traffic';
      case 'risk': return 'alert';
      default: return 'info';
    }
  }

  const currentRoute = mobilityState.routes.find(r => r.id === mobilityState.recommendedRouteId);

  return (
    <div className="w-full h-full flex flex-col">
      {!currentRoute ? (
        <div className="p-8 flex flex-col items-center justify-center text-center space-y-4 h-64 border border-dashed border-[var(--tp-border)] rounded-none mt-4">
          <div className="w-12 h-12 rounded-full bg-[var(--tp-surface)] border border-[var(--tp-border)] shadow-none flex items-center justify-center">
            <Icon name="road" size={20} />
          </div>
          <p className="text-[14px] text-[var(--tp-text-primary)] font-bold">No active route selected</p>
          <p className="text-[12px] text-[var(--tp-text-muted)] font-medium">Select a route to view the road ahead.</p>
        </div>
      ) : (
        <div className="p-2 space-y-4 max-h-full overflow-y-auto no-scrollbar">
          {/* Current Context */}
          <div 
            className="mb-2 pb-4 border-b border-[var(--tp-border-light)] cursor-pointer hover:bg-[var(--tp-surface)] p-3 rounded-none transition-[var(--tp-transition)] border border-transparent hover:border-[var(--tp-border-light)]"
            onClick={() => {
              if (onFeatureClick && currentRoute) {
                onFeatureClick({ type: 'route', id: currentRoute.id, coordinates: currentRoute.geometry[0] });
              }
            }}
          >
            <p className="text-[14px] font-bold text-[var(--ink)]">
              Route: {currentRoute?.name || 'unknown'}
            </p>
          </div>

          {/* Global Alerts (High severity) */}
          {mobilityState.alerts
            .filter(a => a.severity === 'high' || a.severity === 'critical')
            // one road is many map segments, each raising the same alert: show it once
            .filter((a, i, all) => all.findIndex(b => b.title === a.title && b.roadName === a.roadName) === i)
            .map(alert => (
            <div 
              key={alert.id} 
              className="bg-[var(--tp-surface)] border border-[var(--risk-high)] rounded-none p-4 shadow-none relative cursor-pointer hover:border-[var(--risk-high)] transition-[var(--tp-transition)]"
              onClick={() => {
                if (onFeatureClick && alert.incidentId) {
                  const inc = mobilityState.incidents.find(i => i.id === alert.incidentId);
                  if (inc) {
                    onFeatureClick({ type: 'incident', id: inc.id, coordinates: inc.location });
                  }
                }
              }}
            >
              <div className="absolute top-3 right-3" onClick={e => e.stopPropagation()}>
                <SeeWhyPopover 
                  evidence={mobilityState.evidence.filter(e => alert.evidenceIds?.includes(e.id))} 
                  buttonText="Why?" 
                />
              </div>
              <div className="flex items-start">
                <span className="mr-3 mt-0.5 text-[var(--ink-2)]"><Icon name={getAlertIcon(alert.type)} size={18} /></span>
                <div className="pr-14">
                  <p className="text-[13px] font-medium text-[var(--tp-text-primary)] leading-snug">{alert.title}</p>
                  <p className="text-[12px] text-[var(--tp-text-muted)] font-medium mt-1">{alert.roadName}</p>
                </div>
              </div>
            </div>
          ))}
          
          <div className="pt-4 mt-6">
            <p className="text-[12px] text-[var(--tp-text-muted)] text-center font-medium leading-relaxed bg-[var(--tp-surface)] p-4 rounded-none border border-dashed border-[var(--tp-border)]">
              Active route monitoring engaged. <br/>
              Live traffic, incidents, and road condition alerts will appear here dynamically as you progress.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
