import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAIProviders, getAIConfiguration, updateAIConfiguration, getAIModels, testAIModel } from '../../api/ai.js';
import { setup } from './ai-models-setup.js';

const sourceLabels = { environment: 'Backend environment', stored: 'Encrypted database', disabled: 'Disabled' };

export default function AIProviderConnections() {
  const [providers, setProviders] = useState([]);
  const [configuration, setConfiguration] = useState(null);
  const [providerId, setProviderId] = useState('gemini');
  const [apiKey, setApiKey] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [kind, setKind] = useState('text');
  const [models, setModels] = useState(null);
  const [modelId, setModelId] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState('refresh');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  function resetResults() {
    setModels(null); setModelId(''); setResult(null);
  }

  async function refresh() {
    setBusy('refresh'); setError(''); setNotice(''); setConfiguration(null); setProviders([]);
    resetResults(); setConfirmed(false); setApiKey('');
    try {
      const [catalogue, config] = await Promise.all([getAIProviders(), getAIConfiguration()]);
      setProviders(catalogue.providers || []);
      setConfiguration(config);
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }

  useEffect(() => { refresh(); }, []);

  const provider = providers.find(item => item.id === providerId);
  const state = configuration?.providers.find(item => item.id === providerId);
  const instructions = setup[providerId];
  const readyCount = providers.filter(item => item.ready).length;

  function selectProvider(id) {
    setProviderId(id); setApiKey(''); setConfirmed(false); setKind('text');
    setError(''); setNotice(''); resetResults();
  }

  async function changeConfiguration(action) {
    if (busy || !configuration?.managed || !state) return;
    if (action === 'disable' && !window.confirm('Disable this provider and remove its UI-saved key? Environment credentials will remain untouched.')) return;
    if (action === 'use-environment' && state.source === 'stored' && !window.confirm('Remove the stored key and switch to the environment credential?')) return;
    setBusy(action); setError(''); setNotice(''); resetResults();
    const body = { action, revision: state.revision };
    if (action === 'save') body.apiKey = apiKey;
    if (action === 'confirm') body.confirmFree = confirmed;
    setApiKey(''); setConfirmed(false);
    try {
      const updated = await updateAIConfiguration(providerId, body, configuration.csrfToken);
      const catalogue = await getAIProviders();
      setConfiguration(updated); setProviders(catalogue.providers || []);
      setNotice(action === 'confirm' ? 'Free-tier access confirmed for today (UTC). No inference has run.' : 'Configuration saved. Confirm free-tier access before loading models.');
    } catch (err) {
      setError(err.message + ' Refresh to check the current configuration.');
      setConfiguration(null); setProviders([]);
    } finally { setBusy(''); }
  }

  async function loadModels() {
    if (busy || !provider?.ready) return;
    setBusy('models'); setError(''); setNotice(''); resetResults();
    try {
      const data = await getAIModels(providerId, kind);
      setModels(data.models);
      setNotice(providerId === 'nvidia' ? 'Documented candidates loaded. Actual account access is unverified.' : 'Eligible catalogue loaded.');
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }

  async function testModel() {
    if (busy || !provider?.ready || kind !== 'text' || !models?.some(model => model.id === modelId && model.testable)) return;
    setBusy('test'); setError(''); setResult(null); setNotice('');
    try { setResult(await testAIModel(providerId, modelId, configuration.csrfToken)); }
    catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }

  return <section className="mg-connections-ai" aria-label="AI provider configuration">
    <div className="mg-conn-heading">
      <div><h2>AI provider connections</h2><p>{readyCount} configured of {providers.length} adapters · Paid fallback disabled</p></div>
      <button type="button" className="mg-secondary-button" disabled={!!busy} onClick={refresh}> {busy === 'refresh' ? 'Refreshing…' : 'Refresh configuration'}</button>
    </div>
    {error && <p className="mg-conn-alert" role="alert">{error}</p>}
    {notice && <p className="mg-conn-notice" role="status">{notice}</p>}
    {configuration && !configuration.managed && <div className="mg-conn-callout"><strong>Environment-only configuration</strong><p>Existing environment credentials still work. Enable encrypted configuration in the backend and worker to manage keys and confirm free access here. See the backend setup instructions.</p></div>}
    <div className="mg-conn-provider-layout">
      <aside className="mg-conn-panel mg-conn-provider-list">
        <label className="mg-conn-field">Find provider<input type="search" value={query} placeholder="Gemini, FreeLLMAPI…" onChange={e => setQuery(e.target.value)}/></label>
        {providers.filter(item => (item.name + ' ' + item.id).toLowerCase().includes(query.toLowerCase())).map(item => <button type="button" className={'mg-conn-provider-row' + (item.id === providerId ? ' selected' : '')} key={item.id} aria-pressed={item.id === providerId} disabled={!!busy} onClick={() => selectProvider(item.id)}>
          <span className="mg-conn-provider-icon" aria-hidden="true">{item.id === 'freellmapi' ? 'FL' : item.name.slice(0, 2).toUpperCase()}</span>
          <span><strong>{item.name}</strong><small>{item.plan}</small></span>
          <span className={'mg-conn-badge' + (item.ready ? ' good' : '')}>{item.ready ? 'Configured' : item.id === 'openai' ? 'Disabled' : 'Setup required'}</span>
        </button>)}
        <Link to="/ai-models">Explore the complete model catalogue</Link>
      </aside>
      <div className="mg-conn-panel mg-conn-editor">
        {provider ? <>
          <div className="mg-conn-heading"><div><h2>{provider.name}</h2><p>{provider.plan}</p></div><span className={'mg-conn-badge' + (provider.ready ? ' good' : '')}>{provider.ready ? 'Configured' : 'Not ready'}</span></div>
          {instructions && <p>{instructions.text} <a href={instructions.url} target="_blank" rel="noreferrer">Provider setup</a></p>}
          {providerId === 'freellmapi' && <div className="mg-conn-step">
            <h3>Local gateway</h3>
            <p>{provider.detail}</p>
            <p>In the backend terminal, run <code>npm run freellmapi:status</code> to inspect the container and <code>npm run freellmapi:check</code> to check the eligible catalogue without inference. Set up upstream keys in the private gateway dashboard on port 3001, then save its unified key here.</p>
            <small>Configured does not mean online or independently verified free. Keep the gateway port private.</small>
          </div>}
          {state ? <>
            <div className="mg-conn-step">
              <h3>1. API credential</h3>
              <div className="mg-conn-key-status"><div><small>Source</small><strong>{sourceLabels[state.source]}</strong></div><div><small>API key</small><strong>{state.hasCredential ? '•••••••••••• (configured)' : 'Not configured'}</strong></div></div>
              {configuration.managed && <>
                <form className="mg-conn-form" onSubmit={event => { event.preventDefault(); changeConfiguration('save'); }}>
                  <label className="mg-conn-field">New API key<input type="password" autoComplete="new-password" spellCheck={false} value={apiKey} maxLength={2048} placeholder={state.hasCredential ? 'Enter replacement key' : 'Enter API key'} onChange={event => setApiKey(event.target.value)} disabled={!!busy}/></label>
                  <button type="submit" className="mg-primary-button" disabled={!!busy || !apiKey.trim()}>Save encrypted key</button>
                </form>
                <div className="mg-conn-actions">
                  {state.hasEnvironmentCredential && state.source !== 'environment' && <button className="mg-secondary-button" type="button" disabled={!!busy} onClick={() => changeConfiguration('use-environment')}>Use environment key</button>}
                  {state.source !== 'disabled' && <button className="mg-secondary-button" type="button" disabled={!!busy} onClick={() => changeConfiguration('disable')}>Disable / remove saved key</button>}
                </div>
                <small>Stored keys never appear in responses. Disabling does not delete the original .env key.</small>
              </>}
            </div>
            <div className="mg-conn-step">
              <h3>2. Confirm free-tier access</h3>
              <div className="mg-conn-key-status"><div><small>UTC date</small><strong>{configuration.utcDate}</strong></div><span className={'mg-conn-badge' + (state.confirmed ? ' good' : '')}>{state.confirmed ? 'Confirmed today' : 'Confirmation required'}</span></div>
              {configuration.managed && state.hasCredential && <><label className="mg-conn-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} disabled={!!busy}/> I checked the provider account today: paid billing, automatic top-ups and paid routing are disabled, and the selected free quota is available.</label><button className="mg-primary-button" type="button" disabled={!!busy || !confirmed} onClick={() => changeConfiguration('confirm')}>Confirm for today (UTC)</button></>}
              <small>Confirmation is your account attestation, not an independent billing check. It expires at midnight UTC. Key changes require fresh confirmation.</small>
            </div>
          </> : <p>{provider.detail}</p>}
          {!!provider.settings?.length && <details className="mg-conn-step"><summary>Environment settings and advanced setup</summary><ul>{provider.settings.map(setting => <li key={setting}><code>{setting}</code></li>)}</ul>{providerId === 'freellmapi' && <p>Gateway URL and qualified model allowlist remain backend environment settings.</p>}{providerId === 'ollama' && <p>Start the Node web service using npm run start:ollama after installing the runtime and a local model. Manual local-only setup also remains supported. No API key, cloud routing or automatic model downloads.</p>}</details>}
          {provider.id !== 'openai' && <div className="mg-conn-step">
            <h3>3. Load models &amp; test</h3><p>{provider.ready ? 'Load the existing free-only adapter catalogue before testing.' : 'Complete all required settings first.'}</p>
            <label className="mg-conn-field">Catalogue type<select value={kind} disabled={!!busy} onChange={e => { setKind(e.target.value); resetResults(); }}>{provider.capabilities.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
            <button type="button" className="mg-secondary-button" disabled={!!busy || !provider.ready} onClick={loadModels}>{busy === 'models' ? 'Loading…' : 'Load models'}</button>
            {models && <><p>{models.length} eligible catalogue entries</p><label className="mg-conn-field">Model<select value={modelId} disabled={!!busy} onChange={e => { setModelId(e.target.value); setResult(null); }}><option value="">Select model</option>{models.map(model => <option key={model.id} value={model.id}>{model.name}{model.candidateOnly ? ' (candidate)' : ''}</option>)}</select></label>{models.find(m => m.id === modelId)?.bestFor && <p>{models.find(m => m.id === modelId).bestFor}</p>}<button type="button" className="mg-primary-button" disabled={!!busy || !provider.ready || kind !== 'text' || !models.some(model => model.id === modelId && model.testable)} onClick={testModel}>{busy === 'test' ? 'Testing…' : 'Run text diagnostic'}</button></>}
            {result && <div className="mg-conn-notice" role="status"><strong>Response received</strong><p>{result.output}</p><small>{new Date(result.checkedAt).toLocaleString()}</small></div>}
            <small>Only an explicitly selected eligible text model can run the bounded synthetic test. Media catalogue entries are planning only.</small>
          </div>}
        </> : <p>{busy === 'refresh' ? 'Loading provider configuration…' : 'Select a provider or refresh configuration.'}</p>}
      </div>
    </div>
  </section>;
}
