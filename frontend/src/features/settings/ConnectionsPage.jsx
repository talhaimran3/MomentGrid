import { useEffect, useState } from 'react';
import { getConnections } from '../../api/connections.js';

const catalog = [
  ['backend', 'Web service API', 'Infrastructure'],
  ['neon', 'Neon PostgreSQL', 'Infrastructure'],
  ['redis', 'Managed Redis', 'Infrastructure'],
  ['r2', 'Cloudflare R2', 'Infrastructure'],
  ['youtube', 'YouTube Data API', 'Research & publishing'],
  ['vidiq', 'vidIQ', 'Research & publishing'],
  ['publishing', 'Platform publishing', 'Research & publishing'],
  ['gemini', 'Google Gemini', 'AI providers'],
  ['openai', 'OpenAI', 'AI providers'],
  ['ollama', 'Ollama (optional)', 'AI providers'],
  ['oauth', 'Google OAuth', 'Authentication'],
  ['jwt', 'JWT authentication', 'Authentication'],
  ['worker', 'Cloud media worker', 'Processing & automation'],
  ['ffmpeg', 'FFmpeg / scene detection', 'Processing & automation'],
  ['whisper', 'Faster-Whisper', 'Processing & automation'],
  ['scheduler', 'Node-cron scheduler', 'Processing & automation']
];

const initialServices = catalog.map(([id, name, category]) => ({
  id, name, category, status: 'unknown', label: 'Not checked',
  detail: 'Waiting for a successful status request.', settings: []
}));

const statusLabels = {
  all: 'All', connected: 'Connected', configured: 'Configured, unverified',
  'not-configured': 'Not configured', 'check-failed': 'Check failed',
  planned: 'Not implemented', unknown: 'Not checked'
};

function StatusBadge({ status, label }) {
  return <span className={`status-badge status-${status}`}><span className="status-dot" />{label}</span>;
}

function ServiceCard({ service }) {
  const letters = service.id === 'r2' ? 'R2' : service.id === 'jwt' ? 'JWT' : service.name.slice(0, 2).toUpperCase();
  return (
    <article className="service-card">
      <div className="service-top">
        <span className="service-icon" aria-hidden="true">{letters}</span>
        <StatusBadge status={service.status} label={service.label} />
      </div>
      <h3>{service.name}</h3>
      <p>{service.detail}</p>
      {service.settings?.length > 0 && (
        <details>
          <summary>Configuration</summary>
          <ul>{service.settings.map(setting => <li key={setting}><code>{setting}</code></li>)}</ul>
        </details>
      )}
    </article>
  );
}

export default function ConnectionsPage() {
  const [services, setServices] = useState(initialServices);
  const [checkedAt, setCheckedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      const result = await getConnections();
      setServices(result.services);
      setCheckedAt(result.checkedAt);
    } catch (err) {
      setError(err.message || 'Status request failed.');
      // Preserve the last successful snapshot, but label it stale.
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  const count = status => services.filter(service => service.status === status).length;
  const attention = count('not-configured') + count('check-failed');
  const matching = services.filter(service =>
    (filter === 'all' || service.status === filter) &&
    service.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const categories = [...new Set(matching.map(service => service.category))];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">M</span><strong>MomentGrid</strong></div>
        <nav aria-label="Main navigation"><a className="nav-active" href="/connections" aria-current="page">Connections</a></nav>
        <div className="sidebar-bottom"><span className="workspace-dot" />Cloud workspace</div>
      </aside>
      <main className="page">
        <header className="page-heading">
          <div><h1>Connections &amp; services</h1><p>Monitor the infrastructure and integrations used by MomentGrid.</p></div>
          <button className="refresh-button" onClick={refresh} disabled={loading}>{loading ? 'Checking...' : 'Refresh status'}</button>
        </header>
        <div className="check-line" aria-live="polite">
          <span>{loading ? 'Checking available services…' : checkedAt ? `Last successful check: ${new Date(checkedAt).toLocaleString()}` : 'No successful status check yet'}</span>
          {error && checkedAt && <span className="stale-label">Stale results</span>}
        </div>
        {error && <div className="notice" role="alert">{error} {checkedAt ? 'Showing the previous snapshot.' : 'Connection states remain unknown.'}</div>}
        <section className="summary-grid" aria-label="Connection summary">
          <button className="metric" onClick={() => setFilter('all')}><span>Total services</span><strong>{services.length}</strong></button>
          <button className="metric" onClick={() => setFilter('connected')}><span>Verified connected</span><strong className="green">{count('connected')}</strong></button>
          <button className="metric" onClick={() => setFilter('configured')}><span>Configured, unverified</span><strong className="amber">{count('configured')}</strong></button>
          <div className="metric"><span>Needs attention</span><strong className="red">{attention}</strong></div>
        </section>
        <div className="toolbar">
          <label className="search-field">Search services<input type="search" placeholder="Search by name" value={search} onChange={event => setSearch(event.target.value)} /></label>
          <label className="filter-field">Status<select value={filter} onChange={event => setFilter(event.target.value)}>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
        </div>
        {categories.length === 0 && <div className="empty-state">No services match your filters.</div>}
        {categories.map(category => (
          <section key={category} className="service-section">
            <h2>{category}</h2>
            <div className="service-grid">{matching.filter(service => service.category === category).map(service => <ServiceCard key={service.id} service={service} />)}</div>
          </section>
        ))}
        <footer className="page-footer">Only read-only infrastructure checks are performed. Provider credentials, model calls and publishing authorizations are not exposed or tested here.</footer>
      </main>
    </div>
  );
}
