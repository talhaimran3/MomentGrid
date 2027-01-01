import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loadProject,saveProject,uploadAsset,createEditGroup,renameEditGroup,deleteEditGroup,renameProjectAsset,deleteProjectAsset,startJob } from '../../api/studio.js';
import { inspectMedia, assetMetadata, editDocument } from './project-document.js';
import { previewSource, shouldQueuePreview } from '../editor/media-compatibility.js';
import './project-workspace.css';

export default function ProjectWorkspace({id,onBack}) {
  const [doc,setDoc]=useState(null);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [previewId,setPreviewId]=useState(null);
  const [previewFailure,setPreviewFailure]=useState(false);
  const [previewOriginal,setPreviewOriginal]=useState(false);
  const attempts=useRef(new Set());
  const preview=doc?.assets.find(asset=>asset.id===previewId);
  const [rename,setRename]=useState(null);
  const [groupName,setGroupName]=useState('');
  const [pending,setPending]=useState([]);
  const input=useRef(null);
  const navigate=useNavigate();
  async function refresh(){const next=await loadProject(id);setDoc(next);return next;}
  useEffect(()=>{refresh().catch(e=>setError(e.message));},[id]);
  async function run(action) {
    if(busy)return;
    setBusy(true);setError('');
    try{await action();}catch(e){setError(e.message);}
    finally{setBusy(false);setStatus('');}
  }
  async function queuePreview(asset) {
    await run(async()=>{
      await startJob(id,{kind:'proxy',sourceId:asset.id});
      window.dispatchEvent(new Event('momentgrid-job-started'));
      await refresh();
    });
  }
  useEffect(()=>{
    if(!preview || busy || doc.activeJobs?.length || !shouldQueuePreview(preview,previewFailure) || attempts.current.has(preview.id))return;
    attempts.current.add(preview.id);
    queuePreview(preview);
  },[previewId,previewFailure,preview?.codec,preview?.proxyState,preview?.proxyUrl,busy,doc?.activeJobs?.length]);
  useEffect(()=>{
    if(!preview || !['waiting','active'].includes(preview.proxyState))return;
    const timer=setInterval(()=>refresh().catch(e=>setError(e.message)),4000);
    return()=>clearInterval(timer);
  },[previewId,preview?.proxyState]);

  async function upload(files,prepared=false) {
    await run(async()=>{
      let current=await refresh();
      const queue=prepared?files:await Promise.all([...files].map(async file=>{
        try{return await inspectMedia(file);}catch(e){return {name:file.name,error:e.message};}
      }));
      const failed=[];
      const messages=[];
      for(const asset of queue){
        if(asset.error){messages.push(asset.name+': '+asset.error);continue;}
        try{
          if(current.assets.some(item=>item.id===asset.id))continue;
          if(current.assets.length>=30)throw new Error('Project media limit reached (30 files).');
          setStatus('Uploading '+asset.name+'…');
          await uploadAsset(id,asset);
          await saveProject(id,{...editDocument(current),assets:[...current.assets.map(assetMetadata),assetMetadata(asset)]},null,current.revision);
          current=await refresh();
        }catch(e){failed.push(asset);messages.push(asset.name+': '+e.message);}
      }
      setPending(failed);
      if(messages.length)setError(messages.join('\n'));
    });
  }
  function openMedia(asset){
    run(async()=>{
      const result=await createEditGroup(id,{assetId:asset.id,revision:doc.revision});
      navigate('/studio?project='+id+'&group='+result.id);
    });
  }
  function addGroup(event){
    event.preventDefault();
    run(async()=>{await createEditGroup(id,{name:groupName,revision:doc.revision});setGroupName('');await refresh();});
  }
  function confirmRename(event){
    event.preventDefault();
    run(async()=>{
      if(rename.kind==='group')await renameEditGroup(id,rename.id,rename.name,doc.revision);
      else await renameProjectAsset(id,rename.id,rename.name,doc.revision);
      setRename(null);await refresh();
    });
  }
  function remove(item,group=false){
    if(!window.confirm(group?'Delete this edit group? Source media and completed exports are kept.':'Delete this source file? This cannot be undone.'))return;
    run(async()=>{
      if(group)await deleteEditGroup(id,item.id,doc.revision);
      else await deleteProjectAsset(id,item.id);
      await refresh();
    });
  }
  if(!doc)return <div className="mg-project-workspace"><button className="mg-secondary-button" onClick={onBack}>← Projects</button><p role={error?'alert':'status'}>{error||'Loading project…'}</p></div>;
  return <div className="mg-project-workspace">
    <header className="mg-dashboard-heading"><div><button className="mg-back-link" onClick={onBack}>← Projects</button><h1>{doc.name}</h1><p>{doc.assets.length} source files · {doc.groups.length} edit groups</p></div><Link className="mg-primary-button" to={'/studio?project='+id}>Open main timeline</Link></header>
    {error&&<p role="alert" className="mg-project-error">{error}</p>}
    {status&&<p role="status">{status}</p>}
    {pending.length>0&&<div><button disabled={busy} onClick={()=>upload(pending,true)}>Retry {pending.length} unsaved upload(s)</button></div>}
    <section className="mg-dashboard-panel mg-media-section">
      <div className="mg-workspace-section-head"><h2>Source media</h2><button className="mg-primary-button" disabled={busy} onClick={()=>input.current.click()}>Add media</button><input ref={input} type="file" multiple accept="video/*,image/*,audio/*" hidden onChange={e=>{const files=[...e.target.files];e.target.value='';upload(files);}}/></div>
      {!doc.assets.length&&<div className="mg-media-empty">Upload videos or pictures to start. Files are stored in your private media library.</div>}
      <div className="mg-media-grid">{doc.assets.map(asset=><article key={asset.id} className="mg-media-card">
        <button className="mg-media-thumb" disabled={!asset.url} onClick={()=>{setPreviewId(asset.id);setPreviewFailure(false);setPreviewOriginal(false);}} aria-label={'Preview '+asset.name}>{asset.kind==='image'&&asset.url?<img src={asset.url} alt="" loading="lazy"/>:<span>{asset.kind==='video'?'▶':asset.kind==='audio'?'♪':'▧'}</span>}</button>
        <strong title={asset.name}>{asset.name}</strong><small>{asset.kind} · {Math.round(asset.duration)}s{asset.codec?' · '+asset.codec.toUpperCase():''}{!asset.url?' · unavailable':''}</small>
        <div className="mg-media-actions">{asset.kind!=='audio'&&<button disabled={busy||!asset.url} onClick={()=>openMedia(asset)}>Edit</button>}<button disabled={busy} onClick={()=>setRename({...asset,kind:'asset'})}>Rename</button><button disabled={busy} onClick={()=>remove(asset)}>Delete</button></div>
      </article>)}</div>
      {preview&&<div className="mg-media-preview"><div className="mg-workspace-section-head"><strong>{preview.name}</strong><button onClick={()=>setPreviewId(null)}>Close</button></div>{preview.kind==='video'?<><video controls playsInline src={previewOriginal?preview.url:previewSource(preview)} onTimeUpdate={event=>{const video=event.currentTarget;const metrics=video.getVideoPlaybackQuality?.();if(!preview.proxyUrl&&video.currentTime>3&&(!video.videoWidth||(metrics&&metrics.totalVideoFrames===0)))setPreviewFailure(true);}} onError={()=>{if(preview.proxyUrl&&!previewOriginal)setPreviewOriginal(true);else setPreviewFailure(true);}}/>
        {['waiting','active'].includes(preview.proxyState)&&<p role="status">Creating compatible preview… {preview.proxyProgress||0}%</p>}
        {previewFailure&&<p role="alert">Unable to play this source. A compatible preview may be needed.</p>}
        {!preview.proxyUrl&&!['waiting','active'].includes(preview.proxyState)&&<button disabled={busy||Boolean(doc.activeJobs?.length)} onClick={()=>queuePreview(preview)}>{preview.proxyState==='failed'?'Retry preview':'Create compatible preview'}</button>}
        <button disabled={busy} onClick={()=>run(async()=>{setPreviewFailure(false);setPreviewOriginal(false);await refresh();})}>Refresh media</button></>:preview.kind==='audio'?<audio controls src={preview.url}/>:<img src={preview.url} alt={preview.name}/>}</div>}
    </section>
    <section className="mg-dashboard-panel"><div className="mg-workspace-section-head"><h2>Edit groups</h2><form onSubmit={addGroup}><input required maxLength={80} placeholder="New ranking group" aria-label="Ranking group name" value={groupName} onChange={e=>setGroupName(e.target.value)}/><button disabled={busy}>Create group</button></form></div>
      {!doc.groups.length&&<p>No groups yet. Create a group here or select clips in Studio to save them as a ranking group.</p>}
      {doc.groups.map(group=><div key={group.id} className="mg-project-row"><div><strong>{group.name}</strong><small>{group.kind==='media'?'Media edit':'Ranking'} · {group.clipCount} clips · {Math.round(group.duration)}s</small></div><div className="mg-project-actions"><Link to={'/studio?project='+id+'&group='+group.id}>Edit group</Link><button disabled={busy} onClick={()=>setRename({...group,kind:'group'})}>Rename</button><button disabled={busy} onClick={()=>remove(group,true)}>Delete group</button></div></div>)}
    </section>
    {rename&&<form className="mg-rename-form" onSubmit={confirmRename}><label>New name<input autoFocus required maxLength={rename.kind==='group'?80:255} value={rename.name} onChange={e=>setRename(old=>({...old,name:e.target.value}))}/></label><button disabled={busy}>Save</button><button type="button" onClick={()=>setRename(null)}>Cancel</button></form>}
  </div>;
}
