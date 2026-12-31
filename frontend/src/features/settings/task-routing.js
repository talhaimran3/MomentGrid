export const MAX_CHAIN_MODELS = 16;
export const executionTasks = [
  { id: 'moments', label: 'Clipping · speech highlights' },
  { id: 'ranking-commentary', label: 'Ranking · hook and commentary' },
  { id: 'vision', label: 'Ranking · visual analysis' },
  { id: 'automation', label: 'Automation Studio' },
  { id: 'research', label: 'Research and strategy' },
  { id: 'publishing', label: 'Publishing · metadata' }
];
export const sameModel = (a, b) => a.provider === b.provider && a.model === b.model;
export const visionProvider = entry => ['gemini', 'openrouter'].includes(entry.provider) ||
  (entry.provider === 'groq' && entry.model === 'qwen/qwen3.8-27b');

// Select one eligible model for each configured provider. Preserve the user's
// current order and thresholds, prefer successful diagnostics, never infer.
export function addProviderModels(chain, catalogues, health = [], kind = 'text') {
  const next = [...chain];
  const added = [];
  const skipped = [];
  for (const { provider, models } of catalogues) {
    const state = model => health.find(item => item.provider === provider && item.model === model.id)?.status;
    const eligible = (Array.isArray(models) ? models : []).filter(model => model.testable &&
      (!model.candidateOnly || state(model) === 'working') &&
      !['blocked', 'rate_limited', 'unavailable'].includes(state(model)) &&
      (kind !== 'vision' || model.inputs?.includes('image') && model.outputs?.includes('text') && visionProvider({ provider, model: model.id })));
    if (next.some(entry => entry.provider === provider && eligible.some(model => model.id === entry.model))) continue;
    const selected = eligible.find(model => state(model) === 'working') || eligible[0];
    if (!selected || next.length >= MAX_CHAIN_MODELS) { skipped.push(provider); continue; }
    const entry = { provider, model: selected.id, dailyTokenLimit: null, dailyRequestLimit: null };
    next.push(entry);
    added.push(entry);
  }
  return { chain: next, added, skipped };
}

export function pruneTaskChains(chains, pool) {
  return Object.fromEntries(Object.entries(chains).map(([task, entries]) =>
    [task, entries.filter(entry => pool.some(model => sameModel(entry, model)))]).filter(([, entries]) => entries.length));
}
