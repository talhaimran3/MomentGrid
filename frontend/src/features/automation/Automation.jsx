import { useEffect, useState } from 'react';
import { createDraft, getPublishing } from '../../api/publishing.js';
import { Link, useNavigate } from 'react-router-dom';
import { listProjects, loadProject } from '../../api/studio.js';
import './automation.css';

const base = (import.meta.env.VITE_API_BASE_URL || '') + '/api/automation';
let csrf;
async function request(path, body) {
  const options = { credentials:'include', cache:'no-store' };
  if (body) {
    options.method = 'POST';
    options.headers = { 'Content-Type':'application/json', 'X-MomentGrid-Automation':csrf };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(base + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Could not load automation.');
  if (data.csrfToken) csrf = data.csrfToken;
  return data;
}

const controls = {
  waiting:['pause','cancel','recover'], active:['pause','cancel','recover'],
  pausing:['cancel','recover'], cancelling:['recover'], paused:['resume','cancel'],
  failed:['retry','cancel'], awaiting_configuration:['retry','cancel'], awaiting_quota:['retry','cancel'],
  awaiting_approval:['approve','reject']
};

function Run({row, busy, perform, reuse}) {
  const navigate = useNavigate();
  const [preview,setPreview] = useState('');
  const [name,setName] = useState('');
  const path = '/runs/' + row.id;
  async function openDraft() {
    await getPublishing();
    const draft = await createDraft({projectId:row.projectId,jobId:row.id,id:row.id});
    navigate('/publishing?draft=' + encodeURIComponent(draft.id));
  }
  const actions = controls[row.state] || [];
  let status = row.state.replaceAll('_',' ');
  if (row.state === 'completed') status = 'approved for Publishing';
  if (row.state === 'waiting' && row.scheduledAt > Date.now()) status = 'scheduled';
  if (row.state === 'active') status = row.stage;
  const last = row.history.at(-1);
  return <article className="mg-dashboard-panel">
    <header><strong>{row.name}</strong><b>{status}</b></header>
    <small>{new Date(row.createdAt).toLocaleString()} · {row.config.mode} · {row.config.resolution}p · {row.attempts} attempts</small>
    {row.scheduledAt && <p>Production time · {new Date(row.scheduledAt).toLocaleString()}</p>}
    <progress value={row.progress} max="100" aria-label="Production progress"/>
    {last?.error && <p role="alert">{last.error}</p>}
    {row.selection && <p>{row.selection.start.toFixed(1)}–{row.selection.end.toFixed(1)}s · {row.selection.text}</p>}
    {row.quality && <>
      <p>Audio · {row.quality.lufs ?? '—'} LUFS · {row.quality.truePeak ?? '—'} dBTP</p>
      {[...row.quality.blockers,...row.quality.warnings].map((message,i) => <p key={i}>{message}</p>)}
      {preview && <video src={preview} controls preload="metadata"/>}
    </>}
    <div className="auto-actions">
      {row.quality && <button disabled={busy} onClick={() => perform(async () => setPreview((await request(path)).preview))}>Preview draft</button>}
      {actions.filter(action => action !== 'retry' || row.retryable).map(action =>
        <button key={action} disabled={busy || (action === 'approve' && !preview)}
          onClick={() => perform(() => request(path + '/' + action,{approval:action === 'approve'}))}>
          {action === 'approve' ? 'Approve for Publishing' : action}
        </button>)}
      {row.state === 'completed' && <button disabled={busy} onClick={() => perform(openDraft)}>Open publishing draft</button>}
      <button onClick={() => reuse(row)}>Reuse settings</button>
    </div>
    <details><summary>Stage history and template</summary>
      {row.history.map((entry,i) => <p key={i}>{new Date(entry.at).toLocaleString()} · {entry.stage} {entry.error}</p>)}
      <div className="auto-actions">
        <input aria-label="Template name" maxLength={60} placeholder="Template name" value={name} onChange={e => setName(e.target.value)}/>
        <button disabled={busy || !name.trim()} onClick={() => perform(async () => {
          await request('/templates',{name,runId:row.id});
          setName('');
        })}>Save settings</button>
      </div>
    </details>
  </article>;
}

export default function Automation() {
  const [projects,setProjects] = useState([]);
  const [runs,setRuns] = useState([]);
  const [templates,setTemplates] = useState([]);
  const [videos,setVideos] = useState([]);
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState('');
  const [form,setForm] = useState({projectId:'',mode:'timeline',resolution:1080});
  const active = runs.some(row => ['waiting','active','pausing','cancelling'].includes(row.state));
  const highlight = form.mode === 'highlight';
  const patch = fields => setForm(old => ({...old,rightsConfirmed:false,...fields}));
  const reuse = row => setForm({projectId:row.projectId,...row.config});

  async function refresh() {
    const [data, saved] = await Promise.all([request('/runs'),request('/templates')]);
    setRuns(data.runs);
    setTemplates(saved.templates);
  }
  async function perform(fn) {
    setError('');
    setBusy(true);
    try { await fn(); await refresh(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  useEffect(() => { perform(async () => setProjects(await listProjects())); },[]);
  useEffect(() => {
    if (!active || busy) return;
    let current = true;
    const timer = setInterval(() => request('/runs').then(data => {
      if (current) setRuns(data.runs);
    }).catch(err => { if (current) setError(err.message); }),10000);
    return () => { current = false; clearInterval(timer); };
  },[active,busy]);
  useEffect(() => {
    let current = true;
    setVideos([]);
    if (form.projectId && highlight) loadProject(form.projectId).then(doc => {
      if (current) setVideos(doc.assets.filter(a => a.kind === 'video' && a.url));
    }).catch(err => { if (current) setError(err.message); });
    return () => { current = false; };
  },[form.projectId,highlight]);

  function create(e) {
    e.preventDefault();
    perform(async () => {
      const scheduledAt = form.time ? new Date(form.time).toISOString() : null;
      await request(scheduledAt ? '/schedules' : '/runs',{...form,scheduledAt});
      patch({time:''});
    });
  }
  return <div className="mg-dashboard automation">
    <header className="mg-dashboard-heading"><div><h1>Automation Studio</h1><p>Prepare a private draft from a saved project. Publishing requires a separate approval.</p></div>
      <button className="mg-secondary-button" disabled={busy} onClick={() => perform(async () => setProjects(await listProjects()))}>Refresh</button>
    </header>
    {error && <p role="alert">{error}</p>}
    <div className="auto-columns">
      <form className="mg-dashboard-panel" onSubmit={create}>
        <h2>New production run</h2>
        {templates.length > 0 && <label>Saved settings<select value="" onChange={e => {const row = templates.find(t => t.id === e.target.value); if (row) reuse(row);}}>
          <option value="">Apply template</option>{templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
        <label>Saved project<select required value={form.projectId} onChange={e => patch({projectId:e.target.value,sourceId:''})}>
          <option value="">Choose project</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Workflow<select value={form.mode} onChange={e => patch({mode:e.target.value})}>
          <option value="timeline">Render saved timeline</option><option value="highlight">Find a spoken highlight</option></select></label>
        {highlight && <>
          <p>Scans up to 10 minutes for speech near 30 seconds. Creates a separate vertical cut with word captions using the original audio.</p>
          <label>Video<select required value={form.sourceId || ''} onChange={e => {
            const video = videos.find(v => v.id === e.target.value);
            patch({sourceId:e.target.value,start:0,end:Math.min(600,video?.duration || 0)});
          }}><option value="">Choose video</option>{videos.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
          {['start','end'].map(key => <label key={key}>{key} (seconds)<input required type="number" min="0" step="any" value={form[key] ?? ''} onChange={e => patch({[key]:Number(e.target.value)})}/></label>)}
        </>}
        <label>Resolution<select value={form.resolution} onChange={e => patch({resolution:Number(e.target.value)})}><option value="1080">1080p</option><option value="720">720p</option></select></label>
        <label>Optional start time (local)<input type="datetime-local" value={form.time || ''} onChange={e => patch({time:e.target.value})}/></label>
        <small>One pending job per project. Pause or cancel scheduled work to free the project. Pause and cancel take effect between stages.</small>
        <label><input type="checkbox" checked={!!form.rightsConfirmed} onChange={e => patch({rightsConfirmed:e.target.checked})}/> I have permission to process this material.</label>
        <button className="mg-primary-button" disabled={busy || !form.rightsConfirmed}>{form.time ? 'Schedule production' : 'Create draft'}</button>
        <Link to="/studio">Open manual Studio</Link>
      </form>
      <section><h2>Run history</h2>
        {!runs.length && <p>{busy ? 'Loading…' : 'Your first run will appear here.'}</p>}
        {runs.map(row => <Run key={row.id} row={row} perform={perform} busy={busy} reuse={reuse}/>)}
      </section>
    </div>
  </div>;
}
