export const MAX_FILE = 400 * 1024 * 1024;
export const MAX_PROJECT_MEDIA = 500 * 1024 * 1024;
export const EXPORT_RESOLUTIONS = [480, 720, 1080];
export const MAX_OUTPUT = 250 * 1024 * 1024;
export const MAX_SOURCE_DURATION = 4 * 60 * 60;
export const MAX_DURATION = 600;
export const MAX_BATCH = 20;
export const MAX_RANKS = 20;
export const validId = value => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value);
export const assetKey = (project, asset) => 'studio/' + project + '/media/' + asset;
export const outputKey = (project, job) => 'studio/' + project + '/exports/' + job + '.mp4';
export const clipKey = (project, job, clip, format = 'mp4') => 'studio/' + project + '/exports/' + job + '/' + clip + (format === 'webm' ? '.webm' : '.mp4');
export const zipKey = (project, job) => 'studio/' + project + '/exports/' + job + '/clips.zip';
export const proxyKey = (project, job) => 'studio/' + project + '/proxies/' + job + '.mp4';
export const voiceoverKey = (project, job) => 'studio/' + project + '/voiceovers/' + job + '.wav';
export const validMime = value => typeof value === 'string' && /^(video|audio|image)\/[a-zA-Z0-9.+-]+$/.test(value) && value !== 'image/svg+xml';
const modes = ['AI Clipping', 'Ranking Videos', 'Faceless Content', 'Manual Editing'];
function check(ok) {
  if (!ok) throw Object.assign(new Error('Invalid Studio project or unsupported limits.'), { status: 400 });
}
const number = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const text = (value, max) => typeof value === 'string' && value.length <= max;
const color = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
export const clipDuration = clip => (clip.end - clip.start) / (clip.speed || 1);

function validFolder(value) {
  return typeof value === 'string' && value.length <= 60 && !/[\\/\u0000-\u001F\u007F]/.test(value);
}

export function projectDetails(name, folder = '') {
  check(typeof name === 'string' && typeof folder === 'string');
  const details = { name: name.trim(), folder: folder.trim() };
  check(details.name.length > 0 && details.name.length <= 80 && validFolder(details.folder));
  return details;
}

// Change metadata without replacing clips, assets, tracks or job records.
export async function updateProjectDetails(db, item, name, folder) {
  const details = projectDetails(name, folder);
  const changed = await db.studioProject.updateMany({
    where: { id: item.id, owner: item.owner, updatedAt: item.updatedAt },
    data: { document: { ...item.document, ...details } }
  });
  if (!changed.count) throw Object.assign(new Error('Project changed. Refresh and retry.'), { status: 409 });
  return details;
}

export function validateDocument(doc) {
  check(doc && text(doc.name, 80) && modes.includes(doc.mode) && text(doc.script, 20000));
  check(doc.researchBrief === undefined || text(doc.researchBrief, 20000));
  check(doc.folder === undefined || validFolder(doc.folder));
  const { assets, clips, tracks, design } = doc;
  check(Array.isArray(assets) && assets.length <= 30 && Array.isArray(clips) && clips.length <= 100);
  check(Array.isArray(tracks) && tracks.length <= 1000 && design);
  if (doc.mode === 'Ranking Videos') check(clips.length <= MAX_RANKS);
  const byId = new Map();
  for (const asset of assets) {
    check(asset && validId(asset.id) && !byId.has(asset.id) && text(asset.name, 255) &&
      ['video', 'image', 'audio'].includes(asset.kind) && number(asset.duration, 0.01, MAX_SOURCE_DURATION));
    if (asset.width !== undefined || asset.height !== undefined) {
      check(Number.isInteger(asset.width) && Number.isInteger(asset.height) &&
        number(asset.width, 1, 32768) && number(asset.height, 1, 32768));
    }
    if (asset.codec !== undefined) check(asset.kind === 'video' && ['h264','hevc','av1','vp9','mpeg4','prores'].includes(asset.codec));
    if (asset.license !== undefined) check(['original','licensed','authorized','public-domain'].includes(asset.license));
    if (asset.sourceNote !== undefined) check(text(asset.sourceNote,500));
    byId.set(asset.id, asset);
  }
  let duration = 0;
  const ids = new Set();
  const ranks = new Set();
  const offsets = new Map();
  const rankCount = clips.filter(c => c && (!c.role || c.role === 'rank')).length;
  for (const clip of clips) {
    const asset = byId.get(clip?.assetId);
    check(asset && asset.kind !== 'audio' && validId(clip.id) && !ids.has(clip.id) && number(clip.start, 0, asset.duration) &&
      number(clip.end, clip.start + 0.01, asset.duration));
    check(clip.label === undefined || text(clip.label, 60));
    check(clip.caption === undefined || text(clip.caption, 180));
    check(clip.commentary === undefined || text(clip.commentary, 180));
    check(clip.speed === undefined || number(clip.speed, 0.5, 2));
    check(clip.volume === undefined || number(clip.volume, 0, 100));
    check(clip.fit === undefined || ['contain', 'cover'].includes(clip.fit));
    check(clip.cropX === undefined || number(clip.cropX, 0, 100));
    check(clip.cropY === undefined || number(clip.cropY, 0, 100));
    check(clip.zoom === undefined || number(clip.zoom, 1, 2));
    check(clip.zoomEnd === undefined || number(clip.zoomEnd, 1, 2));
    check(clip.teaser === undefined || (typeof clip.teaser === 'boolean' && (!clip.teaser || clip.role === 'intro')));
    for (const key of ['positionX','positionY']) check(clip[key] === undefined || number(clip[key],-100,100));
    check(clip.rotation === undefined || number(clip.rotation,-180,180));
    check(clip.opacity === undefined || number(clip.opacity,0,100));
    for (const key of ['flipX','flipY']) check(clip[key] === undefined || typeof clip[key] === 'boolean');
    check(clip.fade === undefined || typeof clip.fade === 'boolean');
    for (const key of ['brightness','contrast','saturation','bass','treble']) {
      check(clip[key] === undefined || number(clip[key],-100,100));
    }
    for (const key of ['cropEndX','cropEndY']) check(clip[key] === undefined || number(clip[key],0,100));
    check(clip.role === undefined || ['rank', 'intro', 'outro'].includes(clip.role));
    if (clip.rank !== undefined && (!clip.role || clip.role === 'rank')) {
      check(Number.isInteger(clip.rank) && number(clip.rank, 1, rankCount) && !ranks.has(clip.rank));
      ranks.add(clip.rank);
    }
    offsets.set(clip.id, duration);
    ids.add(clip.id);
    duration += clipDuration(clip);
  }
  check(duration <= MAX_DURATION);
  for (const track of tracks) {
    check(track && validId(track.id) && !ids.has(track.id) && ['Audio', 'Voiceover', 'Captions', 'Overlay'].includes(track.kind) &&
      number(track.start, 0, MAX_DURATION) && number(track.end, track.start + 0.01, MAX_DURATION));
    if (track.sourceClipId !== undefined) {
      const clip = clips.find(item => item.id === track.sourceClipId);
      check(track.kind === 'Captions' && clip && number(track.sourceStart, 0, byId.get(clip.assetId).duration) &&
        number(track.sourceEnd, track.sourceStart, byId.get(clip.assetId).duration));
      const start = Math.max(clip.start, track.sourceStart);
      const end = Math.min(clip.end, track.sourceEnd);
      const projectTime = time => offsets.get(clip.id) + (time - clip.start) / (clip.speed || 1);
      check(end > start && Math.abs(track.start - projectTime(start)) < 0.001 &&
        Math.abs(track.end - projectTime(end)) < 0.001);
    }
    ids.add(track.id);
    if (['Audio', 'Voiceover'].includes(track.kind)) {
      const asset = byId.get(track.assetId);
      check(asset?.kind === 'audio' && number(track.offset, 0, asset.duration) &&
        track.end - track.start + track.offset <= asset.duration + 0.01 && number(track.volume, 0, 100));
    } else check(text(track.text, 180));
  }
  check(['9:16', '16:9', '1:1'].includes(design.ratio) && ['contain', 'cover'].includes(design.fit) &&
    color(design.background) && color(design.textColor) && text(design.title, 100) &&
    text(design.caption, 180) && text(design.watermark, 50) && number(design.fontSize, 24, 96) &&
    number(design.volume, 0, 100) && typeof design.muted === 'boolean');
  check(design.requireNarration === undefined || typeof design.requireNarration === 'boolean');
  check(design.autoMix === undefined || typeof design.autoMix === 'boolean');
  if (design.captions !== undefined) {
    const s = design.captions;
    check(s && ['sans-serif','serif','monospace'].includes(s.font) &&
      ['word','phrase','sentence'].includes(s.grouping) && color(s.color) && color(s.highlight) &&
      [s.enabled, s.bold, s.safe, s.active].every(value => typeof value === 'boolean') &&
      number(s.size,24,96) && number(s.outline,0,10) && number(s.shadow,0,10) &&
      number(s.opacity,0,100) && number(s.y,5,95));
  }
  if (design.typography !== undefined) {
    const s = design.typography;
    check(s && ['sans-serif','serif','monospace'].includes(s.font) &&
      ['left','center','right'].includes(s.align) && color(s.highlightColor) && color(s.strokeColor) && color(s.background) &&
      Array.isArray(s.highlights) && s.highlights.length <= 100 && s.highlights.every(i => Number.isInteger(i) && number(i,0,99)) &&
      number(s.stroke,0,10) && number(s.shadow,0,10) && number(s.opacity,0,100) && number(s.backgroundOpacity,0,100) &&
      number(s.x,0,100) && (s.y === null || number(s.y,0,90)) && number(s.spacing,0,12) && number(s.lineSpacing,0,50));
  }
  if (design.ranking !== undefined) {
    const r = design.ranking;
    const videoLeft = r?.videoLeft ?? 0;
    const videoRight = r?.videoRight ?? 0;
    const listLeft = r?.listLeft ?? 5;
    const listRight = r?.listRight ?? 5;
    const listBottom = r?.listBottom ?? (r?.videoTop > r?.listTop ? r.videoTop : 100);
    check(r && (r.layout === undefined || ['legacy', 'countdown', 'active'].includes(r.layout)) &&
      (r.animate === undefined || typeof r.animate === 'boolean') &&
      (r.captionSafe === undefined || typeof r.captionSafe === 'boolean') &&
      (r.safeZones === undefined || typeof r.safeZones === 'boolean') && color(r.activeColor) && color(r.hiddenColor) && color(r.listColor) &&
      text(r.highlight, 60) && ['sans-serif', 'serif', 'monospace'].includes(r.font) &&
      (r.labelFont === undefined || ['sans-serif', 'serif', 'monospace'].includes(r.labelFont)) &&
      number(r.fontSize, 20, 64) && number(r.videoTop, 0, 90) &&
      number(r.videoHeight, 10, 100 - r.videoTop) &&
      number(videoLeft, 0, 90 - videoRight) && number(videoRight, 0, 90 - videoLeft) &&
      (r.videoFit === undefined || ['', 'contain', 'cover'].includes(r.videoFit)) &&
      (r.listPosition === undefined || ['above-video', 'below-video', 'over-video', 'custom'].includes(r.listPosition)) &&
      number(r.listTop, 0, 99) && number(listBottom, r.listTop + 1, 100) &&
      number(listLeft, 0, 90 - listRight) && number(listRight, 0, 90 - listLeft) &&
      number(r.listSpacing ?? 0, 0, 2) && typeof r.reveal === 'boolean' &&
      (r.outlineWidth === undefined || number(r.outlineWidth, 0, 12)) &&
      (r.outlineColor === undefined || color(r.outlineColor)) &&
      (r.outlineOpacity === undefined || number(r.outlineOpacity, 0, 100)) &&
      (r.listAlign === undefined || ['left', 'center', 'right'].includes(r.listAlign)) &&
      (r.titleX === undefined || number(r.titleX, 0, 100)) &&
      (r.titleY === undefined || r.titleY === null || number(r.titleY, 0, 90)));
  }
  return duration;
}

export function validateSelection(doc, clipIds) {
  check(Array.isArray(clipIds) && clipIds.length > 0 && clipIds.length <= MAX_BATCH &&
    new Set(clipIds).size === clipIds.length && clipIds.every(id => doc.clips.some(c => c.id === id)));
  return doc.clips.filter(c => clipIds.includes(c.id));
}

// Individual exports preserve overlapping project-relative overlays, captions and audio.
export function documentForClip(doc, clip) {
  let start = 0;
  for (const item of doc.clips) {
    if (item.id === clip.id) break;
    start += clipDuration(item);
  }
  const end = start + clipDuration(clip);
  const tracks = doc.tracks.flatMap(track => {
    const from = Math.max(track.start, start);
    const to = Math.min(track.end, end);
    if (to - from < 0.01) return [];
    const next = { ...track, start: from - start, end: to - start };
    if (track.offset !== undefined) next.offset = track.offset + from - track.start;
    return [next];
  });
  return { ...doc, mode: 'AI Clipping', clips: [clip], tracks };
}

// Trim-only export is deliberately independent of canvas, ranking, timing effects and tracks.
export function originalDocumentForClip(doc, clip) {
  check(doc.assets.find(asset => asset.id === clip.assetId)?.kind === 'video');
  check(clip.end - clip.start <= MAX_DURATION);
  return {
    ...doc, mode: 'AI Clipping',
    clips: [{ id: clip.id, assetId: clip.assetId, start: clip.start, end: clip.end }],
    tracks: [],
    design: { ratio: '9:16', fit: 'cover', background: '#000000', title: '', caption: '',
      watermark: '', fontSize: 48, textColor: '#ffffff', volume: 100, muted: false }
  };
}

export function originalDocumentsForSelection(doc, selection) {
  check(selection.reduce((total, clip) => total + clip.end - clip.start, 0) <= MAX_DURATION);
  return selection.map(clip => originalDocumentForClip(doc, clip));
}
