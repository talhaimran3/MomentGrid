import { useEffect, useState } from 'react';
import { getAIProviders, getAIModels, testAIModel } from '../../api/ai.js';
import './ai-models.css';

const setup = {
  gemini: { url: 'https://aistudio.google.com/api-keys', text: 'Create a key on an eligible Free project without billing. Set GEMINI_FREE_TIER_CONFIRMED=true only after checking.' },
  groq: { url: 'https://console.groq.com/keys', text: 'Create a key on the Free plan. Do not link paid billing. Set GROQ_FREE_TIER_CONFIRMED=true only after checking.' },
  openrouter: { url: 'https://openrouter.ai/keys', text: 'Create a key without purchasing credits. Only zero-priced :free text models are listed.' },
  freellmapi: { url: 'https://github.com/tashfeenahmed/freellmapi', text: 'Run FreeLLMAPI on the backend host. For personal testing only: configure free upstream accounts, disable paid routing, enable List models per provider, and allowlist exact text model IDs. Do not use auto or fusion aliases.' },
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
      setProviders(data.providers);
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
    chooseProvider(preference.provider || (next?.kind === 'text' ? 'gemini' : 'agnes'));
    setModel(preference.model || '');
  }
  async function loadModels() {
    setModelSearch(''); setCapabilityFilter('');
    setBusy('models'); setError(''); setResult(null); setNotice(''); setModels([]); setLoaded(false);
    try {
      const data = await getAIModels(provider, kind);
      setModels(data.models); setLoaded(true);
      if (!data.models.some(item => item.id === model)) setModel('');
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  async function testModel() {
    setBusy('test'); setError(''); setResult(null); setNotice('');
    try { setResult(await testAIModel(provider, model, csrfToken)); }
    catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  function savePreference() {
    try {
      const next = { ...saved, [task]: { provider, model } };
      localStorage.setItem(taskKey, JSON.stringify(next));
      setSaved(next);
      setNotice('Task model preference saved in this browser.');
    } catch { setError('Could not save the preference in this browser.'); }
  }

  const activeTask = tasks.find(item => item.id === task);
  const kind = activeTask?.kind || 'text';
  const current = providers.find(item => item.id === provider);
  const selectedModel = models.find(item => item.id === model);
  const validModel = !!selectedModel;
  const isRecommended = item => item.recommendedTasks?.includes(task);
  const capabilityOptions = [...new Set(models.flatMap(item => item.capabilities || []))].sort();
  const search = modelSearch.trim().toLowerCase();
  const visibleModels = models.filter(item => {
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
    <div className="mg-ai-policy"><strong>Free-only mode</strong><p>No automatic inference, paid fallback, or paid upgrades. Provider limits and eligibility still apply. Cloud free tiers may use submitted content; only synthetic text is sent by the test.</p></div>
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
      <p>Assignments are saved on this browser. Workflow execution is not connected to these choices yet.</p>
    </section>
    <div className="mg-ai-grid">
      <section className="mg-ai-panel"><h2>Providers</h2>
        {busy === 'status' && <p>Checking server configuration…</p>}
        {providers.map(item => <button type="button" key={item.id} className={'mg-ai-provider' + (provider === item.id ? ' selected' : '')} aria-pressed={provider === item.id} disabled={!!busy || !item.capabilities?.includes(kind)} onClick={() => chooseProvider(item.id)}>
          <span><strong>{item.name}</strong><small>{item.plan}</small></span>
          <span className={item.ready ? 'mg-ai-ready' : 'mg-ai-muted'}>{!item.capabilities?.includes(kind) ? 'Not compatible' : item.ready ? 'Configured' : item.id === 'openai' ? 'Disabled' : 'Needs setup'}</span>
        </button>)}
      </section>
      <section className="mg-ai-panel"><h2>{current?.name || 'Select a provider'}</h2>
        {current && <>
          <p>{current.detail}</p>
          {setup[provider] && <details open={!current.ready} key={provider}><summary>Server setup</summary><p>{setup[provider].text}</p>
            <a href={setup[provider].url} target="_blank" rel="noreferrer">Open provider setup</a>
            <p>Add settings to <code>backend/.env</code>, then restart the backend.</p>
            <ul>{current.settings.map(key => <li key={key}><code>{key}</code></li>)}</ul>
          </details>}
          {current.ready && <>
            <button className="mg-secondary-button" disabled={!!busy} onClick={loadModels}>{busy === 'models' ? 'Loading…' : 'Load free models'}</button>
            {loaded && <div className="mg-ai-model-picker">
              <h3>Choose a model</h3>
              <div className="mg-ai-model-filters">
                <label className="mg-ai-label" htmlFor="mg-ai-search">Search models
                  <input id="mg-ai-search" type="search" value={modelSearch} placeholder="Name, capability or use case" disabled={!!busy} onChange={event => setModelSearch(event.target.value)} />
                </label>
                <label className="mg-ai-label" htmlFor="mg-ai-capability">Capability
                  <select id="mg-ai-capability" value={capabilityFilter} disabled={!!busy} onChange={event => setCapabilityFilter(event.target.value)}>
                    <option value="">All eligible models</option>
                    <option value="recommended">Recommended for this task</option>
                    {capabilityOptions.map(capability => <option key={capability} value={capability}>{capability}</option>)}
                  </select>
                </label>
              </div>
              <p role="status">{visibleModels.length} of {models.length} eligible models. Recommendations are guidance, not performance rankings.</p>
              <div className="mg-ai-model-list" role="group" aria-label="Eligible models">
                {visibleModels.map(item => <button type="button" key={item.id} disabled={!!busy} aria-pressed={model === item.id} className={'mg-ai-model-card' + (model === item.id ? ' selected' : '')} onClick={() => chooseModel(item.id)}>
                  <span className="mg-ai-model-name"><strong>{item.name}</strong>{isRecommended(item) && <span className="mg-ai-recommended">Recommended</span>}</span>
                  {item.name !== item.id && <small>{item.id}</small>}
                  <span>{item.bestFor || 'Specific model strengths unverified'}</span>
                  <span className="mg-ai-chips">{(item.capabilities || []).map(capability => <span key={capability}>{capability}</span>)}</span>
                  {item.note && <small className="mg-ai-muted">{item.note}</small>}
                </button>)}
                {!visibleModels.length && <p>{models.length ? 'No models match these filters.' : 'No eligible models found.'}</p>}
              </div>
              {selectedModel && <div className="mg-ai-model-detail">
                <h3>{selectedModel.name}</h3>
                <p><strong>Best for:</strong> {selectedModel.bestFor || 'Unverified'}</p>
                {isRecommended(selectedModel) && <p className="mg-ai-ready">Suggested for {activeTask?.name}.</p>}
                <dl>
                  <dt>Model inputs</dt><dd>{selectedModel.inputs?.join(', ') || 'Unverified'}</dd>
                  <dt>Model outputs</dt><dd>{selectedModel.outputs?.join(', ') || 'Unverified'}</dd>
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
            </div>}
            {!loaded && model && <p>Saved preference: <code>{model}</code>. Load models to verify availability.</p>}
            <div className="mg-ai-actions">
              <button className="mg-primary-button" disabled={!!busy || !validModel} onClick={savePreference}>Save model preference</button>
              {kind === 'text' && <button className="mg-secondary-button" disabled={!!busy || !validModel} onClick={testModel}>{busy === 'test' ? 'Testing…' : 'Test selected model'}</button>}
            </div>
            <p>{kind === 'text' ? 'The test sends a short fixed prompt and uses free quota.' : 'Media model selection only. Image and video generation are not connected yet.'}</p>
          </>}
        </>}
        {notice && <p className="mg-ai-ready" role="status">{notice}</p>}
        {result && <div className="mg-ai-result" role="status"><strong>Text response received</strong><p>{result.output}</p><small>{result.model} · {new Date(result.checkedAt).toLocaleString()}</small></div>}
      </section>
    </div>
  </div>;
}
