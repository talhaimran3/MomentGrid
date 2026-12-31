import { resolveAIEnvironment } from './ai-configuration.js';
import { describeAIModel } from './ai-model-catalog.js';
import { supportsVisionEntry } from './ai-task-routing.js';

// Free-tier inference only. Routing between explicitly approved models is handled separately.
const geminiModels = ['gemini-3.1-flash-lite', 'gemma-4-26b-a4b-it', 'gemma-4-31b-it'];
const groqModels = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];
const agnesModel = 'agnes-3.0-flash';
const requestyModels = ['google/gemma-4-31b-it', 'nvidia/nemotron-3-ultra-550b-a55b', 'nvidia/nemotron-3.5-lightning-30b-a3b', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'];
// Hosted chat models documented by NVIDIA. Access depends on the developer key.
const nvidiaModels = ['nvidia/nemotron-3.5-super-vl-120b-a12b', 'nvidia/nemotron-3.5-lightning-30b-a3b', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', 'nvidia/nemotron-3-ultra-550b-a55b'];
const agnesMedia = { image: ['agnes-image-2.0-flash', 'agnes-image-2.1-flash', 'agnes-image-2.5-flash'], video: ['agnes-video-2.5-flash'] };
const has = value => typeof value === 'string' && value.trim() !== '';

function localUrl(value, allowV1 = false) {
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
        !url.username && !url.password && (url.pathname === '/' || (allowV1 && ['/v1', '/v1/'].includes(url.pathname))) &&
        !url.search && !url.hash) return url.origin;
  } catch {}
  return null;
}

// Free-plan confirmation expires daily: pricing and paid account settings can change.
function confirmed(env, flag) {
  return env[flag] === 'true' && env[flag + '_ON'] === new Date().toISOString().slice(0, 10);
}

function gatewayModels(env) {
  // A local gateway does not make arbitrary upstream model IDs free.
  // Restrict exact, documented text-only candidates. The operator must also disable paid fallback.
  const allowlists = {
    groq: groqModels, google: geminiModels, gemini: geminiModels,
    agnes: [agnesModel], requesty: requestyModels, nvidia: nvidiaModels
  };
  return (env.FREELLMAPI_ALLOWED_MODELS || '').split(',').map(id => id.trim()).filter(id => {
    const colon = id.indexOf(':');
    if (colon < 1 || id.length > 200) return false;
    const provider = id.slice(0, colon);
    const model = id.slice(colon + 1);
    // Router and local model handles are not verifiable through this gateway.
    return Object.hasOwn(allowlists, provider) && allowlists[provider].includes(model);
  });
}

function gatewaySetupDetail(env) {
  const missing = [];
  if (!localUrl(env.FREELLMAPI_BASE_URL, true)) missing.push('Set FREELLMAPI_BASE_URL to a private loopback URL (http://127.0.0.1:3001).');
  if (!has(env.FREELLMAPI_API_KEY)) missing.push('Add the gateway unified API key, not an upstream provider key.');
  if (!confirmed(env, 'FREELLMAPI_FREE_ONLY_CONFIRMED')) missing.push('Confirm free-only routing for the current UTC day.');
  if (!gatewayModels(env).length) missing.push('Set FREELLMAPI_ALLOWED_MODELS to at least one supported provider-qualified text model ID.');
  return missing.join(' ');
}

export const aiTasks = [
  { id: 'highlight', name: 'AI highlight detection', kind: 'text' },
  { id: 'ranking', name: 'Clip ranking and scoring', kind: 'text' },
  { id: 'research', name: 'Content research analysis', kind: 'text' },
  { id: 'hooks', name: 'Hooks and content ideas', kind: 'text' },
  { id: 'quality', name: 'Clip quality review (text analysis)', kind: 'text' },
  { id: 'script', name: 'Script and narration writing', kind: 'text' },
  { id: 'storyboard', name: 'Storyboard and scene planning', kind: 'text' },
  { id: 'caption-edit', name: 'Caption corrections and translation', kind: 'text' },
  { id: 'titles', name: 'Titles and descriptions', kind: 'text' },
  { id: 'hashtags', name: 'Hashtags and metadata', kind: 'text' },
  { id: 'image', name: 'Image generation', kind: 'image' },
  { id: 'video', name: 'Video generation', kind: 'video' },
  { id: 'vision', name: 'Image and video understanding', kind: 'vision' },
  { id: 'speech', name: 'Voiceover / text to speech', kind: 'speech' },
  { id: 'transcription', name: 'Transcription and word-level captions', kind: 'transcription' },
  { id: 'embedding', name: 'Embedding and retrieval', kind: 'embedding' },
  { id: 'decision', name: 'Classification and scoring', kind: 'decision' },
  { id: 'audio', name: 'Audio processing', kind: 'audio' },
  { id: 'crop', name: 'Automatic cropping / reframing', kind: 'crop' },
  { id: 'scene', name: 'Scene detection', kind: 'scene' },
  { id: 'duplicate', name: 'Duplicate detection', kind: 'duplicate' },
  { id: 'render', name: 'Video rendering / processing', kind: 'render' }
];

export function aiProviders(env = process.env) {
  const providers = [
    ['freellmapi', 'FreeLLMAPI', 'Local free-only gateway', ['FREELLMAPI_BASE_URL', 'FREELLMAPI_API_KEY', 'FREELLMAPI_FREE_ONLY_CONFIRMED', 'FREELLMAPI_FREE_ONLY_CONFIRMED_ON', 'FREELLMAPI_ALLOWED_MODELS'], !!localUrl(env.FREELLMAPI_BASE_URL, true) && has(env.FREELLMAPI_API_KEY) && confirmed(env, 'FREELLMAPI_FREE_ONLY_CONFIRMED') && gatewayModels(env).length > 0],
    ['gemini', 'Google Gemini', 'Free project only', ['GEMINI_API_KEY', 'GEMINI_FREE_TIER_CONFIRMED', 'GEMINI_FREE_TIER_CONFIRMED_ON'], has(env.GEMINI_API_KEY) && confirmed(env, 'GEMINI_FREE_TIER_CONFIRMED')],
    ['groq', 'Groq', 'Free account only', ['GROQ_API_KEY', 'GROQ_FREE_TIER_CONFIRMED', 'GROQ_FREE_TIER_CONFIRMED_ON'], has(env.GROQ_API_KEY) && confirmed(env, 'GROQ_FREE_TIER_CONFIRMED')],
    ['openrouter', 'OpenRouter', 'Free model variants only', ['OPENROUTER_API_KEY', 'OPENROUTER_FREE_TIER_CONFIRMED', 'OPENROUTER_FREE_TIER_CONFIRMED_ON'], has(env.OPENROUTER_API_KEY) && confirmed(env, 'OPENROUTER_FREE_TIER_CONFIRMED')],
    ['agnes', 'Agnes AI', 'Free core models; provider RPM limits apply', ['AGNES_API_KEY', 'AGNES_FREE_TIER_CONFIRMED', 'AGNES_FREE_TIER_CONFIRMED_ON'], has(env.AGNES_API_KEY) && confirmed(env, 'AGNES_FREE_TIER_CONFIRMED')],
    ['requesty', 'Requesty', 'Free account and zero-priced models only', ['REQUESTY_API_KEY', 'REQUESTY_FREE_TIER_CONFIRMED', 'REQUESTY_FREE_TIER_CONFIRMED_ON'], has(env.REQUESTY_API_KEY) && confirmed(env, 'REQUESTY_FREE_TIER_CONFIRMED')],
    ['nvidia', 'NVIDIA NIM', 'Developer prototype access only', ['NVIDIA_API_KEY', 'NVIDIA_FREE_TIER_CONFIRMED', 'NVIDIA_FREE_TIER_CONFIRMED_ON'], has(env.NVIDIA_API_KEY) && confirmed(env, 'NVIDIA_FREE_TIER_CONFIRMED')],
    ['ollama', 'Ollama (optional)', 'Local only', ['OLLAMA_BASE_URL', 'OLLAMA_LOCAL_ONLY'], !!localUrl(env.OLLAMA_BASE_URL) && env.OLLAMA_LOCAL_ONLY === 'true'],
    ['openai', 'OpenAI', 'Disabled in free-only mode', [], false]
  ];
  return providers.map(([id, name, plan, settings, ready]) => ({
    id, name, plan, settings, ready, capabilities: id === 'agnes' ? ['text', 'image', 'video'] : ['gemini', 'openrouter', 'groq'].includes(id) ? ['text', 'vision'] : ['text'],
    detail: ready ? 'Configured; inference not automatically tested.' :
      id === 'openai' ? 'Direct OpenAI API is not enabled. Open-weight GPT-OSS may be available through Groq or OpenRouter.' :
      id === 'freellmapi' ? gatewaySetupDetail(env) :
      'Missing configuration or current UTC-day free-plan confirmation. See setup instructions.'
  }));
}

class AIError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.safeMessage = true;
  }
}

// Each call uses a consistent credential snapshot, including all allowlist checks.
export function createAIService(env = process.env, fetcher = fetch, db) {
  return {
    async listModels(id, kind) {
      return createAIServiceForEnvironment(await resolveAIEnvironment(env, db, id), fetcher).listModels(id, kind);
    },
    async generateText(id, model, prompt, maxTokens) {
      const service = createAIServiceForEnvironment(await resolveAIEnvironment(env, db, id), fetcher);
      return (await service.generateText(id, model, prompt, maxTokens)).output;
    },
    async generateTextDetailed(id, model, prompt, maxTokens) {
      return createAIServiceForEnvironment(await resolveAIEnvironment(env, db, id), fetcher).generateText(id, model, prompt, maxTokens);
    },
    async generateVisionDetailed(id, model, prompt, images, maxTokens) {
      return createAIServiceForEnvironment(await resolveAIEnvironment(env, db, id), fetcher).generateText(id, model, prompt, maxTokens, images);
    },
    async getQuotaSnapshot(id) {
      return createAIServiceForEnvironment(await resolveAIEnvironment(env, db, id), fetcher).getQuotaSnapshot(id);
    }
  };
}

function createAIServiceForEnvironment(env, fetcher) {
  function requireProvider(id) {
    const provider = aiProviders(env).find(item => item.id === id);
    if (!provider) throw new AIError(400, 'Unknown AI provider.');
    if (!provider.ready) throw new AIError(409, provider.detail);
    return provider;
  }

  async function request(url, headers, body, onHeaders) {
    let response;
    try {
      response = await fetcher(url, {
        headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        method: body ? 'POST' : 'GET',
        ...(body ? { body: JSON.stringify(body) } : {}),
        redirect: 'error',
        signal: AbortSignal.timeout(30000)
      });
      if (onHeaders) onHeaders(response.headers);
      if (!response.ok) {
        const status = response.status;
        if (status === 402) throw new AIError(402, 'Provider requires payment or credits. No paid fallback was attempted (HTTP 402).');
        if (status === 429) throw new AIError(429, 'Provider quota or rate limit reached (HTTP 429). No paid fallback was attempted.');
        if ([401, 403].includes(status)) throw new AIError(502, `Provider denied access (HTTP ${status}). Check credentials, project access and free-tier eligibility.`);
        if ([400, 404, 405, 415, 422].includes(status)) {
          throw new AIError(502, `Provider rejected the model request (HTTP ${status}). Check model availability and API compatibility.`);
        }
        if (status === 408 || status === 504) throw new AIError(504, `Provider request timed out (HTTP ${status}). Try again later.`);
        if (status >= 500) throw new AIError(502, `Provider service returned an error (HTTP ${status}). Try again later.`);
        throw new AIError(502, `Provider request failed (HTTP ${status}). Check provider configuration.`);
      }
      try {
        return await response.json();
      } catch {
        throw new AIError(502, 'Provider returned an invalid or unreadable response.');
      }
    } catch (error) {
      if (error instanceof AIError) throw error;
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
        throw new AIError(504, 'Provider request timed out. Check provider availability and try again.');
      }
      if (error instanceof TypeError) {
        throw new AIError(502, 'Could not connect to provider API. Check network access and provider availability.');
      }
      throw new AIError(502, 'Provider unavailable. The request failed before a valid response was received.');
    }
  }

  const bearer = key => ({ Authorization: 'Bearer ' + key });
  const googleHeaders = () => ({ 'x-goog-api-key': env.GEMINI_API_KEY });
  const googleBase = 'https://generativelanguage.googleapis.com/v1beta';
  const openRouterBase = 'https://openrouter.ai/api/v1';
  const groqBase = 'https://api.groq.com/openai/v1';
  const agnesBase = 'https://apihub.agnes-ai.com/v1';
  const requestyBase = 'https://router.requesty.ai/v1';
  const nvidiaBase = 'https://integrate.api.nvidia.com/v1';
  const gatewayBase = () => localUrl(env.FREELLMAPI_BASE_URL, true) + '/v1';
  const zero = value => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number(value) === 0;

  async function listModels(id, kind = 'text') {
    const provider = requireProvider(id);
    if (kind === 'vision') {
      if (!['gemini', 'openrouter', 'groq'].includes(id)) throw new AIError(400, 'Provider does not support visual analysis in MomentGrid.');
      return (await listModels(id, 'text')).filter(model => supportsVisionEntry({ provider: id, model: model.id }) && model.inputs.includes('image') && model.outputs.includes('text'))
        .map(model => ({ ...model, integration: 'Ranking Studio sampled-frame analysis; text diagnostic only.' }));
    }
    if (!['text', 'image', 'video'].includes(kind)) throw new AIError(400, 'Unknown model capability.');
    if (kind !== 'text') {
      if (id !== 'agnes') throw new AIError(400, 'Provider does not support this task in MomentGrid.');
      // Catalog metadata for planning only; media generation is not connected yet.
      const result = await request(agnesBase + '/models?all=true', bearer(env.AGNES_API_KEY));
      return (result.data || []).filter(model => agnesMedia[kind].includes(model.id))
        .map(model => ({ ...describeAIModel(provider, { id: model.id, name: model.id }, kind), testable: false }));
    }
    let models = [];
    if (id === 'gemini') {
      const result = await request(googleBase + '/models?pageSize=1000', googleHeaders());
      models = (result.models || []).filter(model =>
        geminiModels.includes(model.name?.replace(/^models\//, '')) &&
        model.supportedGenerationMethods?.includes('generateContent')
      ).map(model => ({ id: model.name.replace(/^models\//, ''), name: model.displayName || model.name }));
    } else if (id === 'groq') {
      const result = await request(groqBase + '/models', bearer(env.GROQ_API_KEY));
      models = (result.data || []).filter(model => groqModels.includes(model.id) && model.active !== false)
        .map(model => ({ id: model.id, name: model.id }));
    } else if (id === 'openrouter') {
      const result = await request(openRouterBase + '/models', bearer(env.OPENROUTER_API_KEY));
      models = (result.data || []).filter(model =>
        typeof model.id === 'string' && model.id.endsWith(':free') &&
        !model.id.startsWith('~') && model.id !== 'scaledown/toolcall:free' &&
        zero(model.pricing?.prompt) && zero(model.pricing?.completion) &&
        Object.values(model.pricing).every(zero) &&
        model.architecture?.input_modalities?.includes('text') &&
        model.architecture?.output_modalities?.includes('text')
      ).map(model => ({ id: model.id, name: model.name || model.id, architecture: model.architecture }));
    } else if (id === 'agnes') {
      const result = await request(agnesBase + '/models?all=true', bearer(env.AGNES_API_KEY));
      models = (result.data || []).filter(model => model.id === agnesModel)
        .map(model => ({ id: model.id, name: model.id }));
    } else if (id === 'requesty') {
      const result = await request(requestyBase + '/models', {});
      models = (result.data || []).filter(model => requestyModels.includes(model.id) &&
        zero(model.input_price) && zero(model.output_price))
        .map(model => ({ id: model.id, name: model.id }));
    } else if (id === 'nvidia') {
      // These are documented candidates, not a live entitlement check.
      models = nvidiaModels.map(id => ({ id, name: id }));
    } else if (id === 'freellmapi') {
      const result = await request(gatewayBase() + '/models?execution_status=ready&provider_qualified=true', bearer(env.FREELLMAPI_API_KEY));
      const allowed = gatewayModels(env);
      models = (result.data || []).filter(model => model.execution_status === 'ready' && allowed.includes(model.id))
        .map(model => ({ id: model.id, name: model.id }));
    } else if (id === 'ollama') {
      const result = await request(localUrl(env.OLLAMA_BASE_URL) + '/api/tags', {});
      models = (result.models || []).filter(model =>
        typeof model.name === 'string' && !model.name.toLowerCase().includes('cloud') &&
        !model.remote_host && !model.remote_model && typeof model.digest === 'string' && model.digest.length > 0
      ).map(model => ({ id: model.name, name: model.name }));
    }
    return models.sort((a, b) => a.name.localeCompare(b.name))
      .map(model => ({ ...describeAIModel(provider, model, kind), testable: true, candidateOnly: id === 'nvidia' }));
  }

  async function generateText(id, model, prompt, maxTokens = 256, images = null) {
    if (![256, 768, 1536].includes(maxTokens)) throw new AIError(400, 'Invalid output limit.');
    if (typeof model !== 'string' || model.length > 200 || typeof prompt !== 'string' || !prompt.length || prompt.length > 12000) {
      throw new AIError(400, 'Invalid model or text.');
    }
    const models = await listModels(id);
    requireProvider(id);
    if (!models.some(item => item.id === model)) throw new AIError(409, 'Model is not in the permitted free model list.');
    if (images !== null) {
      if (!Array.isArray(images) || !images.length || images.length > (id === 'groq' ? 3 : 5) ||
          images.some(image => !Buffer.isBuffer(image) || !image.length || image.length > 512 * 1024 ||
            image[0] !== 255 || image[1] !== 216)) throw new AIError(400, 'Invalid bounded JPEG image inputs.');
      const selected = models.find(item => item.id === model);
      // Only direct, explicitly supported vision adapters. Never send images to a text-only gateway.
      if (!supportsVisionEntry({ provider: id, model }) || !selected.inputs?.includes('image')) {
        throw new AIError(409, 'This approved model does not support image input.');
      }
    }
    let result;
    let output;
    let quota;
    if (id === 'gemini') {
      result = await request(googleBase + '/models/' + encodeURIComponent(model) + ':generateContent', googleHeaders(), {
        contents: [{ parts: [{ text: prompt }, ...(images || []).map(image => ({ inlineData: { mimeType: 'image/jpeg', data: image.toString('base64') } }))] }],
        generationConfig: { maxOutputTokens: maxTokens }
      });
      output = result.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part => part.text || '').join('');
    } else if (id === 'ollama') {
      result = await request(localUrl(env.OLLAMA_BASE_URL) + '/api/chat', {}, {
        model, messages: [{ role: 'user', content: prompt }], stream: false, options: { num_predict: maxTokens }
      });
      output = result.message?.content;
    } else {
      const isRouter = id === 'openrouter';
      const body = { model, messages: [{ role: 'user', content: prompt }], stream: false };
      if (images) body.messages[0].content = [{ type: 'text', text: prompt },
        ...images.map(image => ({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + image.toString('base64') } }))];
      if (isRouter) {
        // OpenRouter keys can also use paid routes. Reject funded or unknown account status.
        const account = await request(openRouterBase + '/key', bearer(env.OPENROUTER_API_KEY));
        if (account.data?.is_free_tier !== true) {
          throw new AIError(409, 'OpenRouter must report an unfunded free account.');
        }
        const daily = account.data.free_model_daily_requests;
        quota = quotaSnapshot('requests/day', daily?.limit, daily?.remaining, 'Before request');
        if (daily?.remaining === 0) {
          const error = new AIError(429, 'Free model daily quota exhausted.');
          error.quota = quota;
          throw error;
        }
        body.max_tokens = maxTokens;
        body.provider = { allow_fallbacks: false, max_price: { prompt: 0, completion: 0, request: 0, image: 0 } };
        body.plugins = [];
      } else if (id === 'groq') {
        body.max_completion_tokens = maxTokens;
      } else {
        body.max_tokens = maxTokens;
      }
      const endpoints = {
        openrouter: [openRouterBase, env.OPENROUTER_API_KEY],
        groq: [groqBase, env.GROQ_API_KEY],
        agnes: [agnesBase, env.AGNES_API_KEY],
        requesty: [requestyBase, env.REQUESTY_API_KEY],
        nvidia: [nvidiaBase, env.NVIDIA_API_KEY],
        freellmapi: [id === 'freellmapi' ? gatewayBase() : '', env.FREELLMAPI_API_KEY]
      };
      const [base, key] = endpoints[id];
      try {
        result = await request(base + '/chat/completions', bearer(key), body, headers => {
          if (id === 'groq') {
            const metrics = [
              quotaSnapshot('requests/day', Number(headers.get('x-ratelimit-limit-requests')),
                Number(headers.get('x-ratelimit-remaining-requests')), 'Groq response headers',
                headers.get('x-ratelimit-reset-requests')),
              quotaSnapshot('tokens/minute', Number(headers.get('x-ratelimit-limit-tokens')),
                Number(headers.get('x-ratelimit-remaining-tokens')), 'Groq response headers',
                headers.get('x-ratelimit-reset-tokens'))
            ].filter(Boolean);
            if (metrics.length) quota = { metrics, source: 'Groq response headers', observedAt: new Date().toISOString() };
          }
        });
      } catch (error) {
        if (id === 'openrouter') quota = await readOpenRouterQuota().catch(() => quota);
        error.quota = quota;
        throw error;
      }
      if (id === 'openrouter') quota = await readOpenRouterQuota().catch(() => quota);
      output = result.choices?.[0]?.message?.content;
    }
    const usage = reportedTokenUsage(id, result);
    if (typeof output !== 'string' || !output.trim()) {
      const error = new AIError(502, 'Model returned no text. Try another permitted model.');
      error.usage = usage;
      error.quota = quota;
      throw error;
    }
    return { output: output.trim().slice(0, 8000), usage, ...(quota ? { quota } : {}) };
  }

  async function readOpenRouterQuota() {
    const account = await request(openRouterBase + '/key', bearer(env.OPENROUTER_API_KEY));
    if (account.data?.is_free_tier !== true) return undefined;
    const daily = account.data.free_model_daily_requests;
    const quota = quotaSnapshot('requests/day', daily?.limit, daily?.remaining, 'OpenRouter GET /key');
    return quota ? { ...quota, scope: 'shared across all free model variants' } : undefined;
  }

  async function getQuotaSnapshot(id) {
    if (id !== 'openrouter') return null;
    requireProvider(id);
    const quota = await readOpenRouterQuota();
    return quota ? { provider: id, model: null, quota } : null;
  }

  return { listModels, generateText, getQuotaSnapshot };
}

// Only report counts that actually came back from the provider. Missing is not zero.
export function reportedTokenUsage(provider, result) {
  const count = value => Number.isInteger(value) && value >= 0 && value <= 2147483647 ? value : null;
  let inputTokens, outputTokens, totalTokens;
  if (provider === 'gemini') {
    inputTokens = count(result.usageMetadata?.promptTokenCount);
    outputTokens = count(result.usageMetadata?.candidatesTokenCount);
    totalTokens = count(result.usageMetadata?.totalTokenCount);
  } else if (provider === 'ollama') {
    inputTokens = count(result.prompt_eval_count);
    outputTokens = count(result.eval_count);
    totalTokens = inputTokens !== null && outputTokens !== null ? count(inputTokens + outputTokens) : null;
  } else {
    inputTokens = count(result.usage?.prompt_tokens);
    outputTokens = count(result.usage?.completion_tokens);
    totalTokens = count(result.usage?.total_tokens);
  }
  return { inputTokens, outputTokens, totalTokens };
}

// Provider snapshots have different units and windows; never treat them as daily token balances.
function quotaSnapshot(unit, limit, remaining, source, resetIn = null) {
  if (!Number.isSafeInteger(limit) || limit <= 0 || !Number.isSafeInteger(remaining) || remaining < 0 || remaining > limit) return undefined;
  return { unit, limit, remaining, source, ...(resetIn ? { resetIn } : {}), observedAt: new Date().toISOString() };
}
