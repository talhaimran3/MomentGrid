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

// Each row uses the shared 10,000-unit daily allowance unless marked otherwise.
const quotaOperations = [
  ['Search videos or channels', 'search.list', 1, 'search'],
  ['Upload a video', 'videos.insert', 1, 'upload'],
  ['Read video details and statistics', 'videos.list', 1],
  ['Read channel details', 'channels.list', 1],
  ['Read playlists and playlist items', 'playlists.list, playlistItems.list', 1],
  ['Read comments and comment threads', 'comments.list, commentThreads.list', 1],
  ['Read subscriptions and activity', 'subscriptions.list, activities.list', 1],
  ['Read categories and language or region lists', 'videoCategories.list, guideCategories.list, i18nLanguages.list, i18nRegions.list', 1],
  ['Read video ratings and abuse reasons', 'videos.getRating, videoAbuseReportReasons.list', 1],
  ['Read membership and Super Chat information', 'members.list, membershipsLevels.list, superChatEvents.list', 1],
  ['Read caption tracks', 'captions.list', 50],
  ['Download a caption track', 'captions.download', 200],
  ['Upload a caption track', 'captions.insert', 400],
  ['Update a caption track', 'captions.update', 450],
  ['Delete a caption track', 'captions.delete', 50],
  ['Edit or delete a video, rate or report it', 'videos.update, videos.delete, videos.rate, videos.reportAbuse', 50],
  ['Change channel settings or banner', 'channels.update, channelBanners.insert', 50],
  ['Manage channel sections', 'channelSections.list', 1],
  ['Add, update or delete channel sections', 'channelSections.insert, channelSections.update, channelSections.delete', 50],
  ['Create, edit or delete playlists and items', 'playlists.insert, playlists.update, playlists.delete, playlistItems.insert, playlistItems.update, playlistItems.delete', 50],
  ['Post or edit comments and threads', 'comments.insert, comments.update, commentThreads.insert, commentThreads.update', 50],
  ['Delete or moderate comments', 'comments.delete, comments.setModerationStatus', 50],
  ['Subscribe or unsubscribe', 'subscriptions.insert, subscriptions.delete', 50],
  ['Set a thumbnail or watermark', 'thumbnails.set, watermarks.set, watermarks.unset', 50],
  ['Manage live broadcasts', 'liveBroadcasts.list, liveBroadcasts.insert, liveBroadcasts.update, liveBroadcasts.delete, liveBroadcasts.bind, liveBroadcasts.transition, liveBroadcasts.insertCuepoint', 1],
  ['Manage live streams', 'liveStreams.list, liveStreams.insert, liveStreams.update, liveStreams.delete', 1],
  ['Read live chat messages', 'liveChatMessages.list, liveChatMessages.streamList', 5],
  ['Post or delete live chat messages', 'liveChatMessages.insert, liveChatMessages.delete, liveChatMessages.transition', 20],
  ['Manage live chat bans and moderators', 'liveChatBans.insert, liveChatBans.delete, liveChatModerators.insert, liveChatModerators.delete', 200],
  ['Read live chat moderators', 'liveChatModerators.list', 50]
];

function dailyMaximum(cost, bucket) {
  if (bucket === 'search' || bucket === 'upload') return '100';
  return Math.floor(10000 / cost).toLocaleString('en-US');
}

function GoogleQuotaGuide() {
  return (
    <section className="quota-panel" aria-labelledby="quota-title">
      <span className="panel-eyebrow">GOOGLE INTEGRATION</span>
      <h2 id="quota-title">Free Google OAuth &amp; YouTube quota</h2>
      <p>Google OAuth has no per-login charge. YouTube Data API has default daily quotas per Google Cloud project.</p>
      <div className="quota-grid">
        <div><strong>100</strong><span>Search calls / day</span></div>
        <div><strong>100</strong><span>Video uploads / day</span></div>
        <div><strong>10,000</strong><span>Shared units / day</span></div>
      </div>
      <p>Search and video uploads have separate buckets. All other operations below share 10,000 units. Quotas reset at midnight Pacific Time. Actual project limits can differ.</p>
      <details className="quota-table-details" open>
        <summary>Daily free allowance by operation</summary>
        <p>Maximum calls assume the entire relevant allowance is spent on that operation alone. These maxima cannot be added together. Each results page is another request. Some actions require OAuth and channel permissions.</p>
        <div className="quota-table-wrap">
          <table className="quota-table">
            <thead><tr><th>Operation</th><th>Cost per call</th><th>Max calls / day</th></tr></thead>
            <tbody>
              {quotaOperations.map(([name, method, cost, bucket]) => (
                <tr key={method}>
                  <td>{name}<small>{method}</small></td>
                  <td>{cost} {bucket ? 'bucket unit' : cost === 1 ? 'unit' : 'units'}</td>
                  <td>{dailyMaximum(cost, bucket)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>OAuth permissions and testing</summary>
        <ul>
          <li>Read-only access supports channel and video information. Upload access permits publishing to the authorized channel.</li>
          <li>External apps in Testing can have up to 100 test users. YouTube refresh tokens generally expire after 7 days in Testing.</li>
          <li>MomentGrid's email allowlist and Google's test-user settings are separate.</li>
        </ul>
      </details>
      <p>These are documented default free allowances, not live usage. Invalid requests also consume quota. MomentGrid does not yet track remaining units.</p>
      <div className="quota-links">
        <a href="https://console.cloud.google.com/apis/api/youtube.googleapis.com/quotas" target="_blank" rel="noreferrer">View actual Google Cloud quota</a>
        <a href="https://developers.google.com/youtube/data/determine_quota_cost" target="_blank" rel="noreferrer">Quota documentation</a>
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
