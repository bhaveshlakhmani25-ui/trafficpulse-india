import React from 'react';
import { useCityContext } from '../../lib/contexts/CityContext';
import { Button, Icon, IconName } from '../ui/FigmaShared';
import { calculateMobilityIndex } from '../../lib/mobility/selectors';

type View = {
  id: string;
  label: string;
  hindi: string;
  icon: IconName;
  note?: string;
};

const views: View[] = [
  { id: "overview", label: "Overview", hindi: "अवलोकन", icon: "grid" },
  { id: "roadAhead", label: "Road ahead", hindi: "आगे की सड़क", icon: "road" },
  { id: "traffic", label: "Traffic", hindi: "यातायात", icon: "traffic" },
  { id: "incidents", label: "Incidents", hindi: "घटनाएँ", icon: "incident" },
  { id: "risk", label: "Risk and forecast", hindi: "जोखिम और पूर्वानुमान", icon: "risk" },
  { id: "roadQuality", label: "Road quality", hindi: "सड़क की हालत", icon: "quality" },
  { id: "cameras", label: "Cameras", hindi: "कैमरे", icon: "camera" },
  { id: "checkpoints", label: "Checkpoints", hindi: "चेकपॉइंट", icon: "checkpoint" },
  { id: "weather", label: "Weather", hindi: "मौसम", icon: "weather" },
  { id: "routes", label: "Routes", hindi: "मार्ग", icon: "route" },
  { id: "copilot", label: "Risk Co-Pilot", hindi: "जोखिम सहायक", icon: "spark" },
  { id: "dataSources", label: "Data sources", hindi: "डेटा स्रोत", icon: "database" },
];

function SidebarItem({ item, active, onSelect, disabled }: { item: View; active: boolean; onSelect: () => void; disabled: boolean }) {
  return (
    <Button 
      className={`nav-item ${active ? "active" : ""} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`} 
      onClick={disabled ? undefined : onSelect} 
      pressed={active}
      title={item.label}
    >
      <span className="nav-icon"><Icon name={item.icon} size={17} /></span>
      <span className="nav-label">{item.label}<span className="nav-hindi" lang="hi">{item.hindi}</span></span>
      {item.note && <span className="nav-note">{item.note}</span>}
    </Button>
  );
}

const REPO = 'https://github.com/bhaveshlakhmani25-ui/trafficpulse-india';

export default function CommandCenterSidebar() {
  const { activeSection, setActiveSection, isTransitioning, mobilityState, sidebarCollapsed } = useCityContext();

  // Add notes based on active state (e.g., number of incidents)
  const viewsWithNotes = views.map(v => {
    if (v.id === 'incidents' && mobilityState?.incidents?.length) {
      return { ...v, note: mobilityState.incidents.length.toString() };
    }
    return v;
  });

  return (
    <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`} style={{ height: '100%', overflowY: 'auto', overflowX: 'hidden' }}>
      <div className="nav-caption shrink-0">
        <span className="sidebar-title-text">Sections <span lang="hi">खंड</span></span>
      </div>
      <nav className="nav-list shrink-0" aria-label="Primary navigation">
        {viewsWithNotes.map((item) => (
          <SidebarItem 
            key={item.id} 
            item={item} 
            active={activeSection === item.id} 
            onSelect={() => setActiveSection(item.id)} 
            disabled={isTransitioning}
          />
        ))}
      </nav>
      
      <div className="nav-caption shrink-0">
        <span className="sidebar-title-text">Open data <span lang="hi">खुला डेटा</span></span>
      </div>
      <nav className="nav-list shrink-0 nav-links" aria-label="Open data">
        <a className="nav-item" href={`${REPO}/tree/main/lib/blackspots/data`} target="_blank" rel="noreferrer">
          <span className="nav-icon"><Icon name="database" size={17} /></span><span className="nav-label">Download the data</span>
        </a>
        <a className="nav-item" href={`${REPO}/blob/main/docs/FUTURE_SCOPE.md`} target="_blank" rel="noreferrer">
          <span className="nav-icon"><Icon name="plus" size={17} /></span><span className="nav-label">Add your city</span>
        </a>
      </nav>

      <div className="sidebar-index shrink-0 mt-auto">
        <span>Mobility index</span>
        <strong>{mobilityState ? calculateMobilityIndex(mobilityState) : '--'}<small>/100</small></strong>
        <small>From simulated traffic</small>
      </div>
    </aside>
  );
}
