import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { workspaceRequest } from '../../api/workspace.js';
import { cancelJob, retryJob } from '../../api/studio.js';
import { startYoutubeAnalytics } from '../../api/auth.js';
import { getPublishing } from '../../api/publishing.js';
import '../settings/ai-models.css';

function useData(path, interval = 0) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  async function refresh() {
    try { setData(await workspaceRequest(path)); setError(''); }
    catch (e) { setError(e.message); }
  }
  useEffect(() => {
    refresh();
    if (interval) {
      const timer = setInterval(refresh, interval);
      return () => clearInterval(timer);
    }
  }, [path, interval]);
  return { data, error, refresh };
}
function Page({ title, description, refresh, error, children }) {
  return <div className="mg-ai"><header className="mg-ai-heading"><div><h1>{title}</h1><p>{description}</p></div>{refresh && <button className="mg-secondary-button" onClick={refresh}>Refresh</button>}</header>{error && <p role="alert" className="mg-ai-error">{error}</p>}{children}</div>;
}
export function MediaLibrary() {
  const { data, error, refresh } = useData('/media');
  const [filter, setFilter] = useState('');
  const [preview, setPreview] = useState(null);
  const [stockQuery,setStockQuery] = useState('');
  const [stock,setStock] = useState([]);
  const [stockBusy,setStockBusy] = useState(false);
  async function discover(e){
    e.preventDefault();setStockBusy(true);setActionError('');
    try{setStock((await workspaceRequest('/stock','POST',{query:stockQuery})).items);}
    catch(error){setActionError(error.message);}
    finally{setStockBusy(false);}
  }
  const [actionError, setActionError] = useState('');
  async function open(item) {
    setPreview(null); setActionError('');
    try {
      const result = await workspaceRequest('/media/' + item.projectId + '/' + item.id + '?jobId=' + encodeURIComponent(item.jobId));
      setPreview({ ...item, url: result.url });
    } catch (e) { setActionError(e.message); }
  }
  const items = (data?.items || []).filter(i => (i.label + ' ' + i.projectName + ' ' + i.kind).toLowerCase().includes(filter.toLowerCase()));
  return <Page title="Media Library" description="Private source media, generated narration and completed exports across your saved projects." refresh={refresh} error={error || actionError}>
    <section className="mg-ai-panel"><label className="mg-ai-field">Search media<input value={filter} onChange={e => setFilter(e.target.value)} placeholder="File, project or media type"/></label><Link to="/studio">Import in Studio</Link>
      {!data ? <p>Loading media…</p> : !items.length ? <p>No matching media.</p> : items.map(item => <div className="mg-project-row" key={item.projectId + item.jobId + item.id}><div><strong>{item.label}</strong><p>{item.projectName} · {item.kind} · {item.license || 'Rights not recorded'} · {item.size == null ? 'Size unavailable' : (item.size / 1048576).toFixed(1) + ' MiB'}</p></div><div><button className="mg-secondary-button" onClick={() => open(item)}>Preview</button> <Link to={'/studio?project=' + item.projectId}>Open project</Link></div></div>)}
    </section>
    <section className="mg-ai-panel"><h2>Licensed stock discovery</h2><p>Search Wikimedia Commons metadata for public-domain and selected Creative Commons photos or videos. Verify the licence, attribution and any other rights on the source page before importing. Nothing is downloaded automatically.</p>
      <form onSubmit={discover}><label className="mg-ai-field">Search stock media<input required maxLength={150} value={stockQuery} onChange={e=>setStockQuery(e.target.value)}/></label><button className="mg-secondary-button" disabled={stockBusy}>Find candidates</button></form>
      {stock.map(item=><div key={item.id} className="mg-project-row"><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a><small>{item.licence} · source-reported</small></div>)}
    </section>
    {preview && <section className="mg-ai-panel"><h2>{preview.label}</h2>{preview.kind.startsWith('video/') ? <video controls src={preview.url} style={{maxWidth:'100%',maxHeight:420}}/> : preview.kind.startsWith('audio/') ? <audio controls src={preview.url}/> : <img src={preview.url} alt={preview.label} style={{maxWidth:'100%',maxHeight:420}}/>}<p><a href={preview.url} target="_blank" rel="noreferrer">Open file</a> · Private link expires</p><button className="mg-secondary-button" onClick={() => setPreview(null)}>Close preview</button></section>}
  </Page>;
}
export function Processing() {
  const { data, error, refresh } = useData('/jobs', 15000);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  async function cancel(job) {
    setBusy(true); setActionError('');
    try { await cancelJob(job.projectId, job.id); await refresh(); }
    catch (e) { setActionError(e.message); }
    finally { setBusy(false); }
  }
  async function retry(job) {
    setBusy(true); setActionError('');
    try { await retryJob(job.projectId,job.id); await refresh(); }
    catch(e) { setActionError(e.message); }
    finally { setBusy(false); }
  }
  return <Page title="Processing" description="Track durable job state. Only waiting Studio jobs can be cancelled; uploads must never be retried blindly." refresh={refresh} error={error || actionError}>
    {!data ? <p>Loading jobs…</p> : <>
      <section className="mg-ai-panel"><h2>Studio jobs</h2>{!data.studio.length && <p>No jobs yet.</p>}{data.studio.map(job => <div className="mg-project-row" key={job.id}><div><strong>{job.label} · {job.kind}</strong><p>{job.status} · {job.progress}%</p>{job.error && <p>{job.error}</p>}</div><div>{job.kind === 'workflow' ? <Link to="/automation">Manage run</Link> : <>{job.status === 'waiting' && <button disabled={busy} onClick={() => cancel(job)}>Cancel</button>} {job.status === 'failed' && job.kind !== 'moments' && <button disabled={busy} onClick={() => retry(job)}>Retry unchanged job</button>} <Link to={'/studio?project=' + job.projectId + (job.groupId ? '&group='+job.groupId : '')}>{job.status === 'failed' ? 'Review and rerun in Studio' : 'Open Studio'}</Link></>}</div></div>)}</section>
      <section className="mg-ai-panel"><h2>Research</h2>{data.research.map(job => <div key={job.id}><p>{job.topic} · {job.status}</p>{job.error && <p>{job.error}</p>}</div>)}<Link to="/research">Open Research</Link></section>
      <section className="mg-ai-panel"><h2>Publishing</h2>{data.publishing.map(job => <p key={job.id}>{job.title} · {job.status} · Analysis: {job.analysisState}</p>)}<Link to="/publishing">Open Publishing</Link></section>
    </>}
  </Page>;
}
export function Approvals() {
  const [data,setData] = useState(null);
  const [error,setError] = useState('');
  async function refresh() { try { setData(await getPublishing()); setError(''); } catch(e) { setError(e.message); } }
  useEffect(() => { refresh(); }, []);
  const jobs = (data?.jobs || []).filter(job => ['DRAFT','PENDING_APPROVAL','APPROVED','FAILED'].includes(job.status));
  return <Page title="Approvals" description="Review publishing drafts. Rights, disclosure and explicit approval are required in Publishing." refresh={refresh} error={error}>
    <Link to="/automation">Review automated productions</Link>
    <section className="mg-ai-panel">{!data ? <p>Loading drafts…</p> : !jobs.length ? <p>No drafts awaiting review.</p> : jobs.map(job => <div className="mg-project-row" key={job.id}><div><strong>{job.title}</strong><p>{job.status} · {job.privacyStatus}</p></div><Link to={"/publishing?draft=" + encodeURIComponent(job.id)}>Review in Publishing</Link></div>)}<Link to="/publishing">Create or review drafts</Link></section>
  </Page>;
}
export function WorkspaceSettings() {
  return <Page title="Settings" description="Workspace resource limits and preferences. No paid fallback is enabled.">
    <section className="mg-ai-panel"><h2>AI and connections</h2><p><Link to="/ai-models?tab=usage">AI usage, model thresholds and fallback routing</Link></p><p><Link to="/connections">Provider credentials, free-tier confirmation and diagnostics</Link></p></section>
    <section className="mg-ai-panel"><h2>Existing Studio limits</h2><p>10 projects per workspace · 400 MiB/file · 500 MiB source media/project · 20 jobs/project · 10 minute timeline · 250 MiB exports/project.</p><p>These are application safety limits, not a guarantee of remaining vendor quota.</p></section>
  </Page>;
}

export function Analytics() {
  const { data, error, refresh } = useData('/analytics');
  const channel = data?.channel;
  const number = value => value == null ? 'Unavailable' : BigInt(value).toLocaleString();
  return <Page title="Analytics" description="Your connected YouTube channel, with recent per-video comparisons based on authorized Analytics data." refresh={refresh} error={error}>
    <section className="mg-ai-panel">{!data ? <p>Loading channel…</p> : !channel ? <p>Connect YouTube with read-only permission in <Link to="/connections">Connections</Link>.</p> : <>
      <h2>{channel.title}</h2><p>Channel views: {number(channel.views)} · Subscribers: {number(channel.subscribers)} · Public videos: {number(channel.videos)}</p><small>Source: YouTube Data API · {new Date(channel.checkedAt).toLocaleString()}</small>
      {!channel.analyticsAuthorized ? <div><p>Detailed watch-time reports require separate YouTube Analytics read-only authorization. Connect the same channel; your existing publishing permissions are retained.</p><button className="mg-secondary-button" onClick={startYoutubeAnalytics}>Authorize read-only Analytics</button></div> : channel.report && <div style={{overflowX:'auto'}}><h3>Daily reports: {channel.report.from} – {channel.report.to}</h3><table><thead><tr>{channel.report.columns.map(c => <th key={c.name}>{c.name}</th>)}</tr></thead><tbody>{channel.report.rows.map((row,i) => <tr key={i}>{row.map((cell,j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>}
      {channel.videoReport && <section className="mg-performance"><h3>Video performance · recent 30 days</h3>
        <p>Average percentage viewed is a comparison metric, not an audience retention curve. Videos with a small sample or different lengths may not be comparable.</p>
        {channel.videoReport.length ? <><div className="mg-table-scroll"><table><thead><tr><th>Video</th><th>Views</th><th>Watch minutes</th><th>Average seconds</th><th>Average viewed</th></tr></thead><tbody>
          {[...channel.videoReport].sort((a,b)=>b.averagePercentage-a.averagePercentage).map(video=><tr key={video.id}><td><a target="_blank" rel="noreferrer" href={'https://www.youtube.com/watch?v='+video.id}>{video.title}</a></td><td>{video.views}</td><td>{video.minutes}</td><td>{video.averageSeconds}</td><td>{video.averagePercentage}%</td></tr>)}
        </tbody></table></div><p>Compare the strongest and weakest videos with similar lengths and audiences. Review the opening hook, caption pacing and cut density; use these as hypotheses for the next draft, not guaranteed results.</p></> : <p>No per-video reports were returned.</p>}
      </section>}
      {channel.videoReportError && <p>{channel.videoReportError}</p>}
      {channel.reportError && <p role="alert">{channel.reportError} <button className="mg-secondary-button" onClick={startYoutubeAnalytics}>Reconnect Analytics</button></p>}
      <p><a href="https://studio.youtube.com/" target="_blank" rel="noreferrer">Open YouTube Studio</a> · <Link to="/research">Develop strategy from your own observations</Link></p>
    </>}</section>
  </Page>;
}
const emptyPlan = () => ({ title: '', notes: '', script: '', dueAt: '', status: 'idea', sources: [] });
export function Planner() {
  const { data, error, refresh } = useData('/plans');
  const location = useLocation();
  const [plan,setPlan] = useState(() => ({ ...emptyPlan(), title: location.state?.title?.slice(0,150) || '', script: location.state?.draft?.slice(0,10000) || '' }));
  const [sourceQuery,setSourceQuery] = useState('');
  const [sourceResults,setSourceResults] = useState([]);
  async function lookup() {
    setBusy(true); setActionError('');
    try { setSourceResults((await workspaceRequest('/sources','POST',{query:sourceQuery})).items); }
    catch(e) { setActionError(e.message); }
    finally { setBusy(false); }
  }
  const [selected,setSelected] = useState('');
  const [actionError,setActionError] = useState('');
  const [busy,setBusy] = useState(false);
  const [publications,setPublications] = useState([]);
  const [month,setMonth] = useState(()=>new Date().toISOString().slice(0,7));
  useEffect(()=>{getPublishing().then(data=>setPublications(data.jobs||[])).catch(()=>{});},[]);
  const [period,setPeriod] = useState('all');
  function patch(key,value) { setPlan(previous => ({ ...previous, [key]: value })); }
  function select(item) {
    setSelected(item.id);
    setPlan({ ...item, dueAt: item.dueAt ? item.dueAt.slice(0,10) : '' });
  }
  function reset() { setSelected(''); setPlan(emptyPlan()); }
  async function save(e) {
    e.preventDefault(); setBusy(true); setActionError('');
    try {
      await workspaceRequest('/plans' + (selected ? '/' + selected : ''), selected ? 'PUT' : 'POST', { ...plan, dueAt: plan.dueAt ? plan.dueAt + 'T00:00:00Z' : null });
      reset(); await refresh();
    } catch(e) { setActionError(e.message); } finally { setBusy(false); }
  }
  async function remove() {
    if (!selected || !window.confirm('Delete this content plan?')) return;
    setBusy(true);
    try { await workspaceRequest('/plans/' + selected,'DELETE'); reset(); await refresh(); }
    catch(e) { setActionError(e.message); } finally { setBusy(false); }
  }
  const today = new Date().toISOString().slice(0,10);
  const end = new Date(Date.now() + (period === 'week' ? 7 : 30) * 86400000).toISOString().slice(0,10);
  const visible = (data?.items || []).filter(item => period === 'all' || item.dueAt && item.dueAt.slice(0,10) >= today && item.dueAt.slice(0,10) <= end);
  const monthStart = new Date(month+'-01T00:00:00Z');
  const days = Number.isFinite(monthStart.getTime()) ? new Date(Date.UTC(monthStart.getUTCFullYear(),monthStart.getUTCMonth()+1,0)).getUTCDate() : 0;
  const calendar = Array.from({length:days},(_,i)=>{
    const date = month+'-'+String(i+1).padStart(2,'0');
    return {date,plans:(data?.items||[]).filter(p=>p.dueAt?.slice(0,10)===date),uploads:publications.filter(p=>p.scheduledAt?.slice(0,10)===date)};
  });
  return <Page title="Content Planner" description="Plan original content, review source evidence and prepare scripts. Due dates are reminders, not automatic publishing." refresh={refresh} error={error || actionError}>
    <section className="mg-ai-panel"><h2>Content calendar (UTC)</h2><label className="mg-ai-field">Month<input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></label>
      <div className="mg-content-calendar">{calendar.map(day=><div key={day.date}><strong>{day.date.slice(-2)}</strong>{day.plans.map(plan=><button key={plan.id} onClick={()=>select(plan)}>{plan.title}</button>)}{day.uploads.map(job=><Link key={job.id} to={'/publishing?draft='+encodeURIComponent(job.id)}>{job.title||'Scheduled upload'} · {job.status}</Link>)}</div>)}</div>
    </section>
    <div className="mg-ai-catalogue-layout">
      <section className="mg-ai-panel"><h2>Production queue</h2><label className="mg-ai-field">Period<select value={period} onChange={e => setPeriod(e.target.value)}><option value="all">All plans</option><option value="week">Next 7 days (UTC)</option><option value="month">Next 30 days (UTC)</option></select></label><button className="mg-secondary-button" onClick={reset}>New plan</button>
        {visible.map(item => <div className="mg-project-row" key={item.id}><button className="mg-secondary-button" onClick={() => select(item)}>{item.title}</button><small>{item.status} · {item.dueAt?.slice(0,10) || 'No due date'}</small></div>)}
        {!visible.length && <p>No plans in this period.</p>}
      </section>
      <form className="mg-ai-panel" onSubmit={save}><h2>{selected ? 'Edit plan' : 'New content plan'}</h2>
        <label className="mg-ai-field">Title<input required maxLength={150} value={plan.title} onChange={e => patch('title',e.target.value)}/></label>
        <label className="mg-ai-field">Due date (UTC)<input type="date" value={plan.dueAt} onChange={e => patch('dueAt',e.target.value)}/></label>
        <label className="mg-ai-field">Stage<select value={plan.status} onChange={e => patch('status',e.target.value)}>{['idea','research','production','review','ready'].map(s => <option key={s}>{s}</option>)}</select></label>
        <label className="mg-ai-field">Notes / visual shot plan<textarea rows={4} maxLength={4000} value={plan.notes} onChange={e => patch('notes',e.target.value)}/></label>
        <label className="mg-ai-field">Script or narration<textarea rows={5} maxLength={10000} value={plan.script} onChange={e => patch('script',e.target.value)}/></label>
        <h3>Facts and source evidence</h3>
        <label className="mg-ai-field">Find background sources (Wikipedia)<input maxLength={150} value={sourceQuery} onChange={e => setSourceQuery(e.target.value)} placeholder="Public topic only"/></label>
        <button type="button" className="mg-secondary-button" disabled={busy || !sourceQuery.trim()} onClick={lookup}>Find references</button>
        {sourceResults.map(source => <div key={source.url} className="mg-ai-callout"><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a><small>Background reference, not verified evidence. Check cited primary sources.</small><button type="button" disabled={plan.sources.length>=10} onClick={() => patch('sources',[...plan.sources,{url:source.url,evidence:'',reviewed:false}])}>Add for review</button></div>)}<p>Enter your evidence and review each source yourself. A checked item records your review, not independent verification.</p>
        {plan.sources.map((source,i) => <div key={i} className="mg-ai-callout">
          <label className="mg-ai-field">HTTPS source URL<input type="url" required maxLength={1000} value={source.url} onChange={e => patch('sources',plan.sources.map((s,j) => i===j ? {...s,url:e.target.value,reviewed:false} : s))}/></label>
          <label className="mg-ai-field">Evidence<textarea required maxLength={1000} value={source.evidence} onChange={e => patch('sources',plan.sources.map((s,j) => i===j ? {...s,evidence:e.target.value,reviewed:false} : s))}/></label>
          <label className="mg-ai-check"><input type="checkbox" checked={source.reviewed} onChange={e => patch('sources',plan.sources.map((s,j) => i===j ? {...s,reviewed:e.target.checked} : s))}/> I reviewed this source and evidence</label>
          <button type="button" onClick={() => patch('sources',plan.sources.filter((_,j) => j!==i))}>Remove source</button>
        </div>)}
        <button type="button" className="mg-secondary-button" disabled={plan.sources.length>=10} onClick={() => patch('sources',[...plan.sources,{url:'',evidence:'',reviewed:false}])}>Add source</button>
        <div className="mg-ai-actions"><button className="mg-primary-button" disabled={busy || !data}>Save plan</button>{selected && <button type="button" disabled={busy} onClick={remove}>Delete</button>}</div>
        <p><Link to="/research">Generate original AI ideas</Link> · <Link to="/studio" state={{name:plan.title,script:plan.script}}>Create and narrate in Studio</Link> · <Link to="/publishing">Approve or schedule finished video</Link></p>
      </form>
    </div>
  </Page>;
}
