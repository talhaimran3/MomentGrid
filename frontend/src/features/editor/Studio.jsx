import { useEffect, useRef, useState } from 'react';
import StudioLayout from '../../layouts/StudioLayout.jsx';
import { useSearchParams } from 'react-router-dom';
import StudioToolbar, { MODES } from './StudioToolbar.jsx';
import MediaPanel from './MediaPanel.jsx';
import VideoPreview from './VideoPreview.jsx';
import InspectorPanel from './InspectorPanel.jsx';
import Timeline from './Timeline.jsx';
import './studio.css';
import { createProject, loadProject, saveProject, uploadAsset, startJob, getJob, cancelJob } from '../../api/studio.js';
import TrackEditor from './TrackEditor.jsx';

const initialDesign = {
  ratio: '9:16', fit: 'contain', background: '#10151d', title: '', caption: '',
  fontSize: 48, textColor: '#ffffff', watermark: '', volume: 100, muted: false
};

function getDuration(url, kind) {
  return new Promise((resolve, reject) => {
    const media = document.createElement(kind === 'audio' ? 'audio' : 'video');
    function finish(error) {
      clearTimeout(timer);
      const duration = media.duration;
      media.onloadedmetadata = null;
      media.onerror = null;
      media.removeAttribute('src');
      media.load();
      if (error || !Number.isFinite(duration) || duration <= 0) reject(new Error('Unsupported video'));
      else resolve(duration);
    }
    const timer = setTimeout(() => finish(true), 10000);
    media.preload = 'metadata';
    media.onloadedmetadata = () => finish(false);
    media.onerror = () => finish(true);
    media.src = url;
  });
}

function newClip(asset) {
  return { id: crypto.randomUUID(), assetId: asset.id, start: 0, end: asset.duration };
}

export default function Studio() {
  const [name, setName] = useState('Untitled project');
  const [params, setParams] = useSearchParams();
  const [projectId, setProjectId] = useState(params.get('project'));
  const [loading, setLoading] = useState(Boolean(params.get('project')));
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [tracks, setTracks] = useState([]);
  const [job, setJob] = useState(null);
  const [resolution, setResolution] = useState(720);
  const [processing, setProcessing] = useState(false);
  const [initialMode] = useState(() => MODES.includes(params.get('mode')) ? params.get('mode') : MODES[0]);
  const [mode, setMode] = useState(initialMode);
  const [assets, setAssets] = useState([]);
  const [history, setHistory] = useState({ past: [], present: [], future: [] });
  const [selectedId, setSelectedId] = useState(null);
  const [position, setPosition] = useState(0);
  const [script, setScript] = useState('');
  const [design, setDesign] = useState(initialDesign);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const urls = useRef(new Set());
  const clips = history.present;
  const selected = clips.find(clip => clip.id === selectedId) || clips[0];
  const asset = assets.find(item => item.id === selected?.assetId);
  const selectedIndex = clips.findIndex(clip => clip.id === selected?.id);
  const duration = clips.reduce((total, clip) => total + clip.end - clip.start, 0);
  const snapshot = { name, mode, script, design, clips, tracks, assets: assets.map(({ id, name, kind, duration }) => ({ id, name, kind, duration })) };
  const serialized = JSON.stringify(snapshot);
  const hasDraft = savedSnapshot ? serialized !== savedSnapshot : tracks.length > 0 || assets.length > 0 || script !== '' || name !== 'Untitled project' ||
    mode !== initialMode || Object.keys(initialDesign).some(key => design[key] !== initialDesign[key]);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    loadProject(projectId).then(doc => {
      if (!active) return;
      const { assets: loaded, jobs, ...data } = doc;
      setName(data.name); setMode(data.mode); setScript(data.script); setDesign(data.design);
      setHistory({ past: [], present: data.clips, future: [] });
      setTracks(data.tracks); setAssets(loaded);
      setSavedSnapshot(JSON.stringify({ name: data.name, mode: data.mode, script: data.script,
        design: data.design, clips: data.clips, tracks: data.tracks,
        assets: loaded.map(({ id, name, kind, duration }) => ({ id, name, kind, duration })) }));
      if (jobs?.length) setJob(jobs[0]);
    }).catch(e => { if (active) { setError(e.message); setLoadFailed(true); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // Only load the project identified when Studio first opens.
  }, []);
  useEffect(() => {
    if (!job?.id || !projectId || ['completed', 'failed', 'cancelled'].includes(job.state) && job.downloadUrl) return;
    let stopped = false;
    let timer;
    async function poll() {
      try {
        const next = await getJob(projectId, job.id);
        if (stopped) return;
        setJob(next);
        if (!['completed', 'failed', 'cancelled'].includes(next.state)) timer = setTimeout(poll, 3000);
      } catch (e) { if (!stopped) { setError(e.message); timer = setTimeout(poll, 5000); } }
    }
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [job?.id, projectId]);

  useEffect(() => {
    if (!projectId || loadFailed) return;
    const timer = setInterval(() => {
      loadProject(projectId).then(data => {
        setAssets(previous => previous.map(a => a.file ? a : { ...a, url: data.assets.find(item => item.id === a.id)?.url || a.url }));
      }).catch(e => setError(e.message));
    }, 12 * 60 * 1000);
    return () => clearInterval(timer);
  }, [projectId, loadFailed]);

  async function persist() {
    if (loadFailed) throw new Error('Reload the project before saving.');
    if (loading || saving || importing) throw new Error('Wait for the current operation.');
    setSaving(true);
    setError('');
    try {
      let id = projectId;
      if (!id) {
        const created = await createProject({ ...snapshot, assets: [], clips: [], tracks: [] });
        id = created.id;
        setProjectId(id);
        setParams(previous => { const next = new URLSearchParams(previous); next.set('project', id); return next; }, { replace: true });
      }
      for (const asset of assets) if (asset.file && !asset.uploaded) {
        await uploadAsset(id, asset);
        setAssets(previous => previous.map(a => a.id === asset.id ? { ...a, uploaded: true } : a));
      }
      await saveProject(id, snapshot);
      setSavedSnapshot(serialized);
      return id;
    } finally { setSaving(false); }
  }

  useEffect(() => {
    // Autosave metadata only after the first explicit save; new media needs explicit Save.
    if (!savedSnapshot || !hasDraft || loading || loadFailed || saving || importing ||
        assets.some(a => a.file && !a.uploaded)) return;
    const timer = setTimeout(() => {
      setSaving(true);
      saveProject(projectId, snapshot).then(() => setSavedSnapshot(serialized)).catch(e => { setError(e.message); setSavedSnapshot(''); }).finally(() => setSaving(false));
    }, 1600);
    return () => clearTimeout(timer);
  }, [serialized, savedSnapshot, saving, loading, importing, projectId]);

  async function cancel() {
    try {
      await cancelJob(projectId, job.id);
      setJob(previous => ({ ...previous, state: 'cancelled' }));
    } catch (e) { setError(e.message); }
  }

  async function submit(kind) {
    if (processing) return;
    setProcessing(true);
    try {
      const id = await persist();
      const result = await startJob(id, { kind, clipId: selected?.id, resolution });
      setJob({ id: result.id, kind, state: 'waiting', progress: 0 });
    } catch (e) { setError(e.message); }
    finally { setProcessing(false); }
  }

  function applyTranscript() {
    const original = job?.result?.clip;
    const index = clips.findIndex(c => c.id === original?.id && c.start === original.start && c.end === original.end);
    if (index === -1) { setError('The transcribed clip has changed. Transcribe it again.'); return; }
    const offset = clips.slice(0, index).reduce((sum, c) => sum + c.end - c.start, 0);
    const words = job.result.segments.flatMap(segment => segment.words);
    const mapped = words.filter(w => w.text && w.end - w.start >= 0.01 && w.end <= original.end - original.start + 0.01)
      .map(w => ({ id: crypto.randomUUID(), kind: 'Captions', start: offset + w.start, end: offset + w.end, text: w.text, sourceJob: job.id }));
    if (!mapped.length) { setError('No timed speech was found.'); return; }
    setTracks(previous => [...previous.filter(t => t.sourceJob !== job.id), ...mapped].slice(0, 1000));
  }

  useEffect(() => () => {
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current.clear();
  }, []);

  useEffect(() => {
    if (!hasDraft) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasDraft]);

  useEffect(() => { setPosition(0); }, [selected?.id]);

  function editClips(transform) {
    setHistory(previous => ({
      past: [...previous.past, previous.present].slice(-50),
      present: transform(previous.present),
      future: []
    }));
  }

  function undo() {
    setHistory(previous => {
      if (!previous.past.length) return previous;
      return { past: previous.past.slice(0, -1), present: previous.past.at(-1),
        future: [previous.present, ...previous.future] };
    });
  }

  function redo() {
    setHistory(previous => {
      if (!previous.future.length) return previous;
      return { past: [...previous.past, previous.present], present: previous.future[0],
        future: previous.future.slice(1) };
    });
  }

  async function importFiles(files) {
    if (importing || loading || saving || loadFailed) return;
    setImporting(true);
    setError('');
    const added = [];
    const rejected = [];
    for (const file of files) {
      if (!file.type.startsWith('video/') && !file.type.startsWith('image/') && !file.type.startsWith('audio/')) {
        rejected.push(file.name);
        continue;
      }
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      try {
        const kind = file.type.split('/')[0];
        const duration = kind === 'image' ? 5 : await getDuration(url, kind);
        if (file.size > 50 * 1024 * 1024 || duration > 600 || file.type === 'image/svg+xml') throw new Error('Media exceeds limits');
        added.push({ id: crypto.randomUUID(), name: file.name, kind, url, duration, file });
      } catch {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
        rejected.push(file.name);
      }
    }
    setAssets(previous => [...previous, ...added]);
    if (added.length) {
      const imported = added.filter(a => a.kind !== 'audio').map(newClip);
      editClips(previous => [...previous, ...imported]);
      setSelectedId(previous => previous || imported[0]?.id);
    }
    if (rejected.length) setError('Could not import: ' + rejected.join(', '));
    setImporting(false);
  }

  function addClip(id) {
    const source = assets.find(item => item.id === id);
    if (!source) return;
    if (source.kind === 'audio') {
      setTracks(previous => [...previous, { id: crypto.randomUUID(), kind: 'Audio', assetId: source.id, start: 0, end: source.duration, offset: 0, volume: 100 }]);
      return;
    }
    const clip = newClip(source);
    editClips(previous => [...previous, clip]);
    setSelectedId(clip.id);
  }

  function selectClip(id) {
    setSelectedId(id);
    setPosition(0);
  }

  function moveClip(direction) {
    const nextIndex = selectedIndex + direction;
    if (nextIndex < 0 || nextIndex >= clips.length || !selected) return;
    editClips(previous => {
      const next = [...previous];
      [next[selectedIndex], next[nextIndex]] = [next[nextIndex], next[selectedIndex]];
      return next;
    });
  }

  function removeClip() {
    if (!selected) return;
    editClips(previous => previous.filter(clip => clip.id !== selected.id));
    setSelectedId(clips[selectedIndex + 1]?.id || clips[selectedIndex - 1]?.id || null);
  }

  function updateClip(key, value) {
    if (!selected || !asset || !Number.isFinite(value)) return;
    const start = key === 'start' ? Math.max(0, Math.min(selected.end - 0.1, value)) : selected.start;
    const end = key === 'end' ? Math.min(asset.duration, Math.max(start + 0.1, value)) : selected.end;
    if (start < 0 || end <= start) return;
    editClips(previous => previous.map(clip => clip.id === selected.id ? { ...clip, start, end } : clip));
    setPosition(Math.min(position, end - start));
  }

  const canSplit = asset?.kind === 'video' && selected && position > 0.1 && position < selected.end - selected.start - 0.1;
  function splitClip() {
    if (!canSplit) return;
    const boundary = selected.start + position;
    const second = { ...selected, id: crypto.randomUUID(), start: boundary };
    editClips(previous => previous.flatMap(clip => clip.id === selected.id ? [{ ...clip, end: boundary }, second] : [clip]));
    selectClip(second.id);
  }

  function onLeave(event) {
    if (hasDraft && !window.confirm('Your changes are not saved. Leave Studio and discard them?')) event.preventDefault();
  }

  const absolutePosition = clips.slice(0, Math.max(0, selectedIndex)).reduce((sum, c) => sum + c.end - c.start, 0) + position;
  const activeJob = job && !['completed', 'failed', 'cancelled'].includes(job.state);
  return (
    <StudioLayout
      toolbar={<><StudioToolbar name={name} setName={setName} mode={mode} setMode={setMode} clipCount={clips.length} duration={duration}
        canUndo={history.past.length > 0} canRedo={history.future.length > 0} onUndo={undo} onRedo={redo} onLeave={onLeave} saving={saving || loading || importing || loadFailed} saved={!hasDraft && Boolean(projectId)} onSave={() => persist().catch(e => setError(e.message))} onExport={() => submit('render')} exportDisabled={loadFailed || !clips.length || saving || loading || processing || activeJob}/>
        {(error || importing || loading) && <div className="studio-notification" role={error ? 'alert' : 'status'}>{error || (loading ? 'Loading project…' : 'Reading local media…')}{error && <button className="studio-button studio-icon-button" onClick={() => setError('')} aria-label="Dismiss message">×</button>}</div>}</>}
      library={<MediaPanel assets={assets} onImport={importFiles} onAdd={addClip} mode={mode} script={script} setScript={setScript} onError={setError}/>}
      preview={<VideoPreview tracks={tracks} assets={assets} absolutePosition={absolutePosition} asset={asset} clip={selected} position={position} onPosition={setPosition} design={design} mode={mode} rank={selectedIndex} count={clips.length}
        onPrevious={() => clips[selectedIndex - 1] && selectClip(clips[selectedIndex - 1].id)}
        onNext={() => clips[selectedIndex + 1] && selectClip(clips[selectedIndex + 1].id)}/>}
      inspector={<InspectorPanel asset={asset} clip={selected} updateClip={updateClip} design={design} setDesign={setDesign}
        resolution={resolution} setResolution={setResolution} onExport={() => submit('render')} onTranscribe={() => submit('transcription')}
        busy={loadFailed || saving || loading || processing || activeJob} job={job} onApply={applyTranscript} onCancel={cancel}/>}
      timeline={<div className="studio-timeline-area"><Timeline clips={clips} assets={assets} selectedId={selected?.id} onSelect={selectClip} onMove={moveClip} onRemove={removeClip} onSplit={splitClip} canSplit={canSplit} caption={design.caption}/><TrackEditor tracks={tracks} setTracks={setTracks} assets={assets} duration={duration} position={absolutePosition}/></div>}
    />
  );
}
