import { cloneElement, useEffect, useRef, useState } from 'react';

import { previewSource } from './media-compatibility.js';

const TABS = ['Media', 'Clipping', 'Ranking', 'AI moments', 'Script', 'Voiceover'];

export default function MediaPanel({ requestedTool, assets, onImport, onAdd, onAssetMetadata, onProxy, proxyBusy, mode, script, setScript, onError, clippingTools, rankingTools, openClipping, openRanking, onGenerateVoiceover, onAddVoiceover, voiceoverBusy, voiceoverJob }) {
  const [tab, setTab] = useState('Media');
  const [query,setQuery] = useState('');
  const [kind,setKind] = useState('all');
  const visibleAssets = assets.filter(item=>(kind==='all'||item.kind===kind) && item.name.toLowerCase().includes(query.toLowerCase()));
  const [dragging, setDragging] = useState(false);
  const [recording, setRecording] = useState(false);
  const input = useRef(null);
  const recorder = useRef(null);
  const stream = useRef(null);
  const chunks = useRef([]);

  function selectTab(value) {
    if (value === 'Clipping' && !openClipping()) return;
    if (value === 'Ranking' && !openRanking()) return;
    setTab(value);
  }

  useEffect(() => {
    if (requestedTool?.name) selectTab(requestedTool.name);
  }, [requestedTool]);

  useEffect(() => {
    if (mode === 'AI Clipping' && assets.some(a => a.kind === 'video')) setTab('Clipping');
    else if (mode === 'Ranking Videos' && assets.length) setTab('Ranking');
    else setTab('Media');
  }, [mode]);

  useEffect(() => () => {
    if (recorder.current) {
      recorder.current.ondataavailable = null;
      recorder.current.onstop = null;
      recorder.current.onerror = null;
      if (recorder.current.state !== 'inactive') recorder.current.stop();
    }
    stream.current?.getTracks().forEach(track => track.stop());
  }, []);

  function importFiles(files) {
    if (!files.length) return;
    setTab('Media');
    onImport(Array.from(files)).catch(() => onError('Could not read the selected media.'));
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError('Microphone recording is not supported by this browser. Import an audio file instead.');
      return;
    }
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = audioStream;
      chunks.current = [];
      const mimeType = typeof MediaRecorder.isTypeSupported === 'function'
        ? ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(type => MediaRecorder.isTypeSupported(type))
        : '';
      const activeRecorder = mimeType ? new MediaRecorder(audioStream, { mimeType }) : new MediaRecorder(audioStream);
      recorder.current = activeRecorder;
      activeRecorder.ondataavailable = event => {
        if (event.data?.size) chunks.current.push(event.data);
      };
      activeRecorder.onerror = () => {
        onError('Microphone recording failed. Check browser permissions and try again.');
        setRecording(false);
        audioStream.getTracks().forEach(track => track.stop());
        stream.current = null;
        activeRecorder.onstop = null;
        activeRecorder.ondataavailable = null;
        recorder.current = null;
      };
      activeRecorder.onstop = async () => {
        const recordedType = activeRecorder.mimeType || 'audio/webm';
        const type = recordedType.split(';')[0].toLowerCase();
        const extension = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const file = new File(chunks.current, 'momentgrid-voiceover-' + Date.now() + '.' + extension, { type });
        audioStream.getTracks().forEach(track => track.stop());
        stream.current = null;
        recorder.current = null;
        chunks.current = [];
        setRecording(false);
        if (!file.size) {
          onError('The recording was empty. Please try again.');
          return;
        }
        try {
          await onImport([file]);
          setTab('Media');
        } catch {
          onError('Could not import the voice recording.');
        }
      };
      activeRecorder.start(250);
      setRecording(true);
      onError('');
    } catch {
      stream.current?.getTracks().forEach(track => track.stop());
      stream.current = null;
      recorder.current = null;
      setRecording(false);
      onError('Microphone access was denied or unavailable. Allow microphone access and try again.');
    }
  }

  function stopRecording() {
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
  }

  return (
    <aside className="studio-panel studio-library" aria-label="Media and content tools">
      <div className="studio-panel-heading"><span className="studio-panel-mark">▦</span><h2>Content</h2><span className="studio-counter">{assets.length}</span></div>
      <div className="studio-tabs studio-library-tabs" aria-label="Content tools">
        {TABS.map(item => <button key={item} className={tab === item ? 'is-active' : ''} aria-pressed={tab === item} onClick={() => selectTab(item)}>{item}</button>)}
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
          <p className="studio-muted studio-small">{mode === 'AI Clipping' ? 'Videos that fit are added to the timeline. Use Clipping to extract ranges from longer sources.' : 'Video and images enter the timeline. Audio is available for separate tracks.'} Save project uploads media to private storage.</p>
          <div className="studio-section-heading"><h3>Media library</h3><span>{assets.length} files</span></div>
          {!assets.length && <p className="studio-empty-small">Import your approved footage to begin.</p>}
          <label>Find media<input className="studio-input" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search file names"/></label>
          <label>Media type<select className="studio-input" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">All</option><option value="video">Video</option><option value="image">Image</option><option value="audio">Audio</option></select></label>
          <div className="studio-assets">
            {visibleAssets.map(asset => <article key={asset.id} className="studio-asset">
              <div className="studio-asset-thumb">{asset.kind === 'image' ? <img src={asset.url} alt="" /> : asset.kind === 'audio' ? <span>♪</span> : <video src={previewSource(asset)} preload="metadata" muted playsInline />}</div>
              <div className="studio-asset-info"><strong title={asset.name}>{asset.name}</strong><small>{asset.kind} · {Math.round(asset.duration * 10) / 10}s{asset.codec ? ' · ' + asset.codec.toUpperCase() : ''}</small></div>
              <button className="studio-button studio-icon-button" onClick={() => onAdd(asset.id)} aria-label={'Add ' + asset.name + ' to timeline'} title="Add to timeline">+</button>
              {asset.kind==='video' && <button className="studio-button" disabled={proxyBusy||!!asset.proxyUrl} onClick={()=>onProxy(asset.id)}>{asset.proxyUrl?'Preview ready':['waiting','active'].includes(asset.proxyState)?'Preparing preview':asset.proxyState==='failed'?'Retry preview':'Create lightweight preview'}</button>}
              <details className="studio-license"><summary>Source & licence</summary>
                <label>Rights<select className="studio-input" value={asset.license || ''} onChange={e=>onAssetMetadata(asset.id,{license:e.target.value || undefined})}><option value="">Not recorded</option>{['original','licensed','authorized','public-domain'].map(value=><option key={value}>{value}</option>)}</select></label>
                <label>Licence / source reference<textarea className="studio-input" maxLength={500} value={asset.sourceNote || ''} onChange={e=>onAssetMetadata(asset.id,{sourceNote:e.target.value})}/></label>
              </details>
            </article>)}
          </div>
        </>}
        {tab === 'Script' && <>
          <h3>Script notes</h3>
          <textarea className="studio-input" rows={10} placeholder="Write your narration or content outline…" value={script} onChange={event => setScript(event.target.value)} />
          <p className="studio-muted studio-small">{script.trim() ? script.trim().split(/\s+/).length : 0} words · Local notes only</p>
        </>}
        {(tab === 'Clipping' || tab === 'AI moments') && cloneElement(clippingTools, { momentsOnly: tab === 'AI moments' })}
        {tab === 'Ranking' && rankingTools}
        {tab === 'Voiceover' && <section className="studio-voiceover">
          <h3>Generate an English voiceover</h3>
          <p className="studio-muted studio-small">Generate narration using the configured Piper voice model. Keep the text under 5,000 characters. The generated WAV will be imported into your media library.</p>
          <textarea className="studio-input" rows={8} maxLength={5000} placeholder="Write or paste your narration…" value={script} onChange={event => setScript(event.target.value)} />
          <p className="studio-muted studio-small">{script.length.toLocaleString()} / 5,000 characters</p>
          <button className="studio-button studio-primary" disabled={recording || voiceoverBusy || !script.trim() || script.length > 5000} onClick={onGenerateVoiceover}>Generate voiceover</button>
          {voiceoverBusy && <p className="studio-muted studio-small" role="status">Generating voiceover… {voiceoverJob?.progress || 0}%</p>}
          {voiceoverJob?.state === 'failed' && <p className="studio-error" role="alert">{voiceoverJob.result?.diagnostic?.detail || 'Voiceover generation failed. Check the media worker configuration.'}</p>}
          <div className="studio-divider" />
          <h3>Record a voiceover</h3>
          <p className="studio-muted studio-small">Record narration with your microphone. The recording will be imported into your media library.</p>
          {recording
            ? <button className="studio-button studio-primary" onClick={stopRecording}>Stop recording &amp; import</button>
            : <button className="studio-button" disabled={voiceoverBusy} onClick={startRecording}>Start microphone recording</button>}
          {recording && <p className="studio-muted studio-small" role="status">Recording… Keep this tab open until you stop and import.</p>}
          <div className="studio-divider" />
          <p className="studio-muted studio-small">You can also import an existing audio file from the Media tab. Generated or recorded audio is added to your media library; add it to the Voiceover lane in the timeline.</p>
          <h3>Voiceover audio in this project</h3>
          {!assets.some(asset => asset.kind === 'audio') && <p className="studio-muted studio-small">No audio recordings yet. Generate one, record with your microphone, or import an audio file.</p>}
          {assets.filter(asset => asset.kind === 'audio').map(asset => <div className="studio-asset" key={asset.id}>
            <div className="studio-asset-info"><strong title={asset.name}>{asset.name}</strong><small>{Math.round(asset.duration * 10) / 10}s</small></div>
            <button className="studio-button" disabled={voiceoverBusy} onClick={() => onAddVoiceover(asset.id)}>Add to Voiceover lane</button>
          </div>)}
          <button className="studio-button" onClick={() => setTab('Media')}>Open media library</button>
        </section>}
      </div>
    </aside>
  );
}
