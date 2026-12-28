import { useEffect, useState } from 'react';
import {
  disconnectYoutube,
  getYoutubeConnection,
  logout,
  startGoogleSignIn
} from '../../api/auth.js';
import { getConnections } from '../../api/connections.js';

const catalog = [
  ['backend', 'Web service API', 'Infrastructure'],
  ['neon', 'Neon PostgreSQL', 'Infrastructure'],
  ['redis', 'Managed Redis', 'Infrastructure'],
  ['r2', 'Cloudflare R2', 'Infrastructure'],
  ['youtube', 'YouTube Data API', 'Research & publishing'],
  ['vidiq', 'vidIQ', 'Research & publishing'],
  ['youtube-publishing', 'YouTube publishing', 'Research & publishing'],
  ['instagram', 'Instagram publishing', 'Research & publishing'],
  ['tiktok', 'TikTok publishing', 'Research & publishing'],
  ['gemini', 'Google Gemini', 'AI providers'],
  ['openai', 'OpenAI', 'AI providers'],
  ['ollama', 'Ollama (optional)', 'AI providers'],
  ['oauth', 'Google OAuth', 'Authentication'],
  ['jwt', 'Session authentication', 'Authentication'],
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

function GoogleQuotaGuide() {
  return (
    <section className="quota-panel" aria-labelledby="quota-title">
      <span className="panel-eyebrow">GOOGLE INTEGRATION</span>
      <h2 id="quota-title">OAuth &amp; YouTube quota</h2>
      <p>Google OAuth authorizes account access. YouTube API requests use the Google Cloud project's daily quota.</p>
      <div className="quota-grid">
        <div><strong>100</strong><span>Search requests / day</span></div>
        <div><strong>100</strong><span>Video uploads / day</span></div>
        <div><strong>10,000</strong><span>Other API units / day</span></div>
      </div>
      <p>These are Google's documented default limits, shared across the project. Actual usage and limits are not measured here. Quotas reset at midnight Pacific Time.</p>
      <details>
        <summary>OAuth permissions and testing</summary>
        <ul>
          <li>Read-only access supports channel and video information. Upload access permits publishing to the authorized channel.</li>
          <li>External apps in Testing can have up to 100 test users. YouTube refresh tokens generally expire after 7 days in Testing.</li>
          <li>MomentGrid's email allowlist and Google's test-user settings are separate.</li>
        </ul>
      </details>
      <div className="quota-links">
        <a href="https://console.cloud.google.com/apis/api/youtube.googleapis.com/quotas" target="_blank" rel="noreferrer">View actual Google Cloud quota</a>
        <a href="https://developers.google.com/youtube/v3/determine_quota_cost" target="_blank" rel="noreferrer">Quota documentation</a>
      </div>
    </section>
  );
}

export default function ConnectionsPage({ email }) {
  const [services, setServices] = useState(initialServices);
  const [checkedAt, setCheckedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [youtubeConnection, setYoutubeConnection] = useState(null);
  const [youtubeLoading, setYoutubeLoading] = useState(true);
  const [youtubeError, setYoutubeError] = useState('');
  const [disconnecting, setDisconnecting] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      const result = await getConnections();
      setServices(result.services);
      setCheckedAt(result.checkedAt);
    } catch (err) {
      setError(err.message || 'Status request failed.');
    } finally {
      setLoading(false);
    }
  }

  async function refreshYoutubeConnection() {
    setYoutubeLoading(true);
    setYoutubeError('');
    try {
      const result = await getYoutubeConnection();
      setYoutubeConnection(result);
    } catch (err) {
      setYoutubeError(err.message || 'YouTube connection status is unavailable.');
    } finally {
      setYoutubeLoading(false);
    }
  }

  async function handleDisconnectYoutube() {
    setDisconnecting(true);
    setYoutubeError('');
    try {
      await disconnectYoutube();
      setYoutubeConnection({ connected: false });
    } catch (err) {
      setYoutubeError(err.message || 'Could not disconnect YouTube.');
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleLogout() {
    setLogoutError('');
    try {
      await logout();
      window.location.assign('/');
    } catch (err) {
      setLogoutError(err.message || 'Could not sign out.');
    }
  }

  useEffect(() => {
    refresh();
    refreshYoutubeConnection();
  }, []);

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
        <div className="sidebar-bottom"><span className="workspace-dot" />Private workspace</div>
      </aside>
      <main className="page">
        <header className="page-heading">
          <div>
            <h1>Connections &amp; services</h1>
            <p>Monitor the infrastructure and integrations used by MomentGrid.</p>
            {email && <p className="owner-email">Signed in as {email}</p>}
          </div>
          <div className="page-actions">
            <button className="refresh-button" onClick={refresh} disabled={loading}>{loading ? 'Checking...' : 'Refresh status'}</button>
            <button className="logout-button" onClick={handleLogout}>Sign out</button>
          </div>
        </header>

        {logoutError && <div className="notice" role="alert">{logoutError}</div>}

        <section className="youtube-panel" aria-labelledby="youtube-title">
          <div className="youtube-panel-copy">
            <span className="panel-eyebrow">PLATFORM ACCOUNT</span>
            <h2 id="youtube-title">YouTube channel</h2>
            {youtubeLoading && <p>Checking saved YouTube connection…</p>}
            {!youtubeLoading && youtubeConnection?.connected && (
              <>
                <p><strong>{youtubeConnection.channelTitle}</strong></p>
                <p className="youtube-meta">{youtubeConnection.googleEmail} · Channel ID: {youtubeConnection.channelId}</p>
                <StatusBadge status="connected" label="Connected" />
              </>
            )}
            {!youtubeLoading && youtubeConnection && !youtubeConnection.connected && (
              <p>Connect an authorized Google account to link the workspace YouTube channel.</p>
            )}
            {youtubeError && <p className="youtube-error" role="alert">{youtubeError}</p>}
          </div>
          <div className="youtube-actions">
            {youtubeConnection?.connected ? (
              <button className="disconnect-button" onClick={handleDisconnectYoutube} disabled={disconnecting}>
                {disconnecting ? 'Disconnecting…' : 'Disconnect YouTube'}
              </button>
            ) : youtubeConnection && !youtubeError ? (
              <button className="refresh-button" onClick={startGoogleSignIn}>
                Connect YouTube
              </button>
            ) : youtubeError ? (
              <button className="logout-button" onClick={refreshYoutubeConnection} disabled={youtubeLoading}>
                Retry status
              </button>
            ) : null}
          </div>
        </section>

        <GoogleQuotaGuide />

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
        <footer className="page-footer">Diagnostics require your private session. YouTube account connection is enabled; video uploads and publishing receipts are not implemented yet. Instagram and TikTok are not implemented.</footer>
      </main>
    </div>
  );
}
