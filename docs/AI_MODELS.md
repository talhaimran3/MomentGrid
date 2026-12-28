# Free-only AI models

Open MomentGrid → System → AI Models. The provider status reads configuration only. Load models explicitly, select a model, save independent browser-local provider/model assignments per AI task, or test a fixed synthetic prompt. FreeLLMAPI is always listed, but not required by other providers. Image/video options are catalog-only; no media generation is implemented here. The text adapter is available to future workflows; Studio, clip scoring and publishing do not call it yet.

## Configure privately

Copy the required settings from `backend/.env.example` into your private `backend/.env` (never overwrite existing values or commit the real file). Restart the backend. No new packages or paid services are needed.

- **OpenRouter:** create a key at https://openrouter.ai/keys without funding the account. Use `OPENROUTER_API_KEY`. Only catalog entries ending in `:free` with zero prices and text input/output are shown. Do not enable paid account plugins. The request sends no plugins/tools, no model fallback, and zero provider price ceilings.
- **Gemini:** https://aistudio.google.com/api-keys. Confirm the project is eligible for the Free tier, with billing disabled and no prepaid credits. Set `GEMINI_API_KEY` and `GEMINI_FREE_TIER_CONFIRMED=true` only if that is true. The catalog is restricted to Gemini 3.1 Flash-Lite, listed with free input and output as of 28 December 2026.
- **Groq:** https://console.groq.com/keys. Use a Free plan account without paid billing. Set `GROQ_API_KEY` and `GROQ_FREE_TIER_CONFIRMED=true` only after confirming. Text allowlist: GPT-OSS 120B, GPT-OSS 20B, Qwen 3.8 27B; only returned active catalog models appear.
- **FreeLLMAPI:** https://github.com/tashfeenahmed/freellmapi. Run the gateway on the backend host, using only free upstream credentials and disabling paid routing/fallback. Enable per-provider model listing and set `FREELLMAPI_BASE_URL` (loopback only), `FREELLMAPI_API_KEY`, `FREELLMAPI_FREE_ONLY_CONFIRMED=true`, and `FREELLMAPI_ALLOWED_MODELS` (comma-separated exact provider-qualified handles from the gateway). Automatic/fusion routing is not permitted by MomentGrid. The upstream project explicitly limits its intended use to personal experimentation, not production. Use the free self-hosted router, not the paid catalog subscription; verify its configuration and terms before use. No installation or upstream accounts are created automatically.
- **Agnes AI:** set `AGNES_API_KEY` and `AGNES_FREE_TIER_CONFIRMED=true` only after verifying eligibility and that the promotional model is still free without billing. The catalog separates text, image and video; image/video assignments do not trigger generation.
- **Requesty:** https://docs.requesty.ai/. Set `REQUESTY_API_KEY` and `REQUESTY_FREE_TIER_CONFIRMED=true` only for an unfunded Free account. Only documented free model IDs with zero input/output prices are accepted. Disable paid routing/fallback in Requesty.
- **NVIDIA NIM:** https://build.nvidia.com/. Set `NVIDIA_API_KEY` and `NVIDIA_FREE_TIER_CONFIRMED=true` only for eligible no-cost developer prototype access. The catalog shows documented candidates, not a live entitlement check.
- **Ollama:** install and run on the backend host, with `OLLAMA_NO_CLOUD=1`, and verify its log says cloud is disabled. Install a local text model manually. Set `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `OLLAMA_LOCAL_ONLY=true`. The app rejects remote URLs and cloud-tagged models and never pulls a model. A Codespace's localhost is not your PC. Local compute/electricity are not included in the API budget.
- **OpenAI direct:** intentionally disabled. Account-specific promotional credits are not guaranteed and ChatGPT billing is separate.

Free-plan confirmation is an operator assertion, not a billing API check. If the provider plan changes, disable the confirmation flag; never enable paid billing for these keys. Free limits, availability, and account eligibility can change. Provider catalogs are fetched again before inference where supported. NVIDIA candidate availability is checked only by explicit inference tests. No automatic paid retry or fallback. Cloud free-tier services may process or retain prompts under their terms; the diagnostic sends only "Reply with exactly one word: READY". Do not send private content to cloud models without reviewing their policies.

## Verification

`cd backend && npm test` covers blocked providers/models, catalog filtering, zero-price routing, sanitized errors and authentication/session-bound test protection. `cd frontend && npm run build` builds the UI. Tests do not use real provider keys. Run a manual test after configuring your free account to verify live inference in your environment.

Official references:
- https://ai.google.dev/gemini-api/docs/pricing
- https://ai.google.dev/gemini-api/docs/billing
- https://console.groq.com/docs/rate-limits
- https://openrouter.ai/docs/guides/routing/model-variants/free
- https://docs.ollama.com/faq

## Task selection

Select a task, select any compatible provider, explicitly load models, then save. Each task has its own choice. Existing general preference becomes the initial highlight preference. Choices are local to the browser, not shared across devices. Transcription, word-level timing, scene detection, cropping and FFmpeg rendering are dedicated processing tasks, not interchangeable LLM calls. The saved choices are not yet wired into those pipelines.

## Model guidance

After loading a provider's free catalog, search by name, ID, recommended use case or capability. Filter by documented capabilities or recommendations for the selected task; the filter changes visibility, not the saved assignment. Each model shows recommended strengths, native input/output types, cost policy, quota, speed, hardware and commercial-use status. Model descriptions link to official documentation when available. OpenRouter's published modalities are used for its returned variants, and FreeLLMAPI exact upstream IDs can reuse documented native model profiles. Unknown models remain selectable under the existing eligibility checks, with their unverified fields clearly labelled.

Recommendations are editorial suggestions based on model documentation, not measured benchmarks, live quota/price verification or a promise of commercial rights. The model selector continues to use the existing free-only eligibility checks. Text diagnostics are the only implemented inference action; media capabilities are planning information, and task assignments still do not trigger workflow execution. Deprecated NVIDIA candidates have warnings; the existing allowlist is unchanged.
