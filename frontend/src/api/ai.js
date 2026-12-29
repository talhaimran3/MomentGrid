const baseUrl = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const response = await fetch(baseUrl + '/api/ai' + path, {
    credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(65000), ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'AI request failed.');
  return data;
}

export const getAIProviders = () => request('/providers');
export const getAIModels = (provider, kind = 'text') => request('/models?provider=' + encodeURIComponent(provider) + '&kind=' + encodeURIComponent(kind));
export const testAIModel = (provider, model, csrfToken) => request('/test', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-MomentGrid-AI': csrfToken },
  body: JSON.stringify({ provider, model })
});

export const getAIConfiguration = () => request('/configuration');
export const updateAIConfiguration = (provider, body, csrfToken) => request('/configuration/' + encodeURIComponent(provider), {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-MomentGrid-AI': csrfToken },
  body: JSON.stringify(body)
});
