import { useEffect, useState } from 'react';
import { getAIProviders, getAIModels, testAIModel } from '../../api/ai.js';
import './ai-models.css';

const setup = {
  gemini: { url: 'https://aistudio.google.com/api-keys', text: 'Create a key on an eligible Free project without billing. Set GEMINI_FREE_TIER_CONFIRMED=true only after checking.' },
  groq: { url: 'https://console.groq.com/keys', text: 'Create a key on the Free plan. Do not link paid billing. Set GROQ_FREE_TIER_CONFIRMED=true only after checking.' },
  openrouter: { url: 'https://openrouter.ai/keys', text: 'Create a key without purchasing credits. Disable paid default plugins, BYOK and auto-topups; do not fund the account. Only zero-priced :free text models are tested.' },
  freellmapi: { url: 'https://github.com/tashfeenahmed/freellmapi', text: 'Run FreeLLMAPI on the backend host. This MomentGrid integration permits an explicit AI Horde text-model allowlist only. Configure AI Horde, disable every paid provider and all paid/automatic fallback routes, and enable List models per provider. OVH, image generation, video generation and vision requests are not enabled. Rotate any API key previously exposed in chat before configuring the replacement key.' },
  agnes: { url: 'https://agnes-ai.com/', text: 'Use an account eligible for the free promotion, without paid billing. Set AGNES_FREE_TIER_CONFIRMED=true only after checking current eligibility.' },
  requesty: { url: 'https://docs.requesty.ai/', text: 'Use an unfunded free account. Only documented free models with zero catalog prices are listed. Confirm the free plan without paid routing.' },
  nvidia: { url: 'https://build.nvidia.com/', text: 'Use eligible hosted developer prototype access only, with no paid billing. Listed models are documented candidates; test to verify access.' },
  ollama: { url: 'https://docs.ollama.com/', text: 'On the backend host, install Ollama, start it with OLLAMA_NO_CLOUD=1, and manually install a local model. Set OLLAMA_BASE_URL=http://127.0.0.1:11434 and OLLAMA_LOCAL_ONLY=true. A Codespace cannot reach Ollama on your PC through localhost.' }
};

function readPreference() {
  try { return JSON.parse(localStorage.getItem('momentgrid.ai.preference')) || {}; }
  catch { return {}; }
}

const taskKey = 'momentgrid.ai.taskPreferences';
function readTaskPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(taskKey));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
    return { highlight: readPreference() };
  } catch { return {}; }
}

export default function AIModelsPage() {
  const [providers, setProviders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [accessLabels, setAccessLabels] = useState({});
  const [checkedOn, setCheckedOn] = useState('');
  const [providerSearch, setProviderSearch] = useState('');
  const [accessFilter, setAccessFilter] = useState('');
  const [task, setTask] = useState('highlight');
  const [saved, setSaved] = useState(readTaskPreferences);
  const [csrfToken, setCsrfToken] = useState('');
  const [provider, setProvider] = useState(() => readTaskPreferences().highlight?.provider || 'gemini');
  const [model, setModel] = useState(() => readTaskPreferences().highlight?.model || '');
  const [models, setModels] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [capabilityFilter, setCapabilityFilter] = useState('');
  const [busy, setBusy] = useState('status');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState('');

  async function refresh() {
    setModelSearch(''); setCapabilityFilter('');
    setBusy('status'); setError(''); setResult(null); setModels([]); setLoaded(false); setNotice('');
    try {
      const data = await getAIProviders();
      setProviders(data.directory || data.providers);
      setAccessLabels(data.accessLabels || {});
      setCheckedOn(data.checkedOn || '');
      setTasks(data.tasks || []);
      setCsrfToken(data.csrfToken);
    } catch (err) {
      setProviders([]); setCsrfToken(''); setError(err.message);
    } finally { setBusy(''); }
  }
  useEffect(() => { refresh(); }, []);

  function chooseProvider(id) {
    setModelSearch(''); setCapabilityFilter('');
    setProvider(id); setModel(''); setModels([]); setLoaded(false); setResult(null); setError(''); setNotice('');
  }
  function chooseTask(id) {
    const next = tasks.find(item => item.id === id);
    const preference = saved[id] || {};
    setTask(id);
    const defaultProvider = providers.find(item => item.ready && item.liveCapabilities?.includes(next?.kind))?.id || (next?.kind === 'text' ? 'gemini' : providers.find(item => item.capabilities?.includes(next?.kind))?.id);
    chooseProvider(preference.provider || defaultProvider || 'gemini');
    setAccessFilter(''); setProviderSearch('');
    setModel(preference.model || '');
  }
  async function loadModels() {
    setModelSearch(''); setCapabilityFilter('');
    setBusy('models'); setError(''); setResult(null); setNotice(''); setModels([]); setLoaded(false);
    try {
      const data = await getAIModels(provider, kind);
      setModels(data.models); setLoaded(true);
      if (!data.models.some(item => item.id === model) && !current?.models?.some(item => item.id === model && item.kinds.includes(kind))) setModel('');
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  async function testModel() {
    if (!selectedModel?.testable || kind !== 'text') return;
    setBusy('test'); setError(''); setResult(null); setNotice('');
    try { setResult(await testAIModel(provider, model, csrfToken)); }
    catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  function savePreference() {
    try {
      if (!selectedModel) return;
      const next = { ...saved, [task]: { provider, model, planningOnly: !selectedModel.testable } };
      localStorage.setItem(taskKey, JSON.stringify(next));
      setSaved(next);
      setNotice(selectedModel.testable ? 'Task preference saved in this browser.' : 'Planning preference saved. This model cannot run in MomentGrid.');
    } catch { setError('Could not save the preference in this browser.'); }
  }

  const activeTask = tasks.find(item => item.id === task);
  const kind = activeTask?.kind || 'text';
  const current = providers.find(item => item.id === provider);
  const catalogModels = (current?.models || []).filter(item => item.kinds?.includes(kind));
  // Catalog entries can be selected for planning. Only fresh live adapter results can be tested.
  const mergedModels = new Map(catalogModels.map(item => [item.id, item]));
  for (const liveModel of models) {
    const catalog = mergedModels.get(liveModel.id);
    mergedModels.set(liveModel.id, { ...catalog, ...liveModel, name: catalog?.name || liveModel.name, accessStatus: current?.accessStatus });
  }
  const availableModels = [...mergedModels.values()];
  const selectedModel = availableModels.find(item => item.id === model);
  const canLoad = current?.ready && current.liveCapabilities?.includes(kind);
  const loadLabel = provider === 'nvidia' ? 'Load documented test candidates' : 'Load live eligible models';
  const loadedLabel = provider === 'nvidia' ? 'Documented candidates loaded; account endpoint access not verified.' : 'Live catalog loaded; check the status on each entry.';
  const visibleProviders = providers.filter(item => {
    const query = providerSearch.trim().toLowerCase();
    return (!accessFilter || item.accessStatus === accessFilter) &&
      [item.name, item.plan, ...(item.models || []).map(entry => entry.name)].join(' ').toLowerCase().includes(query);
  });
  const entryCount = providers.reduce((total, item) => total + (item.models?.length || 0), 0);
  const validModel = !!selectedModel;
  const isRecommended = item => item.recommendedTasks?.includes(task);
  function modelStatus(item) {
    if (!item.testable) return 'Planning only';
    if (item.candidateOnly) return 'Test candidate (access unverified)';
    return 'Text test eligible';
  }
  const capabilityOptions = [...new Set(availableModels.flatMap(item => item.capabilities || []))].sort();
  const search = modelSearch.trim().toLowerCase();
  const visibleModels = availableModels.filter(item => {
    const matchesFilter = !capabilityFilter || (capabilityFilter === 'recommended'
      ? isRecommended(item) : item.capabilities?.includes(capabilityFilter));
    const searchable = [item.name, item.id, item.bestFor, ...(item.capabilities || [])].join(' ').toLowerCase();
    return matchesFilter && searchable.includes(search);
  }).sort((a, b) => Number(!!isRecommended(b)) - Number(!!isRecommended(a)));

  function chooseModel(id) {
    setModel(id);
    setResult(null);
    setNotice('');
  }
  return <div className="mg-ai">
    <header className="mg-ai-heading">
      <div><h1>AI Models</h1><p>Choose a compatible provider and model independently for each AI task.</p></div>
      <button className="mg-secondary-button" disabled={!!busy} onClick={refresh}>Refresh configuration</button>
    </header>
    <div className="mg-ai-policy"><strong>Free-only mode</strong><p>No automatic inference, paid fallback or paid upgrades. The directory includes browser tools, limited trials, local options and unverified candidates, not executable APIs. Only an explicitly loaded eligible text model can be tested using a fixed synthetic prompt. Paid billing must stay disabled.</p><p>{providers.length} providers and tool collections · {entryCount} catalog entries · Documentation checked {checkedOn || '—'}</p></div>
    {error && <p className="mg-ai-error" role="alert">{error}</p>}
    <section className="mg-ai-panel">
      <h2>Task assignments</h2>
      <div className="mg-ai-label">
        <label htmlFor="mg-ai-task">AI task</label>
        <select id="mg-ai-task" value={task} disabled={!!busy || !tasks.length} onChange={event => chooseTask(event.target.value)}>
          {tasks.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <div className="mg-ai-task-list">
        {tasks.map(item => <button type="button" key={item.id} disabled={!!busy} aria-pressed={task === item.id} className={'mg-ai-provider' + (task === item.id ? ' selected' : '')} onClick={() => chooseTask(item.id)}>
          <span><strong>{item.name}</strong><small>{saved[item.id]?.model || 'Not assigned'}</small></span>
          <span className="mg-ai-muted">{saved[item.id]?.model ? providers.find(p => p.id === saved[item.id].provider)?.name || saved[item.id].provider : 'Select'}</span>
        </button>)}
      </div>
      <p>Assignments are saved on this browser for planning. Workflow execution is not connected to these choices yet.</p>
    </section>
    <div className="mg-ai-grid">
      <section className="mg-ai-panel"><h2>Provider directory</h2>
        {busy === 'status' && <p>Checking server configuration…</p>}
        <label className="mg-ai-label">Search providers or models
          <input type="search" value={providerSearch} placeholder="Provider or model name" onChange={event => setProviderSearch(event.target.value)} />
        </label>
        <label className="mg-ai-label">Access type
          <select value={accessFilter} onChange={event => setAccessFilter(event.target.value)}>
            <option value="">All access types</option>
            {Object.entries(accessLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <p>{visibleProviders.length} of {providers.length} providers · choose a compatible provider for this task.</p>
        <div className="mg-ai-provider-list">
          {visibleProviders.map(item => <button type="button" key={item.id} className={'mg-ai-provider' + (provider === item.id ? ' selected' : '')} aria-pressed={provider === item.id} disabled={!!busy || !item.capabilities?.includes(kind)} onClick={() => chooseProvider(item.id)}>
            <span><strong>{item.name}</strong><small>{accessLabels[item.accessStatus] || item.plan} · {item.models?.length || 0} listed</small></span>
            <span className={item.ready ? 'mg-ai-ready' : 'mg-ai-muted'}>{!item.capabilities?.includes(kind) ? 'Other task' : item.ready && item.liveCapabilities?.includes(kind) ? 'Configured' : 'Planning only'}</span>
          </button>)}
          {!visibleProviders.length && <p>No providers match the filters.</p>}
        </div>
      </section>
      <section className="mg-ai-panel"><h2>{current?.name || 'Select a provider'}</h2>
        {current && <>
          <p>{current.detail}</p>
          <p><strong>{accessLabels[current.accessStatus] || current.plan}</strong> · {current.quota}</p>
          {current.source && <a href={current.source} target="_blank" rel="noreferrer">Provider documentation / access details</a>}
          {setup[provider] && <details open={!current.ready} key={provider}><summary>Server setup</summary><p>{setup[provider].text}</p>
            <a href={setup[provider].url} target="_blank" rel="noreferrer">Open provider setup</a>
            <p>Add settings to <code>backend/.env</code>, then restart the backend. For hosted and gateway tests, set the confirmation date to today's UTC date only after checking billing, quota and routing.</p>
            <ul>{current.settings.map(key => <li key={key}><code>{key}</code></li>)}</ul>
          </details>}
          {canLoad && <button className="mg-secondary-button" disabled={!!busy} onClick={loadModels}>{busy === 'models' ? 'Loading…' : loadLabel}</button>}
          {!canLoad && <p>Live testing is not available for this provider and task. Browse documented options for planning.</p>}
          <div className="mg-ai-model-picker">
              <h3>Choose a model</h3>
              <div className="mg-ai-model-filters">
                <label className="mg-ai-label" htmlFor="mg-ai-search">Search models
                  <input id="mg-ai-search" type="search" value={modelSearch} placeholder="Name, capability or use case" disabled={!!busy} onChange={event => setModelSearch(event.target.value)} />
                </label>
                <label className="mg-ai-label" htmlFor="mg-ai-capability">Capability
                  <select id="mg-ai-capability" value={capabilityFilter} disabled={!!busy} onChange={event => setCapabilityFilter(event.target.value)}>
                    <option value="">All listed models / tools</option>
                    <option value="recommended">Recommended for this task</option>
                    {capabilityOptions.map(capability => <option key={capability} value={capability}>{capability}</option>)}
                  </select>
                </label>
              </div>
              <p role="status">{visibleModels.length} of {availableModels.length} listed entries. {loaded ? loadedLabel : 'Static directory only; live access is not verified.'}</p>
              <div className="mg-ai-model-list" role="group" aria-label="Listed models and tools">
                {visibleModels.map(item => <button type="button" key={item.id} disabled={!!busy} aria-pressed={model === item.id} className={'mg-ai-model-card' + (model === item.id ? ' selected' : '')} onClick={() => chooseModel(item.id)}>
                  <span className="mg-ai-model-name"><strong>{item.name}</strong>{isRecommended(item) && <span className="mg-ai-recommended">Recommended</span>}</span>
                  {item.name !== item.id && <small>{item.id}</small>}
                  <small className={item.testable ? 'mg-ai-ready' : 'mg-ai-muted'}>{accessLabels[item.accessStatus] || current.plan} · {modelStatus(item)}</small>
                  <span>{item.bestFor || 'Specific model strengths unverified'}</span>
                  <span className="mg-ai-chips">{(item.capabilities || []).map(capability => <span key={capability}>{capability}</span>)}</span>
                  {item.note && <small className="mg-ai-muted">{item.note}</small>}
                </button>)}
                {!visibleModels.length && <p>{availableModels.length ? 'No models match these filters.' : 'No directory entries for this task. Load live models if configured.'}</p>}
              </div>
              {selectedModel && <div className="mg-ai-model-detail">
                <h3>{selectedModel.name}</h3>
                <p><strong>Best for:</strong> {selectedModel.bestFor || 'Unverified'}</p>
                {isRecommended(selectedModel) && <p className="mg-ai-ready">Suggested for {activeTask?.name}.</p>}
                <dl>
                  <dt>Model inputs</dt><dd>{selectedModel.inputs?.join(', ') || 'Unverified'}</dd>
                  <dt>Model outputs</dt><dd>{selectedModel.outputs?.join(', ') || 'Unverified'}</dd>
                  <dt>Access type</dt><dd>{accessLabels[selectedModel.accessStatus] || current.plan}</dd>
                  <dt>Cost policy</dt><dd>{selectedModel.cost || current.plan}</dd>
                  <dt>Usage limits</dt><dd>{selectedModel.quota || 'Unverified'}</dd>
                  <dt>Speed</dt><dd>{selectedModel.speed || 'Unverified'}</dd>
                  <dt>Hardware</dt><dd>{selectedModel.hardware || 'Unverified'}</dd>
                  <dt>Commercial use</dt><dd>{selectedModel.commercialUse || 'Unverified'}</dd>
                  <dt>Connection</dt><dd>{selectedModel.integration || 'Unverified'} {result?.model === selectedModel.id ? 'Text test succeeded this session.' : 'Live access not tested.'}</dd>
                  <dt>Evidence</dt><dd>{selectedModel.evidence || 'Unverified'} {selectedModel.source && <a href={selectedModel.source} target="_blank" rel="noreferrer">Model documentation</a>}</dd>
                </dl>
                {selectedModel.note && <p className="mg-ai-muted">{selectedModel.note}</p>}
                <p>Input and output types describe native or catalog-advertised capabilities. They do not enable additional media processing in MomentGrid.</p>
              </div>}
            </div>
            {!loaded && !selectedModel && model && <p>Saved preference: <code>{model}</code>. Load models to verify availability.</p>}
            <div className="mg-ai-actions">
              <button className="mg-primary-button" disabled={!!busy || !validModel} onClick={savePreference}>Save model preference</button>
              {kind === 'text' && <button className="mg-secondary-button" disabled={!!busy || !selectedModel?.testable} onClick={testModel}>{busy === 'test' ? 'Testing…' : 'Test selected model'}</button>}
            </div>
            <p>{kind === 'text' ? 'The test sends a fixed short prompt using an eligible free account.' : 'Planning only. The selected tool does not start processing or generation.'}</p>
        </>}
        {notice && <p className="mg-ai-ready" role="status">{notice}</p>}
        {result && <div className="mg-ai-result" role="status"><strong>Text response received</strong><p>{result.output}</p><small>{result.model} · {new Date(result.checkedAt).toLocaleString()}</small></div>}
      </section>
    </div>
  </div>;
}
