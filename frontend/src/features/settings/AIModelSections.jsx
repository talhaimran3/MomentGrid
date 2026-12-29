import { useEffect, useState } from 'react';
import { setup } from './ai-models-setup.js';
import {
  accessLabel, catalogueKey, filterCatalogue, isCompatible, kindLabels, liveKey,
  makeTaskPreference, modelStatus, modelStatusLabels, providerStatus, providerStatusLabels
} from './ai-models-catalogue.js';

export const emptyFilters = {
  query: '', provider: '', kind: '', capability: '', access: '', status: '', sort: 'provider', recommended: false
};
const pageSize = 12;
const providerReadyFor = (provider, kind) => provider?.ready && provider.liveCapabilities?.includes(kind);
const formatDate = value => value ? new Date(value).toLocaleString() : '—';

function LabelledSelect({ label, value, onChange, children, disabled = false }) {
  return <label className="mg-ai-field">{label}
    <select value={value} onChange={event => onChange(event.target.value)} disabled={disabled}>{children}</select>
  </label>;
}

function AccessBadge({ model, provider, labels }) {
  const status = model?.accessStatus || provider?.accessStatus;
  return <span className="mg-ai-badge">{accessLabel(labels, status, provider?.plan)}</span>;
}

function ProviderBadge({ provider }) {
  const status = providerStatus(provider);
  return <span className={'mg-ai-badge ' + (status === 'configured' ? 'mg-ai-good' : '')}>{providerStatusLabels[status]}</span>;
}

function ModelBadge({ model }) {
  const status = modelStatus(model);
  return <span className={'mg-ai-badge ' + (status === 'eligible' ? 'mg-ai-good' : status === 'candidate' ? 'mg-ai-warn' : '')}>{modelStatusLabels[status]}</span>;
}

function Chips({ items, limit = 3 }) {
  const list = items || [];
  return <div className="mg-ai-chips">{list.slice(0, limit).map(item => <span key={item}>{item}</span>)}{list.length > limit && <span>+{list.length - limit}</span>}</div>;
}

function LoadButton({ provider, kind, live, busy, onLoad }) {
  if (!providerReadyFor(provider, kind)) return null;
  const snapshot = live[liveKey(provider.id, kind)];
  const isText = kind === 'text';
  const candidate = provider.id === 'nvidia';
  const label = candidate ? 'Load test candidates' : isText ? 'Load eligible text models' : 'Load ' + kind + ' catalogue';
  return <div className="mg-ai-load">
    <button type="button" className="mg-secondary-button" disabled={!!busy} onClick={() => onLoad(provider.id, kind)}>{busy === liveKey(provider.id, kind) ? 'Loading…' : snapshot ? 'Reload ' + kind + ' catalogue' : label}</button>
    {snapshot && <small>{snapshot.models.length} {candidate ? 'documented candidates' : 'entries'} · {formatDate(snapshot.checkedAt)}</small>}
  </div>;
}

export function ConnectionsView({ providers, labels, live, busy, onLoad, onBrowse }) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('adapters');
  const [access, setAccess] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const visible = providers.filter(provider => {
    if (scope === 'adapters' && !provider.hasAdapter) return false;
    if (scope === 'directory' && provider.hasAdapter) return false;
    if (access && provider.accessStatus !== access) return false;
    if (status && providerStatus(provider) !== status) return false;
    return [provider.name, provider.id, provider.detail, ...(provider.models || []).map(model => model.name)].join(' ').toLowerCase().includes(query.trim().toLowerCase());
  });
  const limit = Math.max(0, Math.ceil(visible.length / pageSize) - 1);
  const currentPage = Math.min(page, limit);
  function change(setter, value) { setter(value); setPage(0); }
  return <section className="mg-ai-panel" aria-labelledby="ai-connections-title">
    <div className="mg-ai-section-heading"><div><h2 id="ai-connections-title">Provider connections</h2><p>Manage configured adapters, setup instructions and catalogue-only options. Manage hosted API keys and free-tier confirmation in Connections; credentials stay on the backend.</p></div></div>
    <div className="mg-ai-filters">
      <label className="mg-ai-field mg-ai-search-field">Search providers or models<input type="search" value={query} onChange={e => change(setQuery, e.target.value)} placeholder="Search FreeLLMAPI, Gemini, Whisper…" /></label>
      <LabelledSelect label="Provider type" value={scope} onChange={value => change(setScope, value)}><option value="adapters">Adapters & disabled APIs</option><option value="all">All providers and tools</option><option value="directory">Catalogue only</option></LabelledSelect>
      <LabelledSelect label="Connection status" value={status} onChange={value => change(setStatus, value)}><option value="">All statuses</option>{Object.entries(providerStatusLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</LabelledSelect>
      <LabelledSelect label="Access / pricing" value={access} onChange={value => change(setAccess, value)}><option value="">All access types</option>{Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}<option value="disabled">Disabled</option></LabelledSelect>
    </div>
    <p className="mg-ai-result-count">{visible.length} providers · Expand a connection for setup and model loading.</p>
    <div className="mg-ai-provider-grid">
      {visible.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(provider => <details className="mg-ai-connection" key={provider.id}>
        <summary><div className="mg-ai-connection-name"><strong>{provider.name}</strong><small>{provider.models.length} listed entries</small></div><ProviderBadge provider={provider}/></summary>
        <div className="mg-ai-connection-body">
          <AccessBadge provider={provider} labels={labels}/>
          <p>{provider.detail}</p>
          {provider.quota && <p><strong>Limits:</strong> {provider.quota}</p>}
          <Chips items={(provider.capabilities || []).map(kind => kindLabels[kind] || kind)} limit={8}/>
          {setup[provider.id] && <div className="mg-ai-setup">
            <h3>Server setup</h3><p>{setup[provider.id].text}</p>
            <p>Use the <a href="/connections">Connections page</a> for secure key management, or add these settings to <code>backend/.env</code> and restart the backend. For hosted or gateway access, confirm today's UTC free-plan date only after checking billing, quota and routing.</p>
            <div className="mg-ai-env">{(provider.settings || []).map(key => <code key={key}>{key}</code>)}</div>
            <a href={setup[provider.id].url} target="_blank" rel="noreferrer">Open provider setup ↗</a>
          </div>}
          {provider.source && <a href={provider.source} target="_blank" rel="noreferrer">Provider documentation ↗</a>}
          {provider.ready && <div className="mg-ai-actions">{(provider.liveCapabilities || []).map(kind => <LoadButton key={kind} provider={provider} kind={kind} live={live} busy={busy} onLoad={onLoad}/>)}</div>}
          {!provider.ready && provider.hasAdapter && providerStatus(provider) !== 'disabled' && <p>Complete setup in Connections or the backend, then refresh configuration to enable model loading.</p>}
          {provider.models.length > 0 && <button className="mg-secondary-button" type="button" onClick={() => onBrowse(provider.id)}>Browse this provider's models</button>}
        </div>
      </details>)}
    </div>
    {!visible.length && <div className="mg-ai-empty">No providers match these filters.</div>}
    <Pagination page={currentPage} total={visible.length} onChange={setPage}/>
  </section>;
}

function Pagination({ page, total, onChange }) {
  if (total <= pageSize) return null;
  const last = Math.ceil(total / pageSize) - 1;
  return <div className="mg-ai-pagination"><p>{page * pageSize + 1}–{Math.min(total, (page + 1) * pageSize)} of {total}</p><div className="mg-ai-actions">
    <button type="button" className="mg-secondary-button" disabled={page === 0} onClick={() => onChange(page - 1)}>Previous</button>
    <button type="button" className="mg-secondary-button" disabled={page === last} onClick={() => onChange(page + 1)}>Next</button>
  </div></div>;
}

export function ModelDetail({ model, provider, labels, tasks, activeTaskId, live, busy, onLoad, onAssign, onDiagnostic }) {
  const [targetTask, setTargetTask] = useState('');
  useEffect(() => { setTargetTask(''); }, [model?.key]);
  if (!model) return <aside id="mg-ai-model-inspector" className="mg-ai-panel mg-ai-inspector"><h2>Model details</h2><div className="mg-ai-empty">Select a model to view capabilities, cost, setup and task options.</div></aside>;
  const compatible = tasks.filter(task => isCompatible(model, task));
  const selected = compatible.find(task => task.id === targetTask) || compatible.find(task => task.id === activeTaskId) || compatible.find(task => model.recommendedTasks?.includes(task.id)) || compatible[0];
  const fields = [
    ['Model inputs', model.inputs?.join(', ')],
    ['Model outputs', model.outputs?.join(', ')],
    ['Access / pricing', accessLabel(labels, model.accessStatus, provider?.plan)],
    ['Cost policy', model.cost || provider?.plan],
    ['Usage limits', model.quota || provider?.quota],
    ['Speed', model.speed],
    ['Hardware', model.hardware],
    ['Commercial use', model.commercialUse],
    ['Integration', model.integration],
    ['Evidence', model.evidence]
  ];
  return <aside id="mg-ai-model-inspector" className="mg-ai-panel mg-ai-inspector" aria-label="Selected model details">
    <div className="mg-ai-section-heading"><div><small>{model.providerName}</small><h2>{model.name}</h2>{model.name !== model.id && <code>{model.id}</code>}</div></div>
    <div className="mg-ai-actions"><AccessBadge model={model} provider={provider} labels={labels}/><ModelBadge model={model}/></div>
    <p><strong>Best for:</strong> {model.bestFor || 'Specific model strengths unverified.'}</p>
    <Chips items={model.capabilities} limit={99}/>
    <dl className="mg-ai-facts">{fields.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value || 'Unverified'}</dd></div>)}</dl>
    {model.note && <p className="mg-ai-callout">{model.note}</p>}
    {model.source && <a href={model.source} target="_blank" rel="noreferrer">Model documentation ↗</a>}
    <p>Native capabilities describe the model, not features enabled in MomentGrid.</p>
    {provider?.ready && (provider.liveCapabilities || []).filter(kind => model.kinds?.includes(kind)).map(kind => <LoadButton key={kind} provider={provider} kind={kind} live={live} busy={busy} onLoad={onLoad}/>)}
    <div className="mg-ai-inspector-actions">
      <h3>Use this model</h3>
      {selected ? <><LabelledSelect label="Compatible task" value={selected.id} onChange={setTargetTask}>{compatible.map(task => <option key={task.id} value={task.id}>{task.name}{model.recommendedTasks?.includes(task.id) ? ' (suggested)' : ''}</option>)}</LabelledSelect>
        <button className="mg-primary-button" type="button" onClick={() => onAssign(selected.id, model)}>Assign to task</button></> : <p>No compatible task assignment available.</p>}
      {model.testable && <button type="button" className="mg-secondary-button" disabled={!!busy} onClick={() => onDiagnostic(model)}>Open text diagnostic</button>}
    </div>
  </aside>;
}

export function CatalogueView({ entries, providers, labels, tasks, filters, onFilters, activeTaskId, onTask, selectedKey, onSelect, live, busy, onLoad, onAssign, onDiagnostic }) {
  const [page, setPage] = useState(0);
  const activeTask = tasks.find(task => task.id === activeTaskId);
  const visible = filterCatalogue(entries, filters, activeTaskId);
  const selected = entries.find(entry => entry.key === selectedKey);
  const capabilityOptions = [...new Set(entries.flatMap(entry => entry.capabilities || []))].sort();
  const kinds = [...new Set(entries.flatMap(entry => entry.kinds || []))];
  const limit = Math.max(0, Math.ceil(visible.length / pageSize) - 1);
  const currentPage = Math.min(page, limit);
  const change = (key, value) => { onFilters({ ...filters, [key]: value }); setPage(0); };
  const reset = () => { onFilters({ ...emptyFilters }); setPage(0); };
  return <div className="mg-ai-catalogue-layout">
    <section className="mg-ai-panel mg-ai-catalogue" aria-labelledby="ai-catalogue-title">
      <div className="mg-ai-section-heading"><div><h2 id="ai-catalogue-title">Model catalogue</h2><p>Search every provider at once. Browse documented capabilities or load eligible models from configured connections.</p></div><button className="mg-secondary-button" type="button" onClick={reset}>Clear filters</button></div>
      <label className="mg-ai-field mg-ai-search-field">Search models, providers or use cases<input type="search" placeholder="e.g. GPT-OSS, narration, captions, image generation" value={filters.query} onChange={e => change('query', e.target.value)}/></label>
      <div className="mg-ai-filters">
        <LabelledSelect label="Provider" value={filters.provider} onChange={value => change('provider', value)}><option value="">All providers</option>{providers.filter(provider => entries.some(entry => entry.providerId === provider.id)).map(provider => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</LabelledSelect>
        <LabelledSelect label="Model category" value={filters.kind} onChange={value => change('kind', value)}><option value="">All categories</option>{kinds.map(kind => <option key={kind} value={kind}>{kindLabels[kind] || kind}</option>)}</LabelledSelect>
        <LabelledSelect label="Capability" value={filters.capability} onChange={value => change('capability', value)}><option value="">All capabilities</option>{capabilityOptions.map(capability => <option key={capability} value={capability}>{capability}</option>)}</LabelledSelect>
        <LabelledSelect label="Access / pricing" value={filters.access} onChange={value => change('access', value)}><option value="">All access types</option>{Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</LabelledSelect>
        <LabelledSelect label="Availability" value={filters.status} onChange={value => change('status', value)}><option value="">All availability</option>{Object.entries(modelStatusLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</LabelledSelect>
        <LabelledSelect label="Sort" value={filters.sort} onChange={value => change('sort', value)}><option value="provider">Provider, then name</option><option value="name">Model name</option><option value="recommended">Suggested for selected task</option></LabelledSelect>
      </div>
      <LabelledSelect label="Recommendation task" value={activeTaskId} onChange={onTask}>{tasks.map(task => <option value={task.id} key={task.id}>{task.name}</option>)}</LabelledSelect>
      <label className="mg-ai-check"><input type="checkbox" checked={filters.recommended} onChange={e => change('recommended', e.target.checked)}/> Suggested for {activeTask?.name || 'selected task'} only</label>
      <div className="mg-ai-result-count" role="status">{visible.length} of {entries.length} models and tools</div>
      <div className="mg-ai-model-list">
        {visible.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(model => <button type="button" key={model.key} aria-pressed={selectedKey === model.key} className={'mg-ai-model-row' + (selectedKey === model.key ? ' selected' : '')} onClick={() => { onSelect(model.key); if (window.matchMedia("(max-width:1100px)").matches) document.getElementById("mg-ai-model-inspector")?.scrollIntoView({ block: "start" }); }}>
          <div className="mg-ai-model-head"><div><small>{model.providerName}</small><strong>{model.name}</strong></div><span aria-hidden="true" className="mg-ai-arrow">›</span></div>
          <div className="mg-ai-actions"><AccessBadge model={model} labels={labels}/><ModelBadge model={model}/>{model.recommendedTasks?.includes(activeTaskId) && <span className="mg-ai-badge mg-ai-good">Suggested</span>}</div>
          <span className="mg-ai-model-best">{model.bestFor || 'Specific model strengths unverified'}</span><Chips items={model.capabilities}/>
        </button>)}
      </div>
      {!visible.length && <div className="mg-ai-empty">No models match these filters. Clear filters or load models under Connections.</div>}
      <Pagination page={currentPage} total={visible.length} onChange={setPage}/>
    </section>
    <ModelDetail model={selected} provider={providers.find(provider => provider.id === selected?.providerId)} labels={labels} tasks={tasks} activeTaskId={activeTaskId} live={live} busy={busy} onLoad={onLoad} onAssign={onAssign} onDiagnostic={onDiagnostic}/>
  </div>;
}

export function TaskAssignmentsView({ tasks, entries, providers, labels, saved, taskId, providerId, modelId, onTask, onProvider, onModel, onSave, onClear, onBrowse, onLoad, live, busy }) {
  const [query, setQuery] = useState('');
  const task = tasks.find(item => item.id === taskId);
  const current = providers.find(provider => provider.id === providerId);
  const model = entries.find(entry => entry.key === catalogueKey(providerId, modelId));
  const options = entries.filter(entry => entry.providerId === providerId && isCompatible(entry, task)).sort((a, b) =>
    Number(b.recommendedTasks?.includes(taskId) === true) - Number(a.recommendedTasks?.includes(taskId) === true) || a.name.localeCompare(b.name)
  );
  const availableProviders = providers.filter(provider => provider.capabilities?.includes(task?.kind) || entries.some(entry => entry.providerId === provider.id && entry.kinds?.includes(task?.kind)));
  // Direct OpenAI remains disabled and is never selectable as an executable provider.
  const selectableProviders = availableProviders.filter(provider => providerStatus(provider) !== 'disabled');
  const preference = makeTaskPreference(model, task);
  const filtered = tasks.filter(item => [item.name, kindLabels[item.kind], saved[item.id]?.model, saved[item.id]?.provider].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const groupedKinds = [...new Set(filtered.map(item => item.kind))];
  return <div className="mg-ai-assignment-layout">
    <section className="mg-ai-panel">
      <h2>Task assignments</h2><p>Choose a preferred model independently for each task. Assignments save in this browser using your existing preference format.</p>
      <label className="mg-ai-field">Search tasks<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find tasks or saved models"/></label>
      <div className="mg-ai-task-list">{groupedKinds.map(kind => <div key={kind} className="mg-ai-task-group"><h3>{kindLabels[kind] || kind}</h3>{filtered.filter(item => item.kind === kind).map(item => {
        const assignment = saved[item.id];
        const assignedProvider = providers.find(provider => provider.id === assignment?.provider);
        return <button type="button" key={item.id} className={'mg-ai-task-row' + (taskId === item.id ? ' selected' : '')} aria-pressed={taskId === item.id} onClick={() => onTask(item.id)}>
          <div><strong>{item.name}</strong><small>{assignment?.model ? (assignedProvider?.name || assignment.provider) + ' · ' + assignment.model : 'Not assigned'}</small></div>
          <span className="mg-ai-badge">{assignment?.model ? assignment.planningOnly ? 'Planning' : 'Saved' : 'Unassigned'}</span>
        </button>;
      })}</div>)}{!filtered.length && <div className="mg-ai-empty">No tasks match the search.</div>}</div>
    </section>
    <section className="mg-ai-panel mg-ai-inspector" aria-label="Edit task assignment">
      <h2>{task?.name || 'Choose a task'}</h2>
      {task && <>
        <p>{kindLabels[task.kind] || task.kind}. Only compatible catalogue entries are selectable.</p>
        {saved[task.id]?.model && <p className="mg-ai-callout">Saved: <strong>{saved[task.id].provider} / {saved[task.id].model}</strong>{saved[task.id].planningOnly ? ' · Planning only' : ''}</p>}
        <LabelledSelect label="Provider" value={providerId} onChange={onProvider} disabled={!!busy}><option value="">Choose provider</option>{providerId && !selectableProviders.some(provider => provider.id === providerId) && <option value={providerId}>Saved provider: {providerId} (unavailable)</option>}{selectableProviders.map(provider => <option key={provider.id} value={provider.id}>{provider.name} · {providerStatusLabels[providerStatus(provider)]}</option>)}</LabelledSelect>
        {current && <LoadButton provider={current} kind={task.kind} live={live} busy={busy} onLoad={onLoad}/>}
        <LabelledSelect label="Model" value={modelId} onChange={onModel} disabled={!!busy || !providerId}><option value="">Choose compatible model</option>{modelId && !options.some(entry => entry.id === modelId) && <option value={modelId}>Saved model: {modelId} (not listed)</option>}{options.map(entry => <option key={entry.key} value={entry.id}>{entry.name}{entry.recommendedTasks?.includes(taskId) ? ' · Suggested' : ''}{makeTaskPreference(entry, task)?.planningOnly ? ' · Planning' : ''}</option>)}</LabelledSelect>
        {model && preference && <><div className="mg-ai-actions"><AccessBadge model={model} labels={labels}/><ModelBadge model={model}/></div><p><strong>Best for:</strong> {model.bestFor || 'Unverified'}</p><Chips items={model.capabilities}/><p className="mg-ai-callout">{preference.planningOnly ? 'Planning preference only. This assignment does not enable model execution.' : 'Eligible text preference. Actual account access is checked again when a supported workflow uses it.'}</p></>}
        {modelId && !preference && <p>The saved or selected model is not currently listed for this task. Load or select a compatible entry before changing the saved preference.</p>}
        <div className="mg-ai-actions"><button type="button" className="mg-primary-button" disabled={!!busy || !preference} onClick={() => onSave(preference)}>Save preference</button><button type="button" className="mg-secondary-button" disabled={!saved[task.id]?.model || !!busy} onClick={() => onClear(task.id)}>Clear assignment</button><button type="button" className="mg-secondary-button" onClick={() => onBrowse(task.kind)}>Browse compatible models</button></div>
        <p>Publishing reads saved title or hashtag preferences when opened and rechecks model eligibility. Other tasks remain preferences; saving an assignment never starts generation, analysis or a paid fallback.</p>
      </>}
    </section>
  </div>;
}

export function DiagnosticsView({ entries, providers, live, providerId, modelId, onProvider, onModel, onLoad, onTest, history, busy }) {
  const current = providers.find(provider => provider.id === providerId);
  const candidates = entries.filter(entry => entry.providerId === providerId && entry.testable);
  const selected = candidates.find(entry => entry.id === modelId);
  return <div className="mg-ai-diagnostics-layout">
    <section className="mg-ai-panel" aria-labelledby="ai-diagnostics-title">
      <h2 id="ai-diagnostics-title">Connection diagnostic</h2>
      <p>Load a configured adapter's eligible text models, then explicitly run a short synthetic text test. No project content, media generation or automatic retries.</p>
      <LabelledSelect label="Provider" value={providerId} onChange={onProvider} disabled={!!busy}><option value="">Choose provider</option>{providers.filter(provider => provider.hasAdapter && providerStatus(provider) !== 'disabled' && provider.liveCapabilities?.includes('text')).map(provider => <option key={provider.id} value={provider.id}>{provider.name} · {providerStatusLabels[providerStatus(provider)]}</option>)}</LabelledSelect>
      {current && <><ProviderBadge provider={current}/><LoadButton provider={current} kind="text" live={live} busy={busy} onLoad={onLoad}/>{!providerReadyFor(current,'text') && <p>Complete provider setup under Connections and refresh configuration.</p>}</>}
      <LabelledSelect label="Eligible model" value={selected?.id || ''} disabled={!!busy || !candidates.length} onChange={onModel}><option value="">Choose loaded model</option>{candidates.map(entry => <option key={entry.key} value={entry.id}>{entry.name}{entry.candidateOnly ? ' · Unverified candidate' : ''}</option>)}</LabelledSelect>
      {selected && <ModelBadge model={selected}/>}
      <button type="button" className="mg-primary-button" disabled={!!busy || !selected || !providerReadyFor(current, 'text')} onClick={() => onTest(selected)}>{busy === 'test' ? 'Testing…' : 'Run text diagnostic'}</button>
      <p>The backend permits only eligible text models and applies rate limits. A response proves the test was answered, not a benchmark or guarantee of future quota.</p>
    </section>
    <section className="mg-ai-panel"><div className="mg-ai-section-heading"><div><h2>Diagnostic history</h2><p>Results from this page session, ordered by most recent. Earlier results do not establish current access.</p></div></div>
      {!history.length && <div className="mg-ai-empty">No model lists loaded or diagnostics run yet.</div>}
      <div className="mg-ai-history-list">{history.map(item => <article className="mg-ai-history" key={item.id}><div className="mg-ai-section-heading"><div><strong>{item.providerName}</strong><small>{item.model || item.kind}</small></div><span className={'mg-ai-badge ' + (item.ok ? 'mg-ai-good' : 'mg-ai-warn')}>{item.ok ? item.type === 'test' ? 'Response received' : 'Catalogue loaded' : 'Failed'}</span></div><small>{formatDate(item.checkedAt)}</small><p>{item.message}</p>{item.output && <pre>{item.output}</pre>}</article>)}</div>
    </section>
  </div>;
}
