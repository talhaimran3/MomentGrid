import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAIProviders, getAIUsage, approvedTaskChain, searchResearchVideos, startResearchRun, getResearchRuns, getResearchRun } from '../../api/ai.js';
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

export default function ResearchPage() {
  const [type, setType] = useState('video');
  const [channels, setChannels] = useState([]);
  const [page, setPage] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState('viewCount');
  const [days, setDays] = useState(7);
  const [region, setRegion] = useState('');
  const [shortOnly, setShortOnly] = useState(false);
  const [videos, setVideos] = useState([]);
  const [checkedAt, setCheckedAt] = useState('');
  const [resultQuery, setResultQuery] = useState('');
  const [shortlist, setShortlist] = useState([]);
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
  async function loadChain() {
    setConsent(false);
    try { const data = await getAIUsage(); setChain(approvedTaskChain(data.policy, 'research')); setRoutingError(''); }
    catch (err) { setRoutingError(err.message); }
  }
  async function refreshRuns() {
    try {
      const data = await getResearchRuns();
      setRuns(data.runs);
      setRunId(previous => previous || data.runs[0]?.id || '');
    } catch (err) { setRoutingError(err.message); }
  }
  useEffect(() => {
    getAIProviders().then(data => setCsrf(data.csrfToken)).catch(err => setError(err.message));
    loadChain(); refreshRuns();
  }, []);
  useEffect(() => {
    if (!runId) return;
    let alive = true;
    let timer;
    async function poll() {
      try {
        const data = await getResearchRun(runId);
        if (alive) {
          setRun(data);
          if (!active(data)) setRuns(previous => previous.map(item => item.id === data.id ? data : item));
          else timer = setTimeout(poll, 5000);
        }
      } catch (err) { if (alive) { setRoutingError(err.message); timer = setTimeout(poll, 10000); } }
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
    setBusy('search'); setError('');
    try {
      const filters = next ? submitted : { query, type, order, days, region: region.trim().toUpperCase() };
      const data = await searchResearchVideos({ ...filters, ...(next ? { pageToken: page } : {}) }, csrf);
      setSubmitted(filters); setPage(data.nextPageToken);
      setVideos(data.videos || []); setChannels(data.channels || []);
      setCheckedAt(data.checkedAt); setResultQuery(filters.query.trim());
      if (!topic.trim()) setTopic(query.trim());
      setTab('discover');
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  function toggle(video) {
    setShortlist(previous => previous.some(v => v.id === video.id) ? previous.filter(v => v.id !== video.id) : [...previous, video].slice(0, 25));
  }
  async function analyze(event) {
    event.preventDefault();
    if (busy || !consent) return;
    setBusy('analysis'); setError('');
    try {
      const result = await startResearchRun({ topic: topic.trim(), notes, chain, consent, mode }, csrf);
      setRun(null); setRunId(result.id); setConsent(false); await refreshRuns();
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  const source = tab === 'shortlist' ? shortlist : videos;
  const visible = source.filter(video => !shortOnly || (durationSeconds(video.duration) !== null && durationSeconds(video.duration) <= 180));
  return <div className="mg-ai mg-research">
    <header className="mg-ai-heading"><div><h1>Research</h1><p>Find public YouTube videos, shortlist ideas and prepare original content with AI.</p></div><Link className="mg-secondary-button" to="/ai-models?tab=usage">AI usage & fallback</Link></header>
    <form className="mg-ai-panel" onSubmit={search}>
      <div className="mg-ai-section-heading"><div><h2>Discover videos and channels</h2><p>Search keywords or hashtags through your configured YouTube Data API connection. Each next page uses another search request.</p></div></div>
      <div className="mg-research-search">
        <label className="mg-ai-field">Search type<select value={type} onChange={e => setType(e.target.value)}><option value="video">Videos</option><option value="channel">Channels</option></select></label>
        <label className="mg-ai-field">Keyword or hashtag<input value={query} onChange={e => setQuery(e.target.value)} maxLength={150} placeholder="e.g. #gaming or football highlights" required/></label>
        <label className="mg-ai-field">Uploaded<select disabled={type === "channel"} value={days} onChange={e => setDays(Number(e.target.value))}>{[[1,'Last 24 hours'],[7,'Last 7 days'],[30,'Last 30 days'],[90,'Last 90 days'],[365,'Last year'],[0,'Any time']].map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label className="mg-ai-field">Sort by<select value={order} onChange={e => setOrder(e.target.value)}><option value="viewCount">Most viewed</option><option value="date">Newest</option><option value="relevance">Relevance</option></select></label>
        <label className="mg-ai-field">Region (optional)<input value={region} onChange={e => setRegion(e.target.value.toUpperCase())} maxLength={2} pattern="[A-Za-z]{2}" placeholder="US / GB / PK"/></label>
        <button type="submit" className="mg-primary-button" disabled={!csrf || !query.trim() || !!busy}>{busy === 'search' ? 'Searching…' : 'Search YouTube'}</button>
      </div>
      <label className="mg-ai-check"><input type="checkbox" checked={shortOnly} onChange={e => setShortOnly(e.target.checked)}/> Up to 3 minutes (not a verified Shorts classification)</label>
    </form>
    {error && <p className="mg-ai-error" role="alert">{error}</p>}
    <nav className="mg-ai-tabs" aria-label="Research sections">{[['discover','Search results'],['shortlist','Shortlist (' + shortlist.length + ')'],['strategy','AI strategy']].map(([id,label]) => <button key={id} className={tab === id ? 'selected' : ''} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</nav>
    {tab !== 'strategy' ? <section className="mg-ai-panel">
      <div className="mg-ai-section-heading"><div><h2>{tab === 'shortlist' ? 'Your review shortlist' : 'YouTube results'}</h2><p>{tab === 'shortlist' ? 'Saved for this page session only. No video is downloaded or reused automatically.' : checkedAt ? (submitted?.type === 'channel' ? channels.length : visible.length) + ' results matching “' + resultQuery + '” · fetched ' + new Date(checkedAt).toLocaleString() : 'Enter a topic to begin.'}</p></div>{shortlist.length > 0 && <button className="mg-secondary-button" onClick={() => setTab('strategy')}>Prepare strategy</button>}</div>
      {tab === 'discover' && channels.length > 0 && <div className="mg-research-videos">{channels.map(channel => <article className="mg-research-video" key={channel.id}><div className="mg-research-video-content">
        <a className="mg-research-title" href={'https://www.youtube.com/channel/' + channel.id} target="_blank" rel="noreferrer">{channel.title}</a>
        <small>Created {channel.publishedAt ? new Date(channel.publishedAt).toLocaleDateString() : '—'}</small>
        <div className="mg-research-metrics"><span>{number(channel.subscribers)} subscribers</span><span>{number(channel.views)} views</span><span>{number(channel.videos)} videos</span></div>
        </div></article>)}</div>}
      {visible.length === 0 && (tab === 'shortlist' || channels.length === 0) && <p className="mg-ai-empty">{checkedAt ? 'No videos match these filters.' : 'Search to see actual YouTube views, likes, comments and upload dates.'}</p>}
      <div className="mg-research-videos">{visible.map(video => <article key={video.id} className="mg-research-video">
        <a className="mg-research-thumb" href={'https://www.youtube.com/watch?v=' + video.id} target="_blank" rel="noreferrer">{video.thumbnail && <img src={video.thumbnail} alt="" loading="lazy"/>}<span>{durationLabel(video.duration)}</span></a>
        <div className="mg-research-video-content"><a className="mg-research-title" href={'https://www.youtube.com/watch?v=' + video.id} target="_blank" rel="noreferrer">{video.title}</a><small>{video.channel} · {video.publishedAt ? new Date(video.publishedAt).toLocaleString() : 'Date unavailable'}</small>
        <div className="mg-research-metrics"><span><strong>{number(video.views)}</strong><small>Views</small></span><span><strong>{number(video.likes)}</strong><small>Likes</small></span><span><strong>{number(video.comments)}</strong><small>Comments</small></span></div>
        <button className="mg-secondary-button" onClick={() => toggle(video)} disabled={shortlist.length >= 25 && !shortlist.some(v => v.id === video.id)}>{shortlist.some(v => v.id === video.id) ? 'Remove from shortlist' : 'Shortlist'}</button></div>
      </article>)}</div>
      {tab === 'discover' && page && <button className="mg-secondary-button" disabled={!!busy || !csrf} onClick={() => search(null, true)}>Next page</button>}
      <small>Source: <a href="https://www.youtube.com/" target="_blank" rel="noreferrer">YouTube</a> Data API. <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">Terms</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Privacy policy</a>. Counts are a snapshot and may be missing. Most-viewed search results are not a certified trending chart or prediction of future performance.</small>
    </section> : <div className="mg-ai-catalogue-layout">
      <form className="mg-ai-panel" onSubmit={analyze}>
        <h2>Prepare AI content</h2><label className="mg-ai-field">Task<select value={mode} onChange={e => {setMode(e.target.value);setConsent(false);}}><option value="strategy">Original content strategy</option><option value="facts">Facts script from supplied evidence</option><option value="planner">Seven-day production plan</option><option value="optimization">Improve strategy from my observations</option></select></label><p>Review the shortlist yourself and add your own observations. AI suggests original ideas from your topic and notes; it does not receive YouTube API metrics, download footage, verify permissions or publish.</p>
        {routingError && <p className="mg-ai-error" role="alert">{routingError}</p>}
        <label className="mg-ai-field">Topic<input required maxLength={150} value={topic} onChange={e => { setTopic(e.target.value); setConsent(false); }} placeholder="Your content topic"/></label>
        <label className="mg-ai-field">Your observations and preferences<textarea maxLength={2500} rows={5} value={notes} onChange={e => { setNotes(e.target.value); setConsent(false); }} placeholder="Your own takeaways, source evidence, audience and content style. Do not paste competitor API statistics."/></label>
        <h3>Approved AI chain</h3>
        {chain.length ? chain.map((item,i) => <div key={item.provider + item.model} className="mg-ai-callout"><small>{i === 0 ? 'Primary' : 'Fallback ' + i}</small><strong>{item.provider} · {item.model}</strong></div>) : <p className="mg-ai-empty">Configure a free text model chain first.</p>}
        <div className="mg-ai-actions"><Link to="/ai-models?tab=usage">Configure fallback chain</Link><button type="button" className="mg-secondary-button" onClick={loadChain}>Refresh chain</button></div>
        <label className="mg-ai-check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/> Share my topic and notes with these models in this order if needed.</label>
        <button className="mg-primary-button" disabled={!csrf || !chain.length || !consent || !topic.trim() || !!busy || active(run) || runs.some(active)}>{active(run) ? 'Analysis in progress…' : 'Generate draft'}</button>
      </form>
      <section className="mg-ai-panel"><h2>Analysis & history</h2>
        <label className="mg-ai-field">Research run<select value={runId} onChange={e => { setRun(null); setRunId(e.target.value); }}><option value="">Select a run</option>{runs.map(item => <option key={item.id} value={item.id}>{item.topic} · {item.status}</option>)}</select></label>
        {run && <><p role="status">{run.topic} · {run.status}</p><AttemptHistory attempts={run.attempts}/>
          {run.error && <p className="mg-ai-error" role="alert">{run.error}</p>}
          {run.result && <><div className="mg-research-output">{run.result}</div><small>AI-generated suggestions, not verified performance data. Review before creating content.</small><Link to="/planner" state={{ title: run.topic, draft: run.result }}>Review draft in Content Planner</Link> · <Link to="/studio">Open Studio to create your own video</Link></>}
        </>}
        {!run && <p className="mg-ai-empty">Authorize the strategy task to see the model, any fallback switches and the generated suggestions.</p>}
      </section>
    </div>}
  </div>;
}
