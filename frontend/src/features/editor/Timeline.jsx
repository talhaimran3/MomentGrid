export default function Timeline({ clips, assets, selectedId, onSelect, onMove, onRemove, onSplit, canSplit, caption }) {
  const duration = clips.reduce((sum, clip) => sum + clip.end - clip.start, 0);
  const selectedIndex = clips.findIndex(clip => clip.id === selectedId);
  return (
    <section className="studio-timeline studio-panel" aria-label="Timeline">
      <div className="studio-timeline-toolbar">
        <div className="studio-panel-heading"><span className="studio-panel-mark">▤</span><h2>Timeline</h2><span className="studio-counter">{clips.length} clips · {duration.toFixed(1)}s</span></div>
        <div className="studio-timeline-actions">
          <button className="studio-button" disabled={!canSplit} onClick={onSplit}>Split</button>
          <button className="studio-button" disabled={selectedIndex <= 0} onClick={() => onMove(-1)} title="Move selected clip earlier">← Move</button>
          <button className="studio-button" disabled={selectedIndex < 0 || selectedIndex >= clips.length - 1} onClick={() => onMove(1)} title="Move selected clip later">Move →</button>
          <button className="studio-button" disabled={selectedIndex < 0} onClick={onRemove}>Remove</button>
        </div>
      </div>
      <div className="studio-timeline-scroll">
        <div className="studio-track">
          <div className="studio-track-label">Video / image</div>
          <div className="studio-track-content studio-clip-track">
            {!clips.length && <span className="studio-track-empty">Add media to the timeline</span>}
            {clips.map((clip, index) => {
              const asset = assets.find(item => item.id === clip.assetId);
              return <button key={clip.id} aria-pressed={clip.id === selectedId} className={'studio-timeline-clip ' + (clip.id === selectedId ? 'is-selected' : '')}
                style={{ width: Math.max(100, Math.min(420, (clip.end - clip.start) * 35)) }} onClick={() => onSelect(clip.id)}>
                <small>{String(index + 1).padStart(2, '0')} · {(clip.end - clip.start).toFixed(1)}s</small><strong title={asset?.name}>{asset?.name || 'Media'}</strong>
              </button>;
            })}
          </div>
        </div>
        <div className="studio-track"><div className="studio-track-label">Captions</div><div className="studio-track-content">{caption && clips.length ? <div className="studio-caption-track">{caption}</div> : <span className="studio-track-empty">Manual caption preview</span>}</div></div>
        <div className="studio-track"><div className="studio-track-label">Voiceover</div><div className="studio-track-content"><span className="studio-track-empty">Not connected</span></div></div>
        <div className="studio-track"><div className="studio-track-label">Audio</div><div className="studio-track-content"><span className="studio-track-empty">Separate track pending</span></div></div>
      </div>
    </section>
  );
}
