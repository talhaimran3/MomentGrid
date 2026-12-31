import { syncCaptions } from './caption-timing.js';
import { orderRanks, timelineDuration } from './studio-tools.js';

function validText(value, max) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

// A result is tied to its source clips. Narrower, already-applied trims are safe;
// removed/replaced/expanded sources require fresh analysis.
export function rankingResultMatches(clips, result) {
  if (!Array.isArray(result?.clips)) return false;
  const ranked = clips.filter(clip => !clip.role || clip.role === 'rank');
  const byId = new Map(result.clips.map(item => [item.clipId, item]));
  return ranked.length > 0 && ranked.length === result.clips.length && byId.size === ranked.length &&
    ranked.every(clip => {
      const item = byId.get(clip.id);
      return item && item.assetId === clip.assetId && clip.start >= item.start && clip.end <= item.end;
    });
}

// Produce a single editor-history snapshot. Never mutate assets or write files.
export function applyRankingRecommendations(present, result, selection) {
  if (!rankingResultMatches(present.clips, result)) throw new Error('Ranked sources changed. Analyze the ranking again.');
  const items = new Map(result.clips.map(item => [item.clipId, item]));
  let title = present.title;
  if (selection.title) {
    if (!validText(result.title, 100)) throw new Error('Enter a title of 1–100 characters.');
    title = result.title.trim();
  }
  let clips = present.clips.map(clip => {
    const item = items.get(clip.id);
    const fields = selection.allClips ? ['label', 'caption', 'trim'] : selection.clips?.[clip.id] || [];
    if (!item || !fields.length) return clip;
    const next = { ...clip };
    for (const [field, max] of [['label', 60], ['caption', 180]]) {
      if (!fields.includes(field)) continue;
      if (!validText(item[field], max)) throw new Error('Enter a valid ' + field + ' for rank ' + item.rank + '.');
      next[field] = item[field].trim();
    }
    if (fields.includes('trim')) {
      if (!Number.isFinite(item.trimStart) || !Number.isFinite(item.trimEnd) ||
          item.trimStart < clip.start || item.trimEnd > clip.end || item.trimEnd < item.trimStart + 0.01) {
        throw new Error('Trim must stay within the current clip range. Analyze again to use a different range.');
      }
      next.start = item.trimStart;
      next.end = item.trimEnd;
    }
    return next;
  });
  if (selection.order) {
    const ranks = result.clips.map(item => item.rank);
    if (new Set(ranks).size !== ranks.length || ranks.some(rank => !Number.isInteger(rank) || rank < 1 || rank > ranks.length)) {
      throw new Error('Invalid recommended ranks.');
    }
    clips = orderRanks(clips.map(clip => items.has(clip.id) ? { ...clip, rank: items.get(clip.id).rank } : clip), 'countdown');
  }
  const timingChanged = clips.some((clip, index) => {
    const previous = present.clips[index];
    return clip.id !== previous.id || clip.start !== previous.start || clip.end !== previous.end;
  });
  const tracks = timingChanged ? syncCaptions(present.tracks, clips) : present.tracks;
  return { ...present, title, clips, tracks, timingChanged,
    independentTracks: timingChanged && present.tracks.some(track => !track.sourceClipId),
    outsideTimeline: timingChanged && present.tracks.some(track => !track.sourceClipId && track.end > timelineDuration(clips)) };
}
