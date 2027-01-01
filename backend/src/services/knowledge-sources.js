import { LIMITS, digest, redactPayload } from './knowledge-safety.js';
export { repositoryDocuments } from './knowledge-repository.js';

function record(kind, id, title, value) {
  return { id: digest(kind + ':' + id), kind, title, sourceRef:kind + ':' + id,
    content: JSON.stringify(redactPayload(value)).slice(0, LIMITS.textChars) };
}

export async function activityDocuments(owner, db) {
  const since = new Date(Date.now()-30*86400000);
  const [projects,jobs,events,plans,notifications] = await Promise.all([
    db.studioProject.findMany({where:{owner},take:20,orderBy:{updatedAt:'desc'},select:{id:true,document:true,updatedAt:true}}),
    db.studioJob.findMany({where:{project:{owner}, createdAt:{gte:since}},take:60,orderBy:{createdAt:'desc'},
      select:{id:true,projectId:true,kind:true,state:true,progress:true,result:true,createdAt:true}}),
    db.knowledgeEvent.findMany({where:{owner,createdAt:{gte:since}},take:60,orderBy:{createdAt:'desc'}}),
    db.contentPlan.findMany({where:{owner},take:15,orderBy:{updatedAt:'desc'},select:{id:true,title:true,notes:true,script:true,status:true,updatedAt:true}}),
    db.assistantNotification.findMany({where:{owner,createdAt:{gte:since}},take:20,orderBy:{createdAt:'desc'},
      select:{id:true,type:true,severity:true,title:true,message:true,createdAt:true}})
  ]);
  const docs = [];
  for (const p of projects) {
    const d=p.document || {};
    docs.push(record('activity',p.id,'Project: '+(d.name || 'Untitled'),{id:p.id,mode:d.mode,name:d.name,ratio:d.design?.ratio,
      title:d.design?.title,clips:(d.clips||[]).slice(0,20).map(c=>({label:c.label,start:c.start,end:c.end,rank:c.rank})),
      media:(d.assets||[]).slice(0,15).map(a=>({name:a.name,kind:a.kind,duration:a.duration,codec:a.codec})),updatedAt:p.updatedAt}));
  }
  for (const job of jobs) docs.push(record('activity',job.id,'Job '+job.kind+' '+job.state,{
    id:job.id,projectId:job.projectId,kind:job.kind,state:job.state,progress:job.progress,
    diagnostic:job.result?.diagnostic, createdAt:job.createdAt,
    // Only bounded speech excerpts, never media blobs or signed URLs.
    transcript:job.kind==='transcription' && job.state==='completed' ? (job.result?.segments||[]).slice(0,20).map(s=>({start:s.start,end:s.end,text:s.text || (s.words||[]).map(w=>w.text).join(' ')})) : undefined
  }));
  for (const event of events) docs.push(record('activity',event.id,'Application '+event.area+' HTTP '+event.status,{
    area:event.area,route:event.route,method:event.method,status:event.status,occurrences:event.occurrences,createdAt:event.createdAt}));
  for (const plan of plans) docs.push(record('activity',plan.id,'Content plan: '+plan.title,plan));
  for (const n of notifications) docs.push(record('activity',n.id,'Notification: '+n.title,n));
  return docs;
}

export async function conversationDocuments(owner, db) {
  const threads = await db.aiChatThread.findMany({where:{owner,consentedAt:{not:null}},take:12,orderBy:{updatedAt:'desc'},
    select:{id:true,title:true, messages:{where:{role:'user'},take:6,orderBy:{createdAt:'desc'},select:{content:true,createdAt:true}}}});
  return threads.map(t => record('memory',t.id,'Conversation: '+t.title,{title:t.title,messages:t.messages}));
}

// Live, bounded database facts. No generated SQL, credentials, raw publishing
// receipts, signed links, or historical copies of platform statistics.
export async function workspaceFacts(owner, db) {
  const [projects,jobs,research,plans,publishing,events] = await Promise.all([
    db.studioProject.count({where:{owner}}),
    db.studioJob.findMany({where:{project:{owner}},take:100,orderBy:{createdAt:'desc'},
      select:{id:true,kind:true,state:true,progress:true,createdAt:true}}),
    db.researchRecord.findMany({where:{owner},take:15,orderBy:{updatedAt:'desc'},select:{videoId:true,shortlisted:true,updatedAt:true,video:true}}),
    db.contentPlan.findMany({where:{owner},take:10,orderBy:{updatedAt:'desc'},select:{id:true,title:true,status:true,dueAt:true}}),
    db.publishingJob.findMany({where:{owner},take:10,orderBy:{updatedAt:'desc'},select:{id:true,title:true,status:true,publishedAt:true,scheduledAt:true,errorMessage:true}}),
    db.knowledgeEvent.findMany({where:{owner,status:{gte:400}},take:12,orderBy:{createdAt:'desc'},
      select:{area:true,route:true,status:true,occurrences:true,createdAt:true}})
  ]);
  const shortlisted = research.filter(r=>r.shortlisted).map(r=>({id:r.videoId,platform:r.video?.platform,
    // Avoid expired platform metadata: omit all YouTube titles/stats here. Existing Research API owns retention.
    ...(r.video?.platform !== 'youtube' ? {title:r.video?.title} : {}),updatedAt:r.updatedAt}));
  return redactPayload({checkedAt:new Date(),projects,jobSample:jobs.length,recentJobs:jobs.slice(0,8),shortlisted,
    plans,publishing,applicationErrors:events,note:'Latest bounded database records; not full historical totals or live social-platform statistics.'});
}
