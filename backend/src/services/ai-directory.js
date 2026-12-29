import { describeAIModel } from './ai-model-catalog.js';

// A planning directory, NOT an inference allowlist. Never use these IDs to authorize a request.
export const checkedOn = '2026-12-29';
export const accessLabels = {
  free_api: 'Free API quota', trial: 'Limited / promotional API access', card_trial: 'Trial requires payment method',
  browser: 'Free browser / desktop tool', local: 'Local / self-hosted', unverified: 'Free access unverified'
};
const groups = {
  analytics: ['Analytics and reporting', 'text', 'Structured analysis, reports and content planning'],
  coding: ['Coding assistance', 'text', 'Code explanation, generation and debugging'],
  summarization: ['Summarization', 'text', 'Summarise transcripts and long-form content'],
  lightweight: ['Lightweight text processing', 'text', 'Short classification, metadata and simple text tasks'],
  text: ['Text generation', 'text', 'Draft scripts, captions and metadata'],
  coding: ['Coding / agent development', 'text', 'Software development, not a specialist clipping model'],
  reasoning: ['Analysis / reasoning', 'text', 'Analyse transcripts, rank clips and plan content'],
  vision: ['Image understanding', 'vision', 'Describe images, screenshots and visual details'],
  videoVision: ['Video understanding', 'vision', 'Review video scenes and visual context'],
  multimodal: ['Multimodal understanding', 'text vision', 'Reason about text and visual inputs'],
  image: ['Text to image', 'image', 'Create thumbnails, backgrounds and still B-roll'],
  imageEdit: ['Image editing / generation', 'image', 'Generate and refine source images'],
  video: ['Text / image to video', 'video', 'Generate short B-roll or animate images'],
  speech: ['Text to speech', 'speech', 'Generate narration and voiceovers'],
  transcription: ['Speech to text', 'transcription', 'Transcribe spoken content for captions'],
  embedding: ['Embeddings / retrieval', 'embedding', 'Compare semantic similarity and retrieve relevant passages'],
  decision: ['Classification / scoring', 'decision', 'Label content and score candidates'],
  audio: ['Audio processing', 'audio', 'Separate or enhance original audio'],
  music: ['Music generation', 'audio', 'Create original soundtrack ideas'],
  crop: ['Visual subject / crop analysis', 'crop', 'Locate foreground or subjects for framing'],
  render: ['Video processing', 'render', 'Transform, upscale or render approved clips'],
  scene: ['Scene detection', 'scene', 'Identify candidate scene boundaries'],
  duplicate: ['Similarity detection', 'duplicate', 'Detect visually similar frames or clips'],
  translate: ['Translation', 'text', 'Translate and adapt captions'],
  unknown: ['Capabilities unverified', 'text', 'Check current provider catalog before choosing a model']
};

const directory = [];
function add(id, name, access, source, quota, entries, options = {}) {
  const models = [];
  for (const [type, ids] of entries) {
    const [capability, kinds, bestFor] = groups[type];
    for (const modelId of ids.split('|')) {
      const profile = options.modelProfiles?.[modelId] || {};
      models.push({
        id: modelId,
        name: profile.name || modelId,
        bestFor: profile.bestFor || bestFor,
        capabilities: profile.capabilities || [capability],
        kinds: profile.kinds || kinds.split(' '),
        source: profile.source || source,
        accessStatus: profile.accessStatus || access,
        quota: profile.quota || quota,
        evidence: profile.evidence || (access === 'unverified'
          ? 'Candidate; free access and exact capability not confirmed'
          : 'Published documentation; account access not tested'),
        commercialUse: profile.commercialUse || options.commercialUse || 'Confirm model licence and provider terms before monetising.',
        recommendedTasks: profile.recommendedTasks || [],
        inputs: profile.inputs || [],
        outputs: profile.outputs || [],
        integration: profile.integration || 'Planning only; no inference from this catalog entry.',
        testable: false
      });
    }
  }
  directory.push({ id, name, accessStatus: access, plan: accessLabels[access], source, quota,
    detail: options.detail || 'Directory only. No API calls or account creation are implemented for this provider.',
    capabilities: [...new Set(models.flatMap(model => model.kinds))], models });
}

add('freellmapi', 'FreeLLMAPI', 'unverified', 'https://github.com/tashfeenahmed/freellmapi', 'AI Horde volunteer workers; queue times and model availability vary. Free access and commercial terms must be checked before use.', [
  ['reasoning', 'aihorde:Qwen/Qwen3.8-Flash-Next|aihorde:koboldcpp/Qwen/Qwen3.8-27B|aihorde:lmstudio/Qwen3.6-35B-A3B|aihorde:koboldcpp/Qwen3-14B'],
  ['coding', 'aihorde:koboldcpp/Qwen2.5-Coder-3B-Instruct'],
  ['summarization', 'aihorde:koboldcpp/Phi-3.5-mini-instruct'],
  ['lightweight', 'aihorde:koboldcpp/gemma-3-4b-it-Q4_K_M|aihorde:koboldcpp/Llama-3.2-3B-Instruct|aihorde:koboldcpp/Qwen3-1.7B']
], {
  detail: 'FreeLLMAPI gateway configured for an explicit AI Horde text-model allowlist only. OVH models, paid providers, automatic routing and media generation are not enabled.',
  commercialUse: 'Check the individual model licence and AI Horde terms before commercial use.',
  modelProfiles: {
    'aihorde:Qwen/Qwen3.8-Flash-Next': {
      name: 'Qwen3.8 Flash Next',
      bestFor: 'Analytics and content planning; benchmark quality and queue time first',
      capabilities: ['Text generation', 'Analysis', 'Planning'],
      recommendedTasks: ['analytics', 'research', 'hooks', 'script', 'storyboard']
    },
    'aihorde:koboldcpp/Qwen/Qwen3.8-27B': {
      name: 'Qwen3.8 27B',
      bestFor: 'Reasoning, transcript analysis and highlight selection',
      capabilities: ['Text generation', 'Analysis', 'Reasoning'],
      recommendedTasks: ['reasoning', 'highlight', 'ranking', 'research', 'quality']
    },
    'aihorde:lmstudio/Qwen3.6-35B-A3B': {
      name: 'Qwen3.6 35B A3B',
      bestFor: 'Analysis and coding experiments; benchmark before production',
      capabilities: ['Text generation', 'Analysis', 'Coding assistance'],
      recommendedTasks: ['analytics', 'reasoning', 'coding', 'research']
    },
    'aihorde:koboldcpp/Qwen3-14B': {
      name: 'Qwen3 14B',
      bestFor: 'General-purpose text analysis',
      capabilities: ['Text generation', 'Analysis'],
      recommendedTasks: ['analytics', 'research', 'summarization']
    },
    'aihorde:koboldcpp/Qwen2.5-Coder-3B-Instruct': {
      name: 'Qwen2.5 Coder 3B',
      bestFor: 'Basic coding, code explanations and small debugging tasks',
      capabilities: ['Text generation', 'Coding assistance'],
      recommendedTasks: ['coding']
    },
    'aihorde:koboldcpp/Phi-3.5-mini-instruct': {
      name: 'Phi 3.5 Mini',
      bestFor: 'Short summaries and lightweight text processing',
      capabilities: ['Text generation', 'Summarization'],
      recommendedTasks: ['summarization', 'caption-edit', 'titles']
    },
    'aihorde:koboldcpp/gemma-3-4b-it-Q4_K_M': {
      name: 'Gemma 3 4B',
      bestFor: 'Basic content processing and short summaries',
      capabilities: ['Text generation', 'Summarization'],
      recommendedTasks: ['summarization', 'caption-edit', 'titles', 'hashtags']
    },
    'aihorde:koboldcpp/Llama-3.2-3B-Instruct': {
      name: 'Llama 3.2 3B',
      bestFor: 'Simple text tasks and metadata drafting',
      capabilities: ['Text generation', 'Content processing'],
      recommendedTasks: ['hooks', 'caption-edit', 'titles', 'hashtags']
    },
    'aihorde:koboldcpp/Qwen3-1.7B': {
      name: 'Qwen3 1.7B',
      bestFor: 'Lightweight text processing and short classifications',
      capabilities: ['Text generation', 'Classification'],
      recommendedTasks: ['caption-edit', 'titles', 'hashtags']
    }
  }
});
add('gemini', 'Google Gemini', 'free_api', 'https://ai.google.dev/gemini-api/docs/pricing', 'Limited free project quota; billing must remain disabled.', [['multimodal', 'gemini-3.1-flash-lite|gemma-4-26b-a4b-it|gemma-4-31b-it']]);
add('groq', 'Groq', 'free_api', 'https://console.groq.com/docs/rate-limits', 'Free limits vary by model; chat candidates 10 RPM / 100 RPD.', [
  ['reasoning', 'openai/gpt-oss-120b|openai/gpt-oss-20b'], ['multimodal', 'qwen/qwen3.8-27b'],
  ['transcription', 'whisper-large-v3|whisper-large-v3-turbo'], ['speech', 'canopylabs/orpheus-arabic-saudi|canopylabs/orpheus-v1-english'],
  ['decision', 'meta-llama/llama-prompt-guard-2-22m|meta-llama/llama-prompt-guard-2-86m|openai/gpt-oss-safeguard-20b']
]);
add('openrouter', 'OpenRouter', 'free_api', 'https://openrouter.ai/models?variant=free', 'Unfunded accounts: 20 RPM / 50 requests per day; no paid plugins.', [
  ['multimodal', 'nvidia/nemotron-3.5-super-vl:free|particle-ai/particle-1:free|nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free|google/gemma-4-26b-a4b-it:free|google/gemma-4-31b-it:free'],
  ['reasoning', 'nvidia/nemotron-3-ultra-550b-a55b:free|nvidia/nemotron-3.5-lightning:free|z-ai/glm-5.3:free|prime-intellect/intellect-4:free|liquid/lfm-3-1.7b:free'], ['coding', 'recursive/flint-v1.1:free|~recursive/flint-latest:free|~z-ai/glm-latest:free'],
  ['decision', 'perplexity/pplx-decider-v1.3:free|perplexity/pplx-decider-flash-v1.3:free|langchain/raven-1:free|antdigital/lingdt-decision-fast-1.0:free|respan/span-01-lite:free|~perplexity/pplx-decider-flash-latest:free|~perplexity/pplx-decider-latest:free|scaledown/toolcall:free'],
  ['transcription', 'fish-audio/transcribe-2-pro:free'], ['speech', 'fish-audio/s3-pro:free|heygen/heygen-voice-1-turbo:free|fish-audio/s2.1-pro-free:free'], ['embedding', 'nvidia/nemotron-3.5-embed-8b:free']
]);
add('agnes', 'Agnes AI', 'trial', 'https://wiki.agnes-ai.com/en/docs/pricing', 'Default-user Angel trial promotional price $0; promotion may end. Not Agent/Token Plan.', [
  ['multimodal', 'agnes-3.0-flash'], ['imageEdit', 'agnes-image-2.0-flash|agnes-image-2.1-flash|agnes-image-2.5-flash'], ['video', 'agnes-video-2.5-flash']
], { commercialUse: 'Free access is intended for demos and personal exploration; production plan is paid.' });
add('requesty', 'Requesty', 'free_api', 'https://www.requesty.ai/free-models', '200 requests/day shared across four free models; no payment method required.', [
  ['multimodal', 'google/gemma-4-31b-it|nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'], ['reasoning', 'nvidia/nemotron-3-ultra-550b-a55b|nvidia/nemotron-3.5-lightning-30b-a3b']
]);
add('nvidia', 'NVIDIA NIM', 'trial', 'https://build.nvidia.com/explore/discover', 'Free development endpoints; entitlement and quota account-dependent.', [
  ['reasoning', 'nvidia/nemotron-3.5-lightning-30b-a3b|nvidia/nemotron-3-ultra-550b-a55b'], ['multimodal', 'nvidia/nemotron-3.5-super-vl-120b-a12b|nvidia/nemotron-3-nano-omni-30b-a3b-reasoning']
], { commercialUse: 'Development prototype access, not a production entitlement.' });
add('ollama', 'Ollama (local only)', 'local', 'https://ollama.com/search', 'No hosted API fees for installed local models; compute and electricity still required.', [
  ['multimodal', 'qwen4|qwen3.8|muse-glimmer-1.5|molmo3|molmoweb2|inkling-2-mini|mimo-v2.6'],
  ['reasoning', 'mistral-5-nano|mistral-5-flash|flint-1.1|nemotron-3.5-lightning'], ['decision', 'nemotron-3.5-decision']
]);
add('cloudflare-ai', 'Cloudflare Workers AI', 'free_api', 'https://developers.cloudflare.com/workers-ai/models/', '10,000 neurons/day on Workers Free; excludes models requiring paid billing.', [
  ['reasoning', '@cf/openai/gpt-oss-120b|@cf/openai/gpt-oss-20b|@cf/zai-org/glm-4.7-flash|@cf/ibm-granite/granite-4.0-h-micro|@cf/meta/llama-3.3-70b-instruct-fp8-fast|@cf/qwen/qwen2.5-coder-32b-instruct'],
  ['multimodal', '@cf/google/gemma-4-26b-a4b-it|@cf/qwen/qwen3.8-27b|@cf/meta/llama-3.2-11b-vision-instruct|@cf/meta/llama-4-scout-17b-16e-instruct|@cf/mistralai/mistral-small-3.1-24b-instruct'],
  ['text', '@cf/aisingapore/gemma-sea-lion-v4-27b-it|@cf/daily-co/phonellm-mini-alpha-2'],
  ['image', '@cf/black-forest-labs/flux-1-schnell|@cf/leonardo/lucid-origin|@cf/leonardo/phoenix-1.0'], ['imageEdit', '@cf/black-forest-labs/flux-2-dev|@cf/black-forest-labs/flux-2-klein-4b|@cf/black-forest-labs/flux-2-klein-9b'],
  ['speech', '@cf/deepgram/aura-1|@cf/deepgram/aura-2-en|@cf/deepgram/aura-2-es'], ['transcription', '@cf/openai/whisper|@cf/openai/whisper-large-v3-turbo|@cf/deepgram/nova-3|@cf/deepgram/flux'],
  ['embedding', '@cf/baai/bge-small-en-v1.5|@cf/baai/bge-base-en-v1.5|@cf/baai/bge-large-en-v1.5|@cf/baai/bge-m3|@cf/pfnet/plamo-embedding-1b|@cf/qwen/qwen3-embedding-0.6b|@cf/google/embeddinggemma-2|@cf/baai/bge-reranker-base'],
  ['decision', '@cf/cloudflare/clef|@cf/cloudflare/clef-2|@cf/cloudflare/clef-flash|@cf/cloudflare/clef-omni|@cf/cloudflare/clairic|@cf/cloudflare/clairic-flash|@cf/huggingface/distilbert-sst-2-int8|@cf/microsoft/resnet-50|@cf/meta/llama-guard-3-8b'],
  ['translate', '@cf/meta/m2m100-1.2b|@cf/ai4bharat/indictrans2-en-indic-1B'], ['vision', '@cf/moondream/moondream3.1-9B-A2B']
]);
add('cerebras', 'Cerebras', 'card_trial', 'https://inference-docs.cerebras.ai/models/overview', '$5 trial credit, expires after 30 days; verified payment method required. Not enabled.', [
  ['reasoning', 'gpt-oss-120b'], ['multimodal', 'inkling-2-small|qwen-3.8-27b']
]);
add('cohere', 'Cohere', 'trial', 'https://docs.cohere.com/docs/rate-limits', 'Rate-limited trial key for prototyping; production key is paid.', [
  ['text', 'Command model family'], ['embedding', 'Embed model family|Rerank model family']
]);
add('deepgram', 'Deepgram', 'trial', 'https://deepgram.com/pricing', '$200 starter credit, no card required; finite credit.', [
  ['transcription', 'Nova-3|Flux'], ['speech', 'Aura-2|Aura-1']
]);
add('assemblyai', 'AssemblyAI', 'trial', 'https://support.assemblyai.com/articles/5370767329-can-i-sign-up-for-free', '$50 starter credits for prerecorded audio; upgrade required after depletion.', [['transcription', 'Async transcription|Speech Understanding']]);
add('elevenlabs', 'ElevenLabs', 'free_api', 'https://elevenlabs.io/pricing', '10,000 monthly credits; most endpoints supported on free plan.', [
  ['speech', 'Eleven v4|Eleven v4 Turbo|Eleven Flash v2.5'], ['transcription', 'Speech to Text'], ['audio', 'Sound Effects'], ['music', 'Eleven Music']
], { commercialUse: 'Free plan is non-commercial; attribution obligations apply.' });
add('pollinations', 'Pollinations.ai', 'trial', 'https://enter.pollinations.ai/help', '$0.25 initial Quest credit; free-badge models still need eligible positive balance.', [
  ['text', 'Text catalog (verify free badge)'], ['image', 'Image catalog (verify free badge)'], ['video', 'Video catalog (verify free badge)'], ['speech', 'Audio catalog (verify free badge)']
]);
add('puter', 'Puter.js', 'unverified', 'https://developer.puter.com/tutorials/free-unlimited-nvidia-nemotron-api/', 'User-pays model; account quota and commercial eligibility not verified.', [
  ['reasoning', 'Nemotron 3 Super|Nemotron 3.5 Lightning|Nemotron 3 Ultra'], ['multimodal', 'Nemotron 3.5 Super VL'], ['decision', 'Nemotron 3.5 Content Safety']
]);
add('ai-horde', 'AI Horde', 'unverified', 'https://www.aihorde.net/', 'Volunteer queue; model access, safety and account terms not verified.', [['image', 'Community image models'], ['text', 'Community text models']]);
add('modelscope', 'ModelScope', 'unverified', 'https://www.modelscope.ai/posts/434366', 'Free resources advertised; account/region/API quota must be confirmed.', [['text', 'Inference catalog'], ['image', 'Image model catalog'], ['video', 'Video model catalog']]);
add('siliconflow', 'SiliconFlow', 'unverified', 'https://docs.siliconflow.com/en/userguide/introduction', 'Pay-as-you-go platform; individual free model status needs confirmation.', [['text', 'Text catalog'], ['image', 'Image catalog'], ['speech', 'Voice catalog'], ['embedding', 'Embedding catalog']]);
add('kilo', 'Kilo Gateway', 'unverified', 'https://kilo.ai/docs/gateway/authentication', 'Free routes reported; query current catalog and account policy before use.', [['text', 'Free-route catalog']]);
add('ovh', 'OVHcloud AI Endpoints', 'unverified', 'https://docs.ovhcloud.com/en/guides/public-cloud/ai-machine-learning/ai-endpoints-capabilities', 'Not enabled in free-only mode. Pricing, account eligibility and current quota must be verified before use.', [
  ['reasoning', 'ovh:DeepSeek-V4.1-Flash-1017|ovh:gemma-4-26b-a4b|ovh:qwen3.6-35b-a3b|ovh:nemotron3-nano-30b'],
  ['multimodal', 'ovh:nemotron3-omni-30b|ovh:qwen3-vl-30b-a3b'],
  ['coding', 'ovh:laguna-xs-2.1'],
  ['decision', 'ovh:Qwen3Guard-Gen-0.6B']
]);
add('longcat', 'LongCat', 'unverified', 'https://longcat.chat/platform/docs/APIDocs.html', 'API documented; recurring free quota not independently confirmed.', [['reasoning', 'LongCat model family']]);

// Community-directory candidates: explicitly unverified, not executable and not claims of free access.
const gatewaySource = 'https://github.com/tashfeenahmed/freellmapi/blob/main/docs/en/providers/01-supported-platforms.md';
for (const [id, name, models] of [
  ['zro', 'Zro (MoonMath.ai)', 'Provider catalog'], ['electronhub', 'ElectronHub', 'Provider catalog'],
  ['experiential', 'Experiential Labs', 'Provider catalog'], ['anyapi', 'AnyAPI', 'Free/basic catalog'],
  ['powertokens', 'PowerTokens', 'glm-4.7-flash'], ['cheapllm', 'cheapllm.shop', 'Free model catalog'],
  ['llmkiwi', 'LLM.kiwi', 'hrllm'], ['tokenreply', 'TokenReply', 'Free model catalog'],
  ['routeway', 'Routeway', 'Free model catalog'], ['aion', 'Aion Labs', 'Free model catalog'],
  ['sealion', 'SEA-LION (AI Singapore)', 'SEA-LION models'], ['orcarouter', 'OrcaRouter', 'Free aliases'],
  ['unorouter', 'UnoRouter', 'Free model variants'], ['xkiro', 'xKiro', 'Free model catalog'],
  ['xfyun', 'iFlytek Spark', 'Spark Lite'], ['radeon', 'AMD Radeon Cloud TokenFactory', 'Public model catalog']
]) add(id, name, 'unverified', gatewaySource, 'Community listing checked; first-party price, region, and quotas not confirmed.', [['unknown', models]]);

// Browser or desktop tools: never assume their user-facing allowance is an API allowance.
add('runway', 'Runway', 'browser', 'https://help.runwayml.com/hc/en-us/articles/50404627334547-Free-plan-details', '125 one-time credits; watermark; only selected models (sign in to check).', [['video', 'Free-plan video tools'], ['image', 'Free-plan image tools']]);
add('luma', 'Luma Dream Machine', 'browser', 'https://lumalabs.ai/learning-hub/licensing', 'Limited free generation; watermark, personal use only.', [['image', 'Dream Machine image tools'], ['video', 'Dream Machine video tools']], { commercialUse: 'Free / Lite output is personal-use only.' });
add('kling', 'Kling AI', 'unverified', 'https://lab.klingai.com/global/home?projectType=personal', 'Free credits and accessible models could not be verified.', [['video', 'Kling Canvas video tools'], ['image', 'Kling Canvas visual tools']]);
add('hailuo', 'Hailuo AI', 'unverified', 'https://hailuoai.video/pages/blog/introducing-hailuo-2-3-ai-video-generator', 'Promotional trials documented; ongoing free access unconfirmed.', [['video', 'Hailuo 2.3|Hailuo 2.3-Fast']]);
add('pixverse', 'PixVerse', 'browser', 'https://pixverse.ai/en', 'Initial and daily login credits advertised; exact eligible models vary.', [['video', 'PixVerse video generation']]);
add('vidu', 'Vidu', 'browser', 'https://www.vidu.com/pricing', 'Free account and login bonus credits; check restrictions and model eligibility.', [['video', 'Text-to-video|Image-to-video|Reference-to-video']]);
add('leonardo', 'Leonardo.Ai', 'browser', 'https://leonardo.ai/pricing', '150 daily fast tokens; free model access Auto only.', [['image', 'Auto image generation']]);
add('recraft', 'Recraft', 'browser', 'https://www.recraft.ai/pricing', 'Limited free personal-use features; separate API pricing.', [['imageEdit', 'Recraft V4.1|Vector generation']], { commercialUse: 'Free plan personal use only.' });
add('firefly', 'Adobe Firefly', 'browser', 'https://helpx.adobe.com/creative-cloud/apps/generative-ai/generative-credits-faq.html', 'Daily limited free generation across selected models.', [['imageEdit', 'Firefly image generation|Generative Fill']]);
add('canva', 'Canva', 'browser', 'https://www.canva.com/en_in/help/upgrade-to-canva-pro-or-business/', 'Canva Free allowance varies and resets monthly.', [['text', 'Magic Write'], ['image', 'Magic Media'], ['video', 'Magic Video']]);
add('bing-image', 'Bing Image Creator', 'browser', 'https://explore.microsoft.com/en-us/bing/features/bing-image-creator/', 'Free browser tool with account limits.', [['imageEdit', 'Bing Image Creator']]);
add('google-labs', 'Google Labs FX', 'browser', 'https://labs.google/fx/faq', 'Daily limits and regional access vary; exact model access unverified.', [['image', 'ImageFX|Whisk'], ['video', 'Flow']]);
add('fish-audio', 'Fish Audio', 'browser', 'https://fish.audio/app/billing/', 'Free creator tier, 500 characters per generation; API priced separately.', [['speech', 'Voice generation']]);
add('heygen', 'HeyGen', 'browser', 'https://www.heygen.com/tool/ai-video-generator', '3 browser videos/month, up to 1 minute, 720p with watermark; API uses separate paid credits.', [['video', 'Avatar video'], ['speech', 'Voice tools']]);
add('descript', 'Descript', 'browser', 'https://www.descript.com/transcription', 'Limited free editing and transcription; AI tools may be trial-limited.', [['transcription', 'AI transcription'], ['speech', 'AI Speech trial'], ['render', 'Text-based editing']]);
add('capcut', 'CapCut', 'browser', 'https://www.capcut.com/tools/desktop-ai-power', 'Free editor trial; exact AI feature allowance may vary.', [['transcription', 'Auto Captions'], ['crop', 'Auto Reframe'], ['video', 'Script to Video'], ['text', 'AI Writer']]);
add('clipchamp', 'Microsoft Clipchamp', 'browser', 'https://clipchamp.com/en/features/ai-voice-over-generator/', 'Free text-to-speech for editor users.', [['speech', 'AI voiceover']]);
add('synthesia', 'Synthesia', 'browser', 'https://www.synthesia.io/features/ai-video-generator', 'Free browser video creation allowance; check exports/rights.', [['video', 'Syren AI video agent']]);
add('suno', 'Suno', 'browser', 'https://help.suno.com/en/articles/9601601', 'Daily free credits; non-commercial only.', [['music', 'Original song generation']], { commercialUse: 'Free output cannot be monetised.' });
add('udio', 'Udio', 'browser', 'https://help.udio.com/en/articles/10739134-credits-and-credit-limits', 'Limited daily/monthly creation; check export and licensing restrictions.', [['music', 'Original music generation']]);
add('arena', 'Arena', 'browser', 'https://arena.ai/text/direct', 'Free browser testing; model choices and limits vary.', [['text', 'Text arena'], ['image', 'Image arena'], ['video', 'Video arena']]);
add('chatgpt-web', 'ChatGPT (web)', 'browser', 'https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq', 'Free browser chat and limited tools; no API allowance.', [['text', 'Free chat'], ['vision', 'Image input'], ['image', 'Image generation']]);
add('claude-web', 'Claude (web)', 'browser', 'https://www.anthropic.com/claude/sonnet', 'Browser chat access; current free limits may vary; API is separate.', [['reasoning', 'Claude web chat']]);
add('perplexity-web', 'Perplexity (web)', 'browser', 'https://www.perplexity.ai/help-center/en/articles/11187416-which-perplexity-subscription-plan-is-right-for-you', 'Free Standard search account; API plans separate.', [['reasoning', 'Research search']]);
add('deepseek-web', 'DeepSeek (web)', 'browser', 'https://api-docs.deepseek.com/news/news250115/', 'Free chat/app; direct priced API is separate.', [['reasoning', 'DeepSeek chat']]);
add('mistral-web', 'Mistral Vibe (web)', 'browser', 'https://mistral.ai/products/vibe/', 'Free user allowance; hosted API requires paid usage.', [['text', 'Vibe for work|Vibe for code']]);

// Local tools are optional, not a dependency on Talha's PC or new cloud resources.
add('faster-whisper', 'Faster-Whisper', 'local', 'https://github.com/SYSTRAN/faster-whisper', 'Local CPU/GPU; manual model download. Existing worker diagnostic uses this engine.', [
  ['transcription', 'tiny|tiny.en|base|base.en|small|small.en|medium|medium.en|large-v1|large-v2|large-v3|turbo|distil-large-v3']
]);
add('whisperx', 'WhisperX', 'local', 'https://github.com/m-bain/whisperX', 'Local compute; alignment model needed for word timing.', [['transcription', 'WhisperX word alignment']]);
add('vosk', 'Vosk', 'local', 'https://alphacephei.com/vosk/models', 'Local speech models; check model-specific licence.', [['transcription', 'vosk-model-small-en-us-0.15|vosk-model-en-us-0.22|vosk-model-en-us-0.22-lgraph']]);
add('kokoro', 'Kokoro', 'local', 'https://huggingface.co/hexgrad/Kokoro-82M', 'Local inference, Apache-2.0 model card.', [['speech', 'Kokoro-82M']]);
add('piper', 'Piper TTS', 'local', 'https://github.com/OHF-voice/piper1-gpl/blob/main/docs/VOICES.md', 'Local ONNX speech; per-voice licence must be checked.', [['speech', 'en_US-lessac-medium']]);
add('wan-video', 'Wan video (local)', 'local', 'https://github.com/Wan-Video/Wan2.2', 'Local GPU and model storage; check compute/weight licence.', [['video', 'Wan2.2-T2V-A14B|Wan2.2-I2V-A14B|Wan2.2-TI2V-5B']]);
add('ltx-video', 'LTX Video (local)', 'local', 'https://github.com/Lightricks/ltx-video', 'Local GPU, model downloads and licence restrictions.', [['video', 'LTX-Video v0.9.x|LTX-2|LTX-2.5']]);
add('hunyuan-video', 'HunyuanVideo (local)', 'local', 'https://github.com/Tencent-Hunyuan/HunyuanVideo', 'Local GPU, model licences and regional conditions apply.', [['video', 'HunyuanVideo|HunyuanVideo-I2V|HunyuanVideo-Avatar']]);
add('diffusers', 'Diffusers (local)', 'local', 'https://huggingface.co/docs/diffusers/api/pipelines/overview', 'Local inference; exact checkpoint and licence must be selected independently.', [['image', 'StableDiffusionPipeline|StableDiffusionXLPipeline|FluxPipeline'], ['imageEdit', 'StableDiffusionImg2ImgPipeline|StableDiffusionInpaintPipeline']]);
add('rembg', 'rembg', 'local', 'https://github.com/danielgatis/rembg', 'Local ONNX model files; compute costs and individual licences apply.', [['crop', 'u2net|u2netp|u2net_human_seg|u2net_cloth_seg|isnet-general-use|isnet-anime|birefnet-general|birefnet-portrait']]);
add('sam2', 'Segment Anything 2', 'local', 'https://github.com/facebookresearch/sam2', 'Local model checkpoints and compute.', [['crop', 'SAM 2.1 Hiera Tiny|SAM 2.1 Hiera Small|SAM 2.1 Hiera Base Plus|SAM 2.1 Hiera Large']]);
add('real-esrgan', 'Real-ESRGAN', 'local', 'https://github.com/xinntao/Real-ESRGAN/blob/master/docs/model_zoo.md', 'Local GPU/CPU upscaling.', [['render', 'RealESRGAN_x2plus|RealESRGAN_x4plus|RealESRGAN_x4plus_anime_6B|realesr-general-x4v3|realesr-animevideov3']]);
add('rife', 'RIFE', 'local', 'https://github.com/hzwer/ECCV2022-RIFE', 'Local GPU frame interpolation.', [['render', 'RIFE']]);
add('demucs', 'Demucs', 'local', 'https://github.com/facebookresearch/demucs', 'Local audio separation; project archived.', [['audio', 'htdemucs|htdemucs_ft|htdemucs_6s|mdx|mdx_extra|mdx_q|mdx_extra_q']]);
add('scene-detect', 'PySceneDetect', 'local', 'https://www.scenedetect.com/cli/', 'Local scene detection. Existing worker diagnostic uses this library.', [['scene', 'detect-adaptive|detect-content|detect-threshold|detect-hist|detect-hash']]);
add('opencv', 'OpenCV', 'local', 'https://docs.opencv.org/4.5.5/d4/d93/group__img__hash.html', 'Local similarity / video processing.', [['duplicate', 'PHash|AverageHash|BlockMeanHash|ColorMomentHash|MarrHildrethHash|RadialVarianceHash']]);
add('ffmpeg', 'FFmpeg', 'local', 'https://ffmpeg.org/ffmpeg-filters.html', 'Local rendering; existing worker has FFmpeg diagnostics.', [['render', 'scale|subtitles|overlay|concat'], ['crop', 'crop|cropdetect']]);
add('paddleocr', 'PaddleOCR', 'local', 'https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/pipeline_usage/OCR.en.md', 'Local OCR models; compute required.', [['vision', 'PP-OCRv3|PP-OCRv4|PP-OCRv5|PP-OCRv6']]);

// Return fresh objects. Configured adapters and static listings remain intentionally separate.
export function getAIProviderDirectory(configuredProviders = []) {
  return directory.map(provider => {
    const adapter = configuredProviders.find(item => item.id === provider.id);
    const models = provider.models.map(model => {
      const profile = describeAIModel(provider, model, model.kinds[0]);
      if (profile.evidence !== 'Documented model capabilities') return { ...model };
      return { ...profile, ...model, bestFor: profile.bestFor, capabilities: profile.capabilities,
        inputs: profile.inputs, outputs: profile.outputs, recommendedTasks: profile.recommendedTasks,
        source: profile.source || model.source };
    });
    return { ...provider, ...adapter, plan: accessLabels[provider.accessStatus], source: provider.source,
      quota: provider.quota, checkedOn, capabilities: [...new Set([...provider.capabilities, ...(adapter?.capabilities || [])])],
      models, ready: adapter?.ready === true, settings: adapter?.settings || [],
      liveCapabilities: adapter?.capabilities || [], hasAdapter: !!adapter };
  });
}
