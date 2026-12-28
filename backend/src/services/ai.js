// Free-tier text inference only. No tools, paid fallback or automatic retries.
const geminiModels = ['gemini-3.1-flash-lite'];
const groqModels = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];
const has = value => typeof value === 'string' && value.trim() !== '';

function localUrl(value) {
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
        !url.username && !url.password && url.pathname === '/' &&
        !url.search && !url.hash) return url.origin;
  } catch {}
  return null;
}

export function aiProviders(env = process.env) {
  const providers = [
    ['gemini', 'Google Gemini', 'Free project only', ['GEMINI_API_KEY', 'GEMINI_FREE_TIER_CONFIRMED'], has(env.GEMINI_API_KEY) && env.GEMINI_FREE_TIER_CONFIRMED === 'true'],
    ['groq', 'Groq', 'Free account only', ['GROQ_API_KEY', 'GROQ_FREE_TIER_CONFIRMED'], has(env.GROQ_API_KEY) && env.GROQ_FREE_TIER_CONFIRMED === 'true'],
    ['openrouter', 'OpenRouter', 'Free model variants only', ['OPENROUTER_API_KEY'], has(env.OPENROUTER_API_KEY)],
    ['ollama', 'Ollama (optional)', 'Local only', ['OLLAMA_BASE_URL', 'OLLAMA_LOCAL_ONLY'], !!localUrl(env.OLLAMA_BASE_URL) && env.OLLAMA_LOCAL_ONLY === 'true'],
    ['openai', 'OpenAI', 'Disabled in free-only mode', [], false]
  ];
  return providers.map(([id, name, plan, settings, ready]) => ({
    id, name, plan, settings, ready,
    detail: ready ? 'Configured; inference not automatically tested.' :
      id === 'openai' ? 'Direct OpenAI API is not enabled. Open-weight GPT-OSS may be available through Groq or OpenRouter.' :
      'Missing configuration or free-plan confirmation. See setup instructions.'
  }));
}

class AIError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function createAIService(env = process.env, fetcher = fetch) {
  function requireProvider(id) {
    const provider = aiProviders(env).find(item => item.id === id);
    if (!provider) throw new AIError(400, 'Unknown AI provider.');
    if (!provider.ready) throw new AIError(409, provider.detail);
  }

  async function request(url, headers, body) {
    let response;
    try {
      response = await fetcher(url, {
        headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        method: body ? 'POST' : 'GET',
        ...(body ? { body: JSON.stringify(body) } : {}),
        redirect: 'error',
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) {
        if (response.status === 429) throw new AIError(429, 'Provider quota or rate limit reached. No paid fallback was attempted.');
        if ([401, 403].includes(response.status)) throw new AIError(502, 'Provider denied access. Check credentials and free-tier eligibility.');
        throw new AIError(502, 'Provider request failed. Check configuration and model availability.');
      }
      return await response.json();
    } catch (error) {
      if (error instanceof AIError) throw error;
      throw new AIError(502, 'Provider unavailable or timed out.');
    }
  }

  const bearer = key => ({ Authorization: 'Bearer ' + key });
  const googleHeaders = () => ({ 'x-goog-api-key': env.GEMINI_API_KEY });
  const googleBase = 'https://generativelanguage.googleapis.com/v1beta';
  const openRouterBase = 'https://openrouter.ai/api/v1';
  const groqBase = 'https://api.groq.com/openai/v1';
  const zero = value => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number(value) === 0;

  async function listModels(id) {
    requireProvider(id);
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
        zero(model.pricing?.prompt) && zero(model.pricing?.completion) &&
        Object.values(model.pricing).every(zero) &&
        model.architecture?.input_modalities?.includes('text') &&
        model.architecture?.output_modalities?.includes('text')
      ).map(model => ({ id: model.id, name: model.name || model.id }));
    } else if (id === 'ollama') {
      const result = await request(localUrl(env.OLLAMA_BASE_URL) + '/api/tags', {});
      models = (result.models || []).filter(model =>
        typeof model.name === 'string' && !model.name.toLowerCase().includes('cloud') &&
        !model.remote_host && !model.remote_model && typeof model.digest === 'string' && model.digest.length > 0
      ).map(model => ({ id: model.name, name: model.name }));
    }
    return models.sort((a, b) => a.name.localeCompare(b.name));
  }

  async function generateText(id, model, prompt) {
    if (typeof model !== 'string' || model.length > 200 || typeof prompt !== 'string' || !prompt.length || prompt.length > 12000) {
      throw new AIError(400, 'Invalid model or text.');
    }
    const models = await listModels(id);
    if (!models.some(item => item.id === model)) throw new AIError(400, 'Model is not in the permitted free model list.');
    let result;
    let output;
    if (id === 'gemini') {
      result = await request(googleBase + '/models/' + encodeURIComponent(model) + ':generateContent', googleHeaders(), {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 256 }
      });
      output = result.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part => part.text || '').join('');
    } else if (id === 'ollama') {
      result = await request(localUrl(env.OLLAMA_BASE_URL) + '/api/chat', {}, {
        model, messages: [{ role: 'user', content: prompt }], stream: false, options: { num_predict: 256 }
      });
      output = result.message?.content;
    } else {
      const isRouter = id === 'openrouter';
      const body = { model, messages: [{ role: 'user', content: prompt }], stream: false };
      if (isRouter) {
        body.max_tokens = 256;
        body.provider = { allow_fallbacks: false, max_price: { prompt: 0, completion: 0, request: 0, image: 0 } };
        body.plugins = [];
      } else {
        body.max_completion_tokens = 256;
      }
      result = await request((isRouter ? openRouterBase : groqBase) + '/chat/completions',
        bearer(isRouter ? env.OPENROUTER_API_KEY : env.GROQ_API_KEY), body);
      output = result.choices?.[0]?.message?.content;
    }
    if (typeof output !== 'string' || !output.trim()) throw new AIError(502, 'Model returned no text. Try another permitted model.');
    return output.trim().slice(0, 8000);
  }

  return { listModels, generateText };
}
