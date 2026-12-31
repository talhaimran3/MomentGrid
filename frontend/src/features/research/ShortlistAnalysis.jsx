import { useState } from 'react';
import { Link } from 'react-router-dom';

const fields = ['hook', 'format', 'pacing', 'captions', 'audio', 'payoff', 'notes'];

export default function ShortlistAnalysis({ records, initialTopic, chain, busy, disabled, onSubmit, onCancel, onPatterns }) {
  const [topic, setTopic] = useState(initialTopic);
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);
  const hasObservations = records.some(row => fields.some(key => row.observations?.[key]?.trim()));
  return <form className="mg-ai-panel mg-shortlist-analysis" onSubmit={event => {
    event.preventDefault();
    if (consent) onSubmit({ topic: topic.trim(), notes, referenceIds: records.map(row => row.videoId) });
  }}>
    <div className="mg-ai-section-heading"><div><h2>Analyze {records.length === 1 ? 'video' : records.length + ' videos together'}</h2>
      <p>Turn your observations into original, actionable ideas.</p></div>
      <button type="button" className="mg-secondary-button" onClick={onCancel} disabled={busy}>Close</button>
    </div>
    <label className="mg-ai-field">Content topic
      <input required maxLength={150} value={topic} onChange={event => { setTopic(event.target.value); setConsent(false); }} placeholder="e.g. Funny trampoline fails"/>
    </label>
    <div className="mg-shortlist-evidence">
      <h3>Evidence to share</h3>
      {records.map((row, index) => {
        const observed = fields.filter(key => row.observations?.[key]?.trim());
        return <details key={row.videoId} open={records.length === 1}>
          <summary>{index + 1}. {row.video.title || 'Saved video reference'}</summary>
          {observed.length ? <dl>{observed.map(key => <div key={key}><dt>{key}</dt><dd>{row.observations[key]}</dd></div>)}</dl> : <p>No saved creative observations.</p>}
        </details>;
      })}
      <button type="button" className="mg-secondary-button" onClick={onPatterns}>Edit saved observations</button>
    </div>
    <label className="mg-ai-field">Additional original observations
      <textarea rows={5} maxLength={2500} value={notes} onChange={event => { setNotes(event.target.value); setConsent(false); }} placeholder="Use your own observations, not copied API statistics. Describe what you actually saw: opening, sequence, editing, captions, narration, payoff. For multiple videos, identify the reference number."/>
    </label>
    <p className="mg-research-disclaimer">AI receives only your topic and observations, not video files, public URLs, API statistics or private retention data. It can suggest why a creative choice may work, not prove why a video gained views. Multiple references produce one combined analysis.</p>
    <div className="mg-shortlist-models"><strong>Approved free model chain</strong>
      {chain.length ? <ol>{chain.map(item => <li key={item.provider + ':' + item.model}>{item.provider} · {item.model}</li>)}</ol> : <p>No configured models. <Link to="/ai-models?tab=usage">Configure AI routing</Link>.</p>}
    </div>
    <label className="mg-ai-check"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/> I approve sharing the topic and observations with the displayed model chain.</label>
    <button className="mg-primary-button" disabled={disabled || busy || !chain.length || !consent || !topic.trim() || (!hasObservations && !notes.trim())}>{busy ? 'Queuing analysis…' : 'Generate analysis and ideas'}</button>
    {!hasObservations && !notes.trim() && <small>Add observations first; a view count alone cannot support a creative breakdown.</small>}
  </form>;
}

function ideaBrief(idea) {
  return [
    'Title: ' + idea.title, 'Concept: ' + idea.concept, 'Opening hook: ' + idea.hook,
    'On-screen caption: ' + idea.caption, 'Editing plan: ' + idea.editing,
    'Draft narration: ' + idea.script, 'Hashtags: ' + idea.hashtags, 'Platform adaptations: ' + idea.platforms,
    'Review originality, facts and footage permissions before production.'
  ].join('\n\n');
}

export function ShortlistResult({ run, records }) {
  let data;
  try { data = JSON.parse(run.result); } catch { return <div className="mg-research-output">{run.result}</div>; }
  if (!Array.isArray(data.breakdown) || !Array.isArray(data.ideas)) return <div className="mg-research-output">{run.result}</div>;
  return <div className="mg-shortlist-result">
    <h3>Creative breakdown</h3>
    {data.breakdown.map(item => {
      const id = run.referenceIds?.[item.reference - 1];
      const record = records.find(row => row.videoId === id);
      return <article className="mg-shortlist-finding" key={item.reference}>
        <h4>{item.reference === 0 ? 'Combined review of ' + run.referenceIds.length + ' references' : (record?.video.title || 'Reviewed reference')}</h4>
        <dl><div><dt>Reported observations</dt><dd>{item.observed}</dd></div>
          <div><dt>Why it might work</dt><dd>{item.hypothesis}</dd></div>
          <div><dt>What remains unknown</dt><dd>{item.unknown}</dd></div></dl>
      </article>;
    })}
    <h3>Recurring creative patterns</h3><p>{data.patterns}</p>
    <h3>Original content recommendations</h3>
    {data.ideas.map((idea, index) => <article key={index} className="mg-shortlist-idea">
      <h4>{idea.title}</h4>
      <dl>{[['Concept','concept'],['Opening hook','hook'],['On-screen caption','caption'],['Editing plan','editing'],['Narration draft','script'],['Hashtags','hashtags'],['Platform adaptation','platforms']].map(([label,key]) =>
        <div key={key}><dt>{label}</dt><dd>{idea[key]}</dd></div>)}</dl>
      <div className="mg-ai-actions">
        {['Ranking Videos', 'AI Clipping', 'Faceless Content'].map(mode => <Link key={mode} className="mg-secondary-button" to={'/studio?mode=' + encodeURIComponent(mode)} state={{ name: idea.title.slice(0,80), researchBrief: ideaBrief(idea) }}>{mode === 'Ranking Videos' ? 'Ranking Studio' : mode === 'AI Clipping' ? 'Clipping Studio' : 'Faceless Studio'}</Link>)}
        <Link className="mg-secondary-button" to="/planner" state={{ title: idea.title, draft: ideaBrief(idea) }}>Content Planner</Link>
      </div>
    </article>)}
    <p className="mg-research-disclaimer">Recommendations and hypotheses are AI drafts, not verified performance findings. No footage has been downloaded or imported.</p>
  </div>;
}
