import { useEffect, useRef, useState } from 'react';
import { getAIUsage, approvedTaskChain } from '../../api/ai.js';
import { rangesForInterval } from './studio-tools.js';

export default function ClippingTools({ assets, clips, selectedId, onSelect, onAddRanges, onExport, onScenes, onMoments, onRankSelected, busy, job, onError }) {
  const videos = assets.filter(a => a.kind === 'video');
  const [sourceId, setSourceId] = useState('');
  const source = videos.find(a => a.id === sourceId) || videos[0];
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(30);
  const [label, setLabel] = useState('');
  const [length, setLength] = useState(30);
  const [checked, setChecked] = useState([]);
  const [rights,setRights] = useState(false);
  const [chain,setChain] = useState([]);
  const [consent,setConsent] = useState(false);
  const [momentIds,setMomentIds] = useState([]);
  const [sceneIds, setSceneIds] = useState([]);
  const video = useRef(null);
  const rangePreview = useRef(false);
  useEffect(() => {
    setStart(0);
    setEnd(Math.min(source?.duration || 0, 30));
  }, [source?.id]);
  useEffect(() => { setSceneIds([]); setMomentIds([]); }, [job?.id]);
  useEffect(() => { setRights(false); setConsent(false); }, [source?.id,start,end]);
  async function loadChain() {
    setConsent(false);
    try { setChain(approvedTaskChain((await getAIUsage()).policy, 'moments')); }
    catch(e) { onError(e.message); }
  }
  const validRange = source && Number.isFinite(start) && Number.isFinite(end) &&
    start >= 0 && end <= source.duration + 0.001 && end - start >= 0.1;
  const chosen = clips.filter(c => checked.includes(c.id)).map(c => c.id);
  function add(ranges) {
    if (!source) return;
    onAddRanges(source.id, ranges, label);
    setLabel('');
  }
  function toggle(id) {
    setChecked(items => items.includes(id) ? items.filter(item => item !== id) : [...items, id]);
  }
  return <div className="studio-tool-stack">
    <h3>Extract moments</h3>
    {!source ? <p className="studio-muted">Import a source video in Media to begin.</p> : <>
      <label>Source video<select className="studio-input" value={source.id} onChange={e => setSourceId(e.target.value)}>
        {videos.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select></label>
      <video className="studio-source-preview" key={source.id} ref={video} src={source.url} controls playsInline preload="metadata"
        onTimeUpdate={() => { if (rangePreview.current && video.current.currentTime >= end) { video.current.pause(); rangePreview.current = false; } }}/>
      <small>Source duration: {Math.round(source.duration)}s</small>
      <div className="studio-field-row">
        <label>In (seconds)<input className="studio-input" type="number" min="0" max={source.duration} step=".1" value={start} onChange={e => setStart(e.target.valueAsNumber)}/></label>
        <label>Out (seconds)<input className="studio-input" type="number" min="0" max={source.duration} step=".1" value={end} onChange={e => setEnd(e.target.valueAsNumber)}/></label>
      </div>
      <div className="studio-tool-actions">
        <button className="studio-button" onClick={() => setStart(video.current.currentTime)}>Mark in</button>
        <button className="studio-button" onClick={() => setEnd(video.current.currentTime)}>Mark out</button>
        <button className="studio-button" disabled={!validRange} onClick={() => { rangePreview.current = true; video.current.currentTime = start; video.current.play().catch(e => onError(e.message)); }}>Preview range</button>
      </div>
      <label>Clip name<input className="studio-input" maxLength={60} value={label} onChange={e => setLabel(e.target.value)}/></label>
      <button className="studio-button studio-primary" disabled={!validRange || busy} onClick={() => add([{ start, end }])}>Add clip</button>
      <label>Fixed clip length (seconds)<input className="studio-input" type="number" min="1" max="600" value={length} onChange={e => setLength(e.target.valueAsNumber)}/></label>
      <button className="studio-button" disabled={!validRange || busy || !Number.isFinite(length) || length < 1 || Math.ceil((end-start)/length) > 20}
        onClick={() => add(rangesForInterval(start, end, length))}>Split range into clips</button>
      <button className="studio-button" disabled={!validRange || end-start < 1 || end-start > 600 || busy} onClick={() => onScenes({ sourceId: source.id, scanStart: start, scanEnd: end })}>Detect scenes in range</button>
      <h3>Suggest moments from speech</h3>
      <label className="studio-check"><input type="checkbox" checked={rights} onChange={e => setRights(e.target.checked)}/> I have permission to analyze this footage.</label>
      <button className="studio-button" onClick={loadChain}>Load approved free AI chain (optional)</button>
      {chain.map(item => <small key={item.provider+item.model}>{item.provider} · {item.model}</small>)}
      {!!chain.length && <label className="studio-check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/> Allow transcript excerpts to be sent to these models in order.</label>}
      <button className="studio-button" disabled={!rights || !validRange || end-start < 3 || end-start > 600 || busy} onClick={() => onMoments({sourceId:source.id,scanStart:start,scanEnd:end,rightsConfirmed:rights,consent,chain:consent ? chain : []})}>Analyze speech and suggest clips</button>
      <small className="studio-muted">Uses local Whisper and optional free text AI; face framing is a static suggestion sampled from the clip.</small>
      <small className="studio-muted">Scene scanning is limited to 10 minutes per job. It detects cuts, not viral potential.</small>
    </>}
    {job?.kind === 'scenes' && job.state === 'completed' && job.result?.sourceId === source?.id && <>
      <h3>Detected scenes</h3>
      {!job.result.scenes.length && <p>No scenes found.</p>}
      {job.result.scenes.map((scene, index) => <label className="studio-check" key={index}>
        <input type="checkbox" checked={sceneIds.includes(index)} onChange={() => setSceneIds(previous => previous.includes(index) ? previous.filter(i => i !== index) : [...previous, index])}/>
        {scene.start.toFixed(1)} – {scene.end.toFixed(1)}s
      </label>)}
      <button className="studio-button" disabled={!sceneIds.length || sceneIds.length > 20 || busy}
        onClick={() => { add(job.result.scenes.filter((_, index) => sceneIds.includes(index))); setSceneIds([]); }}>Add selected scenes</button>
    </>}
    {job?.kind === 'moments' && job.state === 'completed' && job.result?.sourceId === source?.id && <div className="studio-tool-stack">
      <h3>Suggested moments</h3><p>{job.result.rankingNote}</p>
      {job.result.attempts?.map((a,i) => <small key={i}>{i ? 'Fallback: ' : ''}{a.provider} · {a.model} · {a.status}</small>)}
      {!job.result.candidates.length && <p>No speech candidates found.</p>}
      {job.result.candidates.map(candidate => <label key={candidate.id} className="studio-check"><input type="checkbox" checked={momentIds.includes(candidate.id)} onChange={() => setMomentIds(previous => previous.includes(candidate.id) ? previous.filter(id => id!==candidate.id) : [...previous,candidate.id])}/><span>{candidate.start.toFixed(1)}–{candidate.end.toFixed(1)}s · {candidate.reason || candidate.text}{candidate.cropX != null && ' · face crop suggested'}</span></label>)}
      <button className="studio-button studio-primary" disabled={!momentIds.length || busy} onClick={() => { add(job.result.candidates.filter(c => momentIds.includes(c.id))); setMomentIds([]); }}>Add selected as compilation</button>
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
      <button className="studio-button studio-primary" disabled={busy || !chosen.length || chosen.length > 20} onClick={() => onExport(chosen)}>Export selected ({chosen.length})</button>
      <button className="studio-button" disabled={busy || !chosen.length || chosen.length > 20} onClick={() => onRankSelected(chosen)}>Use selected in Ranking Studio</button>
      <button className="studio-button" disabled={busy || !selectedId} onClick={() => onExport([selectedId])}>Export current clip</button>
    </>}
  </div>;
}
