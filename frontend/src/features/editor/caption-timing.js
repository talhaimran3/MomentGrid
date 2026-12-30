import { clipDuration } from './studio-tools.js';

export function syncCaptions(tracks, clips, split = []) {
  const positions = new Map();
  let offset = 0;
  for (const clip of clips) {
    positions.set(clip.id, { clip, offset });
    offset += clipDuration(clip);
  }

  const result = [];
  for (const track of tracks) {
    if (!track.sourceClipId) {
      result.push(track);
      continue;
    }
    let ids = [track.sourceClipId];
    if (split[0]?.id === track.sourceClipId) ids = split.map(c => c.id);
    let emitted = false;
    for (const id of ids) {
      const position = positions.get(id);
      if (!position) continue;
      const { clip, offset } = position;
      const speed = clip.speed || 1;
      const from = Math.max(clip.start, track.sourceStart);
      const to = Math.min(clip.end, track.sourceEnd);
      const start = offset + (from - clip.start) / speed;
      const end = offset + (to - clip.start) / speed;
      if (end < start + 0.01) continue;
      const next = { ...track, sourceClipId: id, start, end };
      if (emitted) next.id = crypto.randomUUID();
      if (ids.length > 1) {
        next.sourceStart = from;
        next.sourceEnd = to;
      }
      result.push(next);
      emitted = true;
    }
  }
  return result;
}

// A manual timing edit turns a linked word into an independent text layer.
export function detachRetimed(previous, next) {
  const byId = new Map(previous.map(t => [t.id, t]));
  return next.map(track => {
    if (!track.sourceClipId) return track;
    const old = byId.get(track.id);
    if (old && old.start === track.start && old.end === track.end) return track;
    const { sourceClipId, sourceStart, sourceEnd, sourceJob, ...manual } = track;
    return manual;
  });
}

export const captionDefaults = {
  enabled: true, font: 'sans-serif', size: 48, bold: true, color: '#ffffff',
  highlight: '#ffe06b', active: true, outline: 2, shadow: 1, opacity: 45,
  y: 72, grouping: 'word', safe: true
};

export function groupWords(tracks, grouping) {
  const words = tracks.filter(t => (t.kind === undefined || t.kind === 'Captions') && (t.sourceClipId || t.sourceJob))
    .sort((a, b) => a.start - b.start);
  const groups = [];
  let group = [];
  for (const word of words) {
    const last = group.at(-1);
    if (!last || grouping === 'word' || last.sourceClipId !== word.sourceClipId ||
        last.sourceJob !== word.sourceJob || word.start - last.end > 0.5 ||
        /[.!?]$/.test(last.text.trim()) || group.length >= (grouping === 'phrase' ? 4 : 10)) {
      group = [];
      groups.push(group);
    }
    group.push(word);
  }
  return groups;
}
