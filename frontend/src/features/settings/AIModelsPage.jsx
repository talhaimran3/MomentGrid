import { useEffect, useMemo, useRef, useState } from 'react';
import { getAIProviders, getAIModels, testAIModel } from '../../api/ai.js';
import { CatalogueView, ConnectionsView, DiagnosticsView, TaskAssignmentsView, emptyFilters } from './AIModelSections.jsx';
import { buildCatalogue, catalogueKey, combineProviders, liveKey, makeTaskPreference, readTaskPreferences, taskPreferenceKey } from './ai-models-catalogue.js';
import AIUsageView from './AIUsageView.jsx';
import './ai-models.css';

const tabs = [
  ['catalogue', 'Model catalogue'],
  ['connections', 'Connections'],
  ['assignments', 'Task assignments'],
  ['usage', 'Usage & fallback'],
  ['diagnostics', 'Diagnostics']
];

export default function AIModelsPage() {
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') === 'usage' ? 'usage' : 'catalogue');
  const [providers, setProviders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [labels, setLabels] = useState({});
  const [checkedOn, setCheckedOn] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const [live, setLive] = useState({});
  const [saved, setSaved] = useState(readTaskPreferences);
  const [taskId, setTaskId] = useState('highlight');
  const [assignmentProvider, setAssignmentProvider] = useState(() => readTaskPreferences().highlight?.provider || 'gemini');
  const [assignmentModel, setAssignmentModel] = useState(() => readTaskPreferences().highlight?.model || '');
  const [diagnosticProvider, setDiagnosticProvider] = useState('gemini');
  const [diagnosticModel, setDiagnosticModel] = useState('');
  const [filters, setFilters] = useState(emptyFilters);
  const [selectedKey, setSelectedKey] = useState('');
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState('configuration');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const pending = useRef(false);
  const counter = useRef(0);
  const entries = useMemo(() => buildCatalogue(providers, live), [providers, live]);

  function begin(action) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(action); setError(''); setNotice('');
    return true;
  }

  function finish() {
    pending.current = false;
    setBusy('');
  }

  function record(item) {
    const event = { ...item, id: ++counter.current, checkedAt: item.checkedAt || new Date().toISOString() };
    setHistory(previous => [event, ...previous].slice(0, 30));
  }

  async function refresh() {
    if (!begin('configuration')) return;
    setLive({}); setCsrfToken('');
    try {
      const data = await getAIProviders();
      setProviders(combineProviders(data));
      setTasks(data.tasks || []);
      setLabels(data.accessLabels || {});
      setCheckedOn(data.checkedOn || '');
      setCsrfToken(data.csrfToken || '');
    } catch (err) {
      setProviders([]); setTasks([]); setLabels({}); setCheckedOn('');
      setError(err.message);
    } finally { finish(); }
  }

  useEffect(() => { refresh(); }, []);

  async function loadModels(providerId, kind) {
    const provider = providers.find(item => item.id === providerId);
    if (!provider?.ready || !provider.liveCapabilities?.includes(kind)) return;
    const key = liveKey(providerId, kind);
    if (!begin(key)) return;
    setLive(previous => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
    const event = { providerName: provider.name, kind, type: 'catalogue' };
    try {
      const data = await getAIModels(providerId, kind);
      if (!Array.isArray(data.models)) throw new Error('Invalid model catalogue response.');
      const checkedAt = new Date().toISOString();
      setLive(previous => ({ ...previous, [key]: { models: data.models, checkedAt } }));
      const message = providerId === 'nvidia'
        ? data.models.length + ' documented candidates loaded; account access is unverified.'
        : data.models.length + ' ' + kind + ' catalogue entries loaded.';
      record({ ...event, ok: true, message, checkedAt });
      setNotice(provider.name + ': ' + message);
    } catch (err) {
      record({ ...event, ok: false, message: err.message });
      setError(provider.name + ': ' + err.message);
    } finally { finish(); }
  }

  async function runDiagnostic(model) {
    const current = entries.find(entry => entry.key === model.key);
    if (!current?.testable || !current.providerReady || !csrfToken || !begin('test')) return;
    const event = { providerName: current.providerName, model: current.id, type: 'test' };
    try {
      const data = await testAIModel(current.providerId, current.id, csrfToken);
      record({ ...event, ok: true, message: 'Text response received.', output: data.output, checkedAt: data.checkedAt });
      setNotice(current.providerName + ': text response received.');
    } catch (err) {
      record({ ...event, ok: false, message: err.message });
      setError(err.message);
    } finally { finish(); }
  }

  function chooseTask(id) {
    const task = tasks.find(item => item.id === id);
    const preference = saved[id] || {};
    const fallback = task?.kind === 'text' ? 'gemini' : providers.find(item => item.capabilities?.includes(task?.kind))?.id;
    setTaskId(id);
    setAssignmentProvider(preference.provider || fallback || '');
    setAssignmentModel(preference.model || '');
    setNotice(''); setError('');
  }

  function updatePreferences(next, message) {
    try {
      localStorage.setItem(taskPreferenceKey, JSON.stringify(next));
      setSaved(next); setNotice(message); setError('');
    } catch {
      setError('Could not save the preference in this browser.');
    }
  }

  function savePreference() {
    const model = entries.find(item => item.key === catalogueKey(assignmentProvider, assignmentModel));
    const task = tasks.find(item => item.id === taskId);
    const preference = makeTaskPreference(model, task);
    if (!preference || pending.current) return;
    updatePreferences({ ...saved, [taskId]: preference }, preference.planningOnly ? 'Planning preference saved. No execution enabled.' : 'Eligible text preference saved in this browser.');
  }

  function clearPreference(id) {
    if (pending.current) return;
    const next = { ...saved };
    delete next[id];
    updatePreferences(next, 'Assignment cleared.');
    setAssignmentModel('');
  }

  function browseProvider(id) {
    setFilters({ ...emptyFilters, provider: id });
    setSelectedKey(''); setTab('catalogue');
  }

  function browseKind(kind) {
    setFilters({ ...emptyFilters, kind });
    setSelectedKey(''); setTab('catalogue');
  }

  function assignFromCatalogue(id, model) {
    setTaskId(id); setAssignmentProvider(model.providerId); setAssignmentModel(model.id);
    setNotice(''); setError(''); setTab('assignments');
  }

  function openDiagnostic(model) {
    setDiagnosticProvider(model.providerId); setDiagnosticModel(model.id);
    setTab('diagnostics');
  }

  const shared = { entries, providers, labels, live, busy, onLoad: loadModels };
  const assignedCount = tasks.filter(task => saved[task.id]?.model).length;
  const configuredCount = providers.filter(provider => provider.ready && provider.hasAdapter).length;
  const directoryCount = providers.filter(provider => provider.models.length).length;

  return <div className="mg-ai">
    <header className="mg-ai-heading">
      <div><h1>AI Models</h1><p>Discover models, manage connections and choose the right model for each task.</p></div>
      <button className="mg-secondary-button" type="button" disabled={!!busy} onClick={refresh}>{busy === 'configuration' ? 'Loading configuration…' : 'Refresh configuration'}</button>
    </header>
    <div className="mg-ai-overview">
      <div className="mg-ai-metric"><small>Providers & tools</small><strong>{directoryCount}</strong></div>
      <div className="mg-ai-metric"><small>Models & tools</small><strong>{entries.length}</strong></div>
      <div className="mg-ai-metric"><small>Configured adapters</small><strong>{configuredCount}</strong></div>
      <div className="mg-ai-metric"><small>Assigned tasks</small><strong>{assignedCount} <span>/ {tasks.length}</span></strong></div>
    </div>
    <div className="mg-ai-policy"><div><strong>Free-only mode · £0 paid API budget</strong><p>No paid fallback. AI tasks run only after authorization. Trial, browser, local and unverified catalogue options are not guaranteed free APIs. Keep paid billing disabled.</p></div><small>Catalogue documentation checked: {checkedOn || '—'}</small></div>
    <nav className="mg-ai-tabs" aria-label="AI Models sections">{tabs.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} className={tab === id ? 'selected' : ''} onClick={() => setTab(id)}>{label}</button>)}</nav>
    {error && <p className="mg-ai-error" role="alert">{error}</p>}
    {notice && <p className="mg-ai-notice" role="status">{notice}</p>}
    {busy === 'configuration' ? <div className="mg-ai-panel" role="status">Loading provider configuration and catalogue…</div> : <>
      {tab === 'catalogue' && <CatalogueView {...shared} tasks={tasks} filters={filters} onFilters={setFilters} activeTaskId={taskId} onTask={chooseTask} selectedKey={selectedKey} onSelect={setSelectedKey} onAssign={assignFromCatalogue} onDiagnostic={openDiagnostic}/>}
      {tab === 'connections' && <ConnectionsView {...shared} onBrowse={browseProvider}/>}
      {tab === 'assignments' && <><div className="mg-ai-panel"><p>Configure the saved free fallback order used by each supported workflow.</p><button className="mg-secondary-button" onClick={() => setTab('usage')}>Configure execution fallback chains</button></div><TaskAssignmentsView {...shared} tasks={tasks} saved={saved} taskId={taskId} providerId={assignmentProvider} modelId={assignmentModel} onTask={chooseTask} onProvider={id => { setAssignmentProvider(id); setAssignmentModel(''); }} onModel={setAssignmentModel} onSave={savePreference} onClear={clearPreference} onBrowse={browseKind}/></>}
      {tab === 'usage' && <AIUsageView {...shared} csrfToken={csrfToken}/>}
      {tab === 'diagnostics' && <DiagnosticsView {...shared} providerId={diagnosticProvider} modelId={diagnosticModel} onProvider={id => { setDiagnosticProvider(id); setDiagnosticModel(''); }} onModel={setDiagnosticModel} onTest={runDiagnostic} history={history}/>}
    </>}
  </div>;
}
