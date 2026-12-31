import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createStudioRouter } from '../src/routes/studio.routes.js';
import { MIB, PROJECT_RESERVE, measureProjectStorage, workspaceStorage, workspaceStorageLimit, reserveWorkspaceStorage, jobStorageAllowance } from '../src/services/studio-storage.js';

test('storage includes upload reservations, exports, proxies, workflow and failed jobs', () => {
  const usage = measureProjectStorage({
    assets: [{sizeBytes:100*MIB,ready:true},{sizeBytes:10*MIB,ready:false}],
    jobs: [
      {kind:'render',state:'completed',result:{size:20*MIB}},
      {kind:'extract',state:'waiting'},
      {kind:'voiceover',state:'failed'},
      {kind:'proxy',state:'completed',result:{size:5*MIB}},
      {kind:'workflow',state:'awaiting_approval',result:{size:30*MIB}},
      {kind:'moments',state:'completed',result:{size:100*MIB}}
    ]
  });
  assert.equal(usage.storedBytes,155*MIB);
  assert.equal(usage.reservedBytes,PROJECT_RESERVE+310*MIB);
  assert.equal(usage.usedBytes,usage.storedBytes+usage.reservedBytes);
  assert.equal(jobStorageAllowance('moments'),0);
  assert.equal(jobStorageAllowance('workflow'),250*MIB);
});

test('configuration cannot exceed the conservative workspace maximum', () => {
  assert.equal(workspaceStorageLimit({}),5120*MIB);
  assert.equal(workspaceStorageLimit({STUDIO_WORKSPACE_STORAGE_MB:'250'}),250*MIB);
  for (const input of ['0','5121','abc','10.5']) assert.throws(() => workspaceStorageLimit({STUDIO_WORKSPACE_STORAGE_MB:input}));
});

test('11th project can save, workspace-wide quota rejects new reservations, and deletion releases space', async () => {
  const oldLimit = process.env.STUDIO_WORKSPACE_STORAGE_MB;
  const oldSecret = process.env.JWT_SECRET;
  process.env.STUDIO_WORKSPACE_STORAGE_MB = '176';
  process.env.JWT_SECRET = 'test-secret-long-enough-for-studio-storage';
  const owner = 'talhatlh3@gmail.com';
  const document = {name:'Test',mode:'Manual Editing',script:'',assets:[],clips:[],tracks:[],
    design:{ratio:'9:16',fit:'contain',background:'#000000',textColor:'#ffffff',title:'',caption:'',watermark:'',fontSize:48,volume:100,muted:false}};
  const projects = Array.from({length:10},(_,i)=>({id:'old-'+i,owner:i===0?'other@example.com':owner,document,assets:[],jobs:[]}));
  const db = {
    $transaction: async fn => fn(db),
    studioProject: {
      findMany: async ({where}) => where ? projects.filter(p=>p.owner===where.owner) : projects,
      findFirst: async ({where}) => projects.find(p=>p.id===where.id && p.owner===where.owner),
      create: async ({data}) => {const item={...data,assets:[],jobs:[],updatedAt:new Date()};projects.push(item);return item;},
      delete: async ({where}) => projects.splice(projects.findIndex(p=>p.id===where.id),1)
    },
    studioAsset:{findMany:async()=>[],create:async()=>{throw new Error('Upload reservation must not be created');}},
    studioJob:{findMany:async()=>[],count:async()=>0,create:async()=>{throw new Error('Output job must not be created');}}
  };
  const app=express();app.use(express.json());app.use('/studio',createStudioRouter(db));
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/studio';
  const cookie='mg_session='+jwt.sign({sub:'owner',email:owner},process.env.JWT_SECRET,{issuer:'momentgrid',audience:'momentgrid-app'});
  try {
    const response=await fetch(base,{headers:{cookie}});
    const list=await response.json();
    assert.equal(response.status,200);
    assert.equal(list.projects.length,9);
    assert.equal(list.storage.projectCount,10);
    assert.equal(list.storage.availableBytes,16*MIB);
    const headers={cookie,'Content-Type':'application/json','X-MomentGrid-Studio':list.csrfToken};
    const create=()=>fetch(base,{method:'POST',headers,body:JSON.stringify(document)});
    const created=await create();
    assert.equal(created.status,200);
    const {id}=await created.json();
    assert.equal(projects.length,11);
    assert.equal((await create()).status,413);
    const assetId='12345678-1234-4234-8234-123456789abc';
    const upload=await fetch(base+'/'+id+'/media/'+assetId+'/upload',{method:'POST',headers,
      body:JSON.stringify({mimeType:'video/mp4',sizeBytes:MIB})});
    assert.equal(upload.status,413);
    const voiceover=await fetch(base+'/'+id+'/jobs',{method:'POST',headers,
      body:JSON.stringify({kind:'voiceover',text:'Test voiceover'})});
    assert.equal(voiceover.status,413);
    await assert.rejects(reserveWorkspaceStorage(db,1),error=>error.status===413);
    await reserveWorkspaceStorage(db,0);
    assert.equal((await fetch(base+'/'+id,{method:'DELETE',headers})).status,200);
    assert.equal((await workspaceStorage(db)).summary.availableBytes,16*MIB);
    assert.equal((await create()).status,200);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    if (oldLimit===undefined) delete process.env.STUDIO_WORKSPACE_STORAGE_MB;else process.env.STUDIO_WORKSPACE_STORAGE_MB=oldLimit;
    if (oldSecret===undefined) delete process.env.JWT_SECRET;else process.env.JWT_SECRET=oldSecret;
  }
});
