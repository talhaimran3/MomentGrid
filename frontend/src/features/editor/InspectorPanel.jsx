import { captionDefaults } from './caption-timing.js';
import { useEffect, useId, useState } from 'react';
import { listDesignPresets, saveDesignPreset } from '../../api/studio.js';
import Typography from './Typography.jsx';
import { clipDuration } from './studio-tools.js';

const VIEWS = ['Clip', 'Project', 'Export'];
const COLORS = ['#ffffff', '#ffe06b', '#52dbd4', '#ff8b9b', '#111820'];

function PropertySection({ title, value, expanded, onToggle, children }) {
  const id = useId();
  return <section className="studio-property-section">
    <h3>
      <button type="button" className="studio-property-toggle" aria-expanded={expanded} aria-controls={id} onClick={onToggle}>
        <span className="studio-property-title">{title}</span>
        {value && <span className="studio-property-value" title={value}>{value}</span>}
        <span className="studio-property-chevron" aria-hidden="true"/>
      </button>
    </h3>
    <div id={id} className="studio-property-fields" hidden={!expanded}>{children}</div>
  </section>;
}

function Slider({ label, value, min = 0, max = 100, step = 1, unit = '%', onChange }) {
  return <label className="studio-range-label">
    <span>{label}</span><input className="studio-input studio-precise-value" type="number" aria-label={label + ' value' + (unit ? ' (' + unit + ')' : '')} min={min} max={max} step={step} value={value} onChange={e => {
      const next = e.target.valueAsNumber;
      if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next)));
    }}/>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))}/>
  </label>;
}

function framingStatus(report) {
  if (!report.samples) return 'No visible frame samples; review manually';
  if (report.detected) return 'Possible borders in ' + report.affectedPercent + '% of sampled frames';
  return 'No substantial borders detected in sampled frames';
}

function JobPanel({ job, jobs, busy, onJobSelect, onRefreshJob, onApply, onCancel }) {
  if (!jobs.length && !job) return <p className="studio-muted studio-small">No processing jobs yet.</p>;
  return <>
    {jobs.length > 0 && <label>Previous processing jobs
      <select className="studio-input" value={job?.id || ''} disabled={busy} onChange={e => onJobSelect(jobs.find(j => j.id === e.target.value))}>
        {job && !jobs.some(j => j.id === job.id) && <option value={job.id}>{job.kind} · {job.state}</option>}
        {jobs.map(j => <option key={j.id} value={j.id}>{j.kind} · {j.state} · {j.createdAt ? new Date(j.createdAt).toLocaleString() : 'Current'}</option>)}
      </select>
    </label>}
    {job && <div className="studio-inspector-job" role="status">
      <div className="studio-information"><span>{job.kind}</span><strong>{job.state}</strong></div>
      <progress aria-label="Processing progress" max="100" value={job.progress || 0}/>
      {job.state === 'failed' && <p className="studio-muted studio-small">Processing failed. Check worker setup and retry from the relevant tool.</p>}
      {job.state === 'waiting' && <button className="studio-button" onClick={onCancel}>Cancel queued job</button>}
      {job.downloads?.map(file => <a className="studio-button studio-inspector-download" key={file.id} href={file.url} target="_blank" rel="noreferrer">Download {file.label}</a>)}
      {job.zipUrl && <a className="studio-button" href={job.zipUrl} target="_blank" rel="noreferrer">Download all clips (ZIP)</a>}
      {job.kind === 'extract' && job.result?.exportStyle && <small>Export style: {job.result.exportStyle === 'original' ? 'Original framing' : 'Edited clip'}</small>}
      {job.kind === 'extract' && job.state === 'completed' && !job.zipUrl && job.downloads?.length > 1 && <small>ZIP skipped to stay within project storage allowance. Individual downloads are available.</small>}
      {job.kind === 'moments' && job.state === 'completed' && <p className="studio-muted studio-small">{job.result?.candidates?.length || 0} speech candidates. Open Clipping to review.</p>}
      {job.kind === 'scenes' && job.state === 'completed' && <p className="studio-muted studio-small">{job.result?.scenes?.length || 0} scenes detected. Open Clipping to review.</p>}
      {[job.result?.quality, ...(job.result?.files || []).map(file => file.quality)].filter(Boolean).map((report,i) =>
        <details key={i}><summary>Export {i+1} · {report.blockers?.length ? 'Publishing blocked' : report.warnings.length ? 'Review' : 'Technical checks passed'}</summary>
          {report.framing && <p>Border check: {framingStatus(report.framing)}</p>}
          {report.framing?.detected && <small>Estimated margins: L {report.framing.marginsPercent.left}% · R {report.framing.marginsPercent.right}% · T {report.framing.marginsPercent.top}% · B {report.framing.marginsPercent.bottom}%</small>}
          <p>Audio {report.lufs ?? '—'} LUFS · {report.truePeak ?? '—'} dBTP</p>
          {report.blockers?.map(message => <p key={message}>{message}</p>)}
          {report.narration && <p>Voiceover signal {report.narration.audible ? 'detected' : 'not detected'}</p>}
          {report.warnings.map((warning,index) => <p key={index}>{warning}</p>)}
        </details>)}
      {job.downloadUrl && <a className="studio-button" href={job.downloadUrl} target="_blank" rel="noreferrer">Download MP4</a>}
      {job.state === 'completed' && ['extract', 'render'].includes(job.kind) && <button className="studio-button" onClick={onRefreshJob}>Refresh download links</button>}
      {job.kind === 'transcription' && job.state === 'completed' && <button className="studio-button studio-primary" onClick={onApply}>Add word captions</button>}
    </div>}
  </>;
}

export default function InspectorPanel({ requestedProperty, projectId, onFillCanvas, onFillAllClips, asset, clip, updateClip, patchClip, mode, design, setDesign, resolution, setResolution, onExport, onDownload, onTranscribe, busy, job, jobs = [], onJobSelect, onRefreshJob, onApply, onCancel }) {
  const [view, setView] = useState('Clip');
  const [presets,setPresets] = useState([]);
  const [presetName,setPresetName] = useState('');
  const [presetError,setPresetError] = useState('');
  useEffect(()=>{if(view==='Project')listDesignPresets().then(setPresets).catch(e=>setPresetError(e.message));},[view]);
  async function storePreset(){
    try{await saveDesignPreset(projectId,presetName,design);setPresets(await listDesignPresets());setPresetName('');}
    catch(e){setPresetError(e.message);}
  }
  const [expanded, setExpanded] = useState({ Clip: 'transform', Project: 'canvas', Export: 'download' });
  useEffect(() => {
    if (!requestedProperty) return;
    const { scope, section } = requestedProperty;
    setView(scope);
    setExpanded(previous => ({ ...previous, [scope]:section }));
  }, [requestedProperty]);
  const hasClip = Boolean(clip && asset);
  function change(key, value) {
    setDesign(previous => ({ ...previous, [key]: value }));
  }
  const captions = design.captions || captionDefaults;
  function styleCaption(key, value) {
    change('captions', { ...captions, [key]: value });
  }
  function patch(key, value) {
    if (hasClip) patchClip(clip.id, { [key]: value });
  }
  function section(scope, key) {
    return {
      expanded: expanded[scope] === key,
      onToggle: () => setExpanded(previous => ({
        ...previous, [scope]: previous[scope] === key ? null : key
      }))
    };
  }
  function openJobs() {
    setView('Export');
    setExpanded(previous => ({ ...previous, Export: 'jobs' }));
  }

  return <aside className="studio-panel studio-inspector" aria-label="Inspector">
    <div className="studio-panel-heading">
      <span className="studio-panel-mark" aria-hidden="true">☷</span>
      <h2>Inspector</h2>
      <span className="studio-inspector-scope">{view === 'Clip' ? 'Selected clip' : view === 'Project' ? 'All clips' : 'Output'}</span>
    </div>
    <div className="studio-inspector-tabs" role="group" aria-label="Inspector tools">
      {VIEWS.map(item => <button type="button" key={item} aria-pressed={view === item} onClick={() => setView(item)}>{item}</button>)}
    </div>

    <div className="studio-inspector-body">
      <div className="studio-inspector-view" hidden={view !== 'Clip'}>
        {!hasClip ? <div className="studio-inspector-empty">
          <strong>No clip selected</strong>
          <p>Select a video or image in the timeline to edit its properties.</p>
          <button className="studio-button" onClick={() => setView('Project')}>Project settings</button>
        </div> : <>
          <div className="studio-inspector-selection">
            <div className="studio-inspector-file-icon" aria-hidden="true">{asset.kind === 'image' ? '▧' : '▷'}</div>
            <div>
              <strong title={clip.label || asset.name}>{clip.label || asset.name}</strong>
              <small title={asset.name}>{asset.kind === 'image' ? 'Image' : 'Video'} · {clipDuration(clip).toFixed(2)}s</small>
            </div>
          </div>

          <PropertySection title="Timing" value={clipDuration(clip).toFixed(2) + 's'} {...section('Clip', 'timing')}>
            <div className="studio-field-row">
              <label>Start (s)<input className="studio-input" type="number" min="0" max={Math.max(0, clip.end - 0.1)} step=".1" value={Number(clip.start.toFixed(3))} onChange={e => updateClip('start', e.target.valueAsNumber)}/></label>
              <label>End (s)<input className="studio-input" type="number" min={clip.start + 0.1} max={asset.duration} step=".1" value={Number(clip.end.toFixed(3))} onChange={e => updateClip('end', e.target.valueAsNumber)}/></label>
            </div>
            <Slider label="Trim start" value={clip.start} min={0} max={Math.max(0,clip.end-.1)} step={.1} unit="s" onChange={value=>updateClip('start',value)}/>
            <Slider label="Trim end" value={clip.end} min={Math.min(asset.duration,clip.start+.1)} max={asset.duration} step={.1} unit="s" onChange={value=>updateClip('end',value)}/>
            <label>Speed<select className="studio-input" value={clip.speed || 1} onChange={e => patch('speed', Number(e.target.value))}>
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map(value => <option key={value} value={value}>{value}×</option>)}
            </select></label>
          </PropertySection>

          <PropertySection title="Transform & crop" value={(clip.zoom || 1).toFixed(1) + '×'} {...section('Clip', 'transform')}>
            <button className="studio-button" onClick={onFillCanvas}>Fill canvas</button>
            <label>Clip fit<select className="studio-input" value={clip.fit || ''} onChange={e => patch('fit', e.target.value || undefined)}>
              <option value="">Use canvas setting</option><option value="contain">Fit</option><option value="cover">Crop</option>
            </select></label>
            <Slider label="Zoom" value={clip.zoom || 1} min={1} max={2} step={0.1} unit="×" onChange={value => patch('zoom', value)}/>
            <Slider label="Horizontal crop" value={clip.cropX ?? 50} onChange={value => patch('cropX', value)}/>
            <Slider label="Vertical crop" value={clip.cropY ?? 50} onChange={value => patch('cropY', value)}/>
            <Slider label="Position X" value={clip.positionX ?? 0} min={-100} max={100} onChange={value => patch('positionX',value)}/>
            <Slider label="Position Y" value={clip.positionY ?? 0} min={-100} max={100} onChange={value => patch('positionY',value)}/>
            <Slider label="Rotation" value={clip.rotation ?? 0} min={-180} max={180} unit="°" onChange={value => patch('rotation',value)}/>
            <Slider label="Opacity" value={clip.opacity ?? 100} onChange={value => patch('opacity',value)}/>
            <div className="studio-field-row">
              <button className="studio-button" aria-pressed={Boolean(clip.flipX)} onClick={() => patch('flipX',!clip.flipX)}>Flip horizontal</button>
              <button className="studio-button" aria-pressed={Boolean(clip.flipY)} onClick={() => patch('flipY',!clip.flipY)}>Flip vertical</button>
            </div>
            <button className="studio-button" onClick={() => patchClip(clip.id,{zoom:1,zoomEnd:undefined,cropX:50,cropY:50,cropEndX:undefined,cropEndY:undefined,positionX:0,positionY:0,rotation:0,opacity:100,flipX:false,flipY:false})}>Reset transform</button>
            <label className="studio-check"><input type="checkbox" checked={Boolean(clip.fade)} onChange={e => patch('fade', e.target.checked)}/> Fade in and out</label>
          </PropertySection>

          <PropertySection title="Crop animation" {...section('Clip','animation')}>
            <p className="studio-muted studio-small">Animate between the starting crop and ending crop with Fill/crop enabled.</p>
            <Slider label="End zoom" value={clip.zoomEnd ?? clip.zoom ?? 1} min={1} max={2} step={0.05} unit="×" onChange={value=>patch('zoomEnd',value)}/>
            <Slider label="End horizontal crop" value={clip.cropEndX ?? clip.cropX ?? 50} onChange={value=>patch('cropEndX',value)}/>
            <Slider label="End vertical crop" value={clip.cropEndY ?? clip.cropY ?? 50} onChange={value=>patch('cropEndY',value)}/>
            <button className="studio-button" onClick={()=>patchClip(clip.id,{cropEndX:undefined,cropEndY:undefined,zoomEnd:undefined})}>Remove animation</button>
          </PropertySection>
          <PropertySection title="Colour correction" {...section('Clip','color')}>
            {[['brightness','Brightness'],['contrast','Contrast'],['saturation','Saturation']].map(([key,label])=><Slider key={key} label={label} min={-100} max={100} value={clip[key] || 0} onChange={value=>patch(key,value)}/>)}
            <button className="studio-button" onClick={()=>patchClip(clip.id,{brightness:0,contrast:0,saturation:0})}>Reset colour</button>
          </PropertySection>
          <PropertySection title="Clip audio" value={(clip.volume ?? 100) + '%'} {...section('Clip', 'audio')}>
            <Slider label="Clip volume" value={clip.volume ?? 100} onChange={value => patch('volume', value)}/>
            <Slider label="Bass (export)" min={-100} max={100} value={clip.bass || 0} onChange={value=>patch('bass',value)}/>
            <Slider label="Treble (export)" min={-100} max={100} value={clip.treble || 0} onChange={value=>patch('treble',value)}/>
            <p className="studio-muted studio-small">Equalizer is applied during export. This clip only. Adjust overall video volume under Project.</p>
          </PropertySection>

          <PropertySection title="Name & captions" {...section('Clip', 'captions')}>
            <label>Clip name<input className="studio-input" maxLength={60} placeholder="Clip label" value={clip.label || ''} onChange={e => patch('label', e.target.value)}/></label>
            <label>Clip caption<textarea className="studio-input" maxLength={180} rows={2} value={clip.caption || ''} onChange={e => patch('caption', e.target.value)}/></label>
            <button className="studio-button" disabled={busy || asset.kind !== 'video'} onClick={() => { onTranscribe(); openJobs(); }}>Transcribe selected clip</button>
          </PropertySection>
        </>}
      </div>

      <div className="studio-inspector-view" hidden={view !== 'Project'}>
        <PropertySection title="Templates & brand kits" {...section('Project','presets')}>
          <label>Saved look<select className="studio-input" value="" onChange={e=>{const preset=presets.find(p=>p.id===e.target.value);if(preset && window.confirm('Apply this saved design? Your media and timeline remain unchanged.')) setDesign(preset.design);}}>
            <option value="">Choose a design template</option>{presets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
          <label>Template name<input className="studio-input" maxLength={60} value={presetName} onChange={e=>setPresetName(e.target.value)}/></label>
          <button className="studio-button" disabled={!projectId||!presetName.trim()} onClick={storePreset}>Save current design</button>
          {!projectId&&<small>Save the project first.</small>}{presetError&&<p role="alert">{presetError}</p>}
        </PropertySection>
        <PropertySection title="Canvas" value={design.ratio} {...section('Project', 'canvas')}>
          <label>Aspect ratio<select className="studio-input" value={design.ratio} onChange={e => change('ratio', e.target.value)}>
            <option value="9:16">9:16 · Vertical</option><option value="16:9">16:9 · Landscape</option><option value="1:1">1:1 · Square</option>
          </select></label>
          <button className="studio-button" disabled={!clip} onClick={onFillAllClips}>Fill all clips</button>
          <label>Video fit<select className="studio-input" value={design.fit} onChange={e => change('fit', e.target.value)}>
            <option value="contain">Fit entire image</option><option value="cover">Fill canvas / crop</option>
          </select></label>
          <label className="studio-inspector-color-field">Background <input className="studio-color-input" type="color" value={design.background} onChange={e => change('background', e.target.value)}/></label>
        </PropertySection>

        <PropertySection title="Titles & captions" {...section('Project', 'text')}>
          <Typography design={design} setDesign={setDesign} mode={mode}/>
          <label>Caption<textarea className="studio-input" value={design.caption} maxLength={180} rows={3} placeholder="Enter caption" onChange={e => change('caption', e.target.value)}/></label>
        </PropertySection>

        <PropertySection title="Text appearance" value={design.fontSize + 'px'} {...section('Project', 'type')}>
          <Slider label="Text size" value={design.fontSize} min={24} max={96} unit="px" onChange={value => change('fontSize', value)}/>
          <span className="studio-inspector-label">Text color</span>
          <div className="studio-color-row" role="group" aria-label="Text color">
            {COLORS.map(color => <button type="button" aria-label={'Text color ' + color} aria-pressed={design.textColor === color} key={color} style={{ background: color }} className={'studio-color ' + (design.textColor === color ? 'is-selected' : '')} onClick={() => change('textColor', color)}/>)}
            <input type="color" aria-label="Custom text color" value={design.textColor} onChange={e => change('textColor', e.target.value)}/>
          </div>
        </PropertySection>

        <PropertySection title="Transcript captions" {...section('Project', 'transcript')}>
          {Object.entries({enabled:'Show captions', bold:'Bold', active:'Highlight active word', safe:'Safe margins'}).map(([key,label]) =>
            <label key={key}><input type="checkbox" checked={captions[key]} onChange={e => styleCaption(key,e.target.checked)}/> {label}</label>)}
          {Object.entries({font:['sans-serif','serif','monospace'], grouping:['word','phrase','sentence']}).map(([key,values]) =>
            <label key={key}>{key}<select className="studio-input" value={captions[key]} onChange={e => styleCaption(key,e.target.value)}>
              {values.map(value => <option key={value}>{value}</option>)}</select></label>)}
          {['color','highlight'].map(key => <label key={key}>{key} <input type="color" value={captions[key]} onChange={e => styleCaption(key,e.target.value)}/></label>)}
          {[['size','Size',24,96],['outline','Outline',0,10],['shadow','Shadow',0,10],['opacity','Background opacity',0,100],['y','Vertical position',5,95]].map(([key,label,min,max]) =>
            <Slider key={key} label={label} min={min} max={max} unit={max > 96 || key === 'y' ? '%' : 'px'} value={captions[key]} onChange={value => styleCaption(key,value)}/>)}
        </PropertySection>
        <PropertySection title="Project audio" value={design.muted ? 'Muted' : design.volume + '%'} {...section('Project', 'audio')}>
          <label className="studio-check"><input type="checkbox" checked={design.muted} onChange={e => change('muted', e.target.checked)}/> Mute video</label>
          <label><input type="checkbox" checked={!!design.requireNarration} onChange={e => change('requireNarration',e.target.checked)}/> Require voiceover to publish</label>
          <label><input type="checkbox" checked={!!design.autoMix} onChange={e => change('autoMix',e.target.checked)}/> Automatic export mix</label>
          <p className="studio-muted studio-small">Lowers video audio under voiceover and targets −14 LUFS on export. Preview uses manual levels.</p>
          <Slider label="Video volume" value={design.volume} onChange={value => change('volume', value)}/>
          <p className="studio-muted studio-small">Synced with preview volume. Separate audio and voiceover volume are edited in Tracks.</p>
        </PropertySection>

        <PropertySection title="Branding" value={design.watermark ? 'On' : 'Off'} {...section('Project', 'branding')}>
          <label>Text watermark<input className="studio-input" placeholder="@yourhandle" value={design.watermark} maxLength={50} onChange={e => change('watermark', e.target.value)}/></label>
          <p className="studio-muted studio-small">Appears in preview and export.</p>
        </PropertySection>
      </div>

      <div className="studio-inspector-view" hidden={view !== 'Export'}>
        <PropertySection title="Export video" value={resolution + 'p'} {...section('Export', 'download')}>
          <label>Resolution<select className="studio-input" value={resolution} onChange={e => setResolution(Number(e.target.value))}><option value={480}>480p</option><option value={720}>720p</option><option value={1080}>1080p</option></select></label>
          <button className="studio-button studio-primary" disabled={busy || !hasClip} onClick={onDownload}>Download selected clip</button>
          {mode !== 'AI Clipping' && <button className="studio-button" disabled={busy || !hasClip} onClick={onExport}>Export entire timeline (MP4)</button>}
          <p className="studio-muted studio-small">Uses the FFmpeg worker. No paid AI API.</p>
        </PropertySection>
        <PropertySection title="Processing & downloads" value={job ? job.state : jobs.length ? String(jobs.length) : undefined} {...section('Export', 'jobs')}>
          <JobPanel job={job} jobs={jobs} busy={busy} onJobSelect={onJobSelect} onRefreshJob={onRefreshJob} onApply={onApply} onCancel={onCancel}/>
        </PropertySection>
      </div>
    </div>

    {job && (view !== 'Export' || expanded.Export !== 'jobs') && <button type="button" className="studio-inspector-job-shortcut" onClick={openJobs} aria-label={'View processing jobs: ' + job.kind + ' · ' + job.state}>
      <span className="studio-inspector-job-dot" data-state={job.state}/>
      <span className="studio-inspector-job-summary"><strong>{job.kind} · {job.state}</strong>
        {['waiting', 'active'].includes(job.state) && <progress aria-label="Processing progress" max="100" value={job.progress || 0}/>}
      </span>
      <span aria-hidden="true">›</span>
    </button>}
  </aside>;
}
