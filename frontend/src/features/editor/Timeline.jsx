import { clipDuration, timelineDuration } from './studio-tools.js';
export default function Timeline({ clips, assets, selectedId, onSelect, onMove, onRemove, onSplit, canSplit, caption, ranking }) {
  const duration = timelineDuration(clips);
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
                style={{ width: Math.max(100, Math.min(420, clipDuration(clip) * 35)) }} onClick={() => onSelect(clip.id)}>
                <small>{ranking && clip.rank ? "#" + clip.rank : String(index + 1).padStart(2, "0")} · {clipDuration(clip).toFixed(1)}s</small><strong title={asset?.name}>{clip.label || asset?.name || 'Media'}</strong>
              </button>;
            })}
          </div>
        </div>
        <div className="studio-track"><div className="studio-track-label">Captions</div><div className="studio-track-content">{caption && clips.length ? <div className="studio-caption-track">{caption}</div> : <span className="studio-track-empty">No global caption</span>}</div></div>
      </div>
    </section>
  );
}
