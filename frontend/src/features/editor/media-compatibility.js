// Read only MP4 container metadata, not compressed frames. This also works when
// a browser cannot decode HEVC. Unknown formats use normal browser probing.
const codecs = { avc1: 'h264', avc3: 'h264', hvc1: 'hevc', hev1: 'hevc',
  av01: 'av1', vp09: 'vp9', mp4v: 'mpeg4', apch: 'prores', apcn: 'prores', apcs: 'prores', apco: 'prores', ap4h: 'prores' };
const typeAt = (data, offset) => String.fromCharCode(...new Uint8Array(data.buffer, data.byteOffset + offset, 4));
function boxes(data, start, end) {
  const result = [];
  for (let offset = start; offset + 8 <= end;) {
    let size = data.getUint32(offset);
    const type = typeAt(data, offset + 4);
    let header = 8;
    if (size === 1) {
      if (offset + 16 > end) break;
      size = Number(data.getBigUint64(offset + 8));
      header = 16;
    }
    if (size === 0) size = end - offset;
    if (size < header || offset + size > end) break;
    result.push({ type, start: offset + header, end: offset + size });
    offset += size;
  }
  return result;
}
function child(data, parent, type) {
  return parent && boxes(data, parent.start, parent.end).find(box => box.type === type);
}
function durationOf(data, box) {
  if (!box) return;
  const start = box.start;
  const extended = data.getUint8(start) === 1;
  const offset = start + (extended ? 20 : 12);
  if (offset + (extended ? 12 : 8) > box.end) return;
  const scale = data.getUint32(offset);
  const duration = extended ? Number(data.getBigUint64(offset + 4)) : data.getUint32(offset + 4);
  if (scale && Number.isFinite(duration) && duration > 0) return duration / scale;
}
export async function inspectMp4Video(file) {
  try {
    for (let offset = 0, count = 0; offset + 8 <= file.size && count < 256; count++) {
      const header = new DataView(await file.slice(offset, offset + 16).arrayBuffer());
      let size = header.getUint32(0);
      let length = 8;
      if (size === 1) { size = Number(header.getBigUint64(8)); length = 16; }
      if (!size) size = file.size - offset;
      if (size < length || size > file.size - offset) return null;
      if (typeAt(header, 4) === 'moov') {
        if (size > 8 * 1024 * 1024) return null;
        const data = new DataView(await file.slice(offset + length, offset + size).arrayBuffer());
        const root = { start: 0, end: data.byteLength };
        for (const track of boxes(data, 0, root.end).filter(box => box.type === 'trak')) {
          const media = child(data, track, 'mdia');
          const handler = child(data, media, 'hdlr');
          if (!handler || handler.start + 12 > handler.end || typeAt(data, handler.start + 8) !== 'vide') continue;
          const table = child(data, child(data, media, 'minf'), 'stbl');
          const description = child(data, table, 'stsd');
          if (!description) continue;
          const entry = boxes(data, description.start + 8, description.end)[0];
          if (!entry || entry.start + 28 > entry.end) continue;
          const codec = codecs[entry.type];
          const duration = durationOf(data, child(data, root, 'mvhd')) || durationOf(data, child(data, media, 'mdhd'));
          const width = data.getUint16(entry.start + 24);
          const height = data.getUint16(entry.start + 26);
          if (duration && width && height) return { duration, width, height, ...(codec ? { codec } : {}) };
        }
        return null;
      }
      offset += size;
    }
  } catch { /* Unknown or malformed container; use browser metadata. */ }
  return null;
}

export function needsCompatiblePreview(codec) {
  // Normalize known problematic codecs, even if the browser claims support.
  return ['hevc', 'av1', 'vp9', 'mpeg4', 'prores'].includes(codec);
}
export function previewSource(asset) { return asset?.proxyUrl || asset?.url; }
export function shouldQueuePreview(asset, playbackFailed) {
  return asset?.kind === 'video' && asset.duration <= 600 && !asset.proxyUrl && !asset.proxyState &&
    (needsCompatiblePreview(asset.codec) || playbackFailed);
}
