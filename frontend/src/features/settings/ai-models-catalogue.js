export const taskPreferenceKey = 'momentgrid.ai.taskPreferences';
export const legacyPreferenceKey = 'momentgrid.ai.preference';

export const kindLabels = {
  text: 'Text, reasoning & analysis',
  image: 'Image generation & editing',
  video: 'Video generation',
  vision: 'Visual understanding',
  speech: 'Text to speech',
  transcription: 'Speech to text',
  audio: 'Audio & music processing',
  embedding: 'Embeddings & retrieval',
  decision: 'Classification & scoring',
  crop: 'Cropping & reframing',
  scene: 'Scene detection',
  duplicate: 'Similarity detection',
  render: 'Video rendering'
};

function isRecord(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

export function readTaskPreferences(storage) {
  try {
    const source = storage || globalThis.localStorage;
    const saved = JSON.parse(source.getItem(taskPreferenceKey));
    if (isRecord(saved)) return saved;
    const legacy = JSON.parse(source.getItem(legacyPreferenceKey));
    return isRecord(legacy) ? { highlight: legacy } : {};
  } catch {
    return {};
  }
}

// Include every directory entry, plus any adapter intentionally absent from
// the free catalogue (such as the disabled direct OpenAI integration).
export function combineProviders(data) {
  const adapters = data.providers || [];
  const directory = data.directory || adapters;
  const result = directory.map(provider => {
    const adapter = adapters.find(item => item.id === provider.id);
    return {
      ...provider,
      models: provider.models || [],
      hasAdapter: provider.hasAdapter ?? !!adapter,
      liveCapabilities: provider.liveCapabilities || adapter?.capabilities || []
    };
  });
  for (const adapter of adapters) {
    if (!result.some(provider => provider.id === adapter.id)) {
      result.push({ ...adapter, models: [], hasAdapter: true, liveCapabilities: adapter.capabilities || [], accessStatus: 'disabled' });
    }
  }
  return result;
}

export function providerStatus(provider) {
  if (provider.ready) return 'configured';
  if (!provider.hasAdapter) return 'directory';
  if (provider.accessStatus === 'disabled' || provider.id === 'openai') return 'disabled';
  return 'setup';
}

export const providerStatusLabels = {
  configured: 'Configured',
  directory: 'Catalogue only',
  disabled: 'Disabled',
  setup: 'Setup required'
};

export const accessLabel = (labels, status, fallback = 'Unverified') => labels[status] || (status === 'disabled' ? 'Disabled in free-only mode' : fallback);

export function catalogueKey(providerId, modelId) {
  return JSON.stringify([providerId, modelId]);
}

export const liveKey = (providerId, kind) => providerId + ':' + kind;

export function buildCatalogue(providers, liveCatalogues = {}) {
  const entries = [];
  for (const provider of providers) {
    const models = new Map();
    for (const model of provider.models || []) {
      models.set(model.id, { ...model, testable: false, candidateOnly: false, loadedKinds: [] });
    }
    // Adapter results are tied to their exact capability and configuration.
    // Merely listing native vision/media capabilities must never enable inference.
    if (provider.ready) {
      for (const kind of provider.liveCapabilities || []) {
        const snapshot = liveCatalogues[liveKey(provider.id, kind)];
        if (!snapshot) continue;
        for (const model of snapshot.models || []) {
          const previous = models.get(model.id);
          const textEligible = kind === 'text' && model.testable === true;
          models.set(model.id, {
            ...previous,
            ...model,
            source: model.source || previous?.source || provider.source,
            note: model.note || previous?.note,
            capabilities: model.capabilities?.length ? model.capabilities : previous?.capabilities || [],
            kinds: [...new Set([...(previous?.kinds || []), kind])],
            loadedKinds: [...new Set([...(previous?.loadedKinds || []), kind])],
            // Only a text adapter result may grant diagnostic eligibility.
            testable: textEligible || previous?.testable === true,
            candidateOnly: textEligible ? model.candidateOnly === true : previous?.candidateOnly === true
          });
        }
      }
    }
    for (const model of models.values()) {
      entries.push({
        ...model,
        key: catalogueKey(provider.id, model.id),
        providerId: provider.id,
        providerName: provider.name,
        providerReady: provider.ready === true,
        accessStatus: model.accessStatus || provider.accessStatus || 'unverified'
      });
    }
  }
  return entries;
}

export function modelStatus(model) {
  if (model.testable) return model.candidateOnly ? 'candidate' : 'eligible';
  return model.loadedKinds?.length ? 'loaded' : 'planning';
}

export const modelStatusLabels = {
  eligible: 'Text test eligible',
  candidate: 'Unverified test candidate',
  loaded: 'Catalogue loaded · planning only',
  planning: 'Planning only'
};

export function isCompatible(model, task) {
  return Boolean(model && task && model.kinds?.includes(task.kind));
}

export function makeTaskPreference(model, task) {
  if (!isCompatible(model, task)) return null;
  return {
    provider: model.providerId,
    model: model.id,
    planningOnly: !(task.kind === 'text' && model.providerReady && model.testable)
  };
}

export function filterCatalogue(entries, filters = {}, taskId = '') {
  const query = (filters.query || '').trim().toLowerCase();
  const filtered = entries.filter(model => {
    if (filters.provider && model.providerId !== filters.provider) return false;
    if (filters.kind && !model.kinds?.includes(filters.kind)) return false;
    if (filters.capability && !model.capabilities?.includes(filters.capability)) return false;
    if (filters.access && model.accessStatus !== filters.access) return false;
    if (filters.status && modelStatus(model) !== filters.status) return false;
    if (filters.recommended && !model.recommendedTasks?.includes(taskId)) return false;
    return [
      model.providerName, model.providerId, model.name, model.id, model.bestFor,
      ...(model.capabilities || []), ...(model.kinds || []).map(kind => kindLabels[kind] || kind),
      ...(model.inputs || []), ...(model.outputs || []), model.cost, model.quota
    ].join(' ').toLowerCase().includes(query);
  });
  const byName = (a, b) => (a.name || a.id).localeCompare(b.name || b.id) || a.providerName.localeCompare(b.providerName);
  return filtered.sort((a, b) => {
    if (filters.sort === 'recommended') {
      const difference = Number(b.recommendedTasks?.includes(taskId) === true) - Number(a.recommendedTasks?.includes(taskId) === true);
      if (difference) return difference;
    }
    if (filters.sort === 'provider') return a.providerName.localeCompare(b.providerName) || byName(a, b);
    return byName(a, b);
  });
}
