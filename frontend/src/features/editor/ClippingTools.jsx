import { useEffect, useRef, useState } from 'react';
import { getAIUsage, approvedTaskChain } from '../../api/ai.js';
import { rangesForInterval } from './studio-tools.js';
import { watchVideoBoundary } from './preview-playback.js';

export default function ClippingTools({ assets, clips, selectedId, onSelect, onAddRanges, onExport, onScenes, onMoments, onRankSelected, onSaveGroup, groups = [], sourceIdOverride, busy, editBusy = busy, job, jobs = [], onCancel, onError, momentsOnly = false }) {
  const videos = assets.filter(a => a.kind === 'video');
  const [sourceId, setSourceId] = useState('');
  const source = videos.find(a => a.id === sourceId) || videos.find(a=>a.id===sourceIdOverride) || videos[0];
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(30);
  const [label, setLabel] = useState('');
  const [length, setLength] = useState(30);
  const [targetGroup,setTargetGroup] = useState('');
  const [checked, setChecked] = useState([]);
  const [exportStyle, setExportStyle] = useState('styled');
  const [rights,setRights] = useState(false);
  const [chain,setChain] = useState([]);
  const [consent,setConsent] = useState(false);
  const [momentIds,setMomentIds] = useState([]);
  const [sceneIds, setSceneIds] = useState([]);
  const video = useRef(null);
  const rangePreview = useRef(null);
  const stopRangeWatch = useRef(null);
  const momentJob = job?.kind === 'moments' && (!job.result?.sourceId || job.result.sourceId === source?.id)
    ? job
    : jobs.find(item => item.kind === 'moments' && item.result?.sourceId === source?.id);
  const momentActive = momentJob && !['completed', 'failed', 'cancelled'].includes(momentJob.state);
  const candidates = momentJob?.state === 'completed' && momentJob.result?.sourceId === source?.id
    ? momentJob.result.candidates || [] : [];
  useEffect(() => {
    setStart(0);
    setEnd(Math.min(source?.duration || 0, momentsOnly ? 600 : 30));
    rangePreview.current = null;
    return () => stopRangeWatch.current?.();
  }, [source?.id, momentsOnly]);
  useEffect(() => { setSceneIds([]); }, [job?.id, source?.id]);
  useEffect(() => { setMomentIds([]); }, [momentJob?.id, source?.id]);
  useEffect(() => { setRights(false); setConsent(false); }, [source?.id,start,end]);
  async function loadChain() {
    setConsent(false);
    try { setChain(approvedTaskChain((await getAIUsage()).policy, 'moments')); }
    catch(e) { setChain([]); onError(e.message); }
  }
  const validRange = source && Number.isFinite(start) && Number.isFinite(end) &&
    start >= 0 && end <= source.duration + 0.001 && end - start >= 0.1;
  const chosen = clips.filter(c => checked.includes(c.id)).map(c => c.id);
  function add(ranges) {
    if (!source) return;
    const added = onAddRanges(source.id, ranges, label);
    if (added) setLabel('');
    return added;
  }
  function previewRange(from, to) {
    const element = video.current;
    if (!element) return;
    rangePreview.current = to;
    element.currentTime = from;
    if (!element.paused) watchRange(element);
    element.play().catch(error => { if (video.current === element) onError(error.message); });
  }

  function stopRange(element) {
    if (element !== video.current || rangePreview.current === null || element.seeking) return;
    if (!element.ended && element.currentTime < rangePreview.current) return;
    rangePreview.current = null;
    element.pause();
  }

  function watchRange(element) {
    stopRangeWatch.current?.();
    if (rangePreview.current !== null) {
      stopRangeWatch.current = watchVideoBoundary(element, rangePreview.current, stopRange);
    }
  }

  function nextWindow() {
    if (!source || end >= source.duration) return;
    setStart(end);
    setEnd(Math.min(source.duration, end + 600));
  }

  function toggle(id) {
    setChecked(items => items.includes(id) ? items.filter(item => item !== id) : [...items, id]);
  }
  return <div className="studio-tool-stack">
    <h3>{momentsOnly ? 'AI moments' : 'Extract moments'}</h3>
    {momentsOnly && <p className="studio-muted studio-small">Find speech-based highlights in authorized video footage. Review suggested ranges before adding them to the timeline.</p>}
    {!source ? <p className="studio-muted">Import a source video in Media to begin.</p> : <>
      <label>Source video<select className="studio-input" value={source.id} onChange={e => setSourceId(e.target.value)}>
        {videos.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select></label>
      <video className="studio-source-preview" key={source.id} ref={video} src={source.url} controls playsInline preload="metadata"
        onPlay={event => watchRange(event.currentTarget)} onPause={() => stopRangeWatch.current?.()}
        onTimeUpdate={event => stopRange(event.currentTarget)} onEnded={event => stopRange(event.currentTarget)}/>
      <small>Source duration: {Math.round(source.duration)}s</small>
      <div className="studio-field-row">
        <label>In (seconds)<input className="studio-input" type="number" min="0" max={source.duration} step=".1" value={start} onChange={e => setStart(e.target.valueAsNumber)}/></label>
        <label>Out (seconds)<input className="studio-input" type="number" min="0" max={source.duration} step=".1" value={end} onChange={e => setEnd(e.target.valueAsNumber)}/></label>
      </div>
      <div className="studio-tool-actions">
        <button className="studio-button" onClick={() => setStart(video.current.currentTime)}>Mark in</button>
        <button className="studio-button" onClick={() => setEnd(video.current.currentTime)}>Mark out</button>
        <button className="studio-button" disabled={!validRange} onClick={() => previewRange(start, end)}>Preview range</button>
      </div>
      {momentsOnly && <div className="studio-tool-actions">
        <button className="studio-button" disabled={busy || !Number.isFinite(start) || start < 0 || start >= source.duration} onClick={() => setEnd(Math.min(source.duration, start + 600))}>Scan up to 10 min</button>
        <button className="studio-button" disabled={busy || !validRange || end >= source.duration} onClick={nextWindow}>Next 10 min</button>
      </div>}
      {!momentsOnly && <>
      <label>Clip name<input className="studio-input" maxLength={60} value={label} onChange={e => setLabel(e.target.value)}/></label>
      <button className="studio-button studio-primary" disabled={!validRange || editBusy} onClick={() => add([{ start, end }])}>Add clip</button>
      <label>Fixed clip length (seconds)<input className="studio-input" type="number" min="1" max="600" value={length} onChange={e => setLength(e.target.valueAsNumber)}/></label>
      <button className="studio-button" disabled={!validRange || editBusy || !Number.isFinite(length) || length < 1 || Math.ceil((end-start)/length) > 20}
        onClick={() => add(rangesForInterval(start, end, length))}>Split range into clips</button>
      <button className="studio-button" disabled={!validRange || end-start < 1 || end-start > 600 || busy} onClick={() => onScenes({ sourceId: source.id, scanStart: start, scanEnd: end })}>Detect scenes in range</button>
      </>}
      <h3>Suggest moments from speech</h3>
      <label className="studio-check"><input type="checkbox" checked={rights} onChange={e => setRights(e.target.checked)}/> I have permission to analyze this footage.</label>
      <button className="studio-button" onClick={loadChain}>Load approved free AI chain (optional)</button>
      {chain.map(item => <small key={item.provider+item.model}>{item.provider} · {item.model}</small>)}
      {!!chain.length && <label className="studio-check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/> Allow transcript excerpts to be sent to these models in order.</label>}
      <button className="studio-button studio-primary" disabled={!rights || !validRange || end-start < 3 || end-start > 600 || busy} onClick={() => onMoments({sourceId:source.id,scanStart:start,scanEnd:end,rightsConfirmed:rights,consent,chain:consent ? chain : []})}>Analyze speech and suggest clips</button>
      <small className="studio-muted">Uses worker-side Whisper and optional free text AI. Face framing is a static suggestion, not continuous tracking. Footage without speech may produce no candidates.</small>
      <small className="studio-muted">Analysis is limited to 10 minutes per job. It does not verify viral potential.</small>
    </>}
    {!momentsOnly && job?.kind === 'scenes' && job.state === 'completed' && job.result?.sourceId === source?.id && <>
      <h3>Detected scenes</h3>
      {!job.result.scenes.length && <p>No scenes found.</p>}
      {job.result.scenes.map((scene, index) => <label className="studio-check" key={index}>
        <input type="checkbox" checked={sceneIds.includes(index)} onChange={() => setSceneIds(previous => previous.includes(index) ? previous.filter(i => i !== index) : [...previous, index])}/>
        {scene.start.toFixed(1)} – {scene.end.toFixed(1)}s
      </label>)}
      <button className="studio-button" disabled={!sceneIds.length || sceneIds.length > 20 || editBusy}
        onClick={() => { if (add(job.result.scenes.filter((_, index) => sceneIds.includes(index)))) setSceneIds([]); }}>Add selected scenes</button>
    </>}
    {momentActive && <div className="studio-tool-stack" role="status">
      <h3>{momentJob.state === 'waiting' ? 'Queued for worker' : 'Analyzing speech'}</h3>
      <progress max={100} value={momentJob.progress || 0}/>
      <small>{momentJob.progress || 0}% · The media worker processes the selected range. Active jobs must finish before starting another.</small>
      {momentJob.state === 'waiting' && job?.id === momentJob.id && onCancel && <button className="studio-button" onClick={onCancel}>Cancel analysis</button>}
    </div>}
    {momentJob?.state === 'failed' && <p className="studio-error" role="alert">{momentJob.result?.diagnostic?.detail || 'Moment analysis failed. Check worker connections.'}</p>}
    {momentJob?.state === 'cancelled' && <p className="studio-muted">Moment analysis cancelled.</p>}
    {momentJob?.state === 'completed' && momentJob.result?.sourceId === source?.id && <div className="studio-tool-stack">
      <h3>Suggested moments ({candidates.length})</h3><p>{momentJob.result.rankingNote}</p>
      {momentJob.result.attempts?.map((a,i) => <small key={i}>{i ? 'Fallback: ' : ''}{a.provider} · {a.model} · {a.status}</small>)}
      {!candidates.length && <p>No speech candidates found. Try a different range or use scene detection in Clipping.</p>}
      {candidates.map(candidate => <div key={candidate.id} className="studio-tool-stack">
        <label className="studio-check"><input type="checkbox" checked={momentIds.includes(candidate.id)} onChange={() => setMomentIds(previous => previous.includes(candidate.id) ? previous.filter(id => id !== candidate.id) : [...previous,candidate.id])}/>
          <span>{candidate.start.toFixed(1)}–{candidate.end.toFixed(1)}s · {candidate.reason || candidate.text}{candidate.cropX != null && ' · face crop suggested'}</span>
        </label>
        {candidate.reason && <small>{candidate.text}</small>}
        <button className="studio-button" onClick={() => previewRange(candidate.start, candidate.end)}>Preview moment</button>
      </div>)}
      {!!candidates.length && <div className="studio-tool-actions">
        <button className="studio-button" onClick={() => setMomentIds(candidates.slice(0,20).map(candidate => candidate.id))}>Select up to 20</button>
        <button className="studio-button" onClick={() => setMomentIds([])}>Clear</button>
      </div>}
      <button className="studio-button studio-primary" disabled={!momentIds.length || momentIds.length > 20 || editBusy} onClick={() => {
        if (add(candidates.filter(candidate => momentIds.includes(candidate.id)))) setMomentIds([]);
      }}>Add selected to timeline ({momentIds.length})</button>
    </div>}
    <h3>Extracted clips</h3>
    {!clips.length && <p className="studio-muted">Add ranges to build your clip list.</p>}
    {clips.map((clip, index) => <div key={clip.id} className="studio-tool-row">
      <input type="checkbox" aria-label={'Select clip ' + (index+1) + ' for batch export'} checked={checked.includes(clip.id)} onChange={() => toggle(clip.id)}/>
      <button className="studio-button" aria-pressed={selectedId === clip.id} onClick={() => onSelect(clip.id)}>{clip.label || 'Clip ' + (index+1)}</button>
      <small>{clip.start.toFixed(1)}–{clip.end.toFixed(1)}s</small>
    </div>)}
    {!!clips.length && <>
      <div className="studio-tool-actions">
        <button className="studio-button" onClick={() => setChecked(clips.slice(0,20).map(c => c.id))}>Select up to 20</button>
        <button className="studio-button" onClick={() => setChecked([])}>Clear</button>
      </div>
      <label>Export style<select className="studio-input" value={exportStyle} onChange={e => setExportStyle(e.target.value)}>
        <option value="styled">Edited clips</option><option value="original">Original framing & audio (trim only)</option>
      </select></label>
      <button className="studio-button studio-primary" disabled={busy || !chosen.length || chosen.length > 20 || (exportStyle === 'original' && chosen.some(id => assets.find(a => a.id === clips.find(c => c.id === id)?.assetId)?.kind !== 'video'))} onClick={() => onExport(chosen, exportStyle)}>Export selected ({chosen.length})</button>
      <button className="studio-button" disabled={editBusy || !chosen.length || chosen.length > 20} onClick={() => onRankSelected(chosen)}>Replace current timeline with selected ranks</button>
      {onSaveGroup && <><label>Add selected clips to<select className="studio-input" value={targetGroup} onChange={e=>setTargetGroup(e.target.value)}><option value="">New ranking group</option>{groups.map(group=><option key={group.id} value={group.id}>{group.name}</option>)}</select></label><button className="studio-button" disabled={editBusy||!chosen.length||chosen.length>20} onClick={()=>onSaveGroup(chosen,targetGroup)}>Save selected to group ({chosen.length})</button></>}
      <button className="studio-button" disabled={busy || !selectedId || (exportStyle === 'original' && assets.find(a => a.id === clips.find(c => c.id === selectedId)?.assetId)?.kind !== 'video')} onClick={() => onExport([selectedId], exportStyle)}>Export current clip</button>
    </>}
  </div>;
}
