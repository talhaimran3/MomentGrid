# AI provider directory audit — 29 December 2026

## Scope

The directory is a source-linked, point-in-time planning resource, not a promise of free API availability, an exhaustive index of all AI products, or live account verification. It counts provider/tool collections and named model IDs, model families, feature/tool names, and unverified catalog placeholders, not unique foundation models. Each entry has an access status, best-use description, source and quota/rights caveat. No new provider credentials or paid services were created. No real inference requests were sent during this audit.

### Access categories

- Free API quota: documented API allowance. Only the existing explicitly supported adapters have a text test path.
- Limited / promotional API: finite or expiring credits, prototypes or testing only; not a recurring production allowance.
- Card-required trial: a payment method is required for nominally free starter credits. Never executed by MomentGrid.
- Browser / desktop: manual tools or web quotas are not API entitlements.
- Local / self-hosted: optional compute, downloads and model licences; no new dependence on a personal GPU.
- Unverified: source identifies a provider or candidate, but current individual free access, exact IDs, quotas, region or commercial rights are unconfirmed. Never executable via the directory.

## Key official findings

| Provider | Current access rule | Action |
| --- | --- | --- |
| [OpenRouter](https://openrouter.ai/collections/free-models/) | 20 RPM, 50 free requests/day on unfunded account; paid add-ons and fallback can charge | Exact :free text catalog only, zero prices, no fallback, unfunded account check, daily confirmation. |
| [Gemini](https://ai.google.dev/gemini-api/docs/pricing) | Restricted free project models; paid billing separately enabled | Gemini 3.1 Flash-Lite + Gemma 4 26B A4B / 31B, active generateContent only. |
| [Groq](https://console.groq.com/docs/rate-limits) | Free rate limits per model; chat, ASR, TTS and guard models have separate endpoints | Three chat candidates only; ASR/TTS/guard catalog planning only. |
| [Requesty](https://www.requesty.ai/free-models) | Four named free models, 200 requests/day, no card | Existing zero-price text allowlist and daily confirmation. |
| [Agnes](https://wiki.agnes-ai.com/en/docs/pricing) | Default-user trial price zero on specified Flash models; production plans and non-Flash models are billed | Text Flash test only after confirmation; three image Flash models and Video 2.5 Flash planning only. |
| [NVIDIA](https://build.nvidia.com/explore/discover) | Free developer prototype endpoints, not a production entitlement | Replace deprecated candidates; no live entitlement claim. |
| [FreeLLMAPI](https://github.com/tashfeenahmed/freellmapi) | Free self-hosted gateway snapshot; personal experimentation only; routing depends on upstream setup | Keep listed first, restrict exact qualified supported model IDs; no arbitrary, OpenRouter, Ollama, auto/fusion handles. |
| [Cloudflare](https://developers.cloudflare.com/workers-ai/platform/pricing/) | Workers Free 10,000 neurons/day; certain frontier models require paid plan | Directory only; paid-required models excluded. |
| [Cerebras](https://inference-docs.cerebras.ai/console/account-billing) | $5 trial after verified payment method; expires in 30 days | Card-required trial only, unavailable for execution. |
| [Cohere](https://docs.cohere.com/docs/rate-limits) | Trial key for limited prototyping | Directory only. |
| [Deepgram](https://deepgram.com/pricing), [AssemblyAI](https://support.assemblyai.com/articles/5370767329-can-i-sign-up-for-free) | Starter credit, no card to start | Directory only, no automatic paid usage. |
| [ElevenLabs](https://elevenlabs.io/pricing) | Free credits, noncommercial output | Directory only, not suitable for monetised free-plan output. |
| [Pollinations](https://enter.pollinations.ai/help) | Free-badge routes still require eligible positive balance; starter credit | Limited trial, not always-free API. |

### Excluded from the free directory

- [SambaNova](https://docs.sambanova.ai/docs/en/models/rate-limits): linked payment method and purchased credits are required.
- [Together](https://docs.together.ai/docs/administration/billing): first credit purchase required before inference.
- [Hugging Face hosted Inference Providers](https://huggingface.co/docs/inference-providers/main/pricing): no included monthly credit for free users. Local open-weight model downloads are separate.
- [Pika](https://pika.art/pricing?tool=pika): free account has zero monthly credits, requires credit packs.
- [Ideogram](https://docs.ideogram.ai/quick-start-guide): new standard accounts receive zero free credits and must purchase credits or subscribe.
- Direct OpenAI and other APIs that require a paid plan/credits from the start are excluded. Free browser tools are separate when documented. [Mistral API](https://docs.mistral.ai/admin/billing-usage) requires pay-as-you-go on Free mode; browser Vibe remains a separate option.

## Inference safety

The server's execution adapter registry is independent from the static catalog. New catalog entries, card-required trials, unverified candidates and browser tools never grant permission to call providers. Auth/session-bound CSRF and explicit fixed-prompt tests remain. Live models are rechecked before every inference where an authenticated/public catalog is supported; NVIDIA uses exact documented prototype candidates. Cloud/gateway confirmations expire daily UTC. An OpenRouter account must additionally report free-tier status. Requests use bounded tokens and no application retry or paid fallback; HTTP 402/429 stop the request. The gateway verifies exact upstream ID allowlists, not arbitrary configured names. Local Ollama remains loopback-only, rejecting cloud tags.

A guarantee against all possible external charges is not technically possible when a provider or administrator changes account settings, prices, billing or upstream routing. The operator must use unfunded free accounts, disable paid default plugins/BYOK and fallback/top-ups, and check eligibility before confirmation. A provider's settings can change between checks; the app does not independently audit every billing configuration. Static directory status is not a live balance check. Test providers are not used automatically by workflows.

## Verification commands

```sh
cd backend && npm test
cd ../frontend && npm run build
```

Tests use synthetic credentials and mocked API responses only. The independent Redis/queue/media integrations may need their own local prerequisites. Manual provider testing is optional and must use confirmed free accounts.
