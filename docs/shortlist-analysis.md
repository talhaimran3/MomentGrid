# Shortlist AI analysis
- Select one saved video, multiple references, or the entire shortlist (up to 25).
- The AI uses only saved, user-authored creative observations and additional notes. It does not fetch competitor media or send API metadata, post URLs or statistics. Add a user-authored topic and confirm the configured free research model chain.
- Single-reference runs return a creative breakdown; multi-reference runs return a combined comparison to stay within the existing 1,536-token output limit. Missing evidence must be declared. A prompt exceeding the adapter's 12,000-character limit is rejected before enqueueing.
- The existing BullMQ research-analysis worker validates a structured response with two original recommendations and records results in PostgreSQL. Reference IDs and run mode persist for viewing analysis history from each shortlisted item.
- Each recommendation includes title, hook, caption, concept, editing plan, narration draft, hashtags and platform adaptations. Studio receives an editable research brief, never automatically imported or downloaded footage; Content Planner receives a draft for review.
- Perform actual frame/audio/transcript analysis separately in Studio on footage you own or are authorized to use. Research does not infer verified retention or causality.
- Layout: compact navigation and overview, collapsed manual/post import controls before results, shortlist analysis panel beside references (stacked on small screens), structured recommendation cards in History.
- Apply the Prisma migration and regenerate the client, then restart backend and existing media worker. No new provider, paid calls or publishing automation.
