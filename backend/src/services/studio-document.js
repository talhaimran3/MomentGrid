export const MAX_FILE = 50 * 1024 * 1024;
export const MAX_DURATION = 600;
export const validId = value => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value);
export const assetKey = (project, asset) => 'studio/' + project + '/media/' + asset;
export const outputKey = (project, job) => 'studio/' + project + '/exports/' + job + '.mp4';
const modes = ['AI Clipping', 'Ranking Videos', 'Faceless Content', 'Manual Editing'];
function check(ok) {
  if (!ok) throw Object.assign(new Error('Invalid Studio project or unsupported limits.'), { status: 400 });
}
const number = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const text = (value, max) => typeof value === 'string' && value.length <= max;
const color = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
export function validateDocument(doc) {
  check(doc && text(doc.name, 80) && modes.includes(doc.mode) && text(doc.script, 20000));
  const { assets, clips, tracks, design } = doc;
  check(Array.isArray(assets) && assets.length <= 30 && Array.isArray(clips) && clips.length <= 100);
  check(Array.isArray(tracks) && tracks.length <= 1000 && design);
  const byId = new Map();
  for (const asset of assets) {
    check(asset && validId(asset.id) && !byId.has(asset.id) && text(asset.name, 255) &&
      ['video', 'image', 'audio'].includes(asset.kind) && number(asset.duration, 0.01, MAX_DURATION));
    byId.set(asset.id, asset);
  }
  let duration = 0;
  const ids = new Set();
  for (const clip of clips) {
    const asset = byId.get(clip?.assetId);
    check(asset && asset.kind !== 'audio' && validId(clip.id) && !ids.has(clip.id) && number(clip.start, 0, asset.duration) &&
      number(clip.end, clip.start + 0.01, asset.duration));
    ids.add(clip.id);
    duration += clip.end - clip.start;
  }
  check(duration <= MAX_DURATION);
  for (const track of tracks) {
    check(track && validId(track.id) && !ids.has(track.id) && ['Audio', 'Voiceover', 'Captions', 'Overlay'].includes(track.kind) &&
      number(track.start, 0, MAX_DURATION) && number(track.end, track.start + 0.01, MAX_DURATION));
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
  return duration;
}
