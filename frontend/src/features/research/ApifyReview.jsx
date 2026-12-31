import { useState } from 'react';

// Local JSON preview only. No Actor runs, dataset API calls or media downloads.
function parseCandidates(text) {
  const rows = JSON.parse(text);
  if (!Array.isArray(rows) || rows.length > 500) throw new Error('Choose a JSON array with at most 500 records.');
  const seen = new Set();
  const candidates = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    let url;
    try { url = new URL(row.webVideoUrl || row.url); } catch { continue; }
    if (url.protocol !== 'https:' || url.username || url.password) continue;
    const host = url.hostname.replace(/^www\./, '');
    const path = url.pathname.replace(/\/$/, '');
    const tiktok = host === 'tiktok.com' && /^\/@[^/]+\/video\/\d+$/.test(path);
    const instagram = host === 'instagram.com' && /^\/(p|reel|tv)\/[\w-]+$/.test(path);
    if (!tiktok && !instagram) continue;
    const canonical = 'https://www.' + host + path;
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    // Instagram plays and views are intentionally distinct.
    const counts = tiktok ? [['Reported plays', row.playCount]] : [['Reported plays', row.videoPlayCount], ['Reported views', row.videoViewCount]];
    candidates.push({ url: canonical, counts: counts.filter(([, value]) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) });
  }
  return candidates;
}

export default function ApifyReview({ onReview }) {
  const [candidates, setCandidates] = useState([]);
  const [message, setMessage] = useState('');
  async function load(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCandidates([]);
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('Maximum file size is 2 MB.');
      const rows = parseCandidates(await file.text());
      setCandidates(rows);
      setMessage(rows.length + ' valid post URLs found. Provider counts are unverified.');
    } catch (error) { setMessage(error.message); }
    event.target.value = '';
  }
  return <section className="mg-ai-panel">
    <h2>Apify review</h2>
    <p>Automated searches are blocked: actor pricing, platform authorization and original-post accuracy have not been validated. Import an existing JSON export without calling Apify.</p>
    <label className="mg-ai-field">Existing dataset JSON<input type="file" accept=".json,application/json" onChange={load}/></label>
    {message && <p role="status">{message}</p>}
    {candidates.map(row => <div className="mg-ai-actions" key={row.url}>
      <a href={row.url} target="_blank" rel="noreferrer">Open original post</a>
      <small>{row.counts.map(([label, count]) => label + ': ' + count.toLocaleString()).join(' · ') || 'No usable counts'}</small>
      <button type="button" className="mg-secondary-button" onClick={() => onReview(row.url)}>Review and enter actual statistics</button>
    </div>)}
  </section>;
}
