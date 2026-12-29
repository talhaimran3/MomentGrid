// Descriptions are selection guidance, not benchmark results or new inference permissions.
// Exact IDs only: never guess a model's specialities from its name.
const analysisTasks = ['highlight', 'ranking', 'research', 'quality', 'storyboard'];
const writingTasks = ['hooks', 'script', 'caption-edit', 'titles', 'hashtags'];
const quickTasks = ['hooks', 'caption-edit', 'titles', 'hashtags'];
const profiles = {
  'gemini-3.1-flash-lite': {
    bestFor: 'Fast classification, translation and short metadata tasks',
    capabilities: ['Text generation', 'Analysis', 'Translation', 'Image understanding', 'Video understanding', 'Audio understanding'],
    inputs: ['text', 'image', 'video', 'audio'], outputs: ['text'], tasks: [...quickTasks, 'ranking'],
    source: 'https://deepmind.google/models/model-cards/gemini-3-1-flash-lite/'
  },
  'gemma-4-26b-a4b-it': {
    bestFor: 'Efficient multimodal instruction following, caption correction and research synthesis',
    capabilities: ['Text generation', 'Analysis', 'Translation', 'Image understanding'],
    inputs: ['text', 'image'], outputs: ['text'], tasks: [...quickTasks, 'research', 'ranking'],
    source: 'https://gemma.ai/models/gemma-4/model-card/'
  },
  'gemma-4-31b-it': {
    bestFor: 'Multimodal instruction following and detailed content planning',
    capabilities: ['Text generation', 'Analysis', 'Image understanding'],
    inputs: ['text', 'image'], outputs: ['text'], tasks: [...analysisTasks, ...writingTasks],
    source: 'https://gemma.ai/models/gemma-4/model-card/'
  },
  'nvidia/nemotron-3.5-super-vl-120b-a12b': {
    bestFor: 'Complex visual reasoning and long-context content planning',
    capabilities: ['Text generation', 'Analysis', 'Reasoning', 'Image understanding', 'Video understanding'],
    inputs: ['text', 'image', 'video'], outputs: ['text'], tasks: analysisTasks,
    source: 'https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b'
  },
  'openai/gpt-oss-120b': {
    bestFor: 'Detailed reasoning, research synthesis and clip scoring',
    capabilities: ['Text generation', 'Analysis', 'Reasoning'],
    inputs: ['text'], outputs: ['text'], tasks: analysisTasks,
    source: 'https://console.groq.com/docs/model/openai/gpt-oss-120b'
  },
  'openai/gpt-oss-20b': {
    bestFor: 'Lightweight reasoning and quick text-based scoring',
    capabilities: ['Text generation', 'Analysis', 'Reasoning'],
    inputs: ['text'], outputs: ['text'], tasks: ['ranking', 'highlight', ...quickTasks],
    source: 'https://console.groq.com/docs/model/openai/gpt-oss-20b'
  },
  'qwen/qwen3.8-27b': {
    bestFor: 'Multilingual reasoning, scriptwriting and image understanding',
    capabilities: ['Text generation', 'Analysis', 'Reasoning', 'Translation', 'Image understanding'],
    inputs: ['text', 'image'], outputs: ['text'], tasks: [...analysisTasks, ...writingTasks],
    source: 'https://console.groq.com/docs/model/qwen/qwen3.8-27b'
  },
  'agnes-3.0-flash': {
    bestFor: 'Multi-step analysis, script planning and storyboard development',
    capabilities: ['Text generation', 'Analysis', 'Planning', 'Image understanding', 'Video understanding'],
    inputs: ['text', 'image', 'video'], outputs: ['text'], tasks: [...analysisTasks, 'script'],
    source: 'https://www.agnes-ai.com/en/docs/agnes-30-flash'
  },
  'agnes-image-2.5-flash': {
    bestFor: 'Thumbnail artwork, B-roll stills and image editing',
    capabilities: ['Text to image', 'Image to image', 'Image editing'],
    inputs: ['text', 'image'], outputs: ['image'], tasks: ['image'],
    source: 'https://github.com/AgnesAI-Labs/skills/blob/main/agnes-ai-models/references/model_catalog.md'
  },
  'agnes-video-2.5-flash': {
    bestFor: 'Short 720p generated B-roll and image-to-video animation',
    capabilities: ['Text to video', 'Image to video', 'Keyframe animation'],
    inputs: ['text', 'image', 'audio'], outputs: ['video'], tasks: ['video'],
    source: 'https://github.com/AgnesAI-Labs/skills/blob/main/agnes-ai-models/references/model_catalog.md'
  },
  'google/gemma-4-31b-it': {
    bestFor: 'Instruction following, content drafting and image understanding',
    capabilities: ['Text generation', 'Analysis', 'Image understanding'],
    inputs: ['text', 'image'], outputs: ['text'], tasks: [...writingTasks, 'research'],
    source: 'https://huggingface.co/google/gemma-4-31B-it'
  },
  'nvidia/nemotron-3-ultra-550b-a55b': {
    bestFor: 'Complex reasoning and long-context research synthesis',
    capabilities: ['Text generation', 'Analysis', 'Reasoning', 'Planning'],
    inputs: ['text'], outputs: ['text'], tasks: analysisTasks,
    source: 'https://docs.api.nvidia.com/nim/reference/nvidia-nemotron-3-ultra-550b-a55b'
  },
  'nvidia/nemotron-3.5-lightning-30b-a3b': {
    bestFor: 'Efficient text reasoning and short content planning',
    capabilities: ['Text generation', 'Analysis', 'Reasoning', 'Planning'],
    inputs: ['text'], outputs: ['text'], tasks: ['ranking', 'highlight', 'storyboard', ...quickTasks],
    source: 'https://research.nvidia.com/labs/nemotron/Nemotron-3.5-Super-and-Lightning/'
  },
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning': {
    bestFor: 'Multimodal understanding and summarising supplied content',
    capabilities: ['Text generation', 'Analysis', 'Reasoning', 'Image understanding', 'Video understanding', 'Audio understanding', 'Transcription'],
    inputs: ['text', 'image', 'video', 'audio'], outputs: ['text'], tasks: ['highlight', 'research', 'quality'],
    source: 'https://build.nvidia.com/nvidia/nemotron-3-nano-omni-30b-a3b-reasoning/modelcard'
  },
  'deepseek-ai/deepseek-v4-flash': {
    bestFor: 'Long-context planning and structured text analysis',
    capabilities: ['Text generation', 'Analysis', 'Planning'],
    inputs: ['text'], outputs: ['text'], tasks: analysisTasks,
    source: 'https://build.nvidia.com/deepseek-ai/deepseek-v4-flash',
    note: 'The NVIDIA-hosted free endpoint is deprecated.'
  },
  'z-ai/glm4.7': {
    bestFor: 'GLM-4.7 family: multilingual reasoning and planning',
    capabilities: ['Text generation', 'Analysis', 'Reasoning', 'Translation'],
    inputs: ['text'], outputs: ['text'], tasks: [],
    source: 'https://build.nvidia.com/z-ai/glm-4.7',
    note: 'The documented endpoint uses a different model ID and is deprecated. Access for this configured ID is unverified.'
  },
  'minimaxai/minimax-m3': {
    bestFor: 'Long-content reasoning and visual understanding',
    capabilities: ['Text generation', 'Analysis', 'Reasoning', 'Image understanding', 'Video understanding'],
    inputs: ['text', 'image', 'video'], outputs: ['text'], tasks: [],
    source: 'https://build.nvidia.com/minimaxai/minimax-m3/build',
    note: 'NVIDIA marks this free endpoint deprecated. Do not rely on it for new assignments.'
  }
};

const knownModalities = ['text', 'image', 'video', 'audio', 'file', 'speech', 'transcription'];
function modalities(values) {
  return Array.isArray(values) ? [...new Set(values.filter(value => knownModalities.includes(value)))] : [];
}

function profileId(provider, id) {
  // A gateway handle may identify an exact known upstream model; retain the original ID for inference.
  if (provider === 'freellmapi') {
    const colon = id.indexOf(':');
    const upstream = id.slice(0, colon);
    const model = id.slice(colon + 1);
    if (colon > 0 && upstream !== 'ollama') return profileId(upstream, model);
  }
  if (provider === 'openrouter' && id.endsWith(':free')) return id.slice(0, -5);
  return id;
}

export function describeAIModel(provider, model, kind = 'text') {
  const knownId = profileId(provider.id, model.id);
  const profile = provider.id !== 'ollama' && Object.hasOwn(profiles, knownId) ? profiles[knownId] : null;
  // OpenRouter publishes exact I/O modalities; prefer those for this served variant.
  const advertisedInputs = modalities(model.architecture?.input_modalities);
  const advertisedOutputs = modalities(model.architecture?.output_modalities);
  const inputs = advertisedInputs.length ? advertisedInputs : profile?.inputs || [];
  const outputs = advertisedOutputs.length ? advertisedOutputs : profile?.outputs || [];
  const capabilities = [...(profile?.capabilities || [])];
  if (inputs.includes('text') && outputs.includes('text') && !capabilities.includes('Text generation')) capabilities.push('Text generation');
  if (outputs.includes('text')) {
    for (const media of ['image', 'video', 'audio']) {
      const label = media[0].toUpperCase() + media.slice(1) + ' understanding';
      if (inputs.includes(media) && !capabilities.includes(label)) capabilities.push(label);
    }
  }
  // Do not claim multimodal capabilities that a specific OpenRouter variant does not advertise.
  const filteredCapabilities = capabilities.filter(capability => {
    if (!advertisedInputs.length) return true;
    if (capability === 'Image understanding') return inputs.includes('image');
    if (capability === 'Video understanding') return inputs.includes('video');
    if (capability === 'Audio understanding' || capability === 'Transcription') return inputs.includes('audio');
    return true;
  });
  const catalogEvidence = advertisedInputs.length > 0 && advertisedOutputs.length > 0;
  const bestFor = profile?.bestFor || (catalogEvidence && outputs.includes('text')
    ? 'Text generation' + (inputs.includes('image') ? ' and image understanding' : '') + '; specific strengths unverified'
    : 'Specific model strengths unverified');
  const documented = !!profile && !(provider.id === 'nvidia' && knownId === 'z-ai/glm4.7');
  return {
    id: model.id,
    name: model.name,
    bestFor,
    capabilities: filteredCapabilities,
    inputs,
    outputs,
    recommendedTasks: documented ? profile.tasks : [],
    evidence: documented ? 'Documented model capabilities' : catalogEvidence ? 'Provider catalog metadata' : 'Unverified model capabilities',
    source: profile?.source || (catalogEvidence ? 'https://openrouter.ai/docs/guides/overview/models' : null),
    note: provider.id === 'nvidia' ? profile?.note || 'Documented candidate only; live free endpoint access is unverified.' : null,
    cost: provider.plan,
    quota: provider.id === 'ollama' ? 'No hosted API quota; limited by local resources.' : 'Account quota and rate limits unverified; check provider.',
    speed: 'Not benchmarked in MomentGrid',
    commercialUse: 'Unverified for this account and model; check provider terms before monetising.',
    hardware: provider.id === 'ollama' ? 'Local hardware requirements unverified for this installed variant.' : 'Hosted by provider or configured upstream.',
    integration: kind === 'text' ? 'Text-only diagnostic available; workflow execution not connected.' : 'Catalog selection only; generation not connected.'
  };
}
