import { useEffect, useState } from 'react';
import { getAIUsage, approvedTaskChain, getAIModels } from '../../api/ai.js';
import { rankingResultMatches } from './ranking-recommendations.js';

export default function RankingAnalysis({ clips, job, busy, onAnalyze, onApply }) {
  const [models, setModels] = useState([]);
  const [modelIndex, setModelIndex] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rights, setRights] = useState(false);
  const [consent, setConsent] = useState(false);
  const [draft, setDraft] = useState(null);
  const ranked = clips.filter(clip => !clip.role || clip.role === 'rank');
  useEffect(() => {
    setDraft(job?.state === 'completed' ? job.result : null);
    setConsent(false);
  }, [job?.id, job?.state]);

  async function loadModels() {
    setLoading(true);
    setConsent(false);
    setError('');
    setModels([]);
    try {
      const usage = await getAIUsage();
      const chain = approvedTaskChain(usage.policy, 'vision').filter(item => ['gemini', 'openrouter', 'groq'].includes(item.provider));
      const providers = [...new Set(chain.map(item => item.provider))];
      const catalog = new Map(await Promise.all(providers.map(async provider => {
        try { return [provider, await getAIModels(provider, 'vision')]; }
        catch { return [provider, null]; }
      })));
      const available = chain.filter(item => {
        const response = catalog.get(item.provider);
        const list = Array.isArray(response) ? response : response?.models;
        return list?.some(model => model.id === item.model && model.inputs?.includes('image') && model.outputs?.includes('text'));
      });
      setModels(available);
      setModelIndex('all');
      if (!available.length) setError('No available approved vision models. Configure a free Gemini, OpenRouter or Groq image-understanding model in AI Models → Usage & fallback, confirm its free plan, and reload.');
    } catch (error) { setError(error.message); }
    finally { setLoading(false); }
  }

  const chain = modelIndex === 'all' ? models : models.filter((_, index) => String(index) === modelIndex);
  const stale = draft && !rankingResultMatches(clips, draft);
  const disabled = busy || stale;
  function editItem(id, field, value) {
    setDraft(previous => ({ ...previous, clips: previous.clips.map(item => item.clipId === id ? { ...item, [field]: value } : item) }));
  }
  const apply = selection => onApply(draft, selection);
  return <>
    <h3>AI ranking analysis</h3>
    <p className="studio-muted studio-small">Analyze up to five sampled frames per video clip (three when Groq is in the selected chain, one per still image). Get editable titles, rank labels, captions, scores and source trim suggestions. No full video or audio is sent.</p>
    <button className="studio-button" disabled={busy || loading} onClick={loadModels}>{loading ? 'Checking approved models…' : 'Load approved free vision models'}</button>
    {models.length > 0 && <label>Vision model<select className="studio-input" value={modelIndex} onChange={e => { setModelIndex(e.target.value); setConsent(false); }}>
      <option value="all">Approved free vision fallback chain</option>
      {models.map((item, index) => <option key={item.provider + ':' + item.model} value={index}>{item.provider} · {item.model}</option>)}
    </select></label>}
    {modelIndex === 'all' && chain.length > 1 && <small>Fallback order: {chain.map(item => item.provider + ' · ' + item.model).join(' → ')}</small>}
    {error && <p className="studio-error" role="alert">{error}</p>}
    <label className="studio-check"><input type="checkbox" checked={rights} onChange={e => setRights(e.target.checked)}/> I have permission to analyze every ranked clip.</label>
    <label className="studio-check"><input type="checkbox" checked={consent} disabled={!chain.length} onChange={e => setConsent(e.target.checked)}/> I consent to sending sampled images and ranking context to the selected free providers.</label>
    <button className="studio-button studio-primary" disabled={busy || loading || !ranked.length || !chain.length || !rights || !consent}
      onClick={() => onAnalyze({ chain, rightsConfirmed: rights, consent })}>Analyze ranking</button>
    <p className="studio-muted studio-small">{ranked.length + 1} model requests if successful on the first attempt; free limits and fallback attempts apply.</p>
    {['waiting', 'active'].includes(job?.state) && <p role="status">Analyzing ranked clips… {job.progress || 0}%</p>}
    {job?.state === 'failed' && <p className="studio-error" role="alert">{job.result?.diagnostic?.detail || 'Analysis failed. Check the media worker and free vision model.'}</p>}
    {draft && <>
      <h4>Review recommendations</h4>
      <p className="studio-muted studio-small">{draft.evidence} Order: highest score is #1; playback counts down to #1.</p>
      {stale && <p className="studio-error" role="alert">The ranked sources changed. Analyze again before applying.</p>}
      <label>Suggested title<input className="studio-input" maxLength={100} value={draft.title} onChange={e => setDraft(previous => ({ ...previous, title: e.target.value }))}/></label>
      {draft.titleWarning ? <p className="studio-muted studio-small">{draft.titleWarning}</p> : <small>{draft.titleProvider} · {draft.titleModel}</small>}
      <button className="studio-button" disabled={disabled || !draft.title.trim()} onClick={() => apply({ title: true })}>Apply title</button>
      <button className="studio-button" disabled={disabled} onClick={() => apply({ order: true })}>Apply ranking order</button>
      {draft.clips.map(item => <div className="studio-ranking-card" key={item.clipId}>
        <strong>Recommended #{item.rank} · {item.score}/100</strong>
        <small>Clarity {item.clarity} · Interest {item.interest} · Story {item.story}</small>
        <small>{item.provider} · {item.model} · {item.sampleTimes?.length} frame(s)</small>
        <p className="studio-small">{item.observation}</p>
        <p className="studio-muted studio-small">{item.reason}</p>
        <label>Rank label<input className="studio-input" maxLength={60} value={item.label} onChange={e => editItem(item.clipId, 'label', e.target.value)}/></label>
        <button className="studio-button" disabled={disabled} onClick={() => apply({ clips: { [item.clipId]: ['label'] } })}>Apply label</button>
        <label>Clip caption<textarea className="studio-input" rows="2" maxLength={180} value={item.caption} onChange={e => editItem(item.clipId, 'caption', e.target.value)}/></label>
        <button className="studio-button" disabled={disabled} onClick={() => apply({ clips: { [item.clipId]: ['caption'] } })}>Apply caption</button>
        <small>Analyzed source: {item.start.toFixed(2)}–{item.end.toFixed(2)}s</small>
        <label>Cut from (source seconds)<input className="studio-input" type="number" step="any" min={item.start} max={item.end} value={Number.isFinite(item.trimStart) ? item.trimStart : ''} onChange={e => editItem(item.clipId, 'trimStart', e.target.valueAsNumber)}/></label>
        <label>Cut to (source seconds)<input className="studio-input" type="number" step="any" min={item.start} max={item.end} value={Number.isFinite(item.trimEnd) ? item.trimEnd : ''} onChange={e => editItem(item.clipId, 'trimEnd', e.target.valueAsNumber)}/></label>
        <button className="studio-button" disabled={disabled} onClick={() => apply({ clips: { [item.clipId]: ['trim'] } })}>Apply trim</button>
        <button className="studio-button" disabled={disabled} onClick={() => apply({ clips: { [item.clipId]: ['label', 'caption', 'trim'] } })}>Apply this clip</button>
      </div>)}
      <button className="studio-button studio-primary" disabled={disabled} onClick={() => apply({ title: !draft.titleWarning || Boolean(draft.title.trim()), order: true, allClips: true })}>Apply all recommendations</button>
    </>}
  </>;
}
