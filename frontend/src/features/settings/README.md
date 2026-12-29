# Settings

The Connections page at /connections displays current development infrastructure diagnostics and provider configuration. It does not reveal credential values or verify an AI/provider account. The screen is responsive and supports refresh and filtering. Production diagnostics are blocked until authentication is implemented.

## AI Models (/ai-models)

- **Model catalogue:** Search the complete backend directory and filter by provider, category, capability, access class, test eligibility and suggested task. Selecting a model exposes its documented strengths, limitations and source.
- **Connections:** Inspect all adapters and directory-only providers, including FreeLLMAPI. Configure credentials in the backend environment, never in the browser, and refresh configuration. Loading eligible model lists is explicit.
- **Task assignments:** Save or clear an individual preference using the existing `momentgrid.ai.taskPreferences` format. Catalogue-only and non-text entries are planning preferences; this does not enable generation or change Studio or Publishing workflows.
- **Diagnostics:** Run the existing bounded, synthetic text test only after explicitly loading an eligible adapter result. NVIDIA entries are documented candidates until tested. History is session-local; refreshing configuration invalidates loaded lists.

The existing free-only backend policy, daily UTC free-plan confirmations, allowlists and CSRF checks are unchanged. No automatic inference or paid fallback is introduced. Catalogue access classifications describe documented access, not a guarantee of quota, commercial-use rights or current pricing.

## Connections (/connections)

The shared, responsive workspace layout has three sections: AI providers (secure setup, confirmation, eligible model loading and explicit diagnostics), platform accounts (existing YouTube OAuth and quota guide), and infrastructure (existing service status checks). Hosted API credentials can be managed when the optional encrypted PostgreSQL configuration is enabled on both API and worker; see `backend/README.md`. The browser receives only credential presence and source. Direct OpenAI stays disabled and Ollama remains local-only.
