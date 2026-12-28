import { useEffect, useState } from 'react';
import { getAIProviders, getAIModels, testAIModel } from '../../api/ai.js';
import './ai-models.css';

const setup = {
  gemini: { url: 'https://aistudio.google.com/api-keys', text: 'Create a key on an eligible Free project without billing. Set GEMINI_FREE_TIER_CONFIRMED=true only after checking.' },
  groq: { url: 'https://console.groq.com/keys', text: 'Create a key on the Free plan. Do not link paid billing. Set GROQ_FREE_TIER_CONFIRMED=true only after checking.' },
  openrouter: { url: 'https://openrouter.ai/keys', text: 'Create a key without purchasing credits. Only zero-priced :free text models are listed.' },
  ollama: { url: 'https://docs.ollama.com/', text: 'On the backend host, install Ollama, start it with OLLAMA_NO_CLOUD=1, and manually install a local model. Set OLLAMA_BASE_URL=http://127.0.0.1:11434 and OLLAMA_LOCAL_ONLY=true. A Codespace cannot reach Ollama on your PC through localhost.' }
};

function readPreference() {
  try { return JSON.parse(localStorage.getItem('momentgrid.ai.preference')) || {}; }
  catch { return {}; }
}

export default function AIModelsPage() {
  const [providers, setProviders] = useState([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [provider, setProvider] = useState(() => readPreference().provider || 'gemini');
  const [model, setModel] = useState(() => readPreference().model || '');
  const [models, setModels] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState('status');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState('');

  async function refresh() {
    setBusy('status'); setError(''); setResult(null); setModels([]); setLoaded(false); setNotice('');
    try {
      const data = await getAIProviders();
      setProviders(data.providers);
      setCsrfToken(data.csrfToken);
    } catch (err) {
      setProviders([]); setCsrfToken(''); setError(err.message);
    } finally { setBusy(''); }
  }
  useEffect(() => { refresh(); }, []);

  function chooseProvider(id) {
    setProvider(id); setModel(''); setModels([]); setLoaded(false); setResult(null); setError(''); setNotice('');
  }
  async function loadModels() {
    setBusy('models'); setError(''); setResult(null); setNotice(''); setModels([]); setLoaded(false);
    try {
      const data = await getAIModels(provider);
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
      localStorage.setItem('momentgrid.ai.preference', JSON.stringify({ provider, model }));
      setNotice('Model preference saved in this browser.');
    } catch { setError('Could not save the preference in this browser.'); }
  }

  const current = providers.find(item => item.id === provider);
  const validModel = models.some(item => item.id === model);
  return <div className="mg-ai">
    <header className="mg-ai-heading">
      <div><h1>AI Models</h1><p>Choose a text model for MomentGrid's AI workflows.</p></div>
      <button className="mg-secondary-button" disabled={!!busy} onClick={refresh}>Refresh configuration</button>
    </header>
    <div className="mg-ai-policy"><strong>Free-only mode</strong><p>No automatic inference, paid fallback, or paid upgrades. Provider limits and eligibility still apply. Cloud free tiers may use submitted content; only synthetic text is sent by the test.</p></div>
    {error && <p className="mg-ai-error" role="alert">{error}</p>}
    <div className="mg-ai-grid">
      <section className="mg-ai-panel"><h2>Providers</h2>
        {busy === 'status' && <p>Checking server configuration…</p>}
        {providers.map(item => <button type="button" key={item.id} className={'mg-ai-provider' + (provider === item.id ? ' selected' : '')} aria-pressed={provider === item.id} disabled={!!busy} onClick={() => chooseProvider(item.id)}>
          <span><strong>{item.name}</strong><small>{item.plan}</small></span>
          <span className={item.ready ? 'mg-ai-ready' : 'mg-ai-muted'}>{item.ready ? 'Configured' : item.id === 'openai' ? 'Disabled' : 'Needs setup'}</span>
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
            {loaded && <div className="mg-ai-label"><label htmlFor="mg-ai-model">Model</label>
              <select id="mg-ai-model" value={validModel ? model : ''} disabled={!!busy || !models.length} onChange={event => { setModel(event.target.value); setResult(null); setNotice(''); }}>
                <option value="">{models.length ? 'Select a model' : 'No eligible models found'}</option>
                {models.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>}
            {!loaded && model && <p>Saved preference: <code>{model}</code>. Load models to verify availability.</p>}
            <div className="mg-ai-actions">
              <button className="mg-primary-button" disabled={!!busy || !validModel} onClick={savePreference}>Save model preference</button>
              <button className="mg-secondary-button" disabled={!!busy || !validModel} onClick={testModel}>{busy === 'test' ? 'Testing…' : 'Test selected model'}</button>
            </div>
            <p>Saving is browser-local. The test sends a short fixed prompt and uses free quota. Studio workflows are not connected yet.</p>
          </>}
        </>}
        {notice && <p className="mg-ai-ready" role="status">{notice}</p>}
        {result && <div className="mg-ai-result" role="status"><strong>Text response received</strong><p>{result.output}</p><small>{result.model} · {new Date(result.checkedAt).toLocaleString()}</small></div>}
      </section>
    </div>
  </div>;
}
