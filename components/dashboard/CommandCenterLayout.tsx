'use client';

import dynamic from 'next/dynamic';
import React, { useEffect, useRef } from 'react';
import { useCityContext } from '../../lib/contexts/CityContext';
import CockpitHeader from '../cockpit/CockpitHeader';
import CommandCenterSidebar from './CommandCenterSidebar';
import ContextRail from '../cockpit/ContextRail';
import RoadAheadPanel from '../cockpit/RoadAheadPanel';
import RouteComparisonPanel from '../cockpit/RouteComparisonPanel';
import LocationSelector from '../LocationSelector';
import RouteBar from '../cockpit/RouteBar';
import { DataClassBadge } from '../ui/FigmaShared';
import TrafficTrend from '../cockpit/TrafficTrend';
import CongestionDistribution from '../cockpit/CongestionDistribution';
import RiskForecast from '../cockpit/RiskForecast';
import RoadQualityCard from '../cockpit/RoadQualityCard';
import FeaturePanel from '../cockpit/FeaturePanel';
import { calculateMobilityIndex, calculateAverageSpeed, getNetworkTrafficState } from '../../lib/mobility/selectors';

// Dynamically import MobilityMap
const MobilityMap = dynamic(() => import('../map/MobilityMap'), { ssr: false });

export default function CommandCenterLayout() {
  const { activeCity, mobilityState, isDemoDriveActive, isTransitioning, activeSection, selectedFeature, setSelectedFeature, sidebarCollapsed, mapMode, setMapMode } = useCityContext();

  const mapContainerRef = useRef<HTMLDivElement>(null);

  if (!activeCity) {
    return (
      <div className="flex items-center justify-center h-screen w-full bg-[var(--paper)]">
        <LocationSelector 
          onCitySelected={(cityName) => {}} 
        />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="ambient-lines" />
      <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        
        {/* HEADER ROW */}
        <CockpitHeader />
        
        {/* MAIN WORKSPACE */}
        <div className="workspace">
          
          {/* LEFT SIDEBAR (FIXED NAVIGATION) */}
          <CommandCenterSidebar />
          
          {/* CONTENT AREA */}
          <div className="content-area">
            
            {/* KPI Row */}
              <div className="kpi-row">
                <div className="kpi cyan">
                  <div className="eyebrow">Mobility index</div>
                  <div className="kpi-value">{mobilityState ? calculateMobilityIndex(mobilityState) : '--'}<small>/100</small></div>
                  <div className="kpi-meta"><span className="status-dot" />Simulated</div>
                </div>
                <div className="kpi moderate">
                  <div className="eyebrow">Traffic</div>
                  <div className="kpi-value">{mobilityState ? getNetworkTrafficState(mobilityState) : '--'}</div>
                  <div className="kpi-meta"><span className="status-dot" />Simulated, city-wide</div>
                </div>
                <div className="kpi cyan">
                  <div className="eyebrow">Avg. speed</div>
                  <div className="kpi-value">{mobilityState ? calculateAverageSpeed(mobilityState) : '--'}<small>km/h</small></div>
                  <div className="kpi-meta"><span className="status-dot" />Simulated</div>
                </div>
                <div className="kpi orange">
                  <div className="eyebrow">Active incidents</div>
                  <div className="kpi-value">{mobilityState ? (mobilityState.incidents.length.toString().padStart(2, '0')) : '00'}</div>
                  <div className="kpi-meta"><span className="status-dot" />Simulated</div>
                </div>
              </div>

              {/* CENTER MAP FRAME */}
              <div 
                ref={mapContainerRef} 
                className="map-frame"
              >
                <div className="map-modes" role="group" aria-label="Map view">
                  {([['3d', '3D'], ['2d', '2D'], ['satellite', 'Satellite']] as const).map(([mode, label]) => (
                    <button key={mode} aria-pressed={mapMode === mode} className={mapMode === mode ? 'on' : ''} onClick={() => setMapMode(mode)}>{label}</button>
                  ))}
                </div>

                {mobilityState && (
                  <MobilityMap 
                    mobilityState={mobilityState} 
                    activeCity={activeCity} 
                    focusedFeature={selectedFeature}
                    onFeatureSelect={setSelectedFeature}
                    isDemoDriveActive={isDemoDriveActive}
                    activeSection={activeSection}
                    mapMode={mapMode}
                  />
                )}
                
                <div className="map-key">
                  <strong>Key <span lang="hi">कुंजी</span></strong>
                  <span><i className="ln free" />Free flow</span>
                  <span><i className="ln moderate" />Moderate</span>
                  <span><i className="ln heavy" />Elevated risk</span>
                  <span><i className="ln severe" />High risk</span>
                  <span><i className="pt exact" />Police black spot</span>
                  <span><i className="pt" />Black spot, approximate</span>
                </div>

                {/* TRANSITION OVERLAY */}
                {isTransitioning && (
                  <div className="map-loading" role="status">Loading {activeCity.name} roads and records…</div>
                )}
              </div>
              
              {activeSection === 'roadAhead' && mobilityState && (
                <div className="mb-4 mt-4 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-card)] p-4">
                  <RoadAheadPanel mobilityState={mobilityState} onFeatureClick={setSelectedFeature} />
                </div>
              )}
              {activeSection === 'routes' && mobilityState && (
                <div className="mb-4 mt-4 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-card)] p-4">
                  <RouteComparisonPanel routes={mobilityState.routes} recommendedId={mobilityState.recommendedRouteId} />
                </div>
              )}
              
              {activeSection !== 'overview' && <FeaturePanel view={activeSection} />}
              
              {/* Analytics Grid Container (Replaces old fixed elements) */}
            {activeSection !== 'overview' && (
              <div className="analytics-grid">
                <TrafficTrend />
                <CongestionDistribution />
                <RiskForecast />
                <RoadQualityCard />
              </div>
            )}
          </div>

          {/* RIGHT CONTEXT RAIL (DYNAMIC BASED ON SECTION) */}
          {mobilityState && (
            <ContextRail mobilityState={mobilityState} />
          )}
        </div>

        {/* BOTTOM ROUTE BAR */}
        {mobilityState && (
          <RouteBar />
        )}

      </div>
    </div>
  );
}
