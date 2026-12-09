import React, { useState, useEffect } from 'react';
import { CityRegistry } from '../../lib/config/CityRegistry';
import { useCityContext } from '../../lib/contexts/CityContext';
import { Button, Icon } from '../ui/FigmaShared';
import Image from 'next/image';
import { BrandAssets } from '../../lib/brandAssets';

export default function CockpitHeader() {
  const { activeCity, setActiveCity, isDemoDriveActive, setDemoDriveActive, isTransitioning, sidebarCollapsed, setSidebarCollapsed } = useCityContext();
  const [time, setTime] = useState("");
  
  useEffect(() => {
    const update = () => setTime(new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date()));
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, []);

  if (!activeCity) return null;

  const cities = CityRegistry.getAllSupportedCities().map(name => CityRegistry.getCityConfig(name));

  return (
    <header className="app-header">
      <button
        className="brand"
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
        aria-expanded={!sidebarCollapsed}
      >
        <Image className="brand-icon-only" src={BrandAssets.IconMonoNavy} alt="" width={28} height={28} />
        <span className="brand-full">
          <Image src={BrandAssets.LogoMonoNavy} alt="TrafficPulse AI" width={132} height={30} priority />
          <small>Open road-risk data, India</small>
        </span>
      </button>

      <nav className="city-tabs" aria-label="City">
        {cities.map(cfg => (
          <button
            key={cfg.id}
            className={`city-tab ${cfg.id === activeCity.id ? 'on' : ''}`}
            aria-current={cfg.id === activeCity.id ? 'page' : undefined}
            disabled={isTransitioning}
            onClick={() => cfg.id !== activeCity.id && setActiveCity(cfg.id)}
          >
            {cfg.name}
          </button>
        ))}
      </nav>

      <div className="header-key" aria-label="What the labels mean">
        <span><i className="key-real" />Real record</span>
        <span><i className="key-live" />Live reading</span>
        <span><i className="key-sim" />Simulated</span>
      </div>

      <div className="header-actions">
        {isTransitioning && <span className="header-status">Loading {activeCity.name}…</span>}
        <time className="clock" aria-label="Local time">{time}</time>
        <Button className={isDemoDriveActive ? "drive-button active" : "drive-button"} onClick={() => setDemoDriveActive(!isDemoDriveActive)}>
          <Icon name={isDemoDriveActive ? "route" : "car"} size={17} />{isDemoDriveActive ? "Stop demo drive" : "Start demo drive"}
        </Button>
      </div>
    </header>
  );
}
