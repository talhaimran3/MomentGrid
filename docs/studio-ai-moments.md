# Studio AI moments
The dedicated AI moments tab now reuses the existing ClippingTools component and moments worker, rather than showing an unconnected placeholder.
- Import footage you own or have permission to use, then select a video and a range between 3 seconds and 10 minutes.
- Scan up to 10 minutes or advance to the next window; longer sources must be analyzed in batches.
- Confirm footage rights. Local transcription can run without AI; load the approved free model chain and explicitly consent to sharing transcript excerpts to request AI ranking.
- The existing worker saves suggested speech-based moments, ranking notes, optional static crop suggestions and provider attempts. The panel displays progress, queued-job cancellation, failures and results; active jobs cannot be cancelled through this interface.
- Preview candidates, select up to 20 and add them to the existing timeline. The project mode is preserved; ranking and timeline limits still apply. Export selected clips or move them to Ranking Studio using existing actions.
- This is speech-based analysis, not full visual understanding or verified virality. Use scene detection in Clipping for non-speech footage and review every suggestion.
- No schema changes, new provider or paid API calls.
