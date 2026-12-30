// Only catalogue entries approved for Assistant inference are eligible.
export function eligibleDiagnosticModel(provider, model) {
  return !!provider?.ready && model?.testable === true && !model.candidateOnly &&
    provider.id !== 'openai' && provider.id !== 'nvidia' &&
    !(provider.id === 'freellmapi' && model.id.startsWith('nvidia:'));
}

export function diagnosticTargets(groups) {
  const result = [];
  const seen = new Set();
  for (const group of groups) {
    for (const model of group.models) {
      if (!eligibleDiagnosticModel(group.provider, model)) continue;
      const key = JSON.stringify([group.provider.id, model.id]);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ provider: group.provider.id, model: model.id, name: model.name || model.id });
    }
  }
  return result;
}

// Reuse the protected single-model endpoint. Never retry an uncertain request or
// start another inference until the previous one has returned and the cooldown passes.
export async function runModelDiagnostics(targets, { test, onProgress, onResult, shouldStop,
  wait = ms => new Promise(resolve => setTimeout(resolve, ms)), now = Date.now, lastStarted = 0 }) {
  const progress = { total: targets.length, completed: 0, working: 0, unavailable: 0, rate_limited: 0, blocked: 0, untested: 0, current: null, message: '', running: true };
  const publish = () => onProgress({ ...progress });
  publish();
  for (const target of targets) {
    if (shouldStop()) break;
    const delay = lastStarted + 10200 - now();
    if (delay > 0) {
      progress.current = null;
      progress.message = 'Waiting for the diagnostic cooldown…';
      publish();
      await wait(delay);
    }
    if (shouldStop()) break;
    progress.current = target;
    progress.message = '';
    publish();
    lastStarted = now();
    let diagnostic;
    let error;
    try { diagnostic = (await test(target)).diagnostic; }
    catch (caught) { error = caught; diagnostic = caught.diagnostic; }
    if (!diagnostic) {
      progress.message = error?.message || 'No recorded diagnostic was returned. Refresh status before retrying.';
      break;
    }
    onResult(diagnostic);
    progress.completed++;
    if (Object.hasOwn(progress, diagnostic.status)) progress[diagnostic.status]++;
    if (error?.status === 402) {
      progress.message = 'A provider requested payment. Remaining tests stopped; review its free-only configuration.';
      break;
    }
    publish();
  }
  if (shouldStop()) progress.message = 'Stopped. Completed results are saved.';
  progress.current = null;
  progress.running = false;
  publish();
  return lastStarted;
}
