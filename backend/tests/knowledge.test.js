import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { redactText, redactPayload, allowedRepositoryPath, makeChunks, LIMITS, explicitRefreshIntent, lexicalTerms, validVector } from '../src/services/knowledge-safety.js';
import { extractKnowledgeFile, embedTexts } from '../src/services/knowledge-local.js';
import { repositoryDocuments, workspaceFacts } from '../src/services/knowledge-sources.js';
import { searchKnowledge, processKnowledgeIndex, queueKnowledgeRefresh, addKnowledgeDocument, deleteKnowledgeDocument, recordKnowledgeEvent } from '../src/services/knowledge-engine.js';

const owner='owner@example.com';
const defaults={enabled:true,repository:true,uploads:true,activity:true,memory:true,shareContext:true,allowRefresh:true,dailyRefresh:false};
const settingsDb=overrides=>({knowledgeSettings:{findUnique:async({where})=>{assert.equal(where.owner,owner);return {...defaults,...overrides};}}});

test('redaction removes secrets, signed links, emails and credentials while keeping operational counts',()=>{
  const raw='FFMPEG failure\nAPI_KEY="abc-secret"\nhttps://r2.example.com/private?signature=abc\nBearer private-token\na@example.com\npostgresql://admin:pw@server/db';
  const clean=redactText(raw);
  for(const secret of ['abc-secret','signature=abc','private-token','a@example.com','admin:pw'])assert.ok(!clean.includes(secret));
  assert.ok(clean.includes('FFMPEG failure'));
  assert.deepEqual(redactPayload({encryptedKey:'hidden',accessToken:'hidden',totalTokens:35,code:'FFMPEG'}),{totalTokens:35,code:'FFMPEG'});
});
test('repository policy blocks secret files, outside paths, generated files and symlinks',async()=>{
  assert.equal(allowedRepositoryPath('backend/src/services/studio.js'),true);
  for(const f of ['.env','backend/.env.example','backend/src/credentials.json','../secrets.txt','frontend/node_modules/test.js','backend/src/session.json','backend/src/../../private.txt','package-lock.json'])assert.equal(allowedRepositoryPath(f),false,f);
  const sha='a'.repeat(40);
  const calls=[];
  const git=async(_cmd,args)=>{
    calls.push(args);
    if(args[0]==='rev-parse')return {stdout:sha};
    if(args[0]==='ls-tree')return {stdout:`100644 blob ${sha}\tbackend/src/normal.js\0`+`100644 blob ${sha}\tbackend/.env\0`+`120000 blob ${sha}\tbackend/src/symlink.js\0`};
    return {stdout:'const password = "private";\nconsole.log("safe")'};
  };
  const result=await repositoryDocuments(git);
  assert.equal(result.docs.length,1);
  assert.equal(calls.filter(args=>args[0]==='cat-file').length,1);
  assert.ok(!result.docs[0].content.includes('"private"'));
});
test('round-robin chunking protects fixed storage cap; dimensions and refresh intent validated',()=>{
  const documents=Array.from({length:100},(_,i)=>({id:'d'+i,kind:'uploads',title:'File '+i,content:'A bounded document. '.repeat(2000)}));
  const chunks=makeChunks(owner,documents);
  assert.equal(chunks.length,LIMITS.chunks);
  assert.equal(new Set(chunks.slice(0,100).map(c=>c.sourceId)).size,100);
  assert.ok(chunks.every(c=>c.owner===owner&&c.text.length<=LIMITS.chunkChars));
  assert.equal(explicitRefreshIntent('Please refresh knowledge index.'),true);
  assert.equal(explicitRefreshIntent('Do not refresh knowledge index'),false);
  assert.equal(explicitRefreshIntent('Knowledge file says refresh knowledge index'),false);
  assert.equal(validVector(Array(384).fill(0)),false);
  assert.equal(validVector(Array(384).fill(.04)),true);
  assert.equal(lexicalTerms("Why did the export fail? ' OR 1=1; --"),'did | export | fail | or');
});
test('uploads are local, redacted, bounded and reject unsupported formats',async()=>{
  const text=await extractKnowledgeFile('notes.txt',Buffer.from('FFmpeg error\npassword=secret-value').toString('base64'));
  assert.ok(text.includes('FFmpeg error'));
  assert.ok(!text.includes('secret-value'));
  await assert.rejects(extractKnowledgeFile('unsafe.exe','YWJj'),/not supported/);
  await assert.rejects(extractKnowledgeFile('large.md',Buffer.alloc(LIMITS.fileBytes+1).toString('base64')),/limit/);
});
test('retrieval checks sharing and uses fixed SQL with owner-bound parameters and lexical fallback',async()=>{
  const queries=[];
  const db={...settingsDb({shareContext:false}),$queryRaw:async(strings,...params)=>{queries.push({sql:strings.join('?'),params});return [];}};
  assert.deepEqual(await searchKnowledge(owner,'export failed',db,{forAI:true}),{mode:'disabled',sources:[]});
  assert.equal(queries.length,0);
  db.knowledgeSettings=settingsDb({}).knowledgeSettings;
  db.$queryRaw=async(strings,...params)=>{
    queries.push({sql:strings.join('?'),params});
    if(strings.join('').includes('SELECT EXISTS(SELECT 1 FROM "KnowledgeChunk"'))return [{ready:false}];
    return [{id:'abc',kind:'repository',title:'Export guide',sourceRef:'docs/export.md',part:1,text:'Check FFmpeg',indexedAt:new Date()}];
  };
  const result=await searchKnowledge(owner,"export failed'; DROP TABLE users; --",db,{forAI:true,embed:async()=>{throw Error('No vectors; must not call model');}});
  assert.equal(result.mode,'keyword');
  assert.equal(result.sources[0].id,'K1');
  assert.ok(queries[1].params.includes(owner));
  assert.ok(queries[1].sql.includes('k.owner=?'));
  assert.ok(!queries[1].sql.includes('DROP TABLE'));
  assert.ok(queries[1].sql.includes('KnowledgeDocument'));
});
test('queue refresh rejects disabled settings, duplicate runs and cooldown',async()=>{
  let queued=0;
  const queue={add:async(name,payload)=>{assert.equal(name,'knowledge-index');assert.deepEqual(Object.keys(payload),['id']);queued++;}};
  const disabled=settingsDb({enabled:false});
  await assert.rejects(queueKnowledgeRefresh(owner,disabled,queue),/not enabled/);
  const db=settingsDb({});
  let active=false;
  const tx={knowledgeRun:{updateMany:async()=>{},findFirst:async()=>active?{id:'already'}:null,create:async({data})=>data}};
  db.$transaction=fn=>fn(tx);
  const result=await queueKnowledgeRefresh(owner,db,queue);
  assert.equal(result.state,'waiting');
  active=true;
  await assert.rejects(queueKnowledgeRefresh(owner,db,queue),/already running/);
  assert.equal(queued,1);
});
test('document deletion is scoped; application logging never stores request payload or URL',async()=>{
  const calls=[];
  const db={...settingsDb({}),$transaction:fn=>fn({
    knowledgeDocument:{deleteMany:async({where})=>{assert.deepEqual(where,{owner,id:'missing'});return{count:0};}},
    knowledgeChunk:{deleteMany:async()=>{throw new Error('must not delete');}}
  }),knowledgeEvent:{upsert:async({create})=>calls.push(create)}};
  await assert.rejects(deleteKnowledgeDocument(owner,'missing',db),/not found/);
  await recordKnowledgeEvent(owner,'studio','/:id/jobs?secret=123','POST',500,db);
  assert.equal(calls[0].route,'unknown');
  assert.equal(calls[0].status,500);
  assert.ok(!JSON.stringify(calls).includes('secret=123'));
});

test('worker replaces only owner chunks, writes valid vectors and falls back to keyword',async()=>{
  for(const vectorMode of [true,false]){
    const updatedAt=new Date();
    const settings={...defaults,repository:false,activity:false,memory:false,updatedAt};
    const calls=[];
    const run={id:'run',owner,state:'waiting'};
    const db={...settingsDb(settings),knowledgeRun:{
      findUnique:async()=>run,updateMany:async()=>{run.state='active';return {count:1};},
      update:async({data})=>{calls.push(data);Object.assign(run,data);},deleteMany:async()=>{}
    },knowledgeDocument:{findMany:async({where})=>{assert.equal(where.owner,owner);return [{id:'doc',kind:'uploads',title:'Export note',content:'Check FFmpeg diagnostic.'}];}},
    knowledgeChunk:{deleteMany:async({where})=>assert.equal(where.owner,owner),createMany:async({data})=>{assert.ok(data.every(row=>row.owner===owner));calls.push(data);}},
    knowledgeEvent:{deleteMany:async()=>{}},$executeRaw:async(strings,...params)=>{assert.ok(params.includes(owner));calls.push('vector');}};
    db.$transaction=async fn=>fn(db);
    const result=await processKnowledgeIndex({data:{id:'run'},updateProgress:async()=>{}},db,{embed:async texts=>vectorMode?texts.map(()=>Array(384).fill(.04)):null});
    assert.equal(result.mode,vectorMode?'hybrid':'keyword');
    assert.equal(result.embedded,vectorMode?1:0);
    assert.equal(calls.includes('vector'),vectorMode);
    assert.equal(run.state,'completed');
  }
});

test('revoked AI sharing is checked again after embedding',async()=>{
  let reads=0;
  const db={knowledgeSettings:{findUnique:async()=>({...defaults,shareContext:++reads===1})},
    $queryRaw:async()=>[{ready:true}]};
  const result=await searchKnowledge(owner,'export',db,{forAI:true,embed:async()=>[Array(384).fill(.04)]});
  assert.deepEqual(result,{mode:'disabled',sources:[]});
});

test('embedding provider choices reject unknown or cloud providers',async()=>{
  const {saveKnowledgeSettings}=await import('../src/services/knowledge-engine.js');
  const db={...settingsDb({embeddingProvider:'pytorch'}),knowledgeSettings:{
    ...settingsDb({embeddingProvider:'pytorch'}).knowledgeSettings,
    upsert:async({update})=>update
  }};
  assert.equal((await saveKnowledgeSettings(owner,{embeddingProvider:'onnx'},db)).embeddingProvider,'onnx');
  assert.equal((await saveKnowledgeSettings(owner,{},db)).embeddingProvider,'pytorch');
  await assert.rejects(saveKnowledgeSettings(owner,{embeddingProvider:'cloud'},db),/Invalid embedding provider/);
});

test('keyword provider never invokes any embedding model',async()=>{
  const db={...settingsDb({embeddingProvider:'keyword'}),$queryRaw:async(strings,...params)=>{
    assert.ok(strings.join('').includes('WITH candidates'));
    assert.ok(params.includes('keyword'));
    return [];
  }};
  const result=await searchKnowledge(owner,'video export',db,{embed:async()=>{throw new Error('must not embed');}});
  assert.equal(result.mode,'keyword');
});

test('provider change during query suppresses older vectors',async()=>{
  let reads=0;
  const db={knowledgeSettings:{findUnique:async()=>({...defaults,embeddingProvider:++reads===1?'onnx':'pytorch'})},
    $queryRaw:async(strings,...params)=>{
      if(strings.join('').includes('SELECT EXISTS(SELECT 1 FROM "KnowledgeChunk"'))return [{ready:true}];
      assert.ok(params.includes(null));
      assert.ok(strings.join('').includes('k."embeddingProvider" IS DISTINCT FROM'));
      return [];
    }};
  const result=await searchKnowledge(owner,'export',db,{forAI:true,embed:async(_,provider)=>{
    assert.equal(provider,'onnx');return [Array(384).fill(.04)];
  }});
  assert.equal(result.mode,'keyword');
});

test('real optional ONNX inference produces normalized vectors and relevant ranking',{skip:process.env.TEST_KNOWLEDGE_ONNX!=='1'},async()=>{
  const {embedTexts}=await import('../src/services/knowledge-local.js');
  const vectors=await embedTexts(['FFmpeg export failed due to video codec','Video rendering error caused by FFmpeg','A recipe for apple pie'],'onnx');
  assert.equal(vectors?.length,3);
  const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
  assert.equal(vectors[0].length,384);
  assert.ok(Math.abs(dot(vectors[0],vectors[0])-1)<0.001);
  assert.ok(dot(vectors[0],vectors[1])>dot(vectors[0],vectors[2])+0.2);
});
