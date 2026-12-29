import { useRef, useState } from 'react';

const TABS = ['Media', 'AI moments', 'Scenes', 'Script', 'Voiceover', 'Ranking'];
const descriptions = {
  'AI moments': 'AI moment selection is not connected to Studio yet.',
  Scenes: 'PySceneDetect is available on the worker, but scene results are not connected to this editor.',
  Voiceover: 'Import a recorded voiceover as an audio file, then add a Voiceover track below.'
};

export default function MediaPanel({ assets, onImport, onAdd, mode, script, setScript, onError }) {
  const [tab, setTab] = useState('Media');
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);

  function importFiles(files) {
    if (files.length) {
      setTab('Media');
      onImport(Array.from(files)).catch(() => onError('Could not read the selected media.'));
    }
  }

  return (
    <aside className="studio-panel studio-library" aria-label="Media and content tools">
      <div className="studio-panel-heading"><span className="studio-panel-mark">▦</span><h2>Content</h2><span className="studio-counter">{assets.length}</span></div>
      <div className="studio-tabs studio-library-tabs" aria-label="Content tools">
        {TABS.map(item => <button key={item} className={tab === item ? 'is-active' : ''} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}
      </div>
      <div className="studio-panel-body">
        {tab === 'Media' && <>
          <input ref={input} type="file" multiple accept="video/*,image/*,audio/*" hidden onChange={event => { importFiles(event.target.files); event.target.value = ''; }} />
          <button className={'studio-drop ' + (dragging ? 'is-dragging' : '')} onClick={() => input.current.click()}
            onDragOver={event => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => { event.preventDefault(); setDragging(false); importFiles(event.dataTransfer.files); }}>
            <span className="studio-upload-icon" aria-hidden="true">↑</span>
            <strong>Import media</strong>
            <small>Drag files here or browse</small>
          </button>
          <p className="studio-muted studio-small">Video and images enter the timeline. Audio is available for separate tracks. Save project uploads media to private storage.</p>
          <div className="studio-section-heading"><h3>Media library</h3><span>{assets.length} files</span></div>
          {!assets.length && <p className="studio-empty-small">Import your approved footage to begin.</p>}
          <div className="studio-assets">
            {assets.map(asset => <article key={asset.id} className="studio-asset">
              <div className="studio-asset-thumb">{asset.kind === 'image' ? <img src={asset.url} alt="" /> : asset.kind === 'audio' ? <span>♪</span> : <video src={asset.url} preload="metadata" muted playsInline />}</div>
              <div className="studio-asset-info"><strong title={asset.name}>{asset.name}</strong><small>{asset.kind} · {Math.round(asset.duration * 10) / 10}s</small></div>
              <button className="studio-button studio-icon-button" onClick={() => onAdd(asset.id)} aria-label={'Add ' + asset.name + ' to timeline'} title="Add to timeline">+</button>
            </article>)}
          </div>
        </>}
        {tab === 'Script' && <>
          <h3>Script notes</h3>
          <textarea className="studio-input" rows={10} placeholder="Write your narration or content outline…" value={script} onChange={event => setScript(event.target.value)} />
          <p className="studio-muted studio-small">{script.trim() ? script.trim().split(/\s+/).length : 0} words · Local notes only</p>
        </>}
        {tab === 'Ranking' && <>
          <h3>Ranking videos</h3>
          <p className="studio-muted">Use the Ranking Videos creation mode to display clip positions in the preview. Reorder clips in the timeline.</p>
          <p className="studio-small">{mode === 'Ranking Videos' ? 'Ranking mode is active.' : 'Select Ranking Videos in the top bar.'}</p>
        </>}
        {descriptions[tab] && <div className="studio-pending"><strong>{tab}</strong><p>{descriptions[tab]}</p><a href="/connections">Check worker connections</a></div>}
      </div>
    </aside>
  );
}
