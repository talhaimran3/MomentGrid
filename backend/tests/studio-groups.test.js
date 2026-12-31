import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createEditGroup, scopedDocument, mergeScope, assetInUse, validateWorkspaceDocument } from '../src/services/studio-groups.js';
import { validateDocument } from '../src/services/studio-document.js';
import { emptyProject } from '../../frontend/src/features/projects/project-document.js';

function fixture(){
  const doc=emptyProject({name:'Long video'});
  const id=randomUUID();
  doc.assets.push({id,name:'source.mp4',kind:'video',duration:3600});
  doc.clips=[{id:randomUUID(),assetId:id,start:100,end:103},{id:randomUUID(),assetId:id,start:200,end:204}];
  doc.tracks=[{id:randomUUID(),kind:'Captions',text:'First',sourceClipId:doc.clips[0].id,sourceStart:100,sourceEnd:101,start:0,end:1},
    {id:randomUUID(),kind:'Overlay',text:'Main only',start:0,end:1}];
  return doc;
}
test('independent ranking groups reference the same source without changing the main timeline',()=>{
  const parent=fixture();
  const a=createEditGroup(parent,{name:'Rank 1-5',clipIds:[parent.clips[0].id]});
  const b=createEditGroup(a.document,{name:'Rank 6-10',clipIds:[parent.clips[1].id]});
  assert.equal(b.document.assets.length,1);
  assert.deepEqual(b.document.clips,parent.clips);
  const first=scopedDocument(b.document,a.id);
  const second=scopedDocument(b.document,b.id);
  assert.equal(first.clips[0].start,100);
  assert.equal(second.clips[0].start,200);
  assert.notEqual(first.clips[0].id,parent.clips[0].id);
  assert.equal(first.tracks.length,1);
  assert.equal(first.tracks[0].sourceClipId,first.clips[0].id);
  assert.ok(!('groups' in first));
  assert.equal(validateDocument(first),3);
  assert.equal(validateDocument(second),4);
  const saved=mergeScope(b.document,a.id,{...first,design:{...first.design,title:'New title'}});
  assert.equal(scopedDocument(saved,a.id).design.title,'New title');
  assert.equal(scopedDocument(saved,b.id).design.title,'');
  assert.equal(scopedDocument(saved,null).design.title,'');
  assert.equal(assetInUse(saved,parent.assets[0].id),true);
});
test('adding existing clips to group remaps timestamps, enforces rank and group limits',()=>{
  const parent=fixture();
  const a=createEditGroup(parent,{name:'Group',clipIds:[parent.clips[1].id]});
  const b=createEditGroup(a.document,{targetGroupId:a.id,clipIds:[parent.clips[0].id]});
  const edit=scopedDocument(b.document,a.id);
  assert.equal(edit.clips.length,2);
  assert.equal(edit.tracks[0].start,4);
  assert.equal(edit.tracks[0].end,5);
  assert.equal(validateDocument(edit),7);
  assert.throws(()=>createEditGroup(parent,{name:'Invalid',clipIds:['missing']}));
  assert.throws(()=>scopedDocument(parent,randomUUID()));
});
test('long source individual media edit is empty and reusable; short media begins with one clip',()=>{
  const doc=fixture();
  const long=createEditGroup(doc,{assetId:doc.assets[0].id});
  assert.equal(scopedDocument(long.document,long.id).clips.length,0);
  assert.equal(createEditGroup(long.document,{assetId:doc.assets[0].id}).id,long.id);
  const short={id:randomUUID(),kind:'image',name:'picture.png',duration:5};
  const parent={...long.document,assets:[...long.document.assets,short]};
  const group=createEditGroup(parent,{assetId:short.id});
  assert.equal(scopedDocument(group.document,group.id).clips[0].assetId,short.id);
  assert.equal(validateDocument(scopedDocument(group.document,group.id)),5);
});
test('main saves preserve sibling groups and shared asset metadata',()=>{
  const parent=fixture();
  const {document,id}=createEditGroup(parent,{name:'Group',clipIds:[parent.clips[0].id]});
  const root=scopedDocument(document,null);
  const updated=mergeScope(document,null,{...root,name:'Renamed'});
  assert.equal(updated.name,'Renamed');
  assert.equal(scopedDocument(updated,id).name,'Group');
  assert.throws(()=>validateWorkspaceDocument({...updated,groups:[...updated.groups,...updated.groups]}));
  assert.equal(assetInUse(updated,randomUUID()),false);
});

test('authorized group API saves separate documents and queues only selected group snapshot', async () => {
  const {default:express}=await import('express');
  const {default:jwt}=await import('jsonwebtoken');
  const {createStudioRouter}=await import('../src/routes/studio.routes.js');
  const previous=process.env.JWT_SECRET;
  process.env.JWT_SECRET='test-groups-session-secret-long-enough';
  const parent=fixture();
  const unused={id:randomUUID(),name:'unused.png',kind:'image',duration:5};parent.assets.push(unused);
  const owner='talhatlh3@gmail.com';
  const item={id:randomUUID(),owner,document:parent,updatedAt:new Date(),assets:parent.assets.map(a=>({...a,ready:true,mimeType:a.kind==='image'?'image/png':'video/mp4',sizeBytes:100}))};
  const jobs=[],queued=[],removed=[];
  const db={
    studioProject:{
      findMany:async()=>[item],
      findFirst:async({where})=>where.id===item.id&&where.owner===owner?item:null,
      updateMany:async({where,data})=>{
        if(where.id!==item.id||Number(where.updatedAt)!==Number(item.updatedAt))return {count:0};
        Object.assign(item,data);return {count:1};
      }},
    studioAsset:{
      update:async({where,data})=>Object.assign(item.assets.find(a=>a.id===where.projectId_id.id),data),
      delete:async({where})=>{item.assets=item.assets.filter(a=>a.id!==where.projectId_id.id);}
    },
    studioJob:{
      findMany:async({where})=>jobs.filter(j=>(!where.projectId||j.projectId===where.projectId) && (!('groupId' in where)||j.groupId===where.groupId) && (typeof where.kind!=='string'||j.kind===where.kind)
        && (!where.state?.in||where.state.in.includes(j.state)) && (!where.state?.notIn||!where.state.notIn.includes(j.state))).map(j=>({...j,project:{document:item.document}})),
      count:async()=>0,
      create:async({data})=>{jobs.push({...data,state:'waiting'});return data;}
    },$transaction:async callback=>callback(db)
  };
  const app=express();app.use(express.json());
  app.use('/studio',createStudioRouter(db,()=>({createDownloadUrl:async()=> 'https://example.test/private',remove:async key=>removed.push(key)}),()=>({add:async(name,data)=>queued.push({name,data})})));
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/studio';
  const cookie='mg_session='+jwt.sign({sub:'owner',email:owner},process.env.JWT_SECRET,{issuer:'momentgrid',audience:'momentgrid-app'});
  try{
    const list=await (await fetch(base,{headers:{cookie}})).json();
    const headers={cookie,'Content-Type':'application/json','X-MomentGrid-Studio':list.csrfToken};
    const url=base+'/'+item.id;
    const request=(path,method,body)=>fetch(url+path,{method,headers,body:JSON.stringify(body)});
    const created=await request('/groups','POST',{name:'Second group',clipIds:[parent.clips[1].id]});
    assert.equal(created.status,200);
    const {id,revision}=await created.json();
    const group=await (await fetch(url+'?group='+id,{headers})).json();
    assert.equal(group.clips.length,1);
    assert.equal(group.clips[0].start,200);
    const edited={...scopedDocument(item.document,id),design:{...group.design,title:'Only group'}};
    const save=await request('?group='+id,'PUT',{...edited,revision});
    assert.equal(save.status,200);
    assert.equal((await request('?group='+id,'PUT',{...edited,revision})).status,409);
    assert.equal(item.document.clips.length,2);
    assert.equal(item.document.design.title,'');
    const run=await request('/jobs?group='+id,'POST',{kind:'render',resolution:720});
    assert.equal(run.status,200);
    assert.equal(jobs[0].groupId,id);
    assert.equal(queued[0].data.doc.clips.length,1);
    assert.equal(queued[0].data.doc.design.title,'Only group');
    assert.ok(!('groups' in queued[0].data.doc));
    assert.equal((await request('/media/'+parent.assets[0].id,'DELETE',{})).status,409);
    const activity=await (await fetch(base+'/activity',{headers})).json();
    assert.equal(activity.jobs[0].groupId,id);
    assert.equal(activity.jobs[0].groupName,'Second group');
    assert.equal((await request('/media/'+unused.id+'/rename','POST',{name:'Renamed image'})).status,200);
    assert.equal(item.document.assets.find(a=>a.id===unused.id).name,'Renamed image');
    assert.equal((await request('/media/'+unused.id,'DELETE',{})).status,409);
    jobs[0].state='completed';
    assert.equal((await request('/media/'+unused.id,'DELETE',{})).status,200);
    assert.equal(removed.length,1);
    assert.ok(!item.document.assets.some(a=>a.id===unused.id));
    assert.equal((await request('/groups','POST',{name:'Invalid',clipIds:[randomUUID()]})).status,400);
  }finally{
    await new Promise(resolve=>server.close(resolve));
    if(previous===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=previous;
  }
});
