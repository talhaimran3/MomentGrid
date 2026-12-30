export const MAX_SOURCE_SECONDS = 4 * 60 * 60;
export const MAX_SOURCE_BYTES = 400 * 1024 * 1024;
export const MAX_TIMELINE_SECONDS = 600;
export const MAX_RANKS = 20;
export const clipDuration = clip => (clip.end - clip.start) / (clip.speed || 1);
export const timelineDuration = clips => clips.reduce((total, clip) => total + clipDuration(clip), 0);
export const rankingDefaults = {
  activeColor: '#ffcf55', hiddenColor: '#888888', listColor: '#ffffff',
  highlight: '', font: 'sans-serif', fontSize: 42, videoTop: 43,
  videoHeight: 54, videoLeft: 0, videoRight: 0, videoFit: '',
  listTop: 13, listBottom: null, listLeft: 5, listRight: 5, listSpacing: 0, reveal: true
};

export function normalizeRanks(clips) {
  const ranked = clips.filter(c => !c.role || c.role === 'rank');
  ranked.sort((a, b) => (a.rank || Infinity) - (b.rank || Infinity));
  const rankMap = new Map(ranked.map((c, index) => [c.id, index + 1]));
  return clips.map(c => {
    if (rankMap.has(c.id)) return { ...c, rank: rankMap.get(c.id) };
    const { rank, ...rest } = c;
    return rest;
  });
}

export function assignRank(clips, id, rank) {
  const selected = clips.find(c => c.id === id);
  if (!selected || !Number.isInteger(rank)) return clips;
  const other = clips.find(c => c.rank === rank);
  if (!other || !selected.rank) return clips;
  return clips.map(c => {
    if (c.id === id) return { ...c, rank };
    if (c.id === other.id) return { ...c, rank: selected.rank };
    return c;
  });
}

export function orderRanks(clips, direction) {
  const ranked = clips.filter(c => c.rank);
  if (direction === 'shuffle') {
    for (let i = ranked.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ranked[i], ranked[j]] = [ranked[j], ranked[i]];
    }
  } else ranked.sort((a, b) => direction === 'countdown' ? b.rank - a.rank : a.rank - b.rank);
  return [...clips.filter(c => c.role === 'intro'), ...ranked, ...clips.filter(c => c.role === 'outro')];
}

export function rangesForInterval(start, end, length) {
  if (![start, end, length].every(Number.isFinite) || start < 0 || end <= start || length < 1) return [];
  const ranges = [];
  for (let from = start; from < end && ranges.length < 20; from += length) {
    const to = Math.min(end, from + length);
    if (to - from >= 0.1) ranges.push({ start: from, end: to });
  }
  return ranges;
}

// Positions are source-relative, while the timeline is measured in playback seconds.
export function locateTimelinePosition(clips, time) {
  let remaining = Math.max(0, time);
  for (const [index, clip] of clips.entries()) {
    const length = clipDuration(clip);
    if (remaining < length || index === clips.length - 1) {
      return { id: clip.id, position: Math.min(length, remaining) * (clip.speed || 1) };
    }
    remaining -= length;
  }
  return null;
}

export function splitBoundary(clip, position) {
  if (!clip || !Number.isFinite(position)) return null;
  const boundary = clip.start + position;
  return boundary >= clip.start + 0.01 && boundary <= clip.end - 0.01 ? boundary : null;
}

export function splitVideoClip(clip, position, id) {
  const boundary = splitBoundary(clip, position);
  if (boundary === null) return null;
  const { rank, ...rest } = clip;
  return [{ ...clip, end: boundary }, { ...rest, id, start: boundary }];
}
