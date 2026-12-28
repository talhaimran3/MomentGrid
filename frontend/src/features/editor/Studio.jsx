import { useEffect, useRef, useState } from 'react';
import StudioLayout from '../../layouts/StudioLayout.jsx';
import { useSearchParams } from 'react-router-dom';
import StudioToolbar, { MODES } from './StudioToolbar.jsx';
import MediaPanel from './MediaPanel.jsx';
import VideoPreview from './VideoPreview.jsx';
import InspectorPanel from './InspectorPanel.jsx';
import Timeline from './Timeline.jsx';
import './studio.css';

const initialDesign = {
  ratio: '9:16', fit: 'contain', background: '#10151d', title: '', caption: '',
  fontSize: 48, textColor: '#ffffff', watermark: '', volume: 100, muted: false
};

function getDuration(url) {
  return new Promise((resolve, reject) => {
    const media = document.createElement('video');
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
  const [params] = useSearchParams();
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
  const hasDraft = assets.length > 0 || script !== '' || name !== 'Untitled project' ||
    mode !== initialMode || Object.keys(initialDesign).some(key => design[key] !== initialDesign[key]);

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
    if (importing) return;
    setImporting(true);
    setError('');
    const added = [];
    const rejected = [];
    for (const file of files) {
      if (!file.type.startsWith('video/') && !file.type.startsWith('image/')) {
        rejected.push(file.name);
        continue;
      }
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      try {
        const kind = file.type.startsWith('image/') ? 'image' : 'video';
        const duration = kind === 'image' ? 5 : await getDuration(url);
        added.push({ id: crypto.randomUUID(), name: file.name, kind, url, duration });
      } catch {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
        rejected.push(file.name);
      }
    }
    setAssets(previous => [...previous, ...added]);
    if (added.length) {
      const imported = added.map(newClip);
      editClips(previous => [...previous, ...imported]);
      setSelectedId(previous => previous || imported[0].id);
    }
    if (rejected.length) setError('Could not import: ' + rejected.join(', '));
    setImporting(false);
  }

  function addClip(id) {
    const source = assets.find(item => item.id === id);
    if (!source) return;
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
    if (hasDraft && !window.confirm('Your local draft is not saved. Leave Studio and discard it?')) event.preventDefault();
  }

  return (
    <StudioLayout
      toolbar={<><StudioToolbar name={name} setName={setName} mode={mode} setMode={setMode} clipCount={clips.length} duration={duration}
        canUndo={history.past.length > 0} canRedo={history.future.length > 0} onUndo={undo} onRedo={redo} onLeave={onLeave}/>
        {(error || importing) && <div className="studio-notification" role={error ? 'alert' : 'status'}>{error || 'Reading local media…'}{error && <button className="studio-button studio-icon-button" onClick={() => setError('')} aria-label="Dismiss message">×</button>}</div>}</>}
      library={<MediaPanel assets={assets} onImport={importFiles} onAdd={addClip} mode={mode} script={script} setScript={setScript} onError={setError}/>}
      preview={<VideoPreview asset={asset} clip={selected} position={position} onPosition={setPosition} design={design} mode={mode} rank={selectedIndex} count={clips.length}
        onPrevious={() => clips[selectedIndex - 1] && selectClip(clips[selectedIndex - 1].id)}
        onNext={() => clips[selectedIndex + 1] && selectClip(clips[selectedIndex + 1].id)}/>}
      inspector={<InspectorPanel asset={asset} clip={selected} updateClip={updateClip} design={design} setDesign={setDesign}/>}
      timeline={<Timeline clips={clips} assets={assets} selectedId={selected?.id} onSelect={selectClip} onMove={moveClip} onRemove={removeClip} onSplit={splitClip} canSplit={canSplit} caption={design.caption}/>}
    />
  );
}
