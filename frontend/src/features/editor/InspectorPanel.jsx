import { useState } from 'react';

const TABS = ['Clip', 'Text', 'Canvas', 'Audio', 'Branding', 'Export'];
const COLORS = ['#ffffff', '#ffe06b', '#52dbd4', '#ff8b9b', '#111820'];

export default function InspectorPanel({ asset, clip, updateClip, patchClip, mode, design, setDesign, resolution, setResolution, onExport, onDownload, onTranscribe, busy, job, jobs = [], onJobSelect, onRefreshJob, onApply, onCancel }) {
  const [tab, setTab] = useState('Clip');
  function change(key, value) {
    setDesign(previous => ({ ...previous, [key]: value }));
  }
  return (
    <aside className="studio-panel studio-inspector" aria-label="Clip customization">
      <div className="studio-panel-heading"><span className="studio-panel-mark">☷</span><h2>Inspector</h2></div>
      <div className="studio-tabs" aria-label="Inspector tools">
        {TABS.map(item => <button key={item} aria-pressed={tab === item} className={tab === item ? 'is-active' : ''} onClick={() => setTab(item)}>{item}</button>)}
      </div>
      <div className="studio-panel-body">
        {tab === 'Clip' && <>
          <h3>Clip timing</h3>
          {!clip ? <p className="studio-empty-small">Select a timeline clip to adjust timing.</p> : <>
            <p className="studio-selected-filename">{asset?.name}</p>
            <label>Clip name<input className="studio-input" maxLength={60} value={clip.label || ""} onChange={e => patchClip(clip.id, { label: e.target.value })}/></label>
            <label>Clip caption<input className="studio-input" maxLength={180} value={clip.caption || ""} onChange={e => patchClip(clip.id, { caption: e.target.value })}/></label>
            <div className="studio-field-row">
              <label>Start (s)<input className="studio-input" type="number" min="0" max={clip.end - 0.1} step=".1" value={Math.round(clip.start * 10) / 10} onChange={event => updateClip('start', event.target.valueAsNumber)} /></label>
              <label>End (s)<input className="studio-input" type="number" min={clip.start + 0.1} max={asset.duration} step=".1" value={Math.round(clip.end * 10) / 10} onChange={event => updateClip('end', event.target.valueAsNumber)} /></label>
            </div>
            <div className="studio-information"><span>Clip duration</span><strong>{((clip.end - clip.start)/(clip.speed || 1)).toFixed(1)}s</strong></div>
          </>}
          {clip && <>
          <label>Speed<select className="studio-input" value={clip.speed || 1} onChange={e => patchClip(clip.id, { speed: Number(e.target.value) })}>
            {[0.5,0.75,1,1.25,1.5,2].map(value => <option key={value} value={value}>{value}×</option>)}
          </select></label>
          <label>Clip volume ({clip.volume ?? 100}%)<input type="range" min="0" max="100" value={clip.volume ?? 100} onChange={e => patchClip(clip.id, { volume: Number(e.target.value) })}/></label>
          <label>Clip fit<select className="studio-input" value={clip.fit || ''} onChange={e => patchClip(clip.id, { fit: e.target.value || undefined })}>
            <option value="">Use canvas setting</option><option value="contain">Fit</option><option value="cover">Crop</option></select></label>
          <label>Zoom ({(clip.zoom || 1).toFixed(1)}×)<input type="range" min="1" max="2" step=".1" value={clip.zoom || 1} onChange={e => patchClip(clip.id, { zoom: Number(e.target.value) })}/></label>
          <label>Horizontal crop<input type="range" min="0" max="100" value={clip.cropX ?? 50} onChange={e => patchClip(clip.id, { cropX: Number(e.target.value) })}/></label>
          <label>Vertical crop<input type="range" min="0" max="100" value={clip.cropY ?? 50} onChange={e => patchClip(clip.id, { cropY: Number(e.target.value) })}/></label>
          <label className="studio-check"><input type="checkbox" checked={Boolean(clip.fade)} onChange={e => patchClip(clip.id, { fade: e.target.checked })}/> Fade in and out</label>
          </>}
          <h3>Frame</h3><label>Fit<select className="studio-input" value={design.fit} onChange={event => change('fit', event.target.value)}><option value="contain">Fit entire image</option><option value="cover">Fill canvas / crop</option></select></label>
        </>}
        {tab === 'Text' && <>
          <h3>Titles & captions</h3>
          <label>Title<input className="studio-input" value={design.title} maxLength={100} placeholder="Enter title" onChange={event => change('title', event.target.value)} /></label>
          <label>Caption<textarea className="studio-input" value={design.caption} maxLength={180} rows={3} placeholder="Enter preview caption" onChange={event => change('caption', event.target.value)} /></label>
          <label className="studio-range-label"><span>Text size</span><strong>{design.fontSize}px</strong><input type="range" min="24" max="96" value={design.fontSize} onChange={event => change('fontSize', Number(event.target.value))}/></label>
          <label>Text color</label>
          <div className="studio-color-row">{COLORS.map(color => <button aria-label={'Text color ' + color} aria-pressed={design.textColor === color} key={color} style={{background: color}} className={'studio-color ' + (design.textColor === color ? 'is-selected' : '')} onClick={() => change('textColor', color)}/>)}<input type="color" aria-label="Custom text color" value={design.textColor} onChange={event => change('textColor', event.target.value)} /></div>
          <p className="studio-muted studio-small">Titles, captions and overlays are included in the rendered video.</p><button className="studio-button" disabled={busy || asset?.kind !== "video"} onClick={onTranscribe}>Transcribe selected clip</button>
        </>}
        {tab === 'Canvas' && <>
          <h3>Canvas settings</h3>
          <label>Aspect ratio<select className="studio-input" value={design.ratio} onChange={event => change('ratio', event.target.value)}><option value="9:16">9:16 · Vertical</option><option value="16:9">16:9 · Landscape</option><option value="1:1">1:1 · Square</option></select></label>
          <label>Background <input className="studio-color-input" type="color" value={design.background} onChange={event => change('background', event.target.value)}/></label>
          <label>Video fit<select className="studio-input" value={design.fit} onChange={event => change('fit', event.target.value)}><option value="contain">Contain</option><option value="cover">Fill</option></select></label>
        </>}
        {tab === 'Audio' && <>
          <h3>Video audio</h3>
          <label className="studio-check"><input type="checkbox" checked={design.muted} onChange={event => change('muted', event.target.checked)}/> Mute video</label>
          <label className="studio-range-label"><span>Volume</span><strong>{design.volume}%</strong><input type="range" min="0" max="100" value={design.volume} onChange={event => change('volume', Number(event.target.value))}/></label>
          <p className="studio-muted studio-small">Import audio and edit its timing and volume in Tracks.</p>
        </>}
        {tab === 'Branding' && <>
          <h3>Watermark</h3>
          <label>Text<input className="studio-input" placeholder="@yourhandle" value={design.watermark} maxLength={50} onChange={event => change('watermark', event.target.value)}/></label>
          <p className="studio-muted studio-small">Text watermark appears in the preview and export.</p>
        </>}
        {tab === 'Export' && <>
          <h3>Export video</h3>
          <label>Resolution<select className="studio-input" value={resolution} onChange={e => setResolution(Number(e.target.value))}><option value={720}>720p</option><option value={1080}>1080p</option></select></label>
          <button className="studio-button studio-primary" disabled={busy || !clip} onClick={onDownload}>Download selected clip</button>
          {mode !== "AI Clipping" && <button className="studio-button" disabled={busy || !clip} onClick={onExport}>Export entire timeline (MP4)</button>}
          <p className="studio-muted studio-small">Uses your configured FFmpeg worker. No paid AI API.</p>
        </>}
        {jobs.length > 0 && <label>Previous processing jobs<select className="studio-input" value={job?.id || ''} disabled={busy} onChange={e => onJobSelect(jobs.find(j => j.id === e.target.value))}>
          {job && !jobs.some(j => j.id === job.id) && <option value={job.id}>{job.kind} · {job.state}</option>}
          {jobs.map(j => <option key={j.id} value={j.id}>{j.kind} · {j.state} · {j.createdAt ? new Date(j.createdAt).toLocaleString() : 'Current'}</option>)}
        </select></label>}
        {job && <div className="studio-pending" role="status"><strong>{job.kind}: {job.state}</strong><progress max="100" value={job.progress || 0}/>{job.state === 'failed' && <p>Processing failed. Check worker setup and retry from the relevant tab.</p>}
          {job.state === 'waiting' && <button className="studio-button" onClick={onCancel}>Cancel queued job</button>}
          {job.downloads?.map(file => <a className="studio-download-link" key={file.id} href={file.url} target="_blank" rel="noreferrer">Download {file.label}</a>)}
          {job.zipUrl && <a className="studio-download-link" href={job.zipUrl} target="_blank" rel="noreferrer">Download all clips (ZIP)</a>}
          {job.kind === 'extract' && job.state === 'completed' && !job.zipUrl && job.downloads?.length > 1 && <small>ZIP skipped to stay within project storage allowance. Individual downloads are available.</small>}
          {job.kind === 'scenes' && job.state === 'completed' && <p>{job.result?.scenes?.length || 0} scenes detected. Open Clipping to review.</p>}
          {job.state === 'completed' && ['extract','render'].includes(job.kind) && <button className="studio-button" onClick={onRefreshJob}>Refresh download links</button>}
          {job.downloadUrl && <a href={job.downloadUrl} target="_blank" rel="noreferrer">Download MP4</a>}
          {job.kind === 'transcription' && job.state === 'completed' && <button className="studio-button" onClick={onApply}>Add word captions</button>}
        </div>}
      </div>
    </aside>
  );
}
