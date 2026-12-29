import { Link } from 'react-router-dom';
import { WorkspaceIcon } from '../../layouts/AppLayout.jsx';
import { MODES } from '../editor/StudioToolbar.jsx';
import './dashboard.css';

const creationModes = [
  { name: MODES[0], icon: 'clip', desc: 'Find and extract moments from approved footage.', color: 'teal' },
  { name: MODES[1], icon: 'rank', desc: 'Arrange clips into a ranked compilation.', color: 'violet' },
  { name: MODES[2], icon: 'spark', desc: 'Start a video with a script and visuals.', color: 'amber' },
  { name: MODES[3], icon: 'studio', desc: 'Import your own media and edit it freely.', color: 'blue' }
];

const metrics = [
  { name: 'Active projects', icon: 'folder', note: 'Saved projects' },
  { name: 'Processing', icon: 'queue', note: 'Queue monitoring pending' },
  { name: 'Awaiting approval', icon: 'check', note: 'Approval workflow pending' },
  { name: 'Published', icon: 'calendar', note: 'Publishing workflow pending' }
];

export default function Dashboard() {
  return (
    <div className="mg-dashboard">
      <header className="mg-dashboard-heading">
        <div><span className="mg-editorial-kicker">WORKSPACE / OVERVIEW</span><h1>Your creative space.</h1><p>Everything you need to turn moments into content.</p></div>

      </header>

      <section className="mg-hero">
        <div><span className="mg-editorial-kicker">START SOMETHING NEW</span><h2>Make every moment count.</h2><p>Import your footage and start creating your next video.</p><Link className="mg-primary-button" to="/studio">New video <WorkspaceIcon name="arrow" size={16}/></Link></div>
        <svg className="mg-hero-art" viewBox="0 0 160 140" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="15" y="30" width="105" height="80" rx="5" transform="rotate(-12 67 70)"/><rect x="57" y="10" width="75" height="115" rx="5" fill="var(--mg-panel)" transform="rotate(8 94 67)"/><circle cx="94" cy="67" r="19"/><path d="M89 58l14 9-14 9z" fill="currentColor"/><path d="M140 5v20m-10-10h20"/></svg>
      </section>
      <section aria-labelledby="create-heading" className="mg-dashboard-section">
        <div className="mg-section-heading"><h2 id="create-heading">Create a video</h2></div>
        <div className="mg-creation-grid">
          {creationModes.map(mode => <Link className="mg-creation-card" key={mode.name}
            to={'/studio?mode=' + encodeURIComponent(mode.name)}>
            <span className={'mg-creation-icon ' + mode.color}><WorkspaceIcon name={mode.icon} size={24}/></span>
            <div className="mg-creation-copy"><h3>{mode.name === "AI Clipping" ? "Clipping Studio" : mode.name === "Ranking Videos" ? "Ranking Studio" : mode.name}</h3><p>{mode.desc}</p></div>
            <WorkspaceIcon name="arrow" size={21}/>
          </Link>)}
        </div>
      </section>

      <section aria-labelledby="overview-heading" className="mg-dashboard-section">
        <div className="mg-section-heading"><h2 id="overview-heading">Production overview</h2><span className="mg-muted">Live metrics not connected yet</span></div>
        <div className="mg-metrics">
          {metrics.map(metric => <div className="mg-metric" key={metric.name}>
            <div className="mg-metric-label"><span>{metric.name}</span><WorkspaceIcon name={metric.icon}/></div>
            <strong aria-label="Not available">—</strong>
            <span className="mg-metric-note">{metric.note}</span>
          </div>)}
        </div>
      </section>

      <div className="mg-dashboard-lower">
        <section className="mg-dashboard-panel" aria-labelledby="recent-heading">
          <div className="mg-panel-heading"><h2 id="recent-heading">Recent projects</h2><Link to="/projects">All projects <WorkspaceIcon name="arrow" size={14}/></Link></div>
          <div className="mg-empty-state"><span className="mg-empty-icon"><WorkspaceIcon name="folder" size={26}/></span><h3>Manage saved projects</h3><p>Open and manage your private projects from the Projects page.</p><Link className="mg-secondary-button" to="/studio">Open Studio</Link></div>
        </section>
        <section className="mg-dashboard-panel" aria-labelledby="processing-heading">
          <div className="mg-panel-heading"><h2 id="processing-heading">Processing queue</h2><Link to="/processing">View queue <WorkspaceIcon name="arrow" size={14}/></Link></div>
          <div className="mg-empty-state"><span className="mg-empty-icon"><WorkspaceIcon name="queue" size={26}/></span><h3>Job monitoring is not connected</h3><p>Check Redis, worker diagnostics and media processors in Connections.</p><Link className="mg-secondary-button" to="/connections">View connections</Link></div>
        </section>
      </div>
    </div>
  );
}
