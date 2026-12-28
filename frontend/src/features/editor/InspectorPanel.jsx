import { useState } from 'react';

const TABS = ['Clip', 'Text', 'Canvas', 'Audio', 'Branding', 'Export'];
const COLORS = ['#ffffff', '#ffe06b', '#52dbd4', '#ff8b9b', '#111820'];

export default function InspectorPanel({ asset, clip, updateClip, design, setDesign }) {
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
            <p className="studio-selected-filename">{asset.name}</p>
            <div className="studio-field-row">
              <label>Start (s)<input className="studio-input" type="number" min="0" max={clip.end - 0.1} step=".1" value={Math.round(clip.start * 10) / 10} onChange={event => updateClip('start', event.target.valueAsNumber)} /></label>
              <label>End (s)<input className="studio-input" type="number" min={clip.start + 0.1} max={asset.duration} step=".1" value={Math.round(clip.end * 10) / 10} onChange={event => updateClip('end', event.target.valueAsNumber)} /></label>
            </div>
            <div className="studio-information"><span>Clip duration</span><strong>{(clip.end - clip.start).toFixed(1)}s</strong></div>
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
          <p className="studio-muted studio-small">Preview overlays only. Automatic captions are not connected yet.</p>
        </>}
        {tab === 'Canvas' && <>
          <h3>Canvas settings</h3>
          <label>Aspect ratio<select className="studio-input" value={design.ratio} onChange={event => change('ratio', event.target.value)}><option value="9:16">9:16 · Vertical</option><option value="16:9">16:9 · Landscape</option><option value="1:1">1:1 · Square</option></select></label>
          <label>Background <input className="studio-color-input" type="color" value={design.background} onChange={event => change('background', event.target.value)}/></label>
          <label>Video fit<select className="studio-input" value={design.fit} onChange={event => change('fit', event.target.value)}><option value="contain">Contain</option><option value="cover">Fill</option></select></label>
        </>}
        {tab === 'Audio' && <>
          <h3>Preview audio</h3>
          <label className="studio-check"><input type="checkbox" checked={design.muted} onChange={event => change('muted', event.target.checked)}/> Mute video</label>
          <label className="studio-range-label"><span>Volume</span><strong>{design.volume}%</strong><input type="range" min="0" max="100" value={design.volume} onChange={event => change('volume', Number(event.target.value))}/></label>
          <p className="studio-muted studio-small">Separate music and voiceover tracks will be added later.</p>
        </>}
        {tab === 'Branding' && <>
          <h3>Watermark</h3>
          <label>Text<input className="studio-input" placeholder="@yourhandle" value={design.watermark} maxLength={50} onChange={event => change('watermark', event.target.value)}/></label>
          <p className="studio-muted studio-small">Text watermark appears on the local preview. Logo uploads and cover images are pending.</p>
        </>}
        {tab === 'Export' && <div className="studio-pending"><strong>Worker rendering</strong><p>FFmpeg has passed the standalone worker diagnostic. Export from this Studio requires the approved-media upload and project render integration.</p><button className="studio-button studio-primary" disabled>Export unavailable</button></div>}
      </div>
    </aside>
  );
}
