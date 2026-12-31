export function commitStudioHistory(history, patch) {
  return {
    past: [...history.past, history.present].slice(-50),
    present: { ...history.present, ...patch },
    future: []
  };
}

export function undoStudioHistory(history, maxClips = Infinity) {
  const previous = history.past.at(-1);
  if (!previous || previous.clips.length > maxClips) return history;
  return { past: history.past.slice(0, -1), present: previous,
    future: [history.present, ...history.future] };
}

export function redoStudioHistory(history, maxClips = Infinity) {
  const next = history.future[0];
  if (!next || next.clips.length > maxClips) return history;
  return { past: [...history.past, history.present], present: next,
    future: history.future.slice(1) };
}
