import { useState } from 'react';
import { clipDuration, rankingDefaults } from './studio-tools.js';

export default function RankingTools({ clips, assets, selectedId, onSelect, onPatch, onRank, onReorder, onOrder, design, setDesign, duration }) {
  const [dragId, setDragId] = useState(null);
  const [target, setTarget] = useState(60);
  const ranking = { ...rankingDefaults, ...design.ranking };
  const ranked = clips.filter(c => c.rank);
  function change(key, value) {
    setDesign(previous => ({ ...previous, ranking: { ...rankingDefaults, ...previous.ranking, [key]: value } }));
  }
  return <div className="studio-tool-stack">
    <h3>Playback order</h3>
    <div className="studio-tool-actions">
      <button className="studio-button" disabled={!ranked.length} onClick={() => onOrder('countdown')}>Countdown</button>
      <button className="studio-button" disabled={!ranked.length} onClick={() => onOrder('ascending')}>Ascending</button>
      <button className="studio-button" disabled={!ranked.length} onClick={() => onOrder('shuffle')}>Shuffle</button>
    </div>
    {!clips.length && <p className="studio-muted">Import clips from Media.</p>}
    {clips.map((clip, index) => <div className={'studio-ranking-card' + (selectedId === clip.id ? ' is-selected' : '')} key={clip.id}
      draggable onDragStart={e => { setDragId(clip.id); e.dataTransfer.setData('text/plain', clip.id); }} onDragEnd={() => setDragId(null)}
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (dragId) onReorder(dragId, clip.id); setDragId(null); }}>
      <div className="studio-tool-row">
        <button className="studio-button" onClick={() => onSelect(clip.id)}>▶ {index+1}</button>
        <strong>{clip.label || assets.find(a => a.id === clip.assetId)?.name || 'Clip'}</strong>
        <small>{clipDuration(clip).toFixed(1)}s</small>
      </div>
      <div className="studio-tool-row">
        <button className="studio-button" disabled={!index} aria-label="Move earlier" onClick={() => onReorder(clip.id, clips[index-1].id)}>↑</button>
        <button className="studio-button" disabled={index === clips.length-1} aria-label="Move later" onClick={() => onReorder(clip.id, clips[index+1].id)}>↓</button>
        <select className="studio-input" aria-label="Clip role" value={clip.role || 'rank'} onChange={e => onPatch(clip.id, { role: e.target.value })}>
          <option value="rank">Ranked clip</option><option value="intro">Intro / cover</option><option value="outro">Outro</option>
        </select>
        {clip.rank && <select className="studio-input" aria-label="Rank number" value={clip.rank} onChange={e => onRank(clip.id, Number(e.target.value))}>
          {ranked.map((_, i) => <option value={i+1} key={i}>#{i+1}</option>)}
        </select>}
      </div>
      <input className="studio-input" aria-label="Rank label" placeholder="Rank label" maxLength={60} value={clip.label || ''} onChange={e => onPatch(clip.id, { label: e.target.value })}/>
      <input className="studio-input" aria-label="Clip caption" placeholder="Clip caption" maxLength={180} value={clip.caption || ''} onChange={e => onPatch(clip.id, { caption: e.target.value })}/>
    </div>)}
    <h3>Timing planner</h3>
    <label>Target duration (s)<input className="studio-input" type="number" min="1" max="600" value={target} onChange={e => setTarget(e.target.valueAsNumber)}/></label>
    <p className="studio-small">Current: {duration.toFixed(1)}s · Suggested per ranked clip: {ranked.length && Number.isFinite(target) ? Math.max(0, (target - clips.filter(c => !c.rank).reduce((sum,c) => sum+clipDuration(c),0))/ranked.length).toFixed(1) + 's' : '—'}</p>
    <h3>Ranking appearance</h3>
    <label>Title<input className="studio-input" maxLength={100} value={design.title} onChange={e => setDesign(previous => ({ ...previous, title: e.target.value }))}/></label>
    <label>Highlighted title line<input className="studio-input" maxLength={60} value={ranking.highlight} onChange={e => change('highlight', e.target.value)}/></label>
    <label>Font<select className="studio-input" value={ranking.font} onChange={e => change('font', e.target.value)}><option>sans-serif</option><option>serif</option><option>monospace</option></select></label>
    <label>Rank font size<input type="range" min="20" max="64" value={ranking.fontSize} onChange={e => change('fontSize', Number(e.target.value))}/></label>
    {['activeColor','hiddenColor','listColor'].map(key => <label className="studio-tool-row" key={key}>{key === 'activeColor' ? 'Active rank' : key === 'hiddenColor' ? 'Unrevealed rank' : 'Revealed rank'}<input type="color" value={ranking[key]} onChange={e => change(key, e.target.value)}/></label>)}
    <label>Video top ({ranking.videoTop}%)<input type="range" min="0" max={100-ranking.videoHeight} value={ranking.videoTop} onChange={e => change('videoTop', Number(e.target.value))}/></label>
    <label>Video height ({ranking.videoHeight}%)<input type="range" min="10" max={100-ranking.videoTop} value={ranking.videoHeight} onChange={e => change('videoHeight', Number(e.target.value))}/></label>
    <label>Rank list top ({ranking.listTop}%)<input type="range" min="0" max="90" value={ranking.listTop} onChange={e => change('listTop', Number(e.target.value))}/></label>
    <label className="studio-check"><input type="checkbox" checked={ranking.reveal} onChange={e => change('reveal', e.target.checked)}/> Reveal ranks as clips play</label>
  </div>;
}
