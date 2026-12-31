import { useState } from 'react';

const fields = {
  hook: ['Question', 'Immediate action', 'Suspense', 'Bold statement', 'Other'],
  format: ['Ranking', 'Compilation', 'Story', 'Tutorial', 'Reaction', 'Other'],
  pacing: ['Fast', 'Moderate', 'Slow'],
  captions: ['None', 'Word-by-word', 'Phrases', 'Other'],
  audio: ['Narration', 'Original sound', 'Music', 'Mixed', 'Silent'],
  payoff: ['Reveal', 'Punchline', 'Useful takeaway', 'Loop', 'Other']
};
const blank = { hook: '', format: '', pacing: '', captions: '', audio: '', payoff: '', notes: '' };

export function summarizePatterns(records) {
  return Object.keys(fields).map(key => {
    const counts = {};
    for (const row of records) {
      const value = row.observations?.[key];
      if (fields[key].includes(value)) counts[value] = (counts[value] || 0) + 1;
    }
    return { key, values: Object.entries(counts).sort((a, b) => b[1] - a[1]) };
  }).filter(row => row.values.length);
}

export function observationBrief(records) {
  const observed = records.filter(row => row.observations?.notes || Object.keys(fields).some(key => row.observations?.[key]));
  if (!observed.length) return '';
  const lines = summarizePatterns(observed).map(row => row.key + ': ' + row.values.map(([value, count]) => value + ' (' + count + ')').join(', '));
  const notes = observed.map(row => row.observations.notes).filter(Boolean);
  return ['Qualitative observations from ' + observed.length + ' reviewed references. Not proof of performance.', ...lines, ...notes].join('\n');
}

export default function CreativePatterns({ records, csrf, onSave, onPrepare }) {
  const [selected, setSelected] = useState('');
  const [draft, setDraft] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const summary = summarizePatterns(records);
  function choose(id) {
    setSelected(id);
    setDraft({ ...blank, ...records.find(row => row.videoId === id)?.observations });
    setMessage('');
  }
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try { await onSave(selected, draft); setMessage('Observations saved.'); }
    catch (error) { setMessage(error.message); }
    finally { setSaving(false); }
  }
  return <section className="mg-ai-panel">
    <h2>Creative patterns</h2>
    <p>Watch shortlisted posts yourself. Record your own creative observations, then compare recurring choices. Counts refer to your sample, not performance or causal evidence.</p>
    <form onSubmit={save}>
      <label className="mg-ai-field">Shortlisted reference
        <select value={selected} onChange={event => choose(event.target.value)} disabled={saving}>
          <option value="">Choose a video</option>
          {records.map(row => <option key={row.videoId} value={row.videoId}>{row.video.title || row.videoId}</option>)}
        </select>
      </label>
      {selected && <><div className="mg-research-search">
        {Object.entries(fields).map(([key, values]) => <label className="mg-ai-field" key={key}>{key}
          <select value={draft[key]} disabled={saving} onChange={event => setDraft(old => ({ ...old, [key]: event.target.value }))}>
            <option value="">Not observed</option>{values.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>)}
      </div>
      <label className="mg-ai-field">Original takeaways
        <textarea rows={4} maxLength={1000} value={draft.notes} disabled={saving} onChange={event => setDraft(old => ({ ...old, notes: event.target.value }))} placeholder="Opening seconds, edit rhythm, why the payoff works. Don't copy scripts or paste API statistics."/>
      </label>
      <button className="mg-primary-button" disabled={!csrf || saving}>Save observations</button></>}
    </form>
    {message && <p role="status">{message}</p>}
    <h3>Patterns in your shortlist</h3>
    {summary.length ? <ul>{summary.map(row => <li key={row.key}><strong>{row.key}: </strong>{row.values.map(([value, count]) => value + ' (' + count + ')').join(' · ')}</li>)}</ul> : <p>No categorized observations yet.</p>}
    <button className="mg-secondary-button" disabled={!observationBrief(records)} onClick={() => onPrepare(observationBrief(records))}>Prepare original brief with AI</button>
  </section>;
}
