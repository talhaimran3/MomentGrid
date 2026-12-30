export const setup = {
  gemini: { url: 'https://aistudio.google.com/api-keys', text: 'Create a key on an eligible Free project without billing. Set GEMINI_FREE_TIER_CONFIRMED=true only after checking.' },
  groq: { url: 'https://console.groq.com/keys', text: 'Create a key on the Free plan. Do not link paid billing. Set GROQ_FREE_TIER_CONFIRMED=true only after checking.' },
  openrouter: { url: 'https://openrouter.ai/keys', text: 'Create a key without purchasing credits. Disable paid default plugins, BYOK and auto-topups; do not fund the account. Only zero-priced :free text models are tested.' },
  freellmapi: { url: 'https://github.com/tashfeenahmed/freellmapi', text: 'Start the private gateway from the backend directory with npm run freellmapi:setup (once) and npm run freellmapi:start. For personal testing only: configure verified free upstream accounts, disable paid routing, enable List models per provider, and allowlist exact supported upstream text IDs. Arbitrary, OpenRouter, Ollama, auto and fusion handles are blocked.' },
  agnes: { url: 'https://agnes-ai.com/', text: 'Use an account eligible for the free promotion, without paid billing. Set AGNES_FREE_TIER_CONFIRMED=true only after checking current eligibility.' },
  requesty: { url: 'https://docs.requesty.ai/', text: 'Use an unfunded free account. Only documented free models with zero catalog prices are listed. Confirm the free plan without paid routing.' },
  nvidia: { url: 'https://build.nvidia.com/', text: 'Use eligible hosted developer prototype access only, with no paid billing. Listed models are documented candidates; test to verify access.' },
  ollama: { url: 'https://docs.ollama.com/', text: 'Install the Ollama runtime and explicitly pull a local model on the web-service host. Start MomentGrid with npm run start:ollama to let Node supervise the private, cloud-disabled daemon. Alternatively use an existing local daemon with OLLAMA_BASE_URL and OLLAMA_LOCAL_ONLY=true. Separate workers need their own runtime or a daemon on the same host.' }
};

