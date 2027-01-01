import { useEffect, useRef } from 'react';
import { splitBoundary } from './studio-tools.js';

export default function ClipDialog({ dialog, setDialog, clip, asset, job, busy, error, onSplit, onDownload, onRefresh, onCancel }) {
  const element = useRef(null);
  useEffect(() => {
    element.current?.showModal();
  }, []);
  function change(key, value) {
    setDialog(previous => ({ ...previous, [key]: value }));
  }
  const splitting = dialog.kind === 'split';
  const file = job?.downloads?.find(item => item.id === dialog.clipId);
  const diagnostic = job?.result?.diagnostic;
  const diagnosticText = diagnostic ? ['Job: ' + job.id, 'Stage: ' + diagnostic.stage, 'Code: ' + diagnostic.code, diagnostic.detail].join('\n') : 'Job: ' + job?.id + '\nNo worker diagnostic recorded. Check the worker terminal.';
  const running = job && ['waiting', 'active'].includes(job.state);
  return <dialog ref={element} className="studio-clip-dialog" onCancel={event => { event.preventDefault(); if (!busy) setDialog(null); }} aria-labelledby="studio-dialog-title">
    <div className="studio-section-heading">
      <h2 id="studio-dialog-title">{splitting ? 'Split clip' : 'Download selected clip'}</h2>
      <button className="studio-button studio-icon-button" disabled={busy} aria-label="Close dialog" onClick={() => setDialog(null)}>×</button>
    </div>
    <p className="studio-selected-filename">{clip?.label || asset?.name || 'Clip'}</p>
    {splitting ? <>
      <label>Split at (seconds from clip start)
        <input autoFocus className="studio-input" type="number" min="0.01" max={(clip?.end - clip?.start - 0.01)} step="any"
          value={Number.isFinite(dialog.position) ? dialog.position : ''} onChange={e => change('position', e.target.valueAsNumber)}/>
      </label>
      <p className="studio-muted studio-small">Choose a point inside the clip. Both parts remain on the timeline.</p>
      <button className="studio-button studio-primary" disabled={splitBoundary(clip, dialog.position) === null} onClick={onSplit}>Split clip</button>
    </> : <>
      <label>Export style<select className="studio-input" value={dialog.exportStyle || 'styled'} disabled={Boolean(running || job?.state === 'completed') || busy} onChange={e => change('exportStyle', e.target.value)}>
        <option value="styled">Edited clip (without ranking graphics)</option>
        {asset?.kind === 'video' && <option value="original">Original framing & audio (trim only)</option>}
      </select></label>
      <p className="studio-muted studio-small">{dialog.exportStyle === 'original' ? 'Keeps the source aspect ratio and audio; ignores styling, speed and added tracks. Re-encoded at up to the selected resolution.' : 'Exports edits and overlapping tracks using the project canvas, without the ranking layout or graphics.'}</p>
      <div className="studio-field-row">
        <label>Format<select className="studio-input" value={dialog.format} disabled={Boolean(running || job?.state === 'completed') || busy} onChange={e => change('format', e.target.value)}>
          <option value="mp4">MP4 (H.264)</option><option value="webm">WebM (VP9)</option>
        </select></label>
        <label>Resolution<select className="studio-input" value={dialog.resolution} disabled={Boolean(running || job?.state === 'completed') || busy} onChange={e => change('resolution', Number(e.target.value))}>
          <option value={480}>480p</option><option value={720}>720p</option><option value={1080}>1080p</option>
        </select></label>
      </div>
      {error && <p className="studio-error" role="alert">{error}</p>}
      {busy && <p role="status">Saving project and preparing export…</p>}
      {job && <div className="studio-pending" role="status">
        <strong>Export: {job.state}</strong><progress max="100" value={job.progress || 0}/>
        {job.state === 'failed' && <div role="alert"><strong>Export error details</strong><textarea className="studio-input" aria-label="Export error details" readOnly rows={7} value={diagnosticText} onFocus={e=>e.target.select()}/><button className="studio-button" onClick={async e=>{const button=e.currentTarget;try{await navigator.clipboard.writeText(diagnosticText);button.textContent='Copied';}catch{button.textContent='Select and copy the error above';}}}>Copy error</button></div>}
        {job.state === 'waiting' && <button className="studio-button" onClick={onCancel}>Cancel queued export</button>}
        {file && <a className="studio-button studio-primary studio-download-link" href={file.url} download>Download {dialog.format.toUpperCase()} again</a>}
        {job.state === 'completed' && <button className="studio-button" onClick={onRefresh}>Refresh download link</button>}
        {['failed', 'cancelled'].includes(job.state) && <button className="studio-button" onClick={() => change('jobId', null)}>Try again</button>}
      </div>}
      {!job && <button className="studio-button studio-primary" disabled={busy || !clip} onClick={onDownload}>Export & download</button>}
      {running && <button className="studio-button" onClick={()=>setDialog(null)}>Minimize — continue editing</button>}
      {running && <small className="studio-muted">You can close this dialog and retrieve the file under Inspector → Export.</small>}
    </>}
  </dialog>;
}
