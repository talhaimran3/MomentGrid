import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getYoutubeUploadCount } from '../../api/auth.js';
import { getAIProviders, getAIModels, getAIUsage, approvedTaskChain } from '../../api/ai.js';
import { getPublishing, createDraft, getPreview, updateDraft } from '../../api/publishing.js';
import { AttemptHistory } from '../settings/AIUsageView.jsx';
import '../settings/ai-models.css';
import './publishing.css';

const categories = [
  ['22','People & Blogs'], ['1','Film & Animation'], ['2','Autos & Vehicles'], ['10','Music'], ['15','Pets & Animals'],
  ['17','Sports'], ['19','Travel & Events'], ['20','Gaming'], ['23','Comedy'], ['24','Entertainment'],
  ['25','News & Politics'], ['26','Howto & Style'], ['27','Education'], ['28','Science & Technology'], ['29','Nonprofits & Activism']
];
const busyAnalysis = job => ['queued','running'].includes(job.analysisState);
const busyUpload = job => ['QUEUED','UPLOADING'].includes(job.status);
function statusLabel(job) {
  if (job.status === 'PUBLISHED') return job.scheduledAt ? (job.receipt?.responseJson?.publishAt && Date.parse(job.receipt.responseJson.publishAt)===Date.parse(job.scheduledAt) ? 'Uploaded · schedule confirmed at submission' : 'Uploaded · check schedule') : 'Uploaded to YouTube';
  if (job.status === 'UPLOADING') return 'Uploading';
  if (job.status === 'QUEUED') return 'Queued for upload';
  if (job.status === 'FAILED') return 'Upload not confirmed';
  return 'Draft';
}
function readPreference() {
  try {
    const saved = JSON.parse(localStorage.getItem('momentgrid.ai.taskPreferences')) || {};
    const value = saved.titles || saved.hashtags || {};
    return value.planningOnly ? {} : value;
  } catch { return {}; }
}
function localDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function DraftEditor({ job, channel, source, refresh }) {
  const [form, setForm] = useState(() => ({
    title: job.title, description: job.description, tags: job.tags.join(', '), hashtags: job.hashtags.join(' '),
    categoryId: job.categoryId, privacyStatus: job.privacyStatus, scheduledAt: localDate(job.scheduledAt),
    madeForKids: job.madeForKids === null ? '' : String(job.madeForKids),
    containsSyntheticMedia: job.containsSyntheticMedia === null ? '' : String(job.containsSyntheticMedia), thumbnailId: job.thumbnailId
  }));
  const [preview, setPreview] = useState('');
  const [providers, setProviders] = useState([]);
  const [models, setModels] = useState([]);
  const [provider, setProvider] = useState(() => readPreference().provider || '');
  const [model, setModel] = useState(() => readPreference().model || '');
  const [context, setContext] = useState('');
  const [consent, setConsent] = useState(false);
  const [useFallback, setUseFallback] = useState(false);
  const [fallbackChain, setFallbackChain] = useState([]);
  const [approval, setApproval] = useState(false);
  const [bases, setBases] = useState({});
  const report = source?.quality;
  const sources = [...(report?.sources || [])];
  const thumbnail = source?.thumbnails.find(item => item.id === form.thumbnailId);
  if (thumbnail && !sources.some(item => item.id === thumbnail.id)) {
    sources.push({id: thumbnail.id, name: 'Thumbnail · ' + thumbnail.label});
  }
  const permissions = sources.map(item => ({id: item.id, basis: bases[item.id]}));
  const blocked = report?.version !== 2 || report.blockers.length > 0 || !sources.length ||
    permissions.some(item => !item.basis) || (form.thumbnailId && !thumbnail);
  const [rights, setRights] = useState(false);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const locked = job.status !== 'DRAFT' || !!pending || busyAnalysis(job);
  const change = (key, value) => {
    setForm(old => ({ ...old, [key]: value }));
    setApproval(false);
    setNotice('');
  };
  useEffect(() => {
    let active = true;
    getAIUsage().then(data => { if (active) setFallbackChain(approvedTaskChain(data.policy, 'publishing')); }).catch(() => {});
    getAIProviders().then(data => { if (active) setProviders(data.providers.filter(p => p.ready && p.capabilities.includes('text'))); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    setModels([]);
    if (provider) getAIModels(provider).then(data => { if (active) setModels(data.models.filter(m => m.testable)); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [provider]);
  async function loadPreview() {
    setError('');
    try { setPreview((await getPreview(job.id)).url); }
    catch (err) { setError(err.message); }
  }
  async function act(action) {
    setPending(action); setError(''); setNotice('');
    try {
      const body = action === 'analyze' ? { provider: useFallback ? fallbackChain[0]?.provider : provider, model: useFallback ? fallbackChain[0]?.model : model, context, consent, ...(useFallback ? { fallbackChain } : {}) } : {
        ...form, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean), hashtags: form.hashtags.split(/\s+/).filter(Boolean),
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
        madeForKids: form.madeForKids === '' ? null : form.madeForKids === 'true',
        containsSyntheticMedia: form.containsSyntheticMedia === '' ? null : form.containsSyntheticMedia === 'true',
        permissions, approval, rightsConfirmed: rights, channelId: channel?.channelId
      };
      await updateDraft(job.id, action, body);
      setNotice(action === 'save' ? 'Draft saved.' : action === 'analyze' ? 'Analysis queued.' : 'Approved and queued for upload.');
      setApproval(false);
      await refresh();
    } catch (err) { setError(err.message); }
    finally { setPending(''); }
  }
  function applySuggestions() {
    const s = job.analysis;
    setForm(old => ({ ...old, title: s.title, description: s.description, tags: s.tags.join(', '), hashtags: s.hashtags.join(' ') }));
    setApproval(false);
    setNotice('Suggestions applied. Review and save or approve.');
  }
  return <section className="pub-panel pub-editor">
    <div className="pub-heading"><div><h2>{job.file.name}</h2><p>{statusLabel(job)} · {(job.file.size / 1024 / 1024).toFixed(1)} MB</p></div><button className="mg-secondary-button" onClick={loadPreview}>{preview ? 'Refresh preview' : 'Preview video'}</button></div>
    {preview && <video className="pub-video" controls src={preview} preload="metadata" />}
    {error && <p className="pub-error" role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {job.status === 'DRAFT' && <section className="pub-ai">
      <h3>Analyze video &amp; generate metadata</h3>
      <p>Transcribes the rendered video locally with Whisper, then sends speech text and optional visual notes to a selected free model. Does not inspect video frames or verify trending keywords.</p>
      <div className="pub-two">
        <label>AI provider<select value={provider} onChange={e => { setProvider(e.target.value); setModel(''); setConsent(false); }} disabled={locked || useFallback}><option value="">Select configured provider</option>{providers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Model<select value={model} onChange={e => { setModel(e.target.value); setConsent(false); }} disabled={locked || useFallback}><option value="">Select model</option>{models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      </div>
      <label>Visual context / target audience (optional)<textarea rows={3} maxLength={2000} value={context} onChange={e => setContext(e.target.value)} disabled={locked} placeholder="Describe visuals or audience, especially for silent videos." /></label>
      <label className="pub-check"><input type="checkbox" checked={useFallback} disabled={locked || !fallbackChain.length} onChange={e => { setUseFallback(e.target.checked); setConsent(false); }}/> Use my saved publishing fallback chain in its approved order.</label>
      {useFallback && <p>Approved order: {fallbackChain.map(c => c.provider + ' · ' + c.model).join(' → ')}</p>}
      <label className="pub-check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} disabled={locked}/> Allow sharing this transcript and notes with {useFallback ? 'the listed fallback models' : 'the selected model'}.</label>
      <div className="pub-actions"><button className="mg-primary-button" disabled={locked || !consent || !(useFallback ? fallbackChain.length : models.some(m => m.id === model))} onClick={() => act('analyze')}>{busyAnalysis(job) || pending === 'analyze' ? 'Analyzing / queued…' : 'Generate suggestions'}</button><Link to="/ai-models">Configure free models</Link></div>
      <AttemptHistory attempts={job.analysisAttempts || []}/>
      {job.analysisError && <p role="alert" className="pub-error">{job.analysisError}</p>}
      {job.analysis && <article className="pub-suggestion"><h3>AI suggestions</h3><p>{job.analysis.basis} · {job.analysis.provider} · {job.analysis.model}</p><strong>{job.analysis.title}</strong><p>{job.analysis.description}</p><p>Tags: {job.analysis.tags.join(', ')}</p><p>{job.analysis.hashtags.join(' ')}</p><details><summary>Transcript used</summary><p>{job.analysis.transcript || 'No speech detected.'}</p></details><button className="mg-secondary-button" disabled={locked} onClick={applySuggestions}>Apply suggestions</button></article>}
    </section>}
    <h3>Video details</h3>
    <fieldset disabled={locked}>
      <label>Title ({form.title.length}/100)<input maxLength={100} value={form.title} onChange={e => change('title', e.target.value)} /></label>
      <label>Description<textarea rows={5} maxLength={5000} value={form.description} onChange={e => change('description', e.target.value)} /></label>
      <label>Tags (comma separated)<input value={form.tags} onChange={e => change('tags', e.target.value)} /></label>
      <label>Hashtags (space separated, appended to description)<input value={form.hashtags} onChange={e => change('hashtags', e.target.value)} /></label>
      <div className="pub-two">
        <label>Category<select value={form.categoryId} onChange={e => change('categoryId', e.target.value)}>{categories.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>Thumbnail from Studio<select value={form.thumbnailId} onChange={e => change('thumbnailId', e.target.value)}><option value="">YouTube default</option>{source?.thumbnails.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
        <label>Visibility<select value={form.privacyStatus} onChange={e => change('privacyStatus', e.target.value)}><option value="PRIVATE">Private</option><option value="UNLISTED">Unlisted</option><option value="PUBLIC">Public</option></select></label>
        <label>Audience<select value={form.madeForKids} onChange={e => change('madeForKids', e.target.value)}><option value="">Select audience</option><option value="false">Not made for kids</option><option value="true">Made for kids</option></select></label>
      </div>
      <label>Realistic altered or synthetic content<select value={form.containsSyntheticMedia} onChange={e => change('containsSyntheticMedia', e.target.value)}><option value="">Select disclosure</option><option value="false">No</option><option value="true">Yes — disclose to YouTube</option></select></label>
      <label>Schedule (local time; optional)<input type="datetime-local" value={form.scheduledAt} onChange={e => { change('scheduledAt', e.target.value); if (e.target.value) change('privacyStatus','PRIVATE'); }}/></label>
      <p>Scheduled uploads are submitted privately with YouTube's scheduled publication time. Allow enough time for upload and processing.</p>
      {job.status === 'DRAFT' && <>
        <h3>Export review</h3>
        {report?.version !== 2 && <p className="pub-error">Render again in Studio to generate the source list and quality report.</p>}
        {report?.blockers?.map(message => <p className="pub-error" key={message}>{message}</p>)}
        {report?.warnings?.map((message,i) => <p key={i}>{message}</p>)}
        {sources.length > 0 && <p>Confirm each source. These selections are recorded when you approve the upload.</p>}
        {sources.map((item,i) => <label key={item.id}>{i + 1}. {item.name}
          <select value={bases[item.id] || ''} onChange={e => {
            setBases({...bases,[item.id]:e.target.value});
            setApproval(false);
            setRights(false);
          }}>
            <option value="">Select permission</option>
            <option value="original">I own this material</option>
            <option value="licensed">Licensed for this use</option>
            <option value="authorized">Rights holder authorized this use</option>
            <option value="public-domain">Public domain</option>
          </select>
        </label>)}
        <label className="pub-check"><input type="checkbox" checked={rights} onChange={e => { setRights(e.target.checked); setApproval(false); }}/> I have permission to publish this video and all included material.</label>
        <label className="pub-check"><input type="checkbox" checked={approval} onChange={e => setApproval(e.target.checked)}/> I reviewed and approve uploading this video and metadata to {channel?.channelTitle || 'my connected YouTube channel'}.</label>
        <div className="pub-actions"><button className="mg-secondary-button" onClick={() => act('save')}>Save draft</button><button className="mg-primary-button" disabled={blocked || !approval || !rights || !channel || !form.title.trim() || form.madeForKids === '' || form.containsSyntheticMedia === ''} onClick={() => act('approve')}>{form.scheduledAt ? 'Approve & schedule' : 'Approve & upload'}</button></div>
      </>}
    </fieldset>
    {job.errorMessage && <p className="pub-error" role="alert">{job.errorMessage}</p>}
    {job.uploadWarning && <p className="pub-error">{job.uploadWarning}</p>}
    {job.receipt?.responseJson?.publishAt && <p>YouTube returned publication time: {new Date(job.receipt.responseJson.publishAt).toLocaleString()}. Check YouTube Studio for live publication status.</p>}
    {job.youtubeUrl && <a href={job.youtubeUrl} target="_blank" rel="noreferrer">Open video on YouTube ↗</a>}
  </section>;
}

export default function PublishingPage() {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(() => new URLSearchParams(window.location.search).get('draft') || '');
  const [fileRef, setFileRef] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [channelCount, setChannelCount] = useState(null);
  const [countRefresh, setCountRefresh] = useState(0);
  const channelId = data?.channel?.channelId;
  const uploadedCount = data?.uploadedCount;
  useEffect(() => {
    if (!channelId) return;
    let active = true;
    setChannelCount({ channelId, loading: true });
    getYoutubeUploadCount().then(result => {
      if (active && result.channelId === channelId) setChannelCount(result);
      else if (active) setChannelCount({ channelId, error: 'Connected channel changed. Refresh again.' });
    }).catch(err => {
      if (active) setChannelCount({ channelId, error: err.message });
    });
    return () => { active = false; };
  }, [channelId, uploadedCount, countRefresh]);
  const currentCount = channelCount?.channelId === channelId ? channelCount : null;
  function refreshAll() {
    refresh();
    setCountRefresh(n => n + 1);
  }
  async function refresh() {
    try { setData(await getPublishing()); setError(''); }
    catch (err) { setError(err.message); }
  }
  useEffect(() => { refresh(); }, []);
  const activeJobs = data?.jobs.some(j => busyUpload(j) || busyAnalysis(j)) || false;
  useEffect(() => {
    if (!activeJobs) return;
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, [activeJobs]);
  const ref = f => [f.projectId, f.jobId, f.id].join('/');
  async function makeDraft() {
    const file = data.files.find(f => ref(f) === fileRef);
    if (!file) return;
    setCreating(true); setError('');
    try { const job = await createDraft(file); setSelected(job.id); await refresh(); }
    catch (err) { setError(err.message); }
    finally { setCreating(false); }
  }
  const jobs = data?.jobs || [];
  const job = jobs.find(j => j.id === selected);
  const source = data?.files.find(f => ref(f) === job?.file?.sourceReference);
  return <main className="mg-dashboard pub-page">
    <header className="mg-dashboard-heading pub-heading"><div><h1>Publishing</h1><p>Review, optimize and publish completed videos.</p></div><button className="mg-secondary-button" onClick={refreshAll} disabled={!!currentCount?.loading}>Refresh</button></header>
    {error && <p className="pub-error" role="alert">{error}</p>}
    {!data && !error && <p role="status">Loading publishing workspace…</p>}
    {data && <>
      <section className="pub-panel pub-heading"><div><h2>{data.channel?.channelTitle || 'YouTube not connected'}</h2><p>{data.channel ? data.channel.googleEmail + ' · Saved connection' : 'Connect an authorized channel to upload.'}</p></div><Link className="mg-secondary-button" to="/connections">Manage channel</Link></section>
      <div className="pub-stats">{[['Drafts',jobs.filter(j => j.status === 'DRAFT').length],['Queued / uploading',jobs.filter(busyUpload).length],['YouTube channel uploads', channelId ? (currentCount?.loading ? '…' : currentCount?.count ?? '—') : '—'],['Uploaded via MomentGrid',uploadedCount ?? '—'],['Upload attempts today (UTC)',data.attemptsToday]].map(([label,n]) => <section key={label} className="pub-panel"><span>{label}</span><strong>{n}</strong></section>)}</div>
      <p className="pub-muted">YouTube channel uploads include existing uploads reported by the authorized channel. MomentGrid uploads and publishing history only count uploads made through this workspace. {currentCount?.checkedAt && <>Checked {new Date(currentCount.checkedAt).toLocaleTimeString()}. </>}Attempt count is local, not YouTube's remaining quota. Check <a href="https://console.cloud.google.com/apis/api/youtube.googleapis.com/quotas" target="_blank" rel="noreferrer">Google Cloud quota</a>. YouTube may restrict visibility or custom thumbnails.</p>
      {currentCount?.error && <p className="pub-error" role="status">{currentCount.error}</p>}
      <section className="pub-panel"><h2>Select an exported video</h2>
        {data.files.length ? <div className="pub-actions"><select aria-label="Saved Studio export" value={fileRef} onChange={e => setFileRef(e.target.value)}><option value="">Select completed export or clip</option>{data.files.map(f => <option key={ref(f)} value={ref(f)}>{f.projectName} — {f.label} ({f.format.toUpperCase()})</option>)}</select><button className="mg-primary-button" disabled={!fileRef || creating} onClick={makeDraft}>{creating ? 'Opening…' : 'Open draft'}</button></div> : <p>No completed exports yet. <Link to="/studio">Render a video in Studio</Link> first.</p>}
      </section>
      <div className="pub-columns"><section className="pub-panel pub-history"><h2>Publishing history</h2>{!jobs.length && <p>No drafts or uploads yet.</p>}{jobs.map(j => <button key={j.id} className={selected === j.id ? 'pub-job selected' : 'pub-job'} onClick={() => setSelected(j.id)}><strong>{j.title || j.file.name}</strong><span>{statusLabel(j)}{busyAnalysis(j) ? ' · Analysis in progress' : ''}</span>{j.scheduledAt && <span>{new Date(j.scheduledAt).toLocaleString()}</span>}</button>)}</section>
        {job ? <DraftEditor key={job.id} job={job} channel={data.channel} source={source} refresh={refresh}/> : <section className="pub-panel"><p>Select or create a draft to analyze the video and prepare its metadata.</p></section>}</div>
    </>}
  </main>;
}
