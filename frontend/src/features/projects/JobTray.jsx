import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getJob, getWorkspaceActivity } from '../../api/studio.js';
import './job-tray.css';

const running = job => ['waiting','active','pausing','cancelling'].includes(job.status);
export default function JobTray() {
  const {pathname}=useLocation();
  const [jobs,setJobs]=useState([]);
  const [open,setOpen]=useState(false);
  const [error,setError]=useState('');
  const [detail,setDetail]=useState(null);
  const hidden=pathname==='/'||pathname==='/login';
  useEffect(()=>{
    if(hidden)return;
    let stopped=false,timer;
    async function refresh(){
      clearTimeout(timer);
      if(document.hidden){timer=setTimeout(refresh,30000);return;}
      let delay=30000;
      try {
        const data=await getWorkspaceActivity();
        if(stopped)return;
        const list=(data.jobs||[]).slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
        setJobs([...list.filter(running),...list.filter(job=>!running(job)).slice(0,20)]);setError('');
        if(list.some(running))delay=15000;
      }catch(e){if(!stopped)setError(e.message);}
      if(!stopped)timer=setTimeout(refresh,delay);
    }
    refresh();
    window.addEventListener('momentgrid-job-started',refresh);
    return()=>{stopped=true;clearTimeout(timer);window.removeEventListener('momentgrid-job-started',refresh);};
  },[hidden]);
  async function show(job){
    try{setDetail(await getJob(job.projectId,job.id));setError('');}catch(e){setError(e.message);}
  }
  const active=jobs.filter(running);
  if(hidden||!jobs.length)return null;
  return <aside className="mg-job-tray" aria-label="Background jobs">
    {open&&<section className="mg-job-drawer"><header><strong>Background jobs</strong><button onClick={()=>setOpen(false)}>Minimize</button></header>
      {error&&<p role="alert">{error}</p>}
      {jobs.map(job=><article key={job.id}><div><strong>{job.label} · {job.groupName||'Main timeline'}</strong><small>{job.kind} · {job.status} · {job.progress}%</small></div>{running(job)&&<progress max={100} value={job.progress}/>}
        <div className="mg-job-links"><Link target={pathname==='/studio'?'_blank':undefined} rel={pathname==='/studio'?'noopener':undefined} to={job.kind==='workflow'?'/automation':'/studio?project='+job.projectId+(job.groupId?'&group='+job.groupId:'')}>{job.kind==='workflow'?'Manage workflow':'Open timeline'}</Link>{job.status==='completed'&&['render','extract'].includes(job.kind)&&<button onClick={()=>show(job)}>Get download</button>}</div>
      </article>)}
      {detail&&<article><strong>Export downloads</strong>{detail.downloadUrl&&<a href={detail.downloadUrl} download>Download video</a>}{detail.zipUrl&&<a href={detail.zipUrl} download>Download ZIP</a>}{detail.downloads?.map(file=><a key={file.id} href={file.url} download>Download {file.id.slice(0,8)}</a>)}<button onClick={()=>setDetail(null)}>Close downloads</button></article>}
      <Link target={pathname==='/studio'?'_blank':undefined} rel={pathname==='/studio'?'noopener':undefined} to="/processing">View all processing</Link>
    </section>}
    {!open&&<button className="mg-job-pill" onClick={()=>setOpen(true)} aria-expanded={open}><span className={active.length?'mg-job-running':''}/>{active.length?active.length+' job'+(active.length!==1?'s':'')+' running':'Background jobs'} <b>⌃</b></button>}
  </aside>;
}
