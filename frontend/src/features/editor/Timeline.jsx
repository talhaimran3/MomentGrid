import { useState } from 'react';
import { clipDuration, timelineDuration } from './studio-tools.js';

function clock(seconds) {
  const tenths = Math.round(seconds * 10);
  return Math.floor(tenths / 600) + ':' + ((tenths % 600) / 10).toFixed(1).padStart(4, '0');
}

export default function Timeline({ clips, assets, selectedId, onSelect, onMove, onRemove, onSplit, canSplit, onDownload, downloadDisabled, position, onSeek, caption, ranking }) {
  const [zoom, setZoom] = useState(1);
  const duration = timelineDuration(clips);
  const selectedIndex = clips.findIndex(clip => clip.id === selectedId);
  return (
    <section className="studio-timeline studio-panel" aria-label="Timeline">
      <div className="studio-timeline-toolbar">
        <div className="studio-panel-heading"><span className="studio-panel-mark">▤</span><h2>Timeline</h2><span className="studio-counter">{clock(position)} / {clock(duration)}</span></div>
        <div className="studio-timeline-actions">
          <button className="studio-button" disabled={!canSplit} onClick={onSplit} title="Split at playhead or choose a timestamp">✂ Split</button>
          <button className="studio-button" disabled={selectedIndex <= 0} onClick={() => onMove(-1)} title="Move selected clip earlier" aria-label="Move selected clip earlier">←</button>
          <button className="studio-button" disabled={selectedIndex < 0 || selectedIndex >= clips.length - 1} onClick={() => onMove(1)} title="Move selected clip later" aria-label="Move selected clip later">→</button>
          <button className="studio-button" disabled={selectedIndex < 0} onClick={onRemove}>Remove</button>
          <button className="studio-button studio-primary" disabled={selectedIndex < 0 || downloadDisabled} onClick={onDownload}>↓ Download clip</button>
        </div>
        <div className="studio-timeline-zoom">
          <button className="studio-button studio-icon-button" aria-label="Zoom out timeline" disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - .5))}>−</button>
          <input type="range" aria-label="Timeline zoom" min="1" max="8" step=".5" value={zoom} onChange={e => setZoom(Number(e.target.value))}/>
          <button className="studio-button studio-icon-button" aria-label="Zoom in timeline" disabled={zoom >= 8} onClick={() => setZoom(value => Math.min(8, value + .5))}>+</button>
        </div>
      </div>
      <div className="studio-timeline-scroll">
        <div className="studio-timeline-axis" style={{ width: zoom * 100 + '%' }}>
          <div className="studio-track studio-timeline-ruler"><div className="studio-track-label">Playhead</div>
            <input type="range" min="0" max={duration || 1} step="any" value={Math.min(position, duration)} disabled={!duration}
              aria-label="Timeline playhead" onChange={e => onSeek(Number(e.target.value))}/>
          </div>
          <div className="studio-track">
            <div className="studio-track-label">Video / image</div>
            <div className="studio-track-content studio-clip-track">
              {!clips.length && <span className="studio-track-empty">Add media to the timeline</span>}
              {clips.map((clip, index) => {
                const asset = assets.find(item => item.id === clip.assetId);
                return <button key={clip.id} aria-pressed={clip.id === selectedId} aria-label={'Select ' + (clip.label || asset?.name || 'clip') + ', ' + clipDuration(clip).toFixed(2) + ' seconds'}
                  className={'studio-timeline-clip ' + (clip.id === selectedId ? 'is-selected' : '')}
                  style={{ flex: '0 0 ' + clipDuration(clip) / duration * 100 + '%' }} onClick={() => onSelect(clip.id)}>
                  <small>{ranking && clip.rank ? "#" + clip.rank : String(index + 1).padStart(2, "0")} · {clipDuration(clip).toFixed(1)}s</small><strong title={asset?.name}>{clip.label || asset?.name || 'Media'}</strong>
                </button>;
              })}
            </div>
          </div>
          <div className="studio-track"><div className="studio-track-label">Captions</div><div className="studio-track-content">{caption && clips.length ? <div className="studio-caption-track">{caption}</div> : <span className="studio-track-empty">No global caption</span>}</div></div>
        </div>
      </div>
    </section>
  );
}
