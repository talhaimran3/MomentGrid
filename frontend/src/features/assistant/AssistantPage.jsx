import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createAIConversation as createConversation,
  deleteAIConversation, getAIConversation, getAIProviders, getAIUsage,
  getAIModels, listAIConversations, sendAIChatMessage, testAIModel,
  confirmAIAssistantAction, cancelAIAssistantAction
} from '../../api/ai.js';
import './assistant.css';
import { diagnosticTargets, eligibleDiagnosticModel, runModelDiagnostics } from './model-diagnostics.js';

const fmt = value => Number(value || 0).toLocaleString();
const modelHealthLabels = {
  working: 'Working',
  rate_limited: 'Rate-limited',
  unavailable: 'Unavailable',
  blocked: 'Blocked · free-only protection',
  untested: 'Not tested recently'
};
const toolLabels = {
  get_workspace_overview: 'Workspace overview',
  list_projects: 'Project list',
  get_project_details: 'Project details',
  get_recent_jobs: 'Recent processing jobs',
  get_job_diagnostics: 'Job diagnostics',
  get_processing_analytics: 'Processing analytics',
  get_worker_status: 'Media worker status',
  get_provider_health: 'Provider health',
  propose_retry_job: 'Retry approval prepared',
  get_ai_usage: 'AI usage'
};

export function modelHealthFor(usage, providerId, modelId) {
  const matches = item => item.provider === providerId && item.model === modelId;
  const recent = (usage?.modelHealth || []).find(matches);
  const diagnostic = (usage?.modelDiagnostics || []).find(matches);
  if (diagnostic && !diagnostic.stale && (!recent || diagnostic.checkedAt > recent.checkedAt)) return diagnostic;
  return recent || { provider: providerId, model: modelId, status: 'untested', detail: 'No diagnostic response recorded in the last 24 hours.', checkedAt: null };
}

export function chooseAssistantModel(models, usage, providerId, preferredModel = '', chainModel = '') {
  const candidates = (models || []).filter(model => model.testable === true && !model.candidateOnly);
  const health = model => modelHealthFor(usage, providerId, model.id);
  const byRecentSuccess = candidates.filter(model => health(model).status === 'working')
    .sort((a, b) => (health(b).checkedAt || '').localeCompare(health(a).checkedAt || ''));
  const untested = candidates.filter(model => health(model).status === 'untested');

  const preferred = candidates.find(model => model.id === preferredModel);
  if (preferred && health(preferred).status === 'working') return preferred.id;
  const assigned = candidates.find(model => model.id === chainModel);
  if (assigned && health(assigned).status === 'working') return assigned.id;
  if (byRecentSuccess.length) return byRecentSuccess[0].id;
  if (preferred && health(preferred).status === 'untested') return preferred.id;
  if (assigned && health(assigned).status === 'untested') return assigned.id;
  return untested[0]?.id || '';
}

export function chooseAssistantProvider(providers, usage, preferredProvider = '', preferredModel = '', chainEntry = null, excludedProviders = []) {
  const available = (providers || []).filter(provider =>
    provider.id !== 'openai' && !excludedProviders.includes(provider.id)
  );
  const hasWorkingModel = providerId => (usage?.modelHealth || []).some(item =>
    item.provider === providerId && item.status === 'working'
  );
  const preferredIsUsable = preferredProvider && available.some(provider => provider.id === preferredProvider);
  const preferredHealth = modelHealthFor(usage, preferredProvider, preferredModel).status;
  if (preferredIsUsable && (hasWorkingModel(preferredProvider) || preferredHealth === 'working')) {
    return preferredProvider;
  }
  if (chainEntry && available.some(provider => provider.id === chainEntry.provider) && hasWorkingModel(chainEntry.provider)) {
    return chainEntry.provider;
  }
  const latestWorking = (usage?.modelHealth || []).find(item =>
    item.status === 'working' && available.some(provider => provider.id === item.provider)
  );
  if (latestWorking) return latestWorking.provider;
  if (chainEntry && available.some(provider => provider.id === chainEntry.provider) &&
    !['unavailable', 'rate_limited', 'blocked'].includes(modelHealthFor(usage, chainEntry.provider, chainEntry.model).status)) {
    return chainEntry.provider;
  }
  if (preferredIsUsable && preferredHealth === 'untested') return preferredProvider;
  if (preferredIsUsable) return preferredProvider;
  return available.find(provider => provider.id !== 'freellmapi')?.id || available[0]?.id || '';
}

export function quotaFor(providerId, modelId, usage, providerInfo) {
  if (!usage || !providerId || !modelId) return { percent: null, title: 'Quota not loaded', detail: 'Choose a model to see its usage.' };
  const rows = (usage.groups || []).filter(row => row.provider === providerId && row.model === modelId);
  const tokens = rows.reduce((sum, row) => sum + (row.totalTokens || 0), 0);
  const requests = rows.reduce((sum, row) => sum + (row.status !== 'skipped' ? row.attempts : 0), 0);
  const policy = (usage.policy?.chain || []).find(item => item.provider === providerId && item.model === modelId);
  const providerLimit = usage.policy?.providerLimits?.[providerId];

  const events = [...(usage.liveQuotaSnapshots || []), ...(usage.quotaSnapshots || usage.recent || [])];
  const latest = events.find(event => event.provider === providerId && (providerId !== 'groq' || event.model === modelId) && event.quota);
  const quota = latest?.quota;
  if (providerId === 'openrouter' && quota?.unit === 'requests/day') {
    const used = quota.limit - quota.remaining;
    return { percent: Math.min(100, Math.round(used / quota.limit * 100)), title: fmt(quota.remaining) + ' remaining', detail: 'Live shared OpenRouter free-request pool · ' + fmt(quota.limit) + ' requests/day' };
  }
  if (providerId === 'groq' && Array.isArray(quota?.metrics)) {
    const metric = quota.metrics.find(item => item.unit === 'requests/day') || quota.metrics.find(item => item.unit === 'tokens/minute');
    if (metric) {
      const used = metric.limit - metric.remaining;
      return { percent: Math.min(100, Math.round(used / metric.limit * 100)), title: fmt(metric.remaining) + ' ' + metric.unit + ' remaining', detail: 'Live Groq response-header snapshot · ' + fmt(metric.limit) + ' ' + metric.unit + ' limit' };
    }
  }
  const requestLimit = policy?.dailyRequestLimit;
  if (requestLimit) {
    const remaining = Math.max(0, requestLimit - requests);
    return { percent: Math.min(100, Math.round(requests / requestLimit * 100)), title: fmt(remaining) + ' requests remaining', detail: 'MomentGrid-tracked daily model threshold · ' + fmt(requestLimit) + ' requests' };
  }
  const tokenLimit = policy?.dailyTokenLimit || providerLimit;
  if (tokenLimit) {
    const remaining = Math.max(0, tokenLimit - tokens);
    return { percent: Math.min(100, Math.round(tokens / tokenLimit * 100)), title: fmt(remaining) + ' tokens remaining', detail: 'MomentGrid-tracked daily token threshold · ' + fmt(tokenLimit) + ' tokens' };
  }
  if (providerInfo?.freeQuota?.scope === 'provider' && providerInfo.ready) {
    const providerRequests = (usage.groups || []).filter(row => row.provider === providerId)
      .reduce((sum, row) => sum + (row.status !== 'skipped' ? row.attempts : 0), 0);
    const remaining = Math.max(0, providerInfo.freeQuota.limit - providerRequests);
    return { percent: Math.min(100, Math.round(providerRequests / providerInfo.freeQuota.limit * 100)), title: fmt(remaining) + ' requests remaining', detail: 'Estimate from MomentGrid calls only · shared provider pool of ' + fmt(providerInfo.freeQuota.limit) + ' requests/day' };
  }
  return { percent: null, title: 'No quota balance available', detail: fmt(tokens) + ' tokens · ' + fmt(requests) + ' MomentGrid attempts recorded today. Configure a tracked threshold or check the provider dashboard.' };
}

function ToolBadges({ tools = [] }) {
  if (!Array.isArray(tools) || !tools.length) return null;
  return <div className="mg-assistant-tool-list">
    <span>Looked up</span>
    {tools.map((tool, index) => <span className="mg-assistant-tool" key={tool + index}>{toolLabels[tool] || tool}</span>)}
  </div>;
}

export default function AssistantPage() {
  const [providers, setProviders] = useState([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [usage, setUsage] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [messages, setMessages] = useState([]);
  const [selectedProvider, setSelectedProvider] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [models, setModels] = useState([]);
  const [modelGroups, setModelGroups] = useState([]);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [testProgress, setTestProgress] = useState(null);
  const testRunning = useRef(false);
  const stopTests = useRef(false);
  const lastTestStarted = useRef(0);
  const [draft, setDraft] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshingQuota, setRefreshingQuota] = useState(false);
  const [confirmingAction, setConfirmingAction] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const preferredModel = useRef('');
  const attemptedCatalogProviders = useRef(new Set());
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  const eligibleTests = useMemo(() => diagnosticTargets(modelGroups), [modelGroups]);
  useEffect(() => {
    stopTests.current = false;
    return () => { stopTests.current = true; };
  }, []);
  const selectedProviderInfo = providers.find(provider => provider.id === selectedProvider);
  const providerInfo = selectedProviderInfo?.directory || null;
  const ring = useMemo(() => quotaFor(selectedProvider, selectedModel, usage, providerInfo), [selectedProvider, selectedModel, usage, providerInfo]);
  const activeConversation = conversations.find(item => item.id === activeId);
  const selectedModelHealth = selectedModel ? modelHealthFor(usage, selectedProvider, selectedModel) : null;

  useEffect(() => {
    let active = true;
    async function initialise() {
      try {
        const [providerData, usageData, conversationData] = await Promise.all([
          getAIProviders(), getAIUsage(false, true), listAIConversations()
        ]);
        if (!active) return;
        const directory = providerData.directory || [];
        const available = (providerData.providers || [])
          .filter(provider => provider.ready)
          .map(provider => ({ ...provider, directory: directory.find(item => item.id === provider.id) || null }));
        setProviders(available);
        setCsrfToken(providerData.csrfToken || '');
        setUsage(usageData);
        setConversations(conversationData.conversations || []);
        const chainEntry = usageData.policy?.chain?.find(item => available.some(provider => provider.id === item.provider));
        const first = conversationData.conversations?.[0];
        const conversationProviderAvailable = first && available.some(provider => provider.id === first.provider);
        const defaultProvider = chooseAssistantProvider(
          available, usageData,
          conversationProviderAvailable ? first.provider : '',
          conversationProviderAvailable ? first.model : '',
          chainEntry
        );
        preferredModel.current = conversationProviderAvailable ? first.model : (chainEntry?.provider === defaultProvider ? chainEntry.model : '');
        setSelectedProvider(defaultProvider);
        if (first) {
          setActiveId(first.id);
          const detail = await getAIConversation(first.id);
          if (active) setMessages(detail.conversation.messages || []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load AI assistant.');
      } finally {
        if (active) setLoading(false);
      }
    }
    initialise();
    const timer = setInterval(() => getAIUsage(false, true).then(data => { if (active) setUsage(previous => ({ ...data, liveQuotaSnapshots: previous?.liveQuotaSnapshots })); }).catch(() => {}), 15000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  useEffect(() => {
    let active = true;
    if (!providers.length) { setModelGroups([]); return; }
    Promise.all(providers.map(async provider => {
      try {
        const data = await getAIModels(provider.id, 'text');
        return { provider, models: (data.models || []).filter(model => model.testable === true) };
      } catch (error) {
        return { provider, models: [], error: error.message || 'Catalogue unavailable' };
      }
    })).then(groups => { if (active) setModelGroups(groups); });
    return () => { active = false; };
  }, [providers]);

  useEffect(() => {
    if (!selectedProvider) { setModels([]); setSelectedModel(''); return; }
    let active = true;
    setModelsLoading(true);
    setModels([]);
    setSelectedModel('');
    attemptedCatalogProviders.current.add(selectedProvider);
    getAIModels(selectedProvider, 'text')
      .then(data => {
        if (!active) return;
        const available = (data.models || []).filter(model => model.testable === true);
        setModels(available);
        const chainModel = usage?.policy?.chain?.find(item => item.provider === selectedProvider)?.model || '';
        const chosen = chooseAssistantModel(available, usage, selectedProvider, preferredModel.current, chainModel);
        setSelectedModel(chosen);
        preferredModel.current = '';
        if (!chosen && available.length) {
          setNotice('No recently working or untested model is available for automatic selection. Choose a model manually or run a fresh diagnostic.');
        }
      })
      .catch(err => {
        if (!active) return;
        const alternate = chooseAssistantProvider(providers, usage, '', '', null, [...attemptedCatalogProviders.current]);
        if (alternate) {
          setError('');
          setNotice(`${selectedProviderInfo?.name || selectedProvider} could not load its model catalogue: ${err.message} Switched to ${providers.find(provider => provider.id === alternate)?.name || alternate}.`);
          preferredModel.current = '';
          setSelectedProvider(alternate);
        } else {
          setError(err.message || 'Could not load available models.');
        }
      })
      .finally(() => { if (active) setModelsLoading(false); });
    return () => { active = false; };
  }, [selectedProvider]);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending]);

  async function refreshQuota() {
    setRefreshingQuota(true);
    try {
      const data = await getAIUsage(selectedProvider === 'openrouter', true);
      setUsage(data);
      setNotice(selectedProvider === 'openrouter'
        ? 'OpenRouter provider balance refreshed.'
        : 'MomentGrid usage refreshed. Live provider balances are available only where the provider reports them.');
      setError('');
    } catch (err) { setError(err.message); }
    finally { setRefreshingQuota(false); }
  }

  async function testModels(targets) {
    if (testRunning.current || !csrfToken || !targets.length) return;
    testRunning.current = true;
    stopTests.current = false;
    setModelPickerOpen(true);
    try {
      lastTestStarted.current = await runModelDiagnostics(targets, {
        lastStarted: lastTestStarted.current,
        shouldStop: () => stopTests.current,
        test: target => testAIModel(target.provider, target.model, csrfToken, true),
        onProgress: setTestProgress,
        onResult: diagnostic => setUsage(previous => {
          const otherModels = item => item.provider !== diagnostic.provider || item.model !== diagnostic.model;
          return { ...previous,
            modelHealth: [diagnostic, ...(previous?.modelHealth || []).filter(otherModels)],
            modelDiagnostics: [diagnostic, ...(previous?.modelDiagnostics || []).filter(otherModels)]
          };
        })
      });
      const data = await getAIUsage(false, true);
      setUsage(previous => ({ ...data, liveQuotaSnapshots: previous?.liveQuotaSnapshots }));
    } catch (err) {
      setTestProgress(previous => ({ ...previous, running: false, current: null, message: err.message || 'Could not refresh diagnostic results.' }));
    } finally { testRunning.current = false; }
  }

  function newConversation() {
    setActiveId('');
    setMessages([]);
    setConsent(false);
    setDraft('');
    setError('');
    setNotice('');
  }

  async function openConversation(id) {
    setError('');
    setNotice('');
    attemptedCatalogProviders.current = new Set();
    try {
      const data = await getAIConversation(id);
      const conversation = data.conversation;
      preferredModel.current = conversation.model;
      const chainModel = usage?.policy?.chain?.find(item => item.provider === conversation.provider)?.model || '';
      const sameProvider = conversation.provider === selectedProvider;
      const modelForThread = sameProvider && models.length
        ? chooseAssistantModel(models, usage, conversation.provider, conversation.model, chainModel)
        : conversation.model;
      setSelectedProvider(conversation.provider);
      setSelectedModel(modelForThread);
      setActiveId(id);
      setMessages(conversation.messages || []);
      setConsent(conversation.consentedProvider === conversation.provider);
    } catch (err) { setError(err.message); }
  }

  async function removeConversation(event, id) {
    event.stopPropagation();
    if (!window.confirm('Delete this assistant conversation?')) return;
    try {
      await deleteAIConversation(id, csrfToken);
      setConversations(previous => previous.filter(item => item.id !== id));
      if (activeId === id) newConversation();
    } catch (err) { setError(err.message); }
  }

  function changeProvider(id) {
    attemptedCatalogProviders.current = new Set();
    preferredModel.current = '';
    setSelectedProvider(id);
    setSelectedModel('');
    setConsent(false);
    setError('');
  }

  async function handleAssistantAction(action, mode) {
    if (!action?.id || !csrfToken || confirmingAction) return;
    setConfirmingAction(action.id);
    setError('');
    setNotice('');
    try {
      if (mode === 'confirm') {
        const result = await confirmAIAssistantAction(action.id, csrfToken);
        setNotice('Retry submitted to the processing queue. Job ID: ' + result.jobId);
      } else {
        await cancelAIAssistantAction(action.id, csrfToken);
        setNotice('Retry approval cancelled. No job was started.');
      }
      const detail = await getAIConversation(activeId);
      setMessages(detail.conversation.messages || []);
    } catch (err) {
      setError(err.message || 'The assistant action could not be completed.');
      try {
        const detail = await getAIConversation(activeId);
        setMessages(detail.conversation.messages || []);
      } catch {}
    } finally {
      setConfirmingAction('');
    }
  }

  async function sendMessage(value = draft) {
    const message = value.trim();
    if (!message || sending || !csrfToken || !selectedProvider || !selectedModel) return;
    const needsConsent = !activeId || selectedProvider !== activeConversation?.consentedProvider;
    if (needsConsent && !consent) {
      setError('Confirm AI data sharing with the selected provider before sending this message.');
      return;
    }
    setSending(true);
    setError('');
    setNotice('');
    setDraft('');
    let conversationId = activeId;
    try {
      if (!conversationId) {
        const created = await createConversation({ provider: selectedProvider, model: selectedModel, consent: true }, csrfToken);
        conversationId = created.conversation.id;
        setActiveId(conversationId);
        setConsent(true);
        setConversations(previous => [created.conversation, ...previous]);
      }
      await sendAIChatMessage(conversationId, {
        message, provider: selectedProvider, model: selectedModel, consent
      }, csrfToken);
      const detail = await getAIConversation(conversationId);
      setMessages(detail.conversation.messages || []);
      setConversations(previous => {
        const updated = detail.conversation;
        return [updated, ...previous.filter(item => item.id !== updated.id)];
      });
      getAIUsage(false, true).then(setUsage).catch(() => {});
    } catch (err) {
      setError(err.message || 'The assistant could not complete this reply.');
      getAIUsage(false, true).then(data => setUsage(previous => ({ ...data, liveQuotaSnapshots: previous?.liveQuotaSnapshots }))).catch(() => {});
      setDraft(message);
      if (conversationId) {
        getAIConversation(conversationId).then(data => {
          const savedMessages = data.conversation.messages || [];
          setMessages(savedMessages);
          if (savedMessages.some(item => item.role === 'user' && item.content === message)) setDraft('');
        }).catch(() => {});
      }
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  }

  if (loading) return <section className="mg-assistant-loading" role="status">Loading MomentGrid AI Assistant…</section>;

  return <section className="mg-assistant">
    <header className="mg-assistant-page-heading">
      <div><p className="mg-assistant-eyebrow">MOMENTGRID WORKSPACE</p><h1>AI Assistant</h1><p>Chat with your selected free model. The assistant can inspect your projects, job diagnostics, worker health, provider health and AI usage.</p></div>
      <div className="mg-assistant-heading-actions">
        <span className="mg-assistant-readonly"><span/> Read-only until you confirm an action</span>
        <button type="button" className="mg-assistant-test-button" disabled={!csrfToken || !eligibleTests.length || testProgress?.running || sending} onClick={() => testModels(eligibleTests)}>
          {testProgress?.running ? 'Testing ' + testProgress.completed + '/' + testProgress.total : 'Test AI Models' + (eligibleTests.length ? ' (' + eligibleTests.length + ')' : '')}
        </button>
      </div>
    </header>
    {testProgress && <div className="mg-assistant-test-progress" role="status" aria-live="polite">
      <div><strong>{testProgress.running ? 'Testing AI models' : 'Model diagnostic results'} · {testProgress.completed}/{testProgress.total} checked</strong>
        <small>{testProgress.current ? 'Checking ' + testProgress.current.name : testProgress.message || 'Completed diagnostic results are saved.'}</small>
        <small>{testProgress.working} working · {testProgress.rate_limited} rate-limited · {testProgress.unavailable} unavailable · {testProgress.blocked} blocked{testProgress.untested ? ' · ' + testProgress.untested + ' skipped' : ''}</small>
      </div>
      <progress max={testProgress.total} value={testProgress.completed} aria-label="Model diagnostic progress"/>
      {testProgress.running ? <button type="button" className="mg-assistant-test-button" onClick={() => { stopTests.current = true; }}>Stop after current test</button> : <button type="button" className="mg-assistant-test-button" onClick={() => setTestProgress(null)}>Dismiss</button>}
    </div>}
    {error && <p className="mg-assistant-alert" role="alert">{error}</p>}
    {notice && <p className="mg-assistant-notice" role="status">{notice}</p>}
    <div className="mg-assistant-layout">
      <aside className="mg-assistant-sidebar">
        <button type="button" className="mg-assistant-new" onClick={newConversation}>＋ New chat</button>
        <div className="mg-assistant-picker-anchor">
          <button type="button" className={'mg-assistant-picker-trigger' + (modelPickerOpen ? ' open' : '')}
            aria-expanded={modelPickerOpen} aria-haspopup="dialog"
            onClick={() => setModelPickerOpen(open => !open)}>
            <span className="mg-assistant-picker-trigger-icon">✳</span>
            <span className="mg-assistant-picker-trigger-copy"><strong>AI model selection</strong><small>{selectedProviderInfo?.name || 'Choose provider'} · {models.find(model => model.id === selectedModel)?.name || selectedModel || 'Choose model'}</small></span>
            <span className="mg-assistant-picker-chevron">{modelPickerOpen ? '×' : '‹'}</span>
          </button>
          {modelPickerOpen && <div className="mg-assistant-model-popover" role="dialog" aria-label="Select AI model">
            <div className="mg-assistant-popover-heading">
              <div><strong>Select AI model</strong><small>One small text request per approved model; uses your configured free allowance.</small></div>
              <button type="button" className="mg-assistant-refresh" disabled={refreshingQuota || !selectedProvider} onClick={refreshQuota} title="Refresh usage and available provider quota">{refreshingQuota ? '…' : '↻'}</button>
              <button type="button" className="mg-assistant-popover-close" onClick={() => setModelPickerOpen(false)} aria-label="Close model selection">×</button>
            </div>
            <div className="mg-assistant-model-groups">
              {modelGroups.map(group => <section className="mg-assistant-provider-group" key={group.provider.id}>
                <div className="mg-assistant-provider-heading"><strong>{group.provider.name}</strong>{group.error && <small>{group.error}</small>}</div>
                {group.models.length ? <div className="mg-assistant-model-grid">
                  {group.models.map(model => {
                    const modelRing = quotaFor(group.provider.id, model.id, usage, group.provider.directory);
                    const health = modelHealthFor(usage, group.provider.id, model.id);
                    const diagnostic = (usage?.modelDiagnostics || []).find(item => item.provider === group.provider.id && item.model === model.id);
                    const canTest = eligibleDiagnosticModel(group.provider, model);
                    const checking = testProgress?.current?.provider === group.provider.id && testProgress?.current?.model === model.id;
                    const chosen = selectedProvider === group.provider.id && selectedModel === model.id;
                    return <div key={model.id} className="mg-assistant-model-test-row"><button type="button" className={'mg-assistant-model-card' + (chosen ? ' selected' : '')}
                      disabled={sending || modelsLoading && selectedProvider === group.provider.id}
                      aria-pressed={chosen}
                      onClick={() => {
                        preferredModel.current = model.id;
                        if (selectedProvider === group.provider.id) setSelectedModel(model.id);
                        else { setSelectedProvider(group.provider.id); setSelectedModel(model.id); setConsent(false); }
                        setModelPickerOpen(false);
                        setError('');
                      }}>
                      <span className={'mg-assistant-ring mg-assistant-ring-small' + (modelRing.percent === null ? ' unknown' : modelRing.percent >= 100 ? ' exhausted' : '')}
                        style={{ '--assistant-usage': (modelRing.percent || 0) + '%' }}
                        aria-label={modelRing.percent === null ? 'Quota unavailable' : modelRing.percent + '% usage'}>
                        <span>{modelRing.percent === null ? '—' : modelRing.percent + '%'}</span>
                      </span>
                      <span className="mg-assistant-model-card-copy"><strong>{model.name || model.id}</strong><small>{modelRing.title}</small><small className={'mg-assistant-model-health is-' + health.status} title={health.detail}>{checking ? 'Testing…' : modelHealthLabels[health.status] || modelHealthLabels.untested}</small>
                        {diagnostic && <small className="mg-assistant-diagnostic-detail" title={diagnostic.detail}>Last check: {modelHealthLabels[diagnostic.status] || diagnostic.status} · {new Date(diagnostic.checkedAt).toLocaleString()}{diagnostic.stale ? ' · Older result' : ''}{diagnostic.latencyMs != null ? ' · ' + diagnostic.latencyMs.toLocaleString() + ' ms' : ''}</small>}
                      </span>
                      {chosen && <span className="mg-assistant-model-selected">Selected</span>}
                    </button>
                    <button type="button" className="mg-assistant-single-test" aria-label={'Test ' + (model.name || model.id)} title={canTest ? 'Run a free text diagnostic' : 'Unverified candidate — testing disabled'} disabled={!canTest || !csrfToken || testProgress?.running || sending} onClick={() => testModels([{ provider: group.provider.id, model: model.id, name: model.name || model.id }])}>{checking ? '…' : canTest ? 'Test' : 'Blocked'}</button>
                    </div>;
                  })}
                </div> : <small className="mg-assistant-no-models">{group.error || 'No eligible models returned.'}</small>}
              </section>)}
              {!modelGroups.length && <small className="mg-assistant-no-models">Loading provider models…</small>}
            </div>
          </div>}
        </div>
        <div className="mg-assistant-history-heading">Recent conversations</div>
        {conversations.length ? conversations.map(conversation => <div className={'mg-assistant-history-row' + (activeId === conversation.id ? ' active' : '')} key={conversation.id}>
          <button type="button" className="mg-assistant-history-open" onClick={() => openConversation(conversation.id)}>
            <strong>{conversation.title || 'New conversation'}</strong>
            <small>{conversation.provider} · {conversation.model}</small>
          </button>
          <button type="button" className="mg-assistant-delete" aria-label="Delete conversation" title="Delete conversation" onClick={event => removeConversation(event, conversation.id)}>×</button>
        </div>) : <p className="mg-assistant-empty-history">Your conversations will appear here.</p>}
        <div className="mg-assistant-sidebar-note">Conversations are private to your signed-in MomentGrid account.</div>
      </aside>

      <main className="mg-assistant-main">
        <div className="mg-assistant-chat" ref={scrollRef}>
          {!messages.length ? <div className="mg-assistant-welcome">
            <div className="mg-assistant-welcome-icon">✳</div>
            <h2>What would you like to know?</h2>
            <p>Your assistant can inspect your projects, clips, assets, failed-job diagnostics, provider health and media worker. It can prepare a retry, but a job only starts after you confirm it.</p>
            <div className="mg-assistant-prompts">
              {['Show my recent projects', 'Diagnose my latest failed job', 'Check the media worker status', 'How much AI usage have I used today?'].map(prompt => <button type="button" key={prompt} disabled={!selectedModel || modelsLoading || sending} onClick={() => sendMessage(prompt)}>{prompt} <span>↗</span></button>)}
            </div>
          </div> : messages.map(message => <article className={'mg-assistant-message ' + (message.role === 'user' ? 'user' : 'assistant')} key={message.id}>
            <div className="mg-assistant-message-label">{message.role === 'user' ? 'You' : 'MomentGrid AI'}</div>
            <div className="mg-assistant-message-body">{message.content}</div>
            {message.role === 'assistant' && <ToolBadges tools={message.tools || []}/>}
            {message.role === 'assistant' && Array.isArray(message.sources) && !!message.sources.length && <details className="mg-assistant-action"><summary>Retrieved knowledge sources ({message.sources.length})</summary>
              <ul>{message.sources.map((source,index)=><li key={source.id+index}><strong>[{source.id}] {source.title}</strong><br/><small>{source.kind} · {source.sourceRef} · {source.lineStart!=null?'Lines '+source.lineStart+'–'+source.lineEnd:'Part '+source.part}{source.live?' · Read from current checkout':''}</small></li>)}</ul>
            </details>}
            {message.role === 'assistant' && message.action?.kind === 'retry-studio-job' && <section className="mg-assistant-action" aria-label="Retry approval">
              <div className="mg-assistant-action-heading"><strong>Retry failed Studio job?</strong><span className={'mg-assistant-action-status is-' + (message.action.status || 'pending')}>{message.action.status || 'pending'}</span></div>
              <p><strong>{message.action.projectName || 'Project'}</strong> · {message.action.jobKind || 'Studio job'}</p>
              <small>Job ID: {message.action.jobId}</small>
              {(message.action.diagnosticStage || message.action.diagnosticCode) && <small>Last failure: {[message.action.diagnosticStage, message.action.diagnosticCode].filter(Boolean).join(' · ')}</small>}
              <small>This will submit the original job again using its saved parameters. The project must still be unchanged. This approval expires at {new Date(message.action.expiresAt).toLocaleString()}.</small>
              {message.action.status === 'pending' && <div className="mg-assistant-action-buttons">
                <button type="button" disabled={!!confirmingAction} onClick={() => handleAssistantAction(message.action, 'confirm')}>{confirmingAction === message.action.id ? 'Submitting…' : 'Confirm retry'}</button>
                <button type="button" className="secondary" disabled={!!confirmingAction} onClick={() => handleAssistantAction(message.action, 'cancel')}>Cancel</button>
              </div>}
              {message.action.status === 'completed' && <small>Retry submitted. New job ID: {message.action.resultJobId || 'See Processing'}.</small>}
              {['failed','cancelled','expired','confirming'].includes(message.action.status) && <small>{message.action.status === 'failed' ? 'The retry could not be submitted. Review the Processing page.' : message.action.status === 'confirming' ? 'The retry request is being processed. Refresh the conversation shortly.' : 'This approval is no longer active.'}</small>}
            </section>}
            <time>{new Date(message.createdAt).toLocaleString()}</time>
          </article>)}
          {sending && <article className="mg-assistant-message assistant"><div className="mg-assistant-message-label">MomentGrid AI</div><div className="mg-assistant-thinking"><span/><span/><span/> Thinking and checking MomentGrid…</div></article>}
        </div>

        <form className="mg-assistant-composer" onSubmit={event => { event.preventDefault(); sendMessage(); }}>
          {(!activeId || selectedProvider !== activeConversation?.consentedProvider) && <label className="mg-assistant-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/> I agree that my messages and relevant read-only MomentGrid project information may be sent to {selectedProviderInfo?.name || 'the selected AI provider'} to answer my questions.</label>}
          <textarea ref={textareaRef} rows="3" maxLength={5000} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} placeholder={selectedModel ? 'Ask about your MomentGrid workspace…' : 'Connect a free provider and load a model in AI Models first.'} disabled={!selectedModel || modelsLoading || sending}/>
          <div className="mg-assistant-composer-bottom">
            <small>Enter to send · Shift + Enter for a new line · Read-only lookups; retries require confirmation</small>
            <button type="submit" className="mg-assistant-send" disabled={!draft.trim() || !selectedModel || modelsLoading || sending || ((!activeId || selectedProvider !== activeConversation?.consentedProvider) && !consent)}>{sending ? 'Thinking…' : 'Send ↑'}</button>
          </div>
        </form>
      </main>
    </div>
    {!providers.length && <div className="mg-assistant-no-provider">No free AI provider is currently configured. Connect and confirm one under <a href="/connections">Connections</a>, then return here.</div>}
  </section>;
}

