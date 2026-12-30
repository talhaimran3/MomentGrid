import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createAIConversation as createConversation,
  deleteAIConversation, getAIConversation, getAIProviders, getAIUsage,
  getAIModels, listAIConversations, sendAIChatMessage
} from '../../api/ai.js';
import './assistant.css';

const fmt = value => Number(value || 0).toLocaleString();
const toolLabels = {
  get_workspace_overview: 'Workspace overview',
  list_projects: 'Project list',
  get_project_details: 'Project details',
  get_recent_jobs: 'Recent processing jobs',
  get_ai_usage: 'AI usage'
};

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
  const [draft, setDraft] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshingQuota, setRefreshingQuota] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const preferredModel = useRef('');
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  const selectedProviderInfo = providers.find(provider => provider.id === selectedProvider);
  const providerInfo = selectedProviderInfo?.directory || null;
  const ring = useMemo(() => quotaFor(selectedProvider, selectedModel, usage, providerInfo), [selectedProvider, selectedModel, usage, providerInfo]);
  const activeConversation = conversations.find(item => item.id === activeId);

  useEffect(() => {
    let active = true;
    async function initialise() {
      try {
        const [providerData, usageData, conversationData] = await Promise.all([
          getAIProviders(), getAIUsage(), listAIConversations()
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
        const defaultProvider = chainEntry?.provider || available[0]?.id || '';
        preferredModel.current = chainEntry?.model || '';
        setSelectedProvider(defaultProvider);
        if (conversationData.conversations?.length) {
          const first = conversationData.conversations[0];
          const providerAvailable = available.some(provider => provider.id === first.provider);
          preferredModel.current = providerAvailable ? first.model : '';
          if (providerAvailable) setSelectedProvider(first.provider);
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
    const timer = setInterval(() => getAIUsage().then(data => { if (active) setUsage(previous => ({ ...data, liveQuotaSnapshots: previous?.liveQuotaSnapshots })); }).catch(() => {}), 15000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!selectedProvider) { setModels([]); setSelectedModel(''); return; }
    let active = true;
    setModelsLoading(true);
    setModels([]);
    setSelectedModel('');
    getAIModels(selectedProvider, 'text')
      .then(data => {
        if (!active) return;
        const available = (data.models || []).filter(model => model.testable === true);
        setModels(available);
        const wanted = preferredModel.current;
        const chainModel = usage?.policy?.chain?.find(item => item.provider === selectedProvider)?.model;
        const chosen = available.find(model => model.id === wanted)
          || available.find(model => model.id === chainModel)
          || available[0];
        setSelectedModel(chosen?.id || '');
        preferredModel.current = '';
      })
      .catch(err => { if (active) setError(err.message || 'Could not load available models.'); })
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
      const data = await getAIUsage(selectedProvider === 'openrouter');
      setUsage(data);
      setNotice(selectedProvider === 'openrouter'
        ? 'OpenRouter provider balance refreshed.'
        : 'MomentGrid usage refreshed. Live provider balances are available only where the provider reports them.');
      setError('');
    } catch (err) { setError(err.message); }
    finally { setRefreshingQuota(false); }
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
    try {
      const data = await getAIConversation(id);
      const conversation = data.conversation;
      preferredModel.current = conversation.model;
      setSelectedProvider(conversation.provider);
      setSelectedModel(conversation.model);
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
    preferredModel.current = '';
    setSelectedProvider(id);
    setSelectedModel('');
    setConsent(false);
    setError('');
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
      getAIUsage().then(setUsage).catch(() => {});
    } catch (err) {
      setError(err.message || 'The assistant could not complete this reply.');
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
      <div><p className="mg-assistant-eyebrow">MOMENTGRID WORKSPACE</p><h1>AI Assistant</h1><p>Chat with your selected free model. The assistant can inspect your projects, processing jobs and AI usage.</p></div>
      <span className="mg-assistant-readonly"><span/> Read-only app access</span>
    </header>
    {error && <p className="mg-assistant-alert" role="alert">{error}</p>}
    {notice && <p className="mg-assistant-notice" role="status">{notice}</p>}
    <div className="mg-assistant-layout">
      <aside className="mg-assistant-sidebar">
        <button type="button" className="mg-assistant-new" onClick={newConversation}>＋ New chat</button>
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
        <div className="mg-assistant-modelbar">
          <div className="mg-assistant-selects">
            <label>Provider
              <select value={selectedProvider} onChange={event => changeProvider(event.target.value)} disabled={sending}>
                {providers.map(provider => <option value={provider.id} key={provider.id}>{provider.name}</option>)}
              </select>
            </label>
            <label>AI model
              <select value={selectedModel} onChange={event => setSelectedModel(event.target.value)} disabled={sending || modelsLoading || !models.length}>
                {modelsLoading && <option value="">Loading models…</option>}
                {!modelsLoading && !models.length && <option value="">No eligible models</option>}
                {models.map(model => <option value={model.id} key={model.id}>{model.name || model.id}</option>)}
              </select>
            </label>
          </div>
          <div className="mg-assistant-quota">
            <div className={'mg-assistant-ring' + (ring.percent === null ? ' unknown' : ring.percent >= 100 ? ' exhausted' : '')}
              style={{ '--assistant-usage': (ring.percent || 0) + '%' }}
              aria-label={ring.percent === null ? 'Quota remaining unavailable' : ring.percent + '% of usage threshold used'}>
              <span>{ring.percent === null ? '—' : ring.percent + '%'}</span>
            </div>
            <div className="mg-assistant-quota-copy">
              <strong>{ring.title}</strong>
              <small>{selectedModel || 'Select an AI model'}</small>
              <small>{ring.detail}</small>
            </div>
            <button type="button" className="mg-assistant-refresh" disabled={refreshingQuota || !selectedProvider} onClick={refreshQuota} title={selectedProvider === 'openrouter' ? 'Refresh usage and OpenRouter balance' : 'Refresh MomentGrid usage'}>{refreshingQuota ? '…' : '↻'}</button>
          </div>
        </div>

        <div className="mg-assistant-chat" ref={scrollRef}>
          {!messages.length ? <div className="mg-assistant-welcome">
            <div className="mg-assistant-welcome-icon">✳</div>
            <h2>What would you like to know?</h2>
            <p>Your assistant can read your own MomentGrid project list, project details, recent processing jobs and AI usage. It cannot change anything in this first version.</p>
            <div className="mg-assistant-prompts">
              {['Show my recent projects', 'Did any rendering jobs fail?', 'How much AI usage have I used today?'].map(prompt => <button type="button" key={prompt} disabled={!selectedModel || modelsLoading || sending} onClick={() => sendMessage(prompt)}>{prompt} <span>↗</span></button>)}
            </div>
          </div> : messages.map(message => <article className={'mg-assistant-message ' + (message.role === 'user' ? 'user' : 'assistant')} key={message.id}>
            <div className="mg-assistant-message-label">{message.role === 'user' ? 'You' : 'MomentGrid AI'}</div>
            <div className="mg-assistant-message-body">{message.content}</div>
            {message.role === 'assistant' && <ToolBadges tools={message.tools || []}/>}
            <time>{new Date(message.createdAt).toLocaleString()}</time>
          </article>)}
          {sending && <article className="mg-assistant-message assistant"><div className="mg-assistant-message-label">MomentGrid AI</div><div className="mg-assistant-thinking"><span/><span/><span/> Thinking and checking MomentGrid…</div></article>}
        </div>

        <form className="mg-assistant-composer" onSubmit={event => { event.preventDefault(); sendMessage(); }}>
          {(!activeId || selectedProvider !== activeConversation?.consentedProvider) && <label className="mg-assistant-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/> I agree that my messages and relevant read-only MomentGrid project information may be sent to {selectedProviderInfo?.name || 'the selected AI provider'} to answer my questions.</label>}
          <textarea ref={textareaRef} rows="3" maxLength={5000} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} placeholder={selectedModel ? 'Ask about your MomentGrid workspace…' : 'Connect a free provider and load a model in AI Models first.'} disabled={!selectedModel || modelsLoading || sending}/>
          <div className="mg-assistant-composer-bottom">
            <small>Enter to send · Shift + Enter for a new line · Read-only tools</small>
            <button type="submit" className="mg-assistant-send" disabled={!draft.trim() || !selectedModel || modelsLoading || sending || ((!activeId || selectedProvider !== activeConversation?.consentedProvider) && !consent)}>{sending ? 'Thinking…' : 'Send ↑'}</button>
          </div>
        </form>
      </main>
    </div>
    {!providers.length && <div className="mg-assistant-no-provider">No free AI provider is currently configured. Connect and confirm one under <a href="/connections">Connections</a>, then return here.</div>}
  </section>;
}

