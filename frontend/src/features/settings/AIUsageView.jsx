import { useEffect, useState } from 'react';
import { getAIUsage, saveAIRouting } from '../../api/ai.js';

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

function UsageRing({ used, limit }) {
  const percent = limit ? Math.min(100, Math.round(used / limit * 100)) : null;
  return <div className={'mg-ai-ring' + (percent === null ? ' unknown' : percent >= 100 ? ' exhausted' : '')}
    style={{ '--usage': (percent || 0) + '%' }} aria-label={percent === null ? 'No tracked threshold configured' : percent + '% of tracked threshold used'}>
    <span>{percent === null ? '—' : percent + '%'}</span>
  </div>;
}

function UsageLine({ label, usage, limit, detail }) {
  return <div className="mg-ai-usage-line">
    <UsageRing used={usage.tokens} limit={limit}/>
    <div><strong>{label}</strong><small>{fmt(usage.tokens)} reported tokens · {fmt(usage.requests)} attempts{usage.unreported ? ' · ' + usage.unreported + ' without total' : ''}</small>
      <small>{limit ? fmt(Math.max(0, limit - usage.tokens)) + ' tracked tokens remaining of ' + fmt(limit) : 'No tracked daily threshold'}{detail ? ' · ' + detail : ''}</small>
      {usage.input || usage.output ? <small>Reported input {fmt(usage.input)} · output {fmt(usage.output)}</small> : null}
    </div>
  </div>;
}

function ProviderQuota({ event }) {
  if (!event?.quota) return null;
  const q = event.quota;
  return <div className="mg-ai-usage-line mg-ai-quota-snapshot">
    <UsageRing used={q.limit - q.remaining} limit={q.limit}/>
    <div><strong>Provider-reported snapshot</strong><small>{fmt(q.remaining)} / {fmt(q.limit)} {q.unit} remaining</small><small>{q.source} · {new Date(q.observedAt).toLocaleString()} · not a live balance</small></div>
  </div>;
}

export default function AIUsageView({ providers, entries, onLoad, csrfToken, busy }) {
  const [data, setData] = useState(null);
  const [chain, setChain] = useState([]);
  const [limits, setLimits] = useState({});
  const [provider, setProvider] = useState('');
  const [model, setModel] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [showAll, setShowAll] = useState(false);
  async function refresh(restore = false) {
    try {
      const next = await getAIUsage();
      setData(next); setError('');
      if (restore) { setChain(next.policy.chain); setLimits(next.policy.providerLimits); setDirty(false); }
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
  const change = next => { setChain(next); setDirty(true); setNotice(''); };
  const update = (index, field) => change(chain.map((item, i) => i === index ? { ...item, ...field } : item));
  function move(index, direction) {
    const next = [...chain]; const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]]; change(next);
  }
  async function save() {
    setSaving(true); setNotice(''); setError('');
    try {
      const policy = await saveAIRouting({ chain, providerLimits: limits }, csrfToken);
      setChain(policy.chain); setLimits(policy.providerLimits); setDirty(false);
      setNotice('Fallback order and tracked thresholds saved.'); await refresh();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  const groups = data?.groups || [];
  const total = totals(groups);
  return <div className="mg-ai-usage-page">
    {error && <p className="mg-ai-error" role="alert">{error}</p>}
    {notice && <p className="mg-ai-notice" role="status">{notice}</p>}
    <section className="mg-ai-panel">
      <div className="mg-ai-section-heading"><div><h2>Today's AI usage</h2><p>{data ? data.day + ' UTC · refreshes every 10 seconds' : 'Loading measured usage…'}</p></div><button className="mg-secondary-button" onClick={() => refresh()}>Refresh usage</button></div>
      {data && <div className="mg-ai-overview">
        <div className="mg-ai-metric"><small>Reported tokens</small><strong>{fmt(total.tokens)}</strong></div>
        <div className="mg-ai-metric"><small>Model attempts</small><strong>{fmt(total.requests)}</strong></div>
        <div className="mg-ai-metric"><small>Attempts without token totals</small><strong>{fmt(total.unreported)}</strong></div>
        <div className="mg-ai-metric"><small>Failed attempts</small><strong>{fmt(total.failed)}</strong></div>
      </div>}
      <p>These are MomentGrid's recorded attempts, not your provider account balance. Calls made elsewhere, undocumented quotas and missing token counts are not included. Daily rings use your optional tracked threshold. OpenRouter and Groq additionally display timestamped provider-reported request or token rate-limit snapshots when returned.</p>
      {data && <div className="mg-ai-provider-grid">{adapterProviders.map(p => {
        const providerGroups = groups.filter(g => g.provider === p.id);
        const modelIds = [...new Set([...providerGroups.map(g => g.model), ...chain.filter(c => c.provider === p.id).map(c => c.model), ...entries.filter(e => e.providerId === p.id && e.testable).map(e => e.id)])];
        return <details className="mg-ai-connection" key={p.id}>
          <summary><UsageLine label={p.name} usage={totals(providerGroups)} limit={limits[p.id]} detail={p.ready ? 'Configured' : 'Not configured / disabled'}/></summary>
          <div className="mg-ai-connection-body">
            {p.id !== 'openai' && <label className="mg-ai-field">Optional daily provider threshold (reported tokens)
              <input type="number" min="1" max="100000000" value={limits[p.id] || ''} placeholder="No threshold" onChange={e => { const next = {...limits}; if (e.target.value) next[p.id] = Number(e.target.value); else delete next[p.id]; setLimits(next); setDirty(true); }}/>
            </label>}
            {p.id === 'openrouter' && <ProviderQuota event={(data.quotaSnapshots || data.recent).find(e => e.provider === p.id && e.quota)}/>}
            {modelIds.length ? modelIds.map(id => <div key={id}><UsageLine label={id} usage={totals(providerGroups.filter(g => g.model === id))} limit={chain.find(c => c.provider === p.id && c.model === id)?.dailyTokenLimit}/>{p.id === 'groq' && <ProviderQuota event={(data.quotaSnapshots || data.recent).find(e => e.provider === p.id && e.model === id && e.quota)}/>}</div>) : <p>No measured model usage or live models loaded.</p>}
            {p.source && <a href={p.source} target="_blank" rel="noreferrer">Provider documentation / limits ↗</a>}
          </div>
        </details>;
      })}</div>}
      <button className="mg-secondary-button" onClick={() => setShowAll(!showAll)}>{showAll ? 'Hide' : 'Show'} catalogue-only providers</button>
      {showAll && <div className="mg-ai-provider-grid">{providers.filter(p => !p.hasAdapter).map(p => <div className="mg-ai-callout" key={p.id}><strong>{p.name}</strong><small>Catalogue only · usage not tracked by MomentGrid.</small></div>)}</div>}
    </section>
    <section className="mg-ai-panel">
      <div className="mg-ai-section-heading"><div><h2>Free-only fallback chain</h2><p>Models are tried in order, once per task. Quota exhaustion, unavailable models and timeouts move to the next approved model. Diagnostics remain single-model.</p></div><span className="mg-ai-badge">£0 paid API budget</span></div>
      <label className="mg-ai-field">Provider<select value={provider} onChange={e => choose(e.target.value)}><option value="">Select configured provider</option>{adapterProviders.filter(p => p.ready).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <div className="mg-ai-actions"><button className="mg-secondary-button" disabled={!provider || !!busy} onClick={() => onLoad(provider, 'text')}>Load available models</button></div>
      <label className="mg-ai-field">Model<select value={model} onChange={e => setModel(e.target.value)}><option value="">Select loaded free text model</option>{available.map(e => <option key={e.id} value={e.id}>{e.name || e.id}</option>)}</select></label>
      <button className="mg-secondary-button" disabled={chain.length >= 5 || !available.some(e => e.id === model) || chain.some(c => same(c, { provider, model }))} onClick={() => change([...chain, { provider, model, dailyTokenLimit: null }])}>Add to fallback chain</button>
      {!chain.length && <p className="mg-ai-empty">Choose and add a primary model and optional alternatives. No AI is called until you authorize a task.</p>}
      {chain.map((item, i) => <div className="mg-ai-chain-row" key={item.provider + ':' + item.model}>
        <div><small>{i === 0 ? 'Primary' : 'Fallback ' + i}</small><strong>{item.provider} · {item.model}</strong></div>
        <label className="mg-ai-field">Daily model threshold<input type="number" min="1" max="100000000" placeholder="None" value={item.dailyTokenLimit || ''} onChange={e => update(i, { dailyTokenLimit: e.target.value ? Number(e.target.value) : null })}/></label>
        <div className="mg-ai-actions"><button className="mg-secondary-button" disabled={!i} onClick={() => move(i, -1)} aria-label="Move model up">↑</button><button className="mg-secondary-button" disabled={i === chain.length - 1} onClick={() => move(i, 1)} aria-label="Move model down">↓</button><button className="mg-secondary-button" onClick={() => change(chain.filter((_, index) => index !== i))}>Remove</button></div>
      </div>)}
      <p>Thresholds reset at midnight UTC and skip a model after recorded usage reaches the threshold. They are not hard provider limits: a request may cross a threshold and some providers omit usage. Every attempt still checks current free-plan confirmation and model eligibility.</p>
      {dirty && <p role="status">Unsaved settings: rings preview the edited thresholds. Save to apply them.</p>}
      <div className="mg-ai-actions"><button className="mg-primary-button" disabled={!data || !csrfToken || saving || !dirty} onClick={save}>{saving ? 'Saving…' : 'Save chain and thresholds'}</button><button className="mg-secondary-button" disabled={saving} onClick={() => refresh(true)}>Discard edits</button></div>
    </section>
    <section className="mg-ai-panel"><h2>Recent model activity</h2>
      {data && !data.recent.length && <p>No recorded inference attempts yet.</p>}
      {data?.recent.map(event => <div className="mg-ai-attempt" key={event.id}><span className={'mg-ai-dot ' + event.status}/><div><strong>{event.provider} · {event.model}</strong><small>{event.task} · {event.status} · {event.totalTokens === null ? 'Tokens unreported' : fmt(event.totalTokens) + ' tokens'} · {new Date(event.createdAt).toLocaleString()}</small>{event.reason && <small>{event.reason}</small>}</div></div>)}
    </section>
  </div>;
}
