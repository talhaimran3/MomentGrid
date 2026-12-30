import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAIDashboard, markAINotificationRead, markAllAINotificationsRead } from '../../api/ai.js';
import { WorkspaceIcon } from '../../layouts/AppLayout.jsx';
import { MODES } from '../editor/StudioToolbar.jsx';
import './dashboard.css';

const creationModes = [
  { name: MODES[0], icon: 'clip', desc: 'Find and extract moments from approved footage.', color: 'teal' },
  { name: MODES[1], icon: 'rank', desc: 'Arrange clips into a ranked compilation.', color: 'violet' },
  { name: MODES[2], icon: 'spark', desc: 'Start a video with a script and visuals.', color: 'amber' },
  { name: MODES[3], icon: 'studio', desc: 'Import your own media and edit it freely.', color: 'blue' }
];

const fmt = value => Number(value || 0).toLocaleString();

export default function Dashboard() {
  const [monitoring, setMonitoring] = useState(null);
  const [monitoringError, setMonitoringError] = useState('');
  const [workingId, setWorkingId] = useState('');

  async function refreshMonitoring() {
    try {
      setMonitoring(await getAIDashboard());
      setMonitoringError('');
    } catch (error) {
      setMonitoringError(error.message || 'Workspace monitoring is unavailable.');
    }
  }

  useEffect(() => {
    refreshMonitoring();
    const timer = setInterval(refreshMonitoring, 30000);
    return () => clearInterval(timer);
  }, []);

  async function markRead(id) {
    if (!monitoring?.csrfToken || workingId) return;
    setWorkingId(id || 'all');
    try {
      if (id) await markAINotificationRead(id, monitoring.csrfToken);
      else await markAllAINotificationsRead(monitoring.csrfToken);
      await refreshMonitoring();
    } catch (error) {
      setMonitoringError(error.message || 'Notification could not be updated.');
    } finally {
      setWorkingId('');
    }
  }

  const metrics = [
    { name: 'Active projects', value: monitoring?.metrics?.projects, note: 'Saved Studio projects', icon: 'folder' },
    { name: 'Processing', value: monitoring?.metrics?.processing, note: 'Waiting or active jobs', icon: 'queue' },
    { name: 'Failed jobs', value: monitoring?.metrics?.failed, note: 'In the latest 500 recorded jobs', icon: 'check' },
    { name: 'Completion rate', value: monitoring?.metrics?.completionRate == null ? '—' : monitoring.metrics.completionRate + '%', note: 'Completed vs failed sampled jobs', icon: 'chart' }
  ];
  const worker = monitoring?.worker;

  return (
    <div className="mg-dashboard">
      <header className="mg-dashboard-heading">
        <div><span className="mg-editorial-kicker">WORKSPACE / OVERVIEW</span><h1>Your creative space.</h1><p>Everything you need to turn moments into content.</p></div>
      </header>

      <section className="mg-hero">
        <div><span className="mg-editorial-kicker">START SOMETHING NEW</span><h2>Make every moment count.</h2><p>Import your footage and start creating your next video.</p><Link className="mg-primary-button" to="/studio">New video <WorkspaceIcon name="arrow" size={16}/></Link></div>
        <svg className="mg-hero-art" viewBox="0 0 160 140" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="15" y="30" width="105" height="80" rx="5" transform="rotate(-12 67 70)"/><rect x="57" y="10" width="75" height="115" rx="5" fill="var(--mg-panel)" transform="rotate(8 94 67)"/><circle cx="94" cy="67" r="19"/><path d="M89 58l14 9-14 9z" fill="currentColor"/><path d="M140 5v20m-10-10h20"/></svg>
      </section>

      <section aria-labelledby="monitoring-heading" className="mg-dashboard-section mg-monitoring-section">
        <div className="mg-section-heading">
          <div><h2 id="monitoring-heading">Workspace monitoring</h2><span className="mg-muted">Dashboard alerts · refreshes every 30 seconds</span></div>
          <div className="mg-monitoring-actions">
            <span className={'mg-worker-status is-' + (worker?.worker || 'unknown')}>
              <span/>{worker?.worker === 'online' ? 'Worker online' : worker?.worker === 'offline' ? 'Worker offline' : 'Worker unknown'}
            </span>
            {monitoring?.unreadCount > 0 && <button type="button" className="mg-monitoring-mark-all" disabled={!!workingId} onClick={() => markRead('')}>Mark all read</button>}
          </div>
        </div>
        {monitoringError && <p className="mg-monitoring-error" role="alert">{monitoringError}</p>}
        <div className="mg-monitoring-panel">
          <div className="mg-monitoring-summary">
            <div><strong>{worker?.redis === 'connected' ? 'Redis connected' : worker?.redis === 'unavailable' ? 'Redis unavailable' : 'Redis not configured'}</strong><p>{worker?.message || 'Checking media worker status…'}</p></div>
            <Link to="/processing">Open processing <WorkspaceIcon name="arrow" size={14}/></Link>
          </div>
          <div className="mg-notification-list">
            {!monitoring && !monitoringError && <p className="mg-monitoring-empty">Loading dashboard monitoring…</p>}
            {monitoring && !monitoring.notifications?.length && <p className="mg-monitoring-empty">No alerts yet. Your daily workspace report will appear here after the first monitoring pass.</p>}
            {(monitoring?.notifications || []).map(item => <article className={'mg-notification is-' + item.severity + (item.readAt ? ' is-read' : '')} key={item.id}>
              <span className="mg-notification-indicator"/>
              <div className="mg-notification-copy"><div><strong>{item.title}</strong><time>{new Date(item.createdAt).toLocaleString()}</time></div><p>{item.message}</p></div>
              {!item.readAt && <button type="button" disabled={!!workingId} onClick={() => markRead(item.id)} aria-label={'Mark ' + item.title + ' as read'}>Mark read</button>}
            </article>)}
          </div>
        </div>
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
        <div className="mg-section-heading"><h2 id="overview-heading">Production overview</h2><span className="mg-muted">Latest 500 recorded jobs</span></div>
        <div className="mg-metrics">
          {metrics.map(metric => <div className="mg-metric" key={metric.name}>
            <div className="mg-metric-label"><span>{metric.name}</span><WorkspaceIcon name={metric.icon}/></div>
            <strong aria-label={metric.value == null ? 'Not available' : String(metric.value)}>{metric.value == null ? '—' : typeof metric.value === 'number' ? fmt(metric.value) : metric.value}</strong>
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
          <div className="mg-empty-state"><span className="mg-empty-icon"><WorkspaceIcon name="queue" size={26}/></span><h3>Queue status</h3><p>{worker?.worker === 'online' ? 'The media worker is reporting a current heartbeat.' : worker?.message || 'Worker status is not available yet.'}</p><Link className="mg-secondary-button" to="/processing">Open processing</Link></div>
        </section>
      </div>
    </div>
  );
}
