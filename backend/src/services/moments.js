// Input is a local transcript of permission-cleared footage, never public YouTube API statistics.
export function suggestMoments(segments, start, end) {
  const candidates = [];
  let current = null;
  for (const segment of segments || []) {
    if (!Number.isFinite(segment.start) || !Number.isFinite(segment.end) || typeof segment.text !== 'string') continue;
    const from = Math.max(start, start + segment.start);
    const to = Math.min(end, start + segment.end);
    if (to <= from || from >= end || !segment.text.trim()) continue;
    if (current && (to - current.start > 55 || from - current.end > 3)) {
      candidates.push(current);
      current = null;
    }
    if (!current) current = { start: from, end: Math.min(to, from + 55), text: '' };
    current.end = Math.min(to, current.start + 55);
    current.text = (current.text + ' ' + segment.text.trim()).trim().slice(0, 450);
    if (current.end - current.start >= 20) { candidates.push(current); current = null; }
  }
  if (current) candidates.push(current);
  return candidates.filter(c => c.end - c.start >= 3).slice(0, 25).map((c, index) => ({ ...c, id: index + 1 }));
}
export function parseMomentOrder(output, candidates) {
  const data = JSON.parse(output.trim().replace(/^\x60\x60\x60(?:json)?\s*/i, '').replace(/\s*\x60\x60\x60$/, ''));
  if (!Array.isArray(data) || !data.length || data.length > Math.min(10, candidates.length)) throw new Error('Invalid ranking.');
  const seen = new Set();
  return data.map(item => {
    const candidate = candidates.find(c => c.id === item?.id);
    if (!candidate || seen.has(item.id) || typeof item.reason !== 'string' || item.reason.length > 180) throw new Error('Invalid ranking.');
    seen.add(item.id);
    return { ...candidate, reason: item.reason };
  });
}
