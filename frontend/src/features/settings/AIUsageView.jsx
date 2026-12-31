import { useEffect, useState } from 'react';
import { getAIModels, getAIUsage, saveAIRouting } from '../../api/ai.js';

import { addProviderModels, executionTasks, MAX_CHAIN_MODELS, pruneTaskChains, visionProvider } from './task-routing.js';

const fmt = value => Number(value || 0).toLocaleString();
const same = (a, b) => a.provider === b.provider && a.model === b.model;

export function AttemptHistory({ attempts = [] }) {
  if (!attempts.length) return null;
  return <div className="mg-ai-attempts" role="status" aria-live="polite">
    {attempts.map((attempt, index) => <div key={attempt.id || index} className="mg-ai-attempt">
      <span className={'mg-ai-dot ' + attempt.status}/>
      <div><strong>{index > 0 ? 'Switched to ' : ''}{attempt.provider} · {attempt.model}</strong>
        <small>{attempt.status === 'running' ? 'Request in progress…' : attempt.status === 'success' ? 'Response received' : attempt.reason || attempt.status}</small></div>
    </div>)}
  </div>;
}

function totals(groups) {
  return groups.reduce((total, row) => ({
    tokens: total.tokens + (row.totalTokens || 0),
    requests: total.requests + (row.status !== 'skipped' ? row.attempts : 0),
    unreported: total.unreported + (row.status !== 'skipped' ? row.attempts - row.reported : 0),
    failed: total.failed + (row.status === 'failed' ? row.attempts : 0),
    input: total.input + (row.inputTokens || 0), output: total.output + (row.outputTokens || 0)
  }), { tokens: 0, requests: 0, unreported: 0, failed: 0, input: 0, output: 0 });
}

function UsageRing({ used, limit, unit = 'tokens' }) {
  const percent = limit ? Math.min(100, Math.round(used / limit * 100)) : null;
  return <div className={'mg-ai-ring' + (percent === null ? ' unknown' : percent >= 100 ? ' exhausted' : '')}
    style={{ '--usage': (percent || 0) + '%' }}
    aria-label={percent === null ? 'No tracked threshold configured' : percent + '% of ' + unit + ' threshold used'}>
    <span>{percent === null ? '—' : percent + '%'}</span>
  </div>;
}

export function UsageLine({ label, usage, limit, requestLimit, requestRemaining, detail }) {
  const ringUsesRequests = Number.isFinite(requestLimit) && requestLimit > 0;
  const ringLimit = ringUsesRequests ? requestLimit : limit;
  const ringUsed = ringUsesRequests
    ? Number.isFinite(requestRemaining) ? Math.max(0, requestLimit - requestRemaining) : usage.requests
    : usage.tokens;
  return <div className="mg-ai-usage-line">
    <UsageRing used={ringUsed} limit={ringLimit} unit={ringUsesRequests ? 'requests/day' : 'tokens/day'}/>
    <div><strong>{label}</strong><small>{fmt(usage.tokens)} reported tokens · {fmt(usage.requests)} MomentGrid attempts{usage.unreported ? ' · ' + usage.unreported + ' without total' : ''}</small>
      {requestLimit ? <small>{Number.isFinite(requestRemaining)
        ? fmt(requestRemaining) + ' provider-reported requests remaining of ' + fmt(requestLimit) + ' per day'
        : fmt(Math.max(0, requestLimit - usage.requests)) + ' MomentGrid-tracked attempts remaining of ' + fmt(requestLimit) + ' per day'}</small> : null}
      {limit ? <small>{fmt(Math.max(0, limit - usage.tokens))} MomentGrid-tracked tokens remaining of {fmt(limit)} per day</small> : null}
      {!limit && !requestLimit ? <small>No tracked daily threshold configured</small> : null}
      {detail ? <small>{detail}</small> : null}
      {usage.input || usage.output ? <small>Reported input {fmt(usage.input)} · output {fmt(usage.output)}</small> : null}
    </div>
  </div>;
}

export function ProviderQuota({ event }) {
  if (!event?.quota) return null;
  const snapshot = event.quota;
  const metrics = Array.isArray(snapshot.metrics) ? snapshot.metrics : [snapshot];
  return <div className="mg-ai-quota-snapshot">
    {metrics.map((quota, index) => <div className="mg-ai-usage-line" key={quota.unit || index}>
      <UsageRing used={quota.limit - quota.remaining} limit={quota.limit} unit={quota.unit}/>
      <div><strong>{quota.unit || 'Provider-reported quota'}</strong><small>{fmt(quota.remaining)} / {fmt(quota.limit)} {quota.unit} remaining</small>
        <small>{quota.source || snapshot.source} · {new Date(quota.observedAt || snapshot.observedAt).toLocaleString()}</small>
        {quota.resetIn ? <small>Provider reset window: {quota.resetIn}</small> : null}
        {snapshot.scope ? <small>{snapshot.scope}</small> : null}
      </div>
    </div>)}
  </div>;
}

export default function AIUsageView({ providers, entries, onLoad, csrfToken, busy }) {
  const [data, setData] = useState(null);
  const [chain, setChain] = useState([]);
  const [taskChains, setTaskChains] = useState({});
  const [routingTask, setRoutingTask] = useState('moments');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [limits, setLimits] = useState({});
  const [provider, setProvider] = useState('');
  const [model, setModel] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [showAll, setShowAll] = useState(false);
  async function refresh(restore = false, refreshProviders = false) {
    try {
      const next = await getAIUsage(refreshProviders);
      setData(previous => !refreshProviders && previous?.day === next.day
        ? { ...next, liveQuotaSnapshots: previous.liveQuotaSnapshots, quotaRefreshWarnings: previous.quotaRefreshWarnings }
        : next);
      setError('');
      if (restore) { setChain(next.policy.chain); setTaskChains(next.policy.taskChains || {}); setLimits(next.policy.providerLimits); setDirty(false); }
    } catch (err) { setError(err.message); }
  }
  useEffect(() => {
    refresh(true);
    const timer = setInterval(() => refresh(), 10000);
    return () => clearInterval(timer);
  }, []);
  const adapterProviders = providers.filter(p => p.hasAdapter);
  const available = entries.filter(e => e.providerId === provider && e.testable && e.providerReady);
  const choose = (id) => { setProvider(id); setModel(''); };
  const change = next => { setChain(next); setTaskChains(previous => pruneTaskChains(previous, next)); setDirty(true); setNotice(''); };
  const update = (index, field) => change(chain.map((item, i) => i === index ? { ...item, ...field } : item));
  function move(index, direction) {
    const next = [...chain]; const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]]; change(next);
  }
  const compatible = chain.filter(item => routingTask !== 'vision' || visionProvider(item));
  const custom = taskChains[routingTask];
  function changeTask(next) {
    const updated = { ...taskChains };
    if (next?.length) updated[routingTask] = next;
    else delete updated[routingTask];
    setTaskChains(updated);
    setDirty(true);
    setNotice('');
  }
  function moveTask(index, direction) {
    const next = [...custom];
    const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]];
    changeTask(next);
  }
  async function addAll(kind) {
    setBulkLoading(true);
    setError('');
    try {
      const candidates = adapterProviders.filter(p => p.ready && p.liveCapabilities?.includes(kind));
      const catalogues = await Promise.all(candidates.map(async p => {
        try { return { provider: p.id, models: (await getAIModels(p.id, kind)).models }; }
        catch { return { provider: p.id, models: [] }; }
      }));
      const result = addProviderModels(chain, catalogues, data?.modelHealth, kind);
      if (result.added.length) change(result.chain);
      setNotice('Added ' + result.added.length + ' eligible models. ' +
        (result.skipped.length ? 'No eligible model or catalogue unavailable: ' + result.skipped.join(', ') + '. ' : '') +
        'Review and save to approve the new pool.');
    } finally { setBulkLoading(false); }
  }
  async function save() {
    setSaving(true); setNotice(''); setError('');
    try {
      const policy = await saveAIRouting({ chain, providerLimits: limits, taskChains }, csrfToken);
      setChain(policy.chain); setTaskChains(policy.taskChains || {}); setLimits(policy.providerLimits); setDirty(false);
      setNotice('Fallback pool, task orders and tracked thresholds saved.'); await refresh();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  const groups = data?.groups || [];
  const total = totals(groups);
  return <div className="mg-ai-usage-page">
    {error && <p className="mg-ai-error" role="alert">{error}</p>}
    {notice && <p className="mg-ai-notice" role="status">{notice}</p>}
    <section className="mg-ai-panel">
      <div className="mg-ai-section-heading"><div><h2>Today's AI usage</h2><p>{data ? data.day + ' UTC · MomentGrid ledger refreshes every 10 seconds' : 'Loading measured usage…'}</p></div><button className="mg-secondary-button" onClick={() => refresh(false, true)}>Refresh usage & provider quota</button></div>
      {data && <div className="mg-ai-overview">
        <div className="mg-ai-metric"><small>Reported tokens</small><strong>{fmt(total.tokens)}</strong></div>
        <div className="mg-ai-metric"><small>Model attempts</small><strong>{fmt(total.requests)}</strong></div>
        <div className="mg-ai-metric"><small>Attempts without token totals</small><strong>{fmt(total.unreported)}</strong></div>
        <div className="mg-ai-metric"><small>Failed attempts</small><strong>{fmt(total.failed)}</strong></div>
      </div>}
      <p>MomentGrid's ledger only counts requests made through this app; activity from other tools is not included. Rings use your saved per-model thresholds or documented shared free-plan limits where available. Groq quota headers are captured after model calls; click Refresh usage &amp; provider quota to fetch OpenRouter's current shared daily balance.</p>
      {data?.quotaRefreshWarnings?.map((warning, index) => <p className="mg-ai-muted" role="status" key={index}>{warning}</p>)}
      {data && <div className="mg-ai-provider-grid">{adapterProviders.map(p => {
        const providerGroups = groups.filter(g => g.provider === p.id);
        const trackedUsage = totals(providerGroups);
        const storedQuotaEvent = (data.quotaSnapshots || data.recent).find(e => e.provider === p.id && e.quota);
        const liveQuotaEvent = (data.liveQuotaSnapshots || []).find(e => e.provider === p.id);
        const providerQuotaEvent = p.id === 'openrouter' ? (liveQuotaEvent || storedQuotaEvent) : null;
        const providerQuota = providerQuotaEvent?.quota?.unit === 'requests/day' ? providerQuotaEvent.quota : null;
        const documentedRequestLimit = p.ready && p.freeQuota?.scope === 'provider' ? p.freeQuota.limit : null;
        const modelIds = [...new Set([...providerGroups.map(g => g.model), ...chain.filter(c => c.provider === p.id).map(c => c.model), ...entries.filter(e => e.providerId === p.id && e.testable).map(e => e.id)])];
        return <details className="mg-ai-connection" key={p.id}>
          <summary><UsageLine label={p.name} usage={trackedUsage} limit={limits[p.id]}
            requestLimit={providerQuota?.limit || documentedRequestLimit || undefined}
            requestRemaining={providerQuota?.remaining}
            detail={providerQuota ? 'Live provider snapshot · ' + (providerQuota.source || 'OpenRouter account') :
              documentedRequestLimit ? 'Documented shared pool; estimate counts MomentGrid calls only' :
              p.ready ? 'Configured' : 'Not configured / disabled'}/></summary>
          <div className="mg-ai-connection-body">
            {p.quota && <p className="mg-ai-quota-guide">{p.quota}</p>}
            {p.id !== 'openai' && <label className="mg-ai-field">Optional daily provider threshold (reported tokens)
              <input type="number" min="1" max="100000000" value={limits[p.id] || ''} placeholder="No threshold" onChange={e => { const next = {...limits}; if (e.target.value) next[p.id] = Number(e.target.value); else delete next[p.id]; setLimits(next); setDirty(true); }}/>
            </label>}
            {p.freeQuota?.scope === 'provider' && <p className="mg-ai-quota-guide">This provider shares {fmt(p.freeQuota.limit)} free requests per day across its free models. The ring above estimates only requests made through MomentGrid; activity elsewhere in the same account is not visible here.</p>}
            {p.id === 'openrouter' && <ProviderQuota event={providerQuotaEvent}/>}
            {modelIds.length ? modelIds.map(id => {
              const modelPolicy = chain.find(c => c.provider === p.id && c.model === id);
              const modelUsage = totals(providerGroups.filter(g => g.model === id));
              const quotaEvent = (data.quotaSnapshots || data.recent).find(e => e.provider === p.id && e.model === id && e.quota);
              return <div key={id}>
                <UsageLine label={id} usage={modelUsage} limit={modelPolicy?.dailyTokenLimit} requestLimit={modelPolicy?.dailyRequestLimit}/>
                {p.id === 'groq' && <ProviderQuota event={quotaEvent}/>}
              </div>;
            }) : <p>No measured model usage or live models loaded.</p>}
            {p.source && <a href={p.source} target="_blank" rel="noreferrer">Provider documentation / limits ↗</a>}
          </div>
        </details>;
      })}</div>}
      <button className="mg-secondary-button" onClick={() => setShowAll(!showAll)}>{showAll ? 'Hide' : 'Show'} catalogue-only providers</button>
      {showAll && <div className="mg-ai-provider-grid">{providers.filter(p => !p.hasAdapter).map(p => <div className="mg-ai-callout" key={p.id}>
        <strong>{p.name}</strong>
        <small>Catalogue only · {p.models?.length || 0} listed model candidates · no MomentGrid API adapter, so usage is not tracked here.</small>
        {p.quota && <p>{p.quota}</p>}
        {p.source && <a href={p.source} target="_blank" rel="noreferrer">Provider documentation / limits ↗</a>}
      </div>)}</div>}
    </section>
    <section className="mg-ai-panel">
      <div className="mg-ai-section-heading"><div><h2>Free-only fallback pool</h2><p>The default chain is tried in order, once per task. Customize individual tasks below. Quota exhaustion, unavailable models and timeouts move to the next approved model. Diagnostics remain single-model.</p></div><span className="mg-ai-badge">£0 paid API budget</span></div>
      <p>For Gemini, copy the exact request limit for each model from <a href="https://aistudio.google.com/rate-limit?timeRange=last-28-days" target="_blank" rel="noreferrer">Google AI Studio ↗</a> into that model's daily request threshold. MomentGrid's threshold counts only calls made through MomentGrid and resets at midnight UTC; Google's daily quota resets at midnight Pacific.</p>
      <div className="mg-ai-actions">
        <button className="mg-secondary-button" disabled={!data || bulkLoading || saving || chain.length >= MAX_CHAIN_MODELS} onClick={() => addAll('text')}>{bulkLoading ? 'Loading catalogues…' : 'Add all configured providers'}</button>
        <button className="mg-secondary-button" disabled={!data || bulkLoading || saving || chain.length >= MAX_CHAIN_MODELS} onClick={() => addAll('vision')}>Add vision providers</button>
      </div>
      <p>Add one eligible model per configured provider, preferring recent successful tests. Existing models stay in place. Catalogue-only, paid and unverified candidate models are not enabled. Pool limit: {MAX_CHAIN_MODELS} models.</p>
      <label className="mg-ai-field">Provider<select value={provider} onChange={e => choose(e.target.value)}><option value="">Select configured provider</option>{adapterProviders.filter(p => p.ready).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <div className="mg-ai-actions"><button className="mg-secondary-button" disabled={!provider || !!busy} onClick={() => onLoad(provider, 'text')}>Load available models</button></div>
      <label className="mg-ai-field">Model<select value={model} onChange={e => setModel(e.target.value)}><option value="">Select loaded free text model</option>{available.map(e => <option key={e.id} value={e.id}>{e.name || e.id}</option>)}</select></label>
      <button className="mg-secondary-button" disabled={bulkLoading || saving || chain.length >= MAX_CHAIN_MODELS || !available.some(e => e.id === model) || chain.some(c => same(c, { provider, model }))} onClick={() => change([...chain, { provider, model, dailyTokenLimit: null }])}>Add to fallback chain</button>
      {!chain.length && <p className="mg-ai-empty">Choose and add a primary model and optional alternatives. No AI is called until you authorize a task.</p>}
      {chain.map((item, i) => <div className="mg-ai-chain-row" key={item.provider + ':' + item.model}>
        <div><small>{i === 0 ? 'Primary' : 'Fallback ' + i}</small><strong>{item.provider} · {item.model}</strong></div>
        <div className="mg-ai-model-thresholds">
          <label className="mg-ai-field">Daily model token threshold<input type="number" min="1" max="100000000" placeholder="None" disabled={bulkLoading || saving} value={item.dailyTokenLimit || ''} onChange={e => update(i, { dailyTokenLimit: e.target.value ? Number(e.target.value) : null })}/></label>
          <label className="mg-ai-field">Daily model request threshold<input type="number" min="1" max="100000000" placeholder="None" disabled={bulkLoading || saving} value={item.dailyRequestLimit || ''} onChange={e => update(i, { dailyRequestLimit: e.target.value ? Number(e.target.value) : null })}/></label>
        </div>
        <div className="mg-ai-actions"><button className="mg-secondary-button" disabled={!i || bulkLoading || saving} onClick={() => move(i, -1)} aria-label="Move model up">↑</button><button className="mg-secondary-button" disabled={i === chain.length - 1 || bulkLoading || saving} onClick={() => move(i, 1)} aria-label="Move model down">↓</button><button className="mg-secondary-button" disabled={bulkLoading || saving} onClick={() => change(chain.filter((_, index) => index !== i))}>Remove</button></div>
      </div>)}
      <p>MomentGrid's tracked thresholds reset at midnight UTC and skip a model after its recorded token or request threshold is reached. They are local safeguards, not provider account balances: other apps may use the same account quota, and some providers omit usage data. Provider-reported limits take precedence when available.</p>
      <h2>Task fallback order</h2>
      <label className="mg-ai-field">Task<select value={routingTask} onChange={e => setRoutingTask(e.target.value)}>{executionTasks.map(task => <option key={task.id} value={task.id}>{task.label}</option>)}</select></label>
      {routingTask === 'vision' && <p>Only image-capable models are usable. Ranking Studio verifies live model access before sending frames.</p>}
      {!custom ? <><p>Using the compatible default pool order.</p>
        <button className="mg-secondary-button" disabled={!compatible.length || saving || bulkLoading} onClick={() => changeTask(compatible)}>Customize task order</button>
      </> : <><button className="mg-secondary-button" disabled={saving || bulkLoading} onClick={() => changeTask(null)}>Reset to default order</button>
        {custom.map((item, i) => <div className="mg-ai-chain-row" key={item.provider + ':' + item.model}>
          <div><small>{i === 0 ? 'Primary' : 'Fallback ' + i}</small><strong>{item.provider} · {item.model}</strong></div>
          <div className="mg-ai-actions">
            <button className="mg-secondary-button" disabled={!i || saving || bulkLoading} onClick={() => moveTask(i, -1)} aria-label="Move task model up">↑</button>
            <button className="mg-secondary-button" disabled={i === custom.length - 1 || saving || bulkLoading} onClick={() => moveTask(i, 1)} aria-label="Move task model down">↓</button>
            <button className="mg-secondary-button" disabled={custom.length === 1 || saving || bulkLoading} onClick={() => changeTask(custom.filter((_, index) => index !== i))}>Remove</button>
          </div>
        </div>)}
        <label className="mg-ai-field">Add pool model<select value="" disabled={saving || bulkLoading} onChange={e => { const entry = compatible.find(item => item.provider + ':' + item.model === e.target.value); if (entry) changeTask([...custom, entry]); }}>
          <option value="">Select model</option>{compatible.filter(item => !custom.some(entry => same(entry, item))).map(item => <option key={item.provider + ':' + item.model} value={item.provider + ':' + item.model}>{item.provider} · {item.model}</option>)}
        </select></label>
      </>}
      {dirty && <p role="status">Unsaved settings: rings preview the edited thresholds. Save to apply them.</p>}
      <div className="mg-ai-actions"><button className="mg-primary-button" disabled={!data || !csrfToken || saving || bulkLoading || !dirty} onClick={save}>{saving ? 'Saving…' : 'Save chains and thresholds'}</button><button className="mg-secondary-button" disabled={saving || bulkLoading} onClick={() => refresh(true)}>Discard edits</button></div>
    </section>
    <section className="mg-ai-panel"><h2>Recent model activity</h2>
      {data && !data.recent.length && <p>No recorded inference attempts yet.</p>}
      {data?.recent.map(event => <div className="mg-ai-attempt" key={event.id}><span className={'mg-ai-dot ' + event.status}/><div><strong>{event.provider} · {event.model}</strong><small>{event.task} · {event.status} · {event.totalTokens === null ? 'Tokens unreported' : fmt(event.totalTokens) + ' tokens'} · {new Date(event.createdAt).toLocaleString()}</small>{event.reason && <small>{event.reason}</small>}</div></div>)}
    </section>
  </div>;
}
