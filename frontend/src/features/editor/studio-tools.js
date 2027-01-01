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
  listPosition: 'above-video', listTop: 13, listBottom: null,
  listLeft: 5, listRight: 5, listSpacing: 0, reveal: true,
  outlineWidth: 4, outlineColor: '#000000', outlineOpacity: 85, listAlign: 'left',
  titleX: 50, titleY: null, layout: 'legacy', animate: false, safeZones: false, captionSafe: true
};

const captionSafeRankBand = { top: 14, bottom: 34 };
const captionSafeVideoTop = 36;
export const RANKING_CAPTION_MIN_Y = 46;

// A full-screen ranking overlays the text instead of reserving empty canvas space.
export function fullScreenRanking(settings = {}) {
  return { ...rankingDefaults, ...settings, captionSafe: false, videoTop: 0, videoHeight: 100,
    videoLeft: 0, videoRight: 0, videoFit: 'cover',
    listPosition: 'custom', listTop: 13, listBottom: 43 };
}

// Explicit presets preserve the title, clips, and original audio.
export function rankingPreset(settings, layout) {
  if (layout === 'legacy') return { ...rankingDefaults, ...settings, layout };
  return { ...fullScreenRanking(settings), layout, animate: true, safeZones: true, captionSafe: true,
    activeColor: '#e4ff38', hiddenColor: '#b0b5bc', listColor: '#ffffff',
    fontSize: layout === 'active' ? 64 : 52, outlineWidth: 4,
    listTop: 16, listBottom: 43, listLeft: 6, listRight: 18,
    listSpacing: 0.5, listAlign: 'left', reveal: true };
}

export function rankingDisplayRows(clips, layout, activeId) {
  const rows = clips.filter(clip => clip.rank);
  if (layout === 'active') return rows.filter(clip => clip.id === activeId);
  return rows.sort((a, b) => layout === 'countdown' ? b.rank - a.rank : a.rank - b.rank);
}

export function needsRankingCountdown(clips) {
  const countdown = orderRanks(normalizeRanks(clips), 'countdown');
  return countdown.some((clip, index) => clip.id !== clips[index]?.id);
}

export function rankingWarnings(design, clips, tracks) {
  const settings = { ...rankingDefaults, ...design.ranking };
  if (settings.layout === 'legacy') return [];
  const warnings = [];
  const bounds = settings.captionSafe ? captionSafeRankBand : rankingListBounds(settings);
  if (bounds.top < 10 || bounds.bottom > 78 || settings.listLeft < 5 || settings.listRight < 15) warnings.push('Rank overlay may be outside the short-form safe zone.');
  const title = rankingTitlePosition(design);
  if (title.x < 45 || title.x > 55 || title.y > bounds.top - 8) warnings.push('Title may overlap the rank overlay or canvas edge.');
  if (!settings.captionSafe && (design.caption || clips.some(clip => clip.caption) || tracks.some(track => track.kind === 'Captions'))) {
    if (bounds.bottom > 65 || (design.captions?.enabled && design.captions.y < bounds.bottom)) warnings.push('Rank and caption overlays may overlap.');
  }
  if (design.caption && clips.some(clip => clip.caption)) warnings.push('Project and clip captions may overlap.');
  return warnings;
}

export function teaserClip(clip, position, seconds, id) {
  const start = Math.max(clip.start, Math.min(clip.end, clip.start + position));
  const end = Math.min(clip.end, start + seconds * (clip.speed || 1));
  if ((end - start) / (clip.speed || 1) < 0.5) return null;
  return { ...clip, id, start, end, role: 'intro', rank: undefined,
    teaser: true, caption: '', commentary: '', fade: false };
}

export function fillClipTransform() {
  return { fit: 'cover', zoom: 1, positionX: 0, positionY: 0,
    cropX: 50, cropY: 50, zoomEnd: undefined, cropEndX: undefined, cropEndY: undefined,
    rotation: 0, flipX: false, flipY: false };
}

export function videoFrame(design, mode, clip) {
  const ranked = mode === 'Ranking Videos' && (!clip.role || clip.role === 'rank');
  const settings = { ...rankingDefaults, ...design.ranking };
  const reserveRankBand = ranked && settings.captionSafe && settings.videoTop < captionSafeVideoTop;
  const height = Math.max(10, settings.videoTop + settings.videoHeight - captionSafeVideoTop);
  return {
    left: ranked ? settings.videoLeft : 0,
    right: ranked ? settings.videoRight : 0,
    top: reserveRankBand ? captionSafeVideoTop : ranked ? settings.videoTop : 0,
    height: reserveRankBand ? height : ranked ? settings.videoHeight : 100,
    fit: reserveRankBand ? 'contain' : (ranked && settings.videoFit) || clip.fit || design.fit
  };
}

// Warn about substantial unused canvas; never silently change an intentional layout.
export function framingWarnings(design, mode, clips, assets) {
  const ratio = { '9:16': 9 / 16, '16:9': 16 / 9, '1:1': 1 }[design.ratio];
  return clips.flatMap((clip, index) => {
    const frame = videoFrame({ ...design, ranking: { ...design.ranking, captionSafe: false } }, mode, clip);
    const width = (100 - frame.left - frame.right) / 100;
    const height = frame.height / 100;
    let coverage = width * height;
    const asset = assets.find(item => item.id === clip.assetId);
    if (frame.fit === 'contain' && asset?.width && asset?.height) {
      const mediaRatio = asset.width / asset.height;
      const frameRatio = ratio * width / height;
      coverage *= Math.min(mediaRatio / frameRatio, frameRatio / mediaRatio);
    }
    if (coverage < 0.85 || Math.abs(clip.positionX || 0) >= 10 ||
        Math.abs(clip.positionY || 0) >= 10 || (clip.rotation || 0) % 180 !== 0) {
      return [clip.label || 'Clip ' + (index + 1)];
    }
    return [];
  });
}

// Resolve the rank list against the video frame so preview and export share the
// same placement rules. Older documents with an explicit listBottom retain their
// previous custom top/bottom placement.
export function rankingListBounds(settings = {}) {
  const config = { ...rankingDefaults, ...settings };
  const videoTop = Math.max(0, Math.min(100, config.videoTop));
  const videoBottom = Math.max(videoTop, Math.min(100, videoTop + config.videoHeight));
  const position = settings.listPosition ||
    (settings.listBottom !== undefined && settings.listBottom !== null ? 'custom' : 'above-video');

  if (position === 'below-video') {
    return { position, top: videoBottom, bottom: 100 };
  }
  if (position === 'over-video') {
    return { position, top: videoTop, bottom: videoBottom };
  }
  if (position === 'custom') {
    const top = Math.max(0, Math.min(99, config.listTop));
    const fallbackBottom = videoTop > top ? videoTop : 100;
    const bottom = Math.max(top + 1, Math.min(100,
      Number.isFinite(config.listBottom) ? config.listBottom : fallbackBottom));
    return { position, top, bottom };
  }

  // Keep the list in the gap above the video, even when the video is moved up.
  const top = Math.min(config.listTop, Math.max(0, videoTop - 1));
  return { position: 'above-video', top, bottom: videoTop };
}

function clampPosition(value, min, max) {
  return Math.max(min, Math.min(max, Math.round(value * 10) / 10));
}

// Dragging a list makes it a custom layout. Preserve its height and keep
// both horizontal margins, shrinking the available width only at an edge.
export function moveRankingList(settings, dx, dy) {
  const config = { ...rankingDefaults, ...settings };
  const bounds = rankingListBounds(settings);
  const height = Math.max(1, bounds.bottom - bounds.top);
  const top = clampPosition(bounds.top + dy, 0, 100 - height);
  const left = clampPosition(config.listLeft + dx, 0, 90);
  const right = clampPosition(config.listRight - dx, 0, 90 - left);
  if (config.captionSafe) return { listLeft: left, listRight: right };
  return { listPosition: 'custom', listTop: top, listBottom: Math.min(100, top + height),
    listLeft: left, listRight: right };
}

export function rankingTitlePosition(design, intro = false) {
  const config = design.typography || { x: design.ranking?.titleX, y: design.ranking?.titleY };
  return { x: config.x ?? 50, y: config.y ?? (intro ? 30 : 2.5) };
}

export function moveRankingTitle(design, intro, dx, dy) {
  const position = rankingTitlePosition(design, intro);
  return { x: clampPosition(position.x + dx, 0, 100),
    y: clampPosition(position.y + dy, 0, 90) };
}

// Persist changes in the existing document fields, without converting a legacy
// title into a different typography style or resetting any other settings.
export function applyRankingDrag(design, kind, patch) {
  if (kind === 'title' && design.typography) {
    return { ...design, typography: { ...design.typography, ...patch } };
  }
  const changes = kind === 'title' ? {} : patch;
  if (kind === 'title') {
    if ('x' in patch) changes.titleX = patch.x;
    if ('y' in patch) changes.titleY = patch.y;
  }
  return { ...design, ranking: { ...rankingDefaults,
    ...(design.ranking?.listBottom != null && !design.ranking.listPosition ? { listPosition: 'custom' } : {}),
    ...design.ranking, ...changes } };
}

// Positions are percentages of the canvas; font sizes use its shorter edge.
export function rankingRows(settings, ratio, rows) {
  const config = { ...rankingDefaults, ...settings };
  const bounds = config.captionSafe ? captionSafeRankBand : rankingListBounds(settings);
  const aspectHeight = ratio === '9:16' ? 16 / 9 : ratio === '16:9' ? 9 / 16 : 1;
  const pixelScale = Math.min(1, aspectHeight) / 1080 * 100;
  const available = Math.max(0, bounds.bottom - bounds.top) * aspectHeight;
  const gap = config.captionSafe && rows > 1
    ? Math.min(config.listSpacing * aspectHeight, available / (2 * (rows - 1)))
    : config.listSpacing * aspectHeight;
  const rowHeight = Math.min(config.fontSize * pixelScale * 1.18,
    Math.max(0, (available - gap * Math.max(0, rows - 1)) / Math.max(1, rows)));
  return { ...bounds, rowHeight, gap, pixelScale,
    fontSize: Math.min(config.fontSize * pixelScale, rowHeight / 1.18) };
}

export function rankingRowFont(fontSize, width, text) {
  // Conservative width estimate, identical to the worker; long names shrink.
  return Math.min(fontSize, width / Math.max(1, Array.from(text).length * 0.68));
}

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
