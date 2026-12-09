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
// 3D and satellite views need Mapbox; the schematic has one view.
const hasMapboxToken = !!process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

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
            
              {/* CENTER MAP FRAME */}
              <div 
                ref={mapContainerRef} 
                className="map-frame"
              >
                {hasMapboxToken && <div className="map-modes" role="group" aria-label="Map view">
                  {([['3d', '3D'], ['2d', '2D'], ['satellite', 'Satellite']] as const).map(([mode, label]) => (
                    <button key={mode} aria-pressed={mapMode === mode} className={mapMode === mode ? 'on' : ''} onClick={() => setMapMode(mode)}>{label}</button>
                  ))}
                </div>}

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
