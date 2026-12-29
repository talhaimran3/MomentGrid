# Free-only AI models

Open MomentGrid → System → AI Models. The searchable, offline directory shows providers, named models and tools, access type, best use, limits, source links and whether a model is planning-only. No key is required to browse. Choose a task, provider and model and save independent browser-local planning preferences. Explicitly load live models only for a configured adapter; only a permitted text model can run the fixed synthetic test. FreeLLMAPI is always listed but not required by other providers. Image/video/audio/processing options are planning-only; Studio, clip scoring and publishing do not call these preferences yet.

The directory is a dated snapshot, not a list of guaranteed free endpoints. See [AI provider audit](AI_PROVIDER_AUDIT.md). Catalog entries never authorize inference.

## Configure privately

Copy the required settings from `backend/.env.example` into your private `backend/.env` (never overwrite existing values or commit the real file). Restart the backend. No new packages or paid services are needed.

**Daily confirmation:** All hosted adapters and FreeLLMAPI require the corresponding `*_CONFIRMED=true` and `*_CONFIRMED_ON=YYYY-MM-DD` using today's **UTC** date. Verify that the account is unfunded/unbilled, the exact models are free, paid plugins/fallback/BYOK are disabled and quota remains available. The date expires at UTC midnight and is not renewed by the app. Existing installations must add the confirmation date before testing. Ollama's existing local-only confirmation has no date. Do not enable automatic top-ups or paid billing.

- **OpenRouter:** create a key at https://openrouter.ai/keys without funding the account. Use `OPENROUTER_API_KEY` and `OPENROUTER_FREE_TIER_CONFIRMED=true` with the daily date. An account check before inference must report `is_free_tier: true`. Only catalog entries ending in `:free` with zero prices and text input/output are shown. Disable all default paid account plugins and BYOK as they can override request settings. The `/key` check does not verify every account setting. The request sends no plugins/tools, no model fallback, and zero provider price ceilings.
- **Gemini:** https://aistudio.google.com/api-keys. Confirm the project is eligible for the Free tier, with billing disabled and no prepaid credits. Set `GEMINI_API_KEY` and `GEMINI_FREE_TIER_CONFIRMED=true` only if that is true. The text allowlist contains Gemini 3.1 Flash-Lite and Gemma 4 26B A4B / 31B, restricted to active models exposing generateContent. Gemma 4 is listed as free-only.
- **Groq:** https://console.groq.com/keys. Use a Free plan account without paid billing. Set `GROQ_API_KEY` and `GROQ_FREE_TIER_CONFIRMED=true` only after confirming. Text allowlist: GPT-OSS 120B, GPT-OSS 20B, Qwen 3.8 27B; only returned active catalog models appear.
- **FreeLLMAPI:** https://github.com/tashfeenahmed/freellmapi. Run the gateway on the backend host, using only free upstream credentials and disabling paid routing/fallback. Enable per-provider model listing and set `FREELLMAPI_BASE_URL` (loopback only), `FREELLMAPI_API_KEY`, `FREELLMAPI_FREE_ONLY_CONFIRMED=true`, and `FREELLMAPI_ALLOWED_MODELS` (comma-separated exact provider-qualified handles from the gateway). MomentGrid permits only exact qualified IDs from its existing Gemini, Groq, Agnes, Requesty and NVIDIA text allowlists. Auto/fusion, arbitrary upstream names, OpenRouter routes and gateway Ollama handles are blocked. Use direct OpenRouter or local Ollama adapters instead. The upstream project explicitly limits its intended use to personal experimentation, not production. Use the free self-hosted router, not the paid catalog subscription; verify its configuration and terms before use. No installation or upstream accounts are created automatically.
- **Agnes AI:** set `AGNES_API_KEY` and `AGNES_FREE_TIER_CONFIRMED=true` only after verifying eligibility and that the promotional model is still free without billing. The catalog separates text, image and video; Agnes Image 2.0/2.1/2.5 Flash and Video 2.5 Flash are listed as promotional planning options. No media assignment triggers generation.
- **Requesty:** https://docs.requesty.ai/. Set `REQUESTY_API_KEY` and `REQUESTY_FREE_TIER_CONFIRMED=true` only for an unfunded Free account. Only documented free model IDs with zero input/output prices are accepted. Disable paid routing/fallback in Requesty.
- **NVIDIA NIM:** https://build.nvidia.com/. Set `NVIDIA_API_KEY` and `NVIDIA_FREE_TIER_CONFIRMED=true` only for eligible no-cost developer prototype access. The adapter now lists the documented Nemotron 3.5 Super VL, 3.5 Lightning, 3 Ultra and 3 Nano Omni free prototype candidates; deprecated DeepSeek V4/V4.1 Flash, GLM and MiniMax endpoints are no longer permitted. These are not live entitlement checks.
- **Ollama:** install and run on the backend host, with `OLLAMA_NO_CLOUD=1`, and verify its log says cloud is disabled. Install a local text model manually. Set `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `OLLAMA_LOCAL_ONLY=true`. The app rejects remote URLs and cloud-tagged models and never pulls a model. A Codespace's localhost is not your PC. Local compute/electricity are not included in the API budget.
- **OpenAI direct:** intentionally disabled. Account-specific promotional credits are not guaranteed and ChatGPT billing is separate.

Daily free-plan confirmation is an operator assertion, not a billing API check (except the additional OpenRouter free-account check). If the provider plan changes, disable the confirmation flag; never enable paid billing for these keys. Free limits, availability, and account eligibility can change. Provider catalogs are fetched again before inference where supported. NVIDIA candidate availability is checked only by explicit inference tests. No automatic paid retry or fallback. Cloud free-tier services may process or retain prompts under their terms; the diagnostic sends only "Reply with exactly one word: READY". Do not send private content to cloud models without reviewing their policies.

## Verification

`cd backend && npm test` covers blocked providers/models, catalog filtering, zero-price routing, sanitized errors and authentication/session-bound test protection. `cd frontend && npm run build` builds the UI. Tests do not use real provider keys. Run a manual test after configuring your free account to verify live inference in your environment.

Official references:
- https://ai.google.dev/gemini-api/docs/pricing
- https://ai.google.dev/gemini-api/docs/billing
- https://console.groq.com/docs/rate-limits
- https://openrouter.ai/docs/guides/routing/model-variants/free
- https://docs.ollama.com/faq

## Task selection

Select a task, select any compatible provider, browse its static catalog, optionally load eligible live models, then save. Each task has its own choice. Existing general preference becomes the initial highlight preference. Choices are local to the browser, not shared across devices. Transcription, word-level timing, scene detection, cropping and FFmpeg rendering are dedicated processing tasks, not interchangeable LLM calls; they have separate planning selections. The saved choices are not yet wired into those pipelines.

## Model guidance

Browse the directory by provider, model name and access type. Filter models by capability and recommendation. Live lists refresh only when explicitly requested. Filter by documented capabilities or recommendations for the selected task; the filter changes visibility, not the saved assignment. Each model shows recommended strengths, native input/output types, cost policy, quota, speed, hardware and commercial-use status. Model descriptions link to official documentation when available. OpenRouter's published modalities are used for its returned variants, and FreeLLMAPI exact upstream IDs can reuse documented native model profiles. Unverified catalogue-only candidates are selectable for planning but have no execution permission. A live-eligible OpenRouter or local model may have unknown detailed strengths; the UI labels those limitations.

Recommendations are editorial suggestions based on model documentation, not measured benchmarks, live quota/price verification or a promise of commercial rights. The model selector continues to use the existing free-only eligibility checks. Text diagnostics are the only implemented inference action; media capabilities are planning information, and task assignments still do not trigger workflow execution. Deprecated NVIDIA endpoints and known non-chat OpenRouter aliases/tool-only routes are excluded from inference.
