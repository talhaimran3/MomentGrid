# Free-only AI models

Open MomentGrid → System → AI Models. The provider status reads configuration only. Load models explicitly, select a model, save a browser-local preference, or test a fixed synthetic prompt. The text adapter is available to future workflows; Studio, clip scoring and publishing do not call it yet.

## Configure privately

Copy the required settings from `backend/.env.example` into your private `backend/.env` (never overwrite existing values or commit the real file). Restart the backend. No new packages or paid services are needed.

- **OpenRouter:** create a key at https://openrouter.ai/keys without funding the account. Use `OPENROUTER_API_KEY`. Only catalog entries ending in `:free` with zero prices and text input/output are shown. Do not enable paid account plugins. The request sends no plugins/tools, no model fallback, and zero provider price ceilings.
- **Gemini:** https://aistudio.google.com/api-keys. Confirm the project is eligible for the Free tier, with billing disabled and no prepaid credits. Set `GEMINI_API_KEY` and `GEMINI_FREE_TIER_CONFIRMED=true` only if that is true. The catalog is restricted to Gemini 3.1 Flash-Lite, listed with free input and output as of 28 December 2026.
- **Groq:** https://console.groq.com/keys. Use a Free plan account without paid billing. Set `GROQ_API_KEY` and `GROQ_FREE_TIER_CONFIRMED=true` only after confirming. Text allowlist: GPT-OSS 120B, GPT-OSS 20B, Qwen 3.8 27B; only returned active catalog models appear.
- **Ollama:** install and run on the backend host, with `OLLAMA_NO_CLOUD=1`, and verify its log says cloud is disabled. Install a local text model manually. Set `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `OLLAMA_LOCAL_ONLY=true`. The app rejects remote URLs and cloud-tagged models and never pulls a model. A Codespace's localhost is not your PC. Local compute/electricity are not included in the API budget.
- **OpenAI direct:** intentionally disabled. Account-specific promotional credits are not guaranteed and ChatGPT billing is separate.

Free-plan confirmation is an operator assertion, not a billing API check. If the provider plan changes, disable the confirmation flag; never enable paid billing for these keys. Free limits, availability, and account eligibility can change. Provider catalogs are fetched again before inference to avoid stale models. No automatic paid retry or fallback. Cloud free-tier services may process or retain prompts under their terms; the diagnostic sends only "Reply with exactly one word: READY". Do not send private content to cloud models without reviewing their policies.

## Verification

`cd backend && npm test` covers blocked providers/models, catalog filtering, zero-price routing, sanitized errors and authentication/session-bound test protection. `cd frontend && npm run build` builds the UI. Tests do not use real provider keys. Run a manual test after configuring your free account to verify live inference in your environment.

Official references:
- https://ai.google.dev/gemini-api/docs/pricing
- https://ai.google.dev/gemini-api/docs/billing
- https://console.groq.com/docs/rate-limits
- https://openrouter.ai/docs/guides/routing/model-variants/free
- https://docs.ollama.com/faq
