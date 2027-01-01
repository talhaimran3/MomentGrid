import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getKnowledgeStatus, getKnowledgeFacts, saveKnowledgeSettings, addKnowledgeDocument,
  removeKnowledgeDocument, refreshKnowledge, searchKnowledge, testKnowledgeModel, purgeKnowledge } from '../../api/ai.js';
import './knowledge.css';

const sources = [
  ['repository','Repository files','Tracked source, tests and documentation from the server checkout.'],
  ['uploads','Approved files','Documents and text files you explicitly add here.'],
  ['activity','Application activity','Project records, worker diagnostics, route statuses, plans and transcript excerpts.'],
  ['memory','AI memory','Your approved notes and recent user messages from consented conversations.']
];
const controls = [
  ['enabled','Enable knowledge engine'],
  ['shareContext','Allow relevant redacted context in approved cloud AI requests'],
  ['allowRefresh','Allow assistant to refresh the index on an explicit request'],
  ['dailyRefresh','Refresh daily in the background']
];
const providerLabels = {onnx:'Quantized ONNX (recommended)',pytorch:'PyTorch MiniLM (optional)',keyword:'PostgreSQL keyword search'};
const active = run => ['waiting','active'].includes(run?.state);

export default function KnowledgePage() {
  const [data,setData]=useState(null);
  const [settings,setSettings]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [query,setQuery]=useState('');
  const [results,setResults]=useState(null);
  const [title,setTitle]=useState('');
  const [note,setNote]=useState('');
  const [kind,setKind]=useState('uploads');
  const [facts,setFacts]=useState(null);
  const [modelTest,setModelTest]=useState(null);
  const fileInput=useRef(null);
  const lock=useRef(false);
  async function load(reset=false){
    const next=await getKnowledgeStatus();
    setData(next);
    if(reset)setSettings(next.settings);
    return next;
  }
  useEffect(()=>{load(true).catch(e=>setError(e.message));},[]);
  const run=data?.runs?.[0];
  useEffect(()=>{
    if(!active(run))return;
    const timer=setInterval(()=>load().catch(e=>setError(e.message)),5000);
    return()=>clearInterval(timer);
  },[run?.id,run?.state]);
  async function action(fn){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');setNotice('');
    try{await fn();}catch(e){setError(e.message);}
    finally{lock.current=false;setBusy(false);}
  }
  function toggle(key,value){setSettings(prev=>({...prev,[key]:value}));}
  const token=data?.csrfToken;
  async function upload(file){
    if(!file)return;
    await action(async()=>{
      if(file.size>512*1024)throw new Error('Maximum file size is 512 KiB.');
      const bytes=new Uint8Array(await file.arrayBuffer());
      let binary='';
      for(let offset=0;offset<bytes.length;offset+=8192)binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
      await addKnowledgeDocument({kind:'uploads',title:file.name,base64:btoa(binary)},token);
      setNotice('Document saved. Refresh the index to include it.');await load();
    });
  }
  if(!data||!settings)return <main className="mg-knowledge"><header><h1>Knowledge & Intelligence</h1></header><p role={error?'alert':'status'}>{error||'Loading knowledge settings…'}</p><button onClick={()=>load(true).catch(e=>setError(e.message))}>Retry</button></main>;
  return <main className="mg-knowledge">
    <header className="mg-knowledge-head"><div><h1>Knowledge & Intelligence</h1><p>Private workspace retrieval, diagnostics and controlled AI memory.</p></div><Link to="/assistant" className="mg-primary-button">Open AI Assistant</Link></header>
    {error&&<p role="alert" className="mg-knowledge-error">{error}</p>}
    {notice&&<p role="status">{notice}</p>}
    <div className="mg-knowledge-metrics">
      <article><small>Indexed chunks</small><strong>{data.chunks} / {data.limits.chunks + (data.limits.repoChunks||0)}</strong></article>
      <article><small>Repository files</small><strong>{data.repositoryFiles||0} / {run?.result?.repository?.available||"—"}</strong></article>
      <article><small>Vector embeddings</small><strong>{data.embedded}</strong></article>
      <article><small>Retrieval mode</small><strong>{data.mode==='hybrid'?'Hybrid':'Keyword'}</strong></article>
      <article><small>External embedding API</small><strong>Disabled</strong></article>
    </div>
    <div className="mg-knowledge-grid">
      <section className="mg-dashboard-panel"><h2>Sources & permissions</h2>
        {sources.map(([key,label,description])=><label className="mg-knowledge-check" key={key}><input type="checkbox" checked={settings[key]} onChange={e=>toggle(key,e.target.checked)}/><span><strong>{label}</strong><small>{description}</small></span></label>)}
        <hr/>
        {controls.map(([key,label])=><label className="mg-knowledge-check" key={key}><input type="checkbox" checked={settings[key]} onChange={e=>toggle(key,e.target.checked)}/><span>{label}</span></label>)}
        <p className="mg-knowledge-hint">No arbitrary SQL, file access, shell execution, media deletion, publishing or paid inference. Existing retry approvals remain in force. Redaction is best effort; do not index secrets.</p>
        <button className="mg-primary-button" disabled={busy} onClick={()=>action(async()=>{await saveKnowledgeSettings(settings,token);await load(true);setModelTest(null);setResults(null);setNotice('Settings saved. Refresh the index if the embedding provider changed.');})}>Save settings</button>
      </section>
      <section className="mg-dashboard-panel"><h2>Embedding & indexing</h2>
        <label>Embedding provider
          <select value={settings.embeddingProvider||'onnx'} onChange={e=>toggle('embeddingProvider',e.target.value)} disabled={busy}>
            {(data.providers||[]).map(provider=><option value={provider.id} key={provider.id}>{providerLabels[provider.id]} — {provider.configured?'configured':'setup required'}</option>)}
          </select>
        </label>
        <p><strong>{providerLabels[data.settings.embeddingProvider]}</strong><br/>{data.settings.embeddingProvider==='keyword'?'No embedding model required':'384 dimensions · local CPU · offline inference'}</p>
        <p className="mg-knowledge-hint">Save settings before testing or refreshing. Changing provider requires a new index; keyword search remains available. No external embedding API is used.</p>
        <p>{data.settings.embeddingProvider==='keyword'?'Keyword-only mode is active.':data.modelConfigured?'Local model files configured. Run a test to verify.':'Local model is not configured. Keyword search works without it.'}</p>
        <div className="mg-knowledge-buttons"><button disabled={busy||!data.settings.enabled} onClick={()=>action(async()=>setModelTest(await testKnowledgeModel(token)))}>Test local model</button>
          <button className="mg-primary-button" disabled={busy||!data.settings.enabled||active(run)} onClick={()=>action(async()=>{await refreshKnowledge(token);await load();setNotice('Index refresh queued. You can continue working.');})}>Refresh index</button></div>
        {modelTest&&<p role="status">{modelTest.detail} {modelTest.latencyMs} ms</p>}
        {run&&<div className="mg-knowledge-job"><strong>Latest refresh: {run.state}</strong><progress max="100" value={run.progress||0}/><small>{run.progress||0}% · {new Date(run.updatedAt).toLocaleString()}</small>
          {run.result?.error&&<p role="alert">{run.result.error}</p>}
          {run.result?.modelNote&&<p>{run.result.modelNote}</p>}
          {run.result?.repository&&<p>Repository: {run.result.repository.status} · {run.result.repository.indexed} indexed · {run.result.repository.reused||0} reused · {run.result.repository.changed??run.result.repository.indexed} changed · {run.result.repository.skipped} skipped · {run.result.repository.revision||'No revision'}</p>}
          {run.result?.capped&&<small>Index reached the configured chunk limit.</small>}
          {run.result?.repository?.skippedExamples?.map(file=><small key={file.path}>{file.path}: {file.reason}</small>)}
        </div>}
        <h3>Refresh history</h3>
        {data.runs.map(item=><div className="mg-knowledge-row" key={item.id}><span>{new Date(item.createdAt).toLocaleString()}</span><strong>{item.state}</strong></div>)}
        <p className="mg-knowledge-hint">One refresh per 15 minutes; optional daily indexing uses the existing media queue.</p>
      </section>
      <section className="mg-dashboard-panel"><h2>Approved documents & memory</h2>
        <div className="mg-knowledge-buttons"><button disabled={busy||!data.settings.enabled||!data.settings.uploads} onClick={()=>fileInput.current?.click()}>Add file</button>
          <input ref={fileInput} type="file" hidden accept=".txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py,.sql,.log,.srt,.vtt,.yaml,.yml,.pdf,.docx" onChange={e=>{const file=e.target.files[0];e.target.value='';upload(file);}}/></div>
        <small>Text, PDF or DOCX, up to 512 KiB. Text is redacted and bounded; scanned PDFs require OCR separately.</small>
        <form onSubmit={e=>{e.preventDefault();action(async()=>{await addKnowledgeDocument({title,content:note,kind},token);setTitle('');setNote('');await load();setNotice('Saved. Refresh the index to include it.');});}}>
          <label>Type<select value={kind} onChange={e=>setKind(e.target.value)}><option value="uploads">Document</option><option value="memory">AI memory note</option></select></label>
          <label>Title<input value={title} required maxLength={160} onChange={e=>setTitle(e.target.value)}/></label>
          <label>Text<textarea value={note} required maxLength={30000} rows={4} onChange={e=>setNote(e.target.value)}/></label>
          <button disabled={busy||!data.settings.enabled||!data.settings[kind]}>Save note</button>
        </form>
        {data.documents.map(doc=><div className="mg-knowledge-row" key={doc.id}><span><strong>{doc.title}</strong><small>{doc.kind}</small></span><button disabled={busy} onClick={()=>{if(window.confirm('Remove this knowledge document and its indexed chunks?'))action(async()=>{await removeKnowledgeDocument(doc.id,token);await load();setResults(null);});}}>Remove</button></div>)}
        {!data.documents.length&&<p>No approved documents yet.</p>}
      </section>
      <section className="mg-dashboard-panel"><h2>Search knowledge</h2>
        <form onSubmit={e=>{e.preventDefault();action(async()=>setResults(await searchKnowledge(query,token)));}}>
          <label>Question<input value={query} onChange={e=>setQuery(e.target.value)} maxLength={400} placeholder="Why did the latest export fail?" required/></label>
          <button disabled={busy||!data.settings.enabled}>Search</button>
        </form>
        {results&&<div><p>{results.mode} · {results.sources.length} results</p>
          {results.sources.map(source=><article className="mg-knowledge-result" key={source.id}><strong>[{source.id}] {source.title}</strong><small>{source.sourceRef} · {source.lineStart!=null?'lines '+source.lineStart+'–'+source.lineEnd:'part '+source.part} · {new Date(source.indexedAt).toLocaleDateString()}</small><p>{source.excerpt}</p></article>)}
          {!results.sources.length&&<p>No relevant indexed evidence. Refresh the index or try another query.</p>}
        </div>}
      </section>
      <section className="mg-dashboard-panel"><h2>Live workspace diagnostics</h2>
        <button disabled={busy||!data.settings.enabled} onClick={()=>action(async()=>setFacts(await getKnowledgeFacts()))}>Inspect current records</button>
        {facts&&<div><p>{facts.projects} projects · {facts.jobSample} sampled jobs · {facts.shortlisted.length} recent shortlisted records</p>
          {facts.recentJobs.map(job=><div key={job.id} className="mg-knowledge-row"><span>{job.kind}</span><strong>{job.state} · {job.progress}%</strong></div>)}
          <h3>Recent app errors</h3>{facts.applicationErrors.map((event,index)=><div className="mg-knowledge-row" key={index}><span>{event.area} {event.route}</span><strong>HTTP {event.status} × {event.occurrences}</strong></div>)}
          {!facts.applicationErrors.length&&<p>No recorded recent application errors.</p>}<small>{facts.note}</small></div>}
      </section>
      <section className="mg-dashboard-panel"><h2>Privacy & storage</h2>
        <p>Only the selected owner’s knowledge is retrieved. Clearing the index does not delete source projects, original media, GitHub files or conversations.</p>
        <button disabled={busy} className="mg-knowledge-danger" onClick={()=>{if(window.confirm('Delete all indexed knowledge, uploaded knowledge documents, notes and knowledge activity records? The feature will be disabled.'))action(async()=>{await purgeKnowledge(token);setResults(null);setFacts(null);await load(true);setNotice('Knowledge cleared.');});}}>Clear knowledge and disable</button>
      </section>
    </div>
  </main>;
}
