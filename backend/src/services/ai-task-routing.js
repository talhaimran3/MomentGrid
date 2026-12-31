// Execution tasks, not catalogue-only generation capabilities or local tools.
export const MAX_CHAIN_MODELS = 16;
export const routingTasks = [
  { id: 'moments', label: 'Clipping · speech highlights' },
  { id: 'ranking-commentary', label: 'Ranking · hook and commentary' },
  { id: 'vision', label: 'Ranking · visual analysis' },
  { id: 'automation', label: 'Automation Studio · AI suggestions and narration' },
  { id: 'research', label: 'Research and strategy' },
  { id: 'publishing', label: 'Publishing · metadata' }
];

export function supportsVisionEntry(entry) {
  return ['gemini', 'openrouter'].includes(entry?.provider) ||
    (entry?.provider === 'groq' && entry.model === 'qwen/qwen3.8-27b');
}

export function taskChain(policy, task) {
  const chain = policy.taskChains?.[task] ?? policy.chain ?? [];
  return task === 'vision' ? chain.filter(supportsVisionEntry) : chain;
}

const sameModel = (a, b) => a.provider === b.provider && a.model === b.model;
const invalid = message => Object.assign(new Error(message), { status: 400 });

// Task lists only reference the existing pool. Thresholds always come from the
// pool, so a task cannot increase its provider or model usage allowance.
export function resolveTaskChains(input, pool) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw invalid('Invalid task fallback settings.');
  const result = {};
  for (const [task, references] of Object.entries(input)) {
    if (!routingTasks.some(item => item.id === task) || !Array.isArray(references) ||
        !references.length || references.length > MAX_CHAIN_MODELS) throw invalid('Invalid task fallback settings.');
    const found = [];
    for (const ref of references) {
      const entry = ref && pool.find(item => sameModel(item, ref));
      if (!entry || found.some(item => sameModel(item, entry)) ||
          (task === 'vision' && !supportsVisionEntry(entry))) throw invalid('Task fallback must use compatible approved pool models without duplicates.');
      found.push(entry);
    }
    result[task] = found;
  }
  return result;
}

// Old policies are simple arrays. Keep reading them and only use the extended
// JSON shape when task-specific overrides exist; no database migration.
export function unpackRoutingChain(value) {
  return Array.isArray(value)
    ? { chain: value, taskChains: {} }
    : { chain: value?.chain, taskChains: value?.taskChains || {} };
}

export function packRoutingChain(chain, taskChains) {
  const references = Object.fromEntries(Object.entries(taskChains).map(([task, entries]) =>
    [task, entries.map(({ provider, model }) => ({ provider, model }))]));
  return Object.keys(references).length ? { chain, taskChains: references } : chain;
}
