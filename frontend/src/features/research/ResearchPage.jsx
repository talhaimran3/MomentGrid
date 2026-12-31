import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getAIProviders, getAIUsage, approvedTaskChain, searchResearchVideos,
  startResearchRun, getResearchRuns, getResearchRun, getDiscoveryHistory, addManualDiscovery, getResearchLibrary, saveResearchShortlist, saveResearchObservations
} from '../../api/ai.js';
import CreativePatterns, { observationBrief } from './CreativePatterns.jsx';
import ApifyReview from './ApifyReview.jsx';
import ShortlistAnalysis, { ShortlistResult } from './ShortlistAnalysis.jsx';
import { AttemptHistory } from '../settings/AIUsageView.jsx';
import '../settings/ai-models.css';
import './research.css';

const number = value => value == null ? '—' : BigInt(value).toLocaleString();
const active = run => ['queued', 'running'].includes(run?.status);

function durationSeconds(duration) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration || '');
  if (!match) return null;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}

function durationLabel(duration) {
  const seconds = durationSeconds(duration);
  if (seconds == null) return duration || 'Unknown';
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function VideoCard({ video, selected, disabled, onToggle, analysisActions }) {
  const [snapshots, setSnapshots] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const [historyBusy, setHistoryBusy] = useState(false);

  async function showHistory() {
    if (snapshots) { setSnapshots(null); return; }
    setHistoryBusy(true);
    setHistoryError('');
    try {
      const data = await getDiscoveryHistory(video.id);
      setSnapshots(data.snapshots);
    } catch (err) { setHistoryError(err.message); }
    finally { setHistoryBusy(false); }
  }
  return <article className="mg-research-video">
    <a className="mg-research-thumb" href={video.url || 'https://www.youtube.com/watch?v=' + video.id} target="_blank" rel="noreferrer">
      {video.thumbnail ? <img src={video.thumbnail} alt="" loading="lazy"/> : <span className="mg-research-thumb-fallback">{video.platform || 'YouTube'} video</span>}
      <span>{durationLabel(video.duration)}</span>
    </a>
    <div className="mg-research-video-content">
      <a className="mg-research-title" href={video.url || 'https://www.youtube.com/watch?v=' + video.id} target="_blank" rel="noreferrer">{video.title || 'Saved video reference'}</a>
      <small>{video.channel || video.author} · {video.publishedAt ? new Date(video.publishedAt).toLocaleDateString() : 'Date unavailable'}</small>
      <small className="mg-discovery-provenance">{video.verification === 'expired' ? 'API metadata expired · search again to refresh' : video.verification === 'manual-browser' ? 'User-entered · manual browser review' : video.verification === 'official' ? 'Official API · views and date verified' : 'Official API · incomplete statistics'}
        {video.checkedAt && ' · ' + new Date(video.checkedAt).toLocaleString()}</small>
      <div className="mg-research-metrics">
        <span><strong>{number(video.views)}</strong><small>Views</small></span>
        <span><strong>{number(video.likes)}</strong><small>Likes</small></span>
        <span><strong>{number(video.comments)}</strong><small>Comments</small></span>
      </div>
      <button type="button" className={selected ? 'mg-secondary-button is-selected' : 'mg-secondary-button'}
        onClick={() => onToggle(video)} disabled={disabled}>
        {selected ? 'Remove from shortlist' : '＋ Add to shortlist'}
      </button>
      <button type="button" className="mg-secondary-button" onClick={showHistory} disabled={historyBusy}>
        {historyBusy ? 'Loading…' : snapshots ? 'Hide statistics history' : 'Statistics history'}
      </button>
      {analysisActions}
      {historyError && <small role="alert">{historyError}</small>}
      {snapshots && <div className="mg-discovery-history">
        <small>Recorded snapshots · last 7 days</small>
        {snapshots.length ? snapshots.map(item => <div key={item.checkedAt}>
          <small>{new Date(item.checkedAt).toLocaleString()}</small>
          <span>{number(item.views)} views · {number(item.likes)} likes · {number(item.comments)} comments</span>
        </div>) : <small>No recorded snapshots yet.</small>}
      </div>}
    </div>
  </article>;
}

function ChannelCard({ channel }) {
  return <article className="mg-research-channel">
    <div className="mg-research-channel-avatar">{(channel.title || 'C').charAt(0).toUpperCase()}</div>
    <div className="mg-research-channel-main">
      <a className="mg-research-title" href={'https://www.youtube.com/channel/' + channel.id} target="_blank" rel="noreferrer">{channel.title}</a>
      <small>Created {channel.publishedAt ? new Date(channel.publishedAt).toLocaleDateString() : 'Date unavailable'}</small>
      <div className="mg-research-channel-stats">
        <span><strong>{number(channel.subscribers)}</strong><small>Subscribers</small></span>
        <span><strong>{number(channel.views)}</strong><small>Views</small></span>
        <span><strong>{number(channel.videos)}</strong><small>Videos</small></span>
      </div>
    </div>
    <a className="mg-secondary-button" href={'https://www.youtube.com/channel/' + channel.id} target="_blank" rel="noreferrer">Open channel ↗</a>
  </article>;
}

function RunStatus({ status }) {
  const label = status === 'completed' ? 'Completed' : status === 'failed' ? 'Failed' :
    status === 'running' ? 'Running' : status === 'queued' ? 'Queued' : status || 'Unknown';
  return <span className={'mg-research-status is-' + (status || 'unknown')}>{label}</span>;
}

export default function ResearchPage() {
  const [manual, setManual] = useState({ url: '', title: '', author: '', views: '', likes: '', comments: '', publishedAt: '' });
  const [manualVideos, setManualVideos] = useState([]);
  const [records, setRecords] = useState([]);
  const [reviewed, setReviewed] = useState(false);
  const [platform, setPlatform] = useState('all');
  const [type, setType] = useState('video');
  const [channels, setChannels] = useState([]);
  const [page, setPage] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState('viewCount');
  const [days, setDays] = useState(7);
  const [region, setRegion] = useState('');
  const [minimumViews, setMinimumViews] = useState('0');
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [shortOnly, setShortOnly] = useState(false);
  const [videos, setVideos] = useState([]);
  const [checkedAt, setCheckedAt] = useState('');
  const [resultQuery, setResultQuery] = useState('');
  const [shortlist, setShortlist] = useState([]);
  const [selectedReferences, setSelectedReferences] = useState([]);
  const [analysisReferences, setAnalysisReferences] = useState([]);
  const [historyFilter, setHistoryFilter] = useState('');
  const [filteredRuns, setFilteredRuns] = useState([]);
  const [tab, setTab] = useState('discover');
  const [csrf, setCsrf] = useState('');
  const [chain, setChain] = useState([]);
  const [mode, setMode] = useState('strategy');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);
  const [runs, setRuns] = useState([]);
  const [runId, setRunId] = useState('');
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [routingError, setRoutingError] = useState('');
  const [historyError, setHistoryError] = useState('');

  async function refreshLibrary() {
    const { records: saved } = await getResearchLibrary();
    setRecords(saved);
    setManualVideos(saved.map(record => record.video));
    const selected = saved.filter(record => record.shortlisted).map(record => record.video);
    setShortlist(selected);
    setSelectedReferences(previous => previous.filter(id => selected.some(video => video.id === id)));
    setAnalysisReferences(previous => previous.filter(id => selected.some(video => video.id === id)));
  }

  async function saveObservations(videoId, observations) {
    const result = await saveResearchObservations({ videoId, observations }, csrf);
    setRecords(old => old.map(row => row.videoId === videoId ? { ...row, observations: result.observations } : row));
  }

  function preparePatterns(brief) {
    setTopic(topic || resultQuery);
    setNotes(brief.slice(0, 2500));
    setMode('optimization');
    setConsent(false);
    setTab('create');
  }

  function studioPlan(draft = '') {
    const observationText = observationBrief(records.filter(row => row.shortlisted));
    return { name: (draft ? run.topic : topic || resultQuery || 'Research project').slice(0, 80),
      researchBrief: (draft || observationText).slice(0, 20000) };
  }

  async function addManual(event) {
    event.preventDefault();
    setError('');
    try {
      await addManualDiscovery({ ...manual, reviewed }, csrf);
      setReviewed(false);
      await refreshLibrary();
      setTab('library');
    } catch (err) { setError(err.message); }
  }

  async function loadChain() {
    setConsent(false);
    try {
      const data = await getAIUsage();
      setChain(approvedTaskChain(data.policy, 'research'));
      setRoutingError('');
    } catch (err) { setRoutingError(err.message); }
  }

  async function refreshRuns() {
    try {
      const data = await getResearchRuns();
      setRuns(data.runs || []);
      setRunId(previous => previous || data.runs?.[0]?.id || '');
      setHistoryError('');
    } catch (err) { setHistoryError(err.message); }
  }

  useEffect(() => {
    getAIProviders().then(data => setCsrf(data.csrfToken)).catch(err => setError(err.message));
    refreshLibrary().catch(err => setError(err.message));
    loadChain();
    refreshRuns();
  }, []);

  useEffect(() => {
    if (!runId) { setRun(null); return; }
    setRun(null);
    let alive = true;
    let timer;
    async function poll() {
      try {
        const data = await getResearchRun(runId);
        if (alive) {
          setRun(data);
          setHistoryError('');
          if (!active(data)) {
            setRuns(previous => previous.map(item => item.id === data.id ? data : item));
            setFilteredRuns(previous => previous.map(item => item.id === data.id ? data : item));
          }
          else timer = setTimeout(poll, 5000);
        }
      } catch (err) {
        if (alive) {
          setHistoryError(err.message);
          timer = setTimeout(poll, 10000);
        }
      }
    }
    poll();
    return () => { alive = false; clearTimeout(timer); };
  }, [runId]);

  useEffect(() => {
    if (!active(run)) return;
    const timer = setInterval(refreshRuns, 15000);
    return () => clearInterval(timer);
  }, [run?.status]);

  async function search(event, next = false) {
    event?.preventDefault();
    if (busy) return;
    setBusy('search');
    setError('');
    try {
      const filters = next ? submitted : {
        query, type, order, days, region: region.trim().toUpperCase(),
        platform: 'youtube', minimumViews: type === 'video' ? minimumViews : '0',
        verifiedOnly: type === 'video' && verifiedOnly
      };
      const data = await searchResearchVideos({
        ...filters, ...(next ? { pageToken: page } : {})
      }, csrf);
      setSubmitted(filters);
      setPage(data.nextPageToken);
      setVideos(data.videos || []);
      setChannels(data.channels || []);
      setCheckedAt(data.checkedAt);
      setResultQuery(filters.query.trim());
      if (!topic.trim()) setTopic(filters.query.trim());
      setTab('discover');
      await refreshLibrary();
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }

  async function toggle(video) {
    const shortlisted = !shortlist.some(item => item.id === video.id);
    if (shortlisted && shortlist.length >= 25) return;
    try {
      await saveResearchShortlist({ videoId: video.id, shortlisted }, csrf);
      await refreshLibrary();
    } catch (err) { setError(err.message); }
  }

  function openAnalysis(ids) {
    setAnalysisReferences(ids);
    setError('');
  }

  async function startShortlistAnalysis(input) {
    if (busy) return;
    setBusy('shortlist-analysis');
    setError('');
    try {
      const result = await startResearchRun({ ...input, chain, consent: true, mode: 'shortlist' }, csrf);
      setAnalysisReferences([]);
      setHistoryFilter('');
      setRun(null);
      setRunId(result.id);
      await refreshRuns();
      setTab('history');
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }

  async function viewReferenceHistory(videoId) {
    setError('');
    try {
      const data = await getResearchRuns(videoId);
      setFilteredRuns(data.runs || []);
      setHistoryFilter(videoId);
      setRunId(data.runs?.[0]?.id || '');
      setTab('history');
    } catch (err) { setError(err.message); }
  }

  async function analyze(event) {
    event.preventDefault();
    if (busy || !consent) return;
    setBusy('analysis');
    setError('');
    try {
      const result = await startResearchRun({
        topic: topic.trim(), notes, chain, consent, mode
      }, csrf);
      setHistoryFilter('');
      setRun(null);
      setRunId(result.id);
      setConsent(false);
      await refreshRuns();
      setTab('history');
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }

  const visible = tab === 'shortlist' ? shortlist : tab === 'library' ? manualVideos.filter(video => platform === 'all' || (video.platform || 'youtube') === platform) : videos.filter(video =>
    !shortOnly || (durationSeconds(video.duration) !== null && durationSeconds(video.duration) <= 180)
  );
  const discoveredCount = submitted?.type === 'channel' ? channels.length : videos.length;
  const activeRuns = runs.filter(active).length;
  const analysisRecords = analysisReferences.map(id => records.find(row => row.videoId === id)).filter(Boolean);
  const historyRuns = historyFilter ? filteredRuns : runs;
  const analysisDisabled = !csrf || !!busy || active(run) || runs.some(active);
  const tabs = [
    { id: 'discover', label: 'Discover', detail: 'Find videos and channels', count: discoveredCount || null },
    { id: 'library', label: 'Library', detail: 'Saved references', count: records.length },
    { id: 'shortlist', label: 'Shortlist', detail: 'Save ideas to review', count: shortlist.length },
    { id: 'patterns', label: 'Patterns', detail: 'Review creative choices' },
    { id: 'create', label: 'Create with AI', detail: 'Prepare original content' },
    { id: 'history', label: 'History', detail: 'Previous research runs', count: runs.length || null }
  ];

  return <div className="mg-ai mg-research">
    <header className="mg-ai-heading mg-research-heading">
      <div>
        <h1>Research</h1>
        <p>Find public videos, evaluate creative patterns and develop original content.</p>
      </div>
      <Link className="mg-secondary-button" to="/ai-models?tab=usage">AI models & usage ↗</Link>
    </header>

    <section className="mg-research-overview" aria-label="Research overview">
      <article><span>Videos discovered</span><strong>{number(discoveredCount)}</strong><small>{checkedAt ? 'Latest search results' : 'Run a YouTube search to begin'}</small></article>
      <article><span>Shortlisted ideas</span><strong>{shortlist.length} <small>/ 25</small></strong><small>Saved shortlist</small></article>
      <article><span>Research runs</span><strong>{runs.length}</strong><small>Recent AI analyses</small></article>
      <article><span>In progress</span><strong>{activeRuns}</strong><small>Queued or running</small></article>
    </section>

    <nav className="mg-research-workflow" aria-label="Research workflow">
      {tabs.map(item => <button type="button" key={item.id}
        className={'mg-research-workflow-step' + (tab === item.id ? ' is-active' : '')}
        aria-current={tab === item.id ? 'page' : undefined}
        onClick={() => setTab(item.id)}>
        <span className="mg-research-step-copy"><strong>{item.label}</strong></span>
        {item.count !== undefined && item.count !== null && <span className="mg-research-step-count">{item.count}</span>}
      </button>)}
    </nav>

    {error && <p className="mg-ai-error" role="alert">{error}</p>}
    {routingError && <p className="mg-ai-error" role="alert">AI routing: {routingError}</p>}
    {historyError && <p className="mg-ai-error" role="alert">Research history: {historyError}</p>}

    {tab === 'discover' && <>
      <form className="mg-ai-panel mg-research-search-panel" onSubmit={search}>
        <div className="mg-ai-section-heading">
          <div><span className="mg-research-panel-kicker">STEP 01 / DISCOVER</span><h2>Search YouTube</h2><p>Search public YouTube videos and channels using the official YouTube Data API.</p></div>
          <span className="mg-research-source-label">PUBLIC YOUTUBE DATA</span>
        </div>
        <div className="mg-research-search">
          <label className="mg-ai-field">Search type
            <select value={type} onChange={event => setType(event.target.value)}>
              <option value="video">Videos</option><option value="channel">Channels</option>
            </select>
          </label>
          <label className="mg-ai-field mg-research-query-field">Keyword or hashtag
            <input value={query} onChange={event => setQuery(event.target.value)} maxLength={150}
              placeholder="e.g. gaming highlights or #football" required/>
          </label>
          <label className="mg-ai-field">Uploaded
            <select disabled={type === 'channel'} value={days} onChange={event => setDays(Number(event.target.value))}>
              {[[1,'Last 24 hours'],[7,'Last 7 days'],[30,'Last 30 days'],[90,'Last 90 days'],[365,'Last year'],[0,'Any time']].map(([id,label]) =>
                <option key={id} value={id}>{label}</option>
              )}
            </select>
          </label>
          <label className="mg-ai-field">Sort by
            <select value={order} onChange={event => setOrder(event.target.value)}>
              <option value="viewCount">Most viewed</option><option value="date">Newest</option><option value="relevance">Relevance</option>
            </select>
          </label>
          <label className="mg-ai-field">Region
            <input value={region} onChange={event => setRegion(event.target.value.toUpperCase())}
              maxLength={2} pattern="[A-Za-z]{2}" placeholder="US / GB / PK"/>
          </label>
          <button type="submit" className="mg-primary-button" disabled={!csrf || !query.trim() || !!busy}>
            {busy === 'search' ? 'Searching…' : 'Search YouTube ↗'}
          </button>
        </div>
        <div className="mg-research-search-footer">
          <label className="mg-ai-field">Minimum views
            <select disabled={type === 'channel'} value={minimumViews} onChange={event => setMinimumViews(event.target.value)}>
              {['0','10000','100000','1000000','10000000'].map(value => <option key={value} value={value}>{value === '0' ? 'Any' : number(value)}</option>)}
            </select>
          </label>
          <label className="mg-ai-check"><input type="checkbox" disabled={type === 'channel'} checked={verifiedOnly} onChange={event => setVerifiedOnly(event.target.checked)}/> Verified views and publication date only</label>
          <label className="mg-ai-check"><input type="checkbox" checked={shortOnly} onChange={event => setShortOnly(event.target.checked)}/> Up to 3 minutes (not a verified Shorts classification)</label>
          <small>Filters apply to each returned page; search is not exhaustive. Requests use your connected YouTube Data API quota.</small>
        </div>
      </form>

      <details className="mg-ai-panel mg-research-manual-tools"><summary>Instagram & TikTok · manual post review / Apify import</summary>
      <ApifyReview onReview={url => { setManual({ url, title: '', author: '', views: '', likes: '', comments: '', publishedAt: '' }); setReviewed(false); document.getElementById('manual-research')?.scrollIntoView({ behavior: 'smooth' }); }}/>
      <form id="manual-research" className="mg-ai-panel" onSubmit={addManual}>
        <h2>Add Instagram or TikTok post</h2>
        <p>Review the original public post and enter its visible statistics. These are not API verified.</p>
        {Object.keys(manual).map(key => <label className="mg-ai-field" key={key}>{key}
          <input type={key === 'publishedAt' ? 'date' : key === 'url' ? 'url' : 'text'} required={key === 'url' || key === 'views'} value={manual[key]} onChange={event => { setManual(previous => ({ ...previous, [key]: event.target.value })); setReviewed(false); }}/>
        </label>)}
        <label className="mg-ai-check"><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)}/> I checked the original public post and entered its visible whole-number statistics.</label>
        <button className="mg-primary-button" disabled={!csrf || !reviewed}>Add research result</button>
      </form>
      </details>
      <section className="mg-ai-panel mg-research-results-panel">
        <div className="mg-ai-section-heading">
          <div><span className="mg-research-panel-kicker">RESULTS</span><h2>{submitted ? 'Search results' : 'Start with a topic'}</h2>
            <p>{checkedAt ? (submitted?.type === 'channel' ? channels.length : visible.length) + ' results for “' + resultQuery + '” · checked ' + new Date(checkedAt).toLocaleString() : 'Search public YouTube content to find ideas worth investigating.'}</p>
          </div>
          {shortlist.length > 0 && <button type="button" className="mg-secondary-button" onClick={() => setTab('shortlist')}>Review shortlist ({shortlist.length}) →</button>}
        </div>

        {submitted?.type === 'channel' && channels.length > 0 && <div className="mg-research-channel-list">{channels.map(channel => <ChannelCard key={channel.id} channel={channel}/>)}</div>}
        {submitted?.type !== 'channel' && visible.length > 0 && <div className="mg-research-videos">{visible.map(video =>
          <VideoCard key={video.id} video={video} selected={shortlist.some(item => item.id === video.id)}
            disabled={shortlist.length >= 25 && !shortlist.some(item => item.id === video.id)} onToggle={toggle}/>
        )}</div>}
        {(submitted?.type === 'channel' ? !channels.length : !visible.length) &&
          <div className="mg-research-empty"><span>⌕</span><strong>{submitted ? 'No results for these filters' : 'Your next idea starts here'}</strong>
            <p>{submitted ? 'Try a broader keyword, another upload window or a different region.' : 'Enter a keyword or hashtag above to discover public videos and channels.'}</p>
          </div>}
        {submitted?.type === 'video' && page && <div className="mg-research-pagination">
          <small>More results are available. Each page uses another YouTube search request.</small>
          <button type="button" className="mg-secondary-button" disabled={!!busy || !csrf} onClick={() => search(null, true)}>Load next page →</button>
        </div>}
        <p className="mg-research-disclaimer">Source: <a href="https://www.youtube.com/" target="_blank" rel="noreferrer">YouTube</a> Data API · <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">Terms</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Privacy</a>. Counts are snapshots and may be missing. Most-viewed results are not a certified trending chart or a prediction of future performance. Verification means direct official API values, not an independent comparison with the public webpage. Snapshots expire after seven days.</p>
      </section>
    </>}

    {tab === 'library' && <section className="mg-ai-panel mg-research-results-panel">
      <h2>Research library</h2><p>Saved references, separate from the current search. API statistics expire after seven days.</p>
      <label className="mg-ai-field">Platform
        <select value={platform} onChange={event => setPlatform(event.target.value)}>
          <option value="all">All platforms</option><option value="youtube">YouTube</option><option value="instagram">Instagram</option><option value="tiktok">TikTok</option>
        </select>
      </label>
      {visible.length ? <div className="mg-research-videos">{visible.map(video =>
        <VideoCard key={video.id} video={video} selected={shortlist.some(item => item.id === video.id)}
          disabled={shortlist.length >= 25 && !shortlist.some(item => item.id === video.id)} onToggle={toggle}/>
      )}</div> : <p>No saved references for this platform.</p>}
    </section>}
    {tab === 'patterns' && <CreativePatterns records={records.filter(row => row.shortlisted)} csrf={csrf}
      onSave={saveObservations} onPrepare={preparePatterns}/>}

    {tab === 'shortlist' && <section className="mg-ai-panel mg-research-results-panel">
      <div className="mg-ai-section-heading">
        <div><h2>Shortlist</h2><p>{shortlist.length} saved references · {selectedReferences.length} selected for analysis</p></div>
        <div className="mg-ai-actions">
          <button type="button" className="mg-secondary-button" onClick={() => setTab('patterns')}>Creative observations</button>
          <button type="button" className="mg-secondary-button" disabled={!shortlist.length} onClick={() => setSelectedReferences(selectedReferences.length === shortlist.length ? [] : shortlist.map(video => video.id))}>{selectedReferences.length === shortlist.length && shortlist.length ? 'Clear selection' : 'Select all'}</button>
          <button type="button" className="mg-primary-button" disabled={!selectedReferences.length || analysisDisabled} onClick={() => openAnalysis(selectedReferences)}>Analyze selected</button>
          <button type="button" className="mg-secondary-button" disabled={!shortlist.length || analysisDisabled} onClick={() => openAnalysis(shortlist.map(video => video.id))}>Analyze all</button>
        </div>
      </div>
      {(active(run) || runs.some(active)) && <p role="status">An AI research run is already queued or running. Open History to view it.</p>}
      {shortlist.length ? <div className={'mg-shortlist-workspace' + (analysisRecords.length ? ' has-analysis' : '')}>
        <div className="mg-shortlist-list">{shortlist.map(video => <VideoCard key={video.id} video={video} selected disabled={false} onToggle={toggle}
          analysisActions={<div className="mg-shortlist-card-actions">
            <label className="mg-ai-check"><input type="checkbox" checked={selectedReferences.includes(video.id)} onChange={event => setSelectedReferences(old => event.target.checked ? [...old, video.id] : old.filter(id => id !== video.id))}/> Select for analysis</label>
            <button type="button" className="mg-primary-button" disabled={analysisDisabled} onClick={() => openAnalysis([video.id])}>Analyze with AI</button>
            <button type="button" className="mg-secondary-button" onClick={() => viewReferenceHistory(video.id)}>Saved analyses</button>
          </div>}/>
        )}</div>
        {analysisRecords.length > 0 && <ShortlistAnalysis key={analysisReferences.join('|')} records={analysisRecords} initialTopic={topic || resultQuery} chain={chain}
          disabled={analysisDisabled} busy={busy === 'shortlist-analysis'} onSubmit={startShortlistAnalysis}
          onCancel={() => setAnalysisReferences([])} onPatterns={() => setTab('patterns')}/>}
      </div> : <div className="mg-research-empty"><strong>Your shortlist is empty</strong><p>Save videos from Discover or Library to compare their creative choices.</p>
        <button type="button" className="mg-primary-button" onClick={() => setTab('discover')}>Discover videos</button>
      </div>}
      {shortlist.length > 0 && <div className="mg-ai-actions">
        <Link className="mg-secondary-button" to="/studio?mode=Ranking%20Videos" state={studioPlan()}>Open Ranking Studio</Link>
        <Link className="mg-secondary-button" to="/studio?mode=AI%20Clipping" state={studioPlan()}>Open Clipping Studio</Link>
        <small>Analyze authorized footage and audio in Studio. Research AI uses your observations only.</small>
      </div>}
    </section>}

    {tab === 'create' && <div className="mg-research-create-layout">
      <form className="mg-ai-panel mg-research-brief-form" onSubmit={analyze}>
        <div><span className="mg-research-panel-kicker">STEP 03 / CREATE</span><h2>Prepare original content</h2>
          <p>Give the AI your topic and original observations. Use your shortlist as a reference while writing the brief.</p>
        </div>
        <label className="mg-ai-field">Content task
          <select value={mode} onChange={event => { setMode(event.target.value); setConsent(false); }}>
            <option value="strategy">Original content strategy</option>
            <option value="facts">Facts script from supplied evidence</option>
            <option value="planner">Seven-day production plan</option>
            <option value="optimization">Improve strategy from my observations</option>
          </select>
        </label>
        <label className="mg-ai-field">Topic
          <input required maxLength={150} value={topic} onChange={event => { setTopic(event.target.value); setConsent(false); }}
            placeholder="What should the content be about?"/>
        </label>
        <label className="mg-ai-field">Your observations and source evidence
          <textarea maxLength={2500} rows={7} value={notes} onChange={event => { setNotes(event.target.value); setConsent(false); }}
            placeholder="Add your original takeaways, verified facts, audience, angle and preferred style. Do not paste competitor API statistics."/>
        </label>
        <div className="mg-research-brief-footer">
          <span>{shortlist.length} shortlist references selected</span>
          <button type="button" className="mg-secondary-button" onClick={() => setTab('shortlist')}>Review shortlist</button>
        </div>
        <label className="mg-ai-check mg-research-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/>
          Share my topic and notes with these AI models in this order if needed.</label>
        <button className="mg-primary-button" disabled={!csrf || !chain.length || !consent || !topic.trim() || !!busy || active(run) || runs.some(active)}>
          {busy === 'analysis' ? 'Preparing draft…' : 'Generate original draft ↗'}
        </button>
        {(active(run) || runs.some(active)) && <small>Another research run is queued or running. Wait for it to finish before starting a new one.</small>}
      </form>

      <aside className="mg-research-create-aside">
        <section className="mg-ai-panel">
          <span className="mg-research-panel-kicker">AI ROUTING</span><h3>Approved model chain</h3>
          {chain.length ? <div className="mg-research-chain">{chain.map((item,index) => <div key={item.provider + item.model}>
            <span>{index === 0 ? 'PRIMARY' : 'FALLBACK ' + index}</span><strong>{item.provider}</strong><small>{item.model}</small>
          </div>)}</div> : <p className="mg-ai-empty">Configure a free text model chain before generating content.</p>}
          <div className="mg-ai-actions"><Link to="/ai-models?tab=usage">Configure fallback chain ↗</Link>
            <button type="button" className="mg-secondary-button" onClick={loadChain}>Refresh chain</button></div>
        </section>
        <section className="mg-ai-panel mg-research-guidance">
          <span className="mg-research-panel-kicker">WHAT AI RECEIVES</span><h3>Your brief, not copied videos</h3>
          <p>MomentGrid sends the topic and notes you enter to the approved AI chain. YouTube search results, shortlist items and their API metrics are not automatically included in the AI request.</p>
          <p>AI output is a draft. Check factual claims, source permissions and originality before producing or publishing content.</p>
        </section>
      </aside>
    </div>}

    {tab === 'history' && <div className="mg-research-history-layout">
      <section className="mg-ai-panel mg-research-run-list">
        <div><span className="mg-research-panel-kicker">YOUR WORK</span><h2>Research history</h2><p>Open a previous analysis or check one that is still running.</p></div>
        {historyRuns.length ? historyRuns.map(item => <button type="button" key={item.id}
          className={'mg-research-run-item' + (runId === item.id ? ' is-selected' : '')}
          onClick={() => setRunId(item.id)}>
          <span className="mg-research-run-item-top"><RunStatus status={item.status}/><small>{new Date(item.createdAt).toLocaleDateString()}</small></span>
          <strong>{item.topic}</strong><small>{item.mode || 'Research analysis'}</small>
        </button>) : <div className="mg-research-empty"><strong>No research runs yet</strong><p>Generate your first original content draft to see it here.</p>
          <button type="button" className="mg-primary-button" onClick={() => setTab('create')}>Create with AI</button></div>}
        {historyFilter && <button type="button" className="mg-secondary-button" onClick={() => { setHistoryFilter(''); setRunId(runs[0]?.id || ''); }}>Show all research runs</button>}
        <button type="button" className="mg-secondary-button" onClick={() => historyFilter ? viewReferenceHistory(historyFilter) : refreshRuns()} disabled={!!busy}>Refresh history</button>
      </section>

      <section className="mg-ai-panel mg-research-run-detail">
        {run ? <>
          <div className="mg-ai-section-heading"><div><span className="mg-research-panel-kicker">RESEARCH RESULT</span><h2>{run.topic}</h2>
            <p>{run.mode || 'Research analysis'} · {run.createdAt ? new Date(run.createdAt).toLocaleString() : ''}</p></div><RunStatus status={run.status}/></div>
          {active(run) && <div className="mg-research-progress"><span/><span>AI analysis is running. This page checks for updates automatically.</span></div>}
          <AttemptHistory attempts={run.attempts || []}/>
          {run.error && <p className="mg-ai-error" role="alert">{run.error}</p>}
          {run.result && run.mode === 'shortlist' && <ShortlistResult run={run} records={records}/>}
          {run.result && run.mode !== 'shortlist' && <><div className="mg-research-output">{run.result}</div>
            <p className="mg-research-disclaimer">AI-generated suggestions, not verified performance data. Review facts and originality before production.</p>
            <div className="mg-ai-actions"><Link to="/planner" state={{ title: run.topic, draft: run.result }}>Review in Content Planner ↗</Link>
              <Link to="/studio?mode=Ranking%20Videos" state={studioPlan(run.result)}>Open Ranking Studio ↗</Link>
              <Link to="/studio?mode=AI%20Clipping" state={studioPlan(run.result)}>Open Clipping Studio ↗</Link>
              <Link to="/studio?mode=Faceless%20Content" state={studioPlan(run.result)}>Open Faceless Studio ↗</Link></div></>}
          {!run.result && !run.error && !active(run) && <p className="mg-ai-empty">This run has no generated result.</p>}
        </> : <div className="mg-research-empty"><span>↗</span><strong>Select a research run</strong><p>Choose an item from your history to inspect its status, model attempts and generated result.</p></div>}
      </section>
    </div>}
  </div>;
}
