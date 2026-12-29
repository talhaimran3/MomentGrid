export default function TrackEditor({ tracks, setTracks, assets, duration, position, compact = false }) {
  function add(kind) {
    const asset = assets.find(a => a.kind === 'audio');
    const audio = ['Audio', 'Voiceover'].includes(kind);
    if (audio && !asset) return;
    const start = Math.min(position, Math.max(0, duration - 0.1));
    const end = Math.min(duration, start + (audio ? asset.duration : 3));
    if (end <= start) return;
    setTracks(items => [...items, { id: crypto.randomUUID(), kind, start, end,
      ...(audio ? { assetId: asset.id, offset: 0, volume: 100 } : { text: '' }) }]);
  }
  function change(id, patch) {
    setTracks(items => items.map(t => t.id === id ? { ...t, ...patch } : t));
  }
  return <section className="studio-panel studio-extra-tracks">
    {!compact&&<div className="studio-panel-heading"><h2>Tracks</h2><span className="studio-counter">{tracks.length}</span></div>}
    {['Captions', 'Overlay', 'Voiceover', 'Audio'].filter(kind=>!compact||tracks.some(t=>t.kind===kind)).map(kind => <div key={kind} className="studio-track-editor">
      <div className="studio-track-heading"><strong>{kind}</strong><button hidden={compact} className="studio-button" disabled={!duration || (['Audio','Voiceover'].includes(kind) && !assets.some(a => a.kind === 'audio'))} onClick={() => add(kind)}>+ Add</button></div>
      {tracks.filter(t => t.kind === kind).map(track => {
        const audio = ['Audio', 'Voiceover'].includes(kind);
        const asset = assets.find(a => a.id === track.assetId);
        return <div className="studio-track-fields" key={track.id}>
          {audio ? <select aria-label={kind + ' source'} className="studio-input" value={track.assetId} onChange={e => {
            const source = assets.find(a => a.id === e.target.value);
            change(track.id, { assetId: source.id, offset: 0, end: Math.min(track.end, track.start + source.duration) });
          }}>{assets.filter(a => a.kind === 'audio').map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select> :
          <input className="studio-input" aria-label={kind + ' text'} maxLength={180} value={track.text} onChange={e => change(track.id, { text: e.target.value })}/>}
          <label>Start<input className="studio-input" type="number" min="0" step=".1" value={track.start} onChange={e => { const value = e.target.valueAsNumber; if (value >= 0 && value < track.end && (!audio || track.end - value + track.offset <= asset.duration)) change(track.id, { start: value }); }}/></label>
          <label>End<input className="studio-input" type="number" step=".1" value={track.end} onChange={e => { const value = e.target.valueAsNumber; if (value > track.start && value <= duration && (!audio || value - track.start + track.offset <= asset.duration)) change(track.id, { end: value }); }}/></label>
          {audio && <><label>Source offset<input className="studio-input" type="number" min="0" step=".1" value={track.offset} onChange={e => { const value = e.target.valueAsNumber; if (value >= 0 && value + track.end - track.start <= asset.duration) change(track.id, { offset: value }); }}/></label>
          <label>Volume<input type="range" min="0" max="100" value={track.volume} onChange={e => change(track.id, { volume: Number(e.target.value) })}/></label></>}
          <button className="studio-button" onClick={() => setTracks(items => items.filter(t => t.id !== track.id))}>Remove</button>
        </div>;
      })}
      <div hidden={compact} className="studio-track-strip">{tracks.filter(t => t.kind === kind).map(t => <span key={t.id} title={t.text || assets.find(a => a.id === t.assetId)?.name} style={{ left: 100 * t.start / (duration || 1) + '%', width: 100 * (t.end-t.start) / (duration || 1) + '%' }}/>)}</div>
    </div>)}
  </section>;
}
