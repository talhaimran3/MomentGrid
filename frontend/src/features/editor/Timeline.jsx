import { useState, useEffect, useRef } from 'react';
import { clipDuration, timelineDuration } from './studio-tools.js';

import { previewSource } from './media-compatibility.js';
import TrackEditor from './TrackEditor.jsx';
function Wave({url}) {
 const [peaks,setPeaks]=useState([]);
 useEffect(()=>{let active=true;let ctx;const abort=new AbortController();setPeaks([]);
 if(url)(async()=>{try{ctx=new AudioContext();const r=await fetch(url,{signal:abort.signal});const a=await ctx.decodeAudioData(await r.arrayBuffer());const data=a.getChannelData(0);const step=Math.max(1,Math.floor(data.length/100));const p=Array.from({length:100},(_,i)=>{let max=0;for(let j=i*step;j<Math.min(data.length,(i+1)*step);j+=8)max=Math.max(max,Math.abs(data[j]));return max;});if(active)setPeaks(p);}catch{}finally{ctx?.close().catch(()=>{});}})();
 return()=>{active=false;abort.abort();};},[url]);
 return <svg className="mg-wave" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">{peaks.map((p,i)=><line key={i} x1={i} x2={i} y1={12-p*11} y2={12+p*11} stroke="currentColor" strokeWidth=".7"/>)}</svg>;
}
function clock(seconds) {
  const tenths = Math.round(seconds * 10);
  return Math.floor(tenths / 600) + ':' + ((tenths % 600) / 10).toFixed(1).padStart(4, '0');
}

export default function Timeline({ clips, assets, selectedId, onSelect, onMove, onReorder, onRemove, onSplit, canSplit, onDownload, downloadDisabled, position, onSeek, caption, ranking, tracks, setTracks, design, setDesign, onUndo, onRedo, canUndo, canRedo }) {
  const [zoom, setZoom] = useState(1);
  const duration = timelineDuration(clips);
  const selectedIndex = clips.findIndex(clip => clip.id === selectedId);
  const [trackId,setTrackId]=useState(null);
  const [snap,setSnap]=useState(true);
  const drag=useRef(null);
  const videoDrag = useRef(null);
  const selected=tracks.find(t=>t.id===trackId);
  const total=duration||1;
  const audio=t=>['Audio','Voiceover'].includes(t.kind);
  const patch=(id,p)=>setTracks(items=>items.map(t=>t.id===id?{...t,...p}:t));
  function add(kind){const a=assets.find(a=>a.kind==='audio');const isAudio=['Audio','Voiceover'].includes(kind);if(!duration||(isAudio&&!a))return;const start=Math.min(position,Math.max(0,duration-.1));const end=Math.min(duration,start+(isAudio?a.duration:3));if(end<=start)return;const id=crypto.randomUUID();setTracks(items=>[...items,{id,kind,start,end,...(isAudio?{assetId:a.id,offset:0,volume:100}:{text:''})}]);setTrackId(id);}
  function split(){if(!selected){onSplit();return;}if(position<=selected.start||position>=selected.end)return;const next={...selected,id:crypto.randomUUID(),start:position,...(audio(selected)?{offset:selected.offset+position-selected.start}:{})};setTracks(items=>items.flatMap(t=>t.id===selected.id?[{...t,end:position},next]:[t]));}
  function lane(kind,icon){return <div className="mg-lane"><div className="studio-track-label"><button className="mg-icon" title={'Add '+kind} aria-label={'Add '+kind} onClick={()=>add(kind)}>{icon}</button></div><div className={'mg-content mg-'+kind.toLowerCase()}>{kind==='Overlay'&&design.title&&<span className="mg-static">{design.title}</span>}{kind==='Captions'&&caption&&<span className="mg-static">{caption}</span>}{tracks.filter(t=>t.kind===kind).map(t=>{const a=assets.find(a=>a.id===t.assetId);return <button key={t.id} className={'mg-block '+(trackId===t.id?'mg-selected':'')} style={{left:t.start/total*100+'%',width:(t.end-t.start)/total*100+'%',opacity:audio(t)&&t.volume===0?.4:1}} title={t.text||a?.name||kind} onPointerDown={e=>{setTrackId(t.id);drag.current={x:e.clientX,width:e.currentTarget.parentElement.clientWidth,start:t.start,end:t.end};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerCancel={()=>{drag.current=null}} onPointerUp={e=>{const d=drag.current;drag.current=null;if(!d||Math.abs(e.clientX-d.x)<3)return;let start=d.start+(e.clientX-d.x)/d.width*total;if(snap)start=Math.round(start*10)/10;start=Math.max(0,Math.min(duration-(d.end-d.start),start));patch(t.id,{start,end:start+d.end-d.start})}} onClick={()=>setTrackId(t.id)}>{audio(t)&&<Wave url={a?.url}/>}<span>{t.text||a?.name||kind}</span></button>})}</div></div>}
  return (
    <section className="studio-timeline studio-panel mg-timeline" aria-label="Timeline">
      <div className="studio-timeline-toolbar">
        <div className="studio-panel-heading"><span className="studio-panel-mark">▤</span><h2>Timeline</h2><span className="studio-counter">{clock(position)} / {clock(duration)}</span></div>
        <div className="studio-timeline-actions">
          <button className="studio-button" disabled={selected?position<=selected.start||position>=selected.end:!canSplit} onClick={split} title="Split at playhead or choose a timestamp">✂</button>
          <button className="studio-button" disabled={selectedIndex <= 0} onClick={() => onMove(-1)} title="Move selected clip earlier" aria-label="Move selected clip earlier">←</button>
          <button className="studio-button" disabled={selectedIndex < 0 || selectedIndex >= clips.length - 1} onClick={() => onMove(1)} title="Move selected clip later" aria-label="Move selected clip later">→</button>
          <button className="studio-button" disabled={!selected&&selectedIndex < 0} onClick={()=>{if(selected){setTracks(items=>items.filter(t=>t.id!==trackId));setTrackId(null)}else onRemove()}}>⌫</button>
          <button className="studio-button studio-primary" disabled={selectedIndex < 0 || downloadDisabled} onClick={onDownload}>↓</button>
        </div>
        <div className="mg-extra-tools"><button className="mg-icon" title="Duplicate timed track" disabled={!selected} onClick={()=>{const id=crypto.randomUUID();setTracks(items=>[...items,{...selected,id}]);setTrackId(id)}}>⧉</button><button className="mg-icon" title="Snap" aria-pressed={snap} onClick={()=>setSnap(v=>!v)}>⊙</button><button className="mg-icon" title="Undo video edit" disabled={!canUndo} onClick={onUndo}>↶</button><button className="mg-icon" title="Redo video edit" disabled={!canRedo} onClick={onRedo}>↷</button></div><div className="studio-timeline-zoom">
          <button className="studio-button studio-icon-button" aria-label="Zoom out timeline" disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - .5))}>−</button>
          <input type="range" aria-label="Timeline zoom" min="1" max="8" step=".5" value={zoom} onChange={e => setZoom(Number(e.target.value))}/>
          <button className="studio-button studio-icon-button" aria-label="Zoom in timeline" disabled={zoom >= 8} onClick={() => setZoom(value => Math.min(8, value + .5))}>+</button>
        </div>
      </div>
      <div className="studio-timeline-scroll">
        <div className="studio-timeline-axis mg-axis" style={{ width: zoom * 100 + '%' }}>
          <div className="mg-lane mg-ruler"><div className="studio-track-label"/><div className="mg-content">{Array.from({length:11},(_,i)=><span key={i} style={{left:i*10+"%"}}>{clock(duration*i/10)}</span>)}
            <input type="range" min="0" max={duration || 1} step="any" value={Math.min(position, duration)} disabled={!duration}
              aria-label="Timeline playhead" onChange={e => onSeek(Number(e.target.value))}/></div>
          </div>
          {lane("Overlay","T")}
          <div className="mg-lane">
            <div className="studio-track-label"><button className="mg-icon" title="Mute video" aria-pressed={design.muted} onClick={()=>setDesign(p=>({...p,muted:!p.muted}))}>{design.muted?"🔇":"♪"}</button></div>
            <div className="studio-track-content studio-clip-track">
              {!clips.length && <span className="studio-track-empty">Add media to the timeline</span>}
              {clips.map((clip, index) => {
                const asset = assets.find(item => item.id === clip.assetId);
                return <button key={clip.id} aria-pressed={clip.id === selectedId} aria-label={'Select ' + (clip.label || asset?.name || 'clip') + ', ' + clipDuration(clip).toFixed(2) + ' seconds'}
                  className={'studio-timeline-clip ' + (clip.id === selectedId ? 'is-selected' : '')}
                  style={{ flex: '0 0 ' + clipDuration(clip) / duration * 100 + '%' }}
                  draggable={Boolean(onReorder)} onDragStart={event => {
                    videoDrag.current = clip.id;
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', clip.id);
                  }} onDragEnd={() => { videoDrag.current = null; }}
                  onDragOver={event => { if (videoDrag.current) event.preventDefault(); }}
                  onDrop={event => { event.preventDefault(); if (videoDrag.current && videoDrag.current !== clip.id) onReorder(videoDrag.current, clip.id); videoDrag.current = null; }}
                  onClick={() => {setTrackId(null);onSelect(clip.id)}}>
                  <small>{ranking && clip.rank ? "#" + clip.rank : String(index + 1).padStart(2, "0")} · {clipDuration(clip).toFixed(1)}s</small><strong title={asset?.name}>{clip.label || asset?.name || 'Media'}</strong><div className="mg-filmstrip">{asset?.kind==="image"?<img src={asset.url} alt=""/>:previewSource(asset)?<video key={previewSource(asset)} src={previewSource(asset)+"#t="+clip.start} muted preload="metadata" playsInline onLoadedMetadata={event => { if (clip.start > 0) event.currentTarget.currentTime = clip.start; }}/>:null}</div>
                </button>;
              })}
            </div>
          </div>
          {lane("Captions","CC")}{lane("Voiceover","♩")}{lane("Audio","♫")}
          <div className="mg-playhead" style={{left:'calc(32px + (100% - 32px) * '+Math.min(1,position/total)+')'}}/>
        </div>
      </div>
      {selected&&<TrackEditor tracks={[selected]} setTracks={fn=>setTracks(items=>[...items.filter(t=>t.id!==selected.id),...fn(items.filter(t=>t.id===selected.id))])} assets={assets} duration={duration} position={position} compact/>}
    </section>
  );
}
