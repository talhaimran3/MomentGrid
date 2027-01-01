import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { repositoryDocuments, repositoryChunks, readRepositoryFile, traceRepositoryDependencies } from '../src/services/knowledge-repository.js';
import { digest, LIMITS } from '../src/services/knowledge-safety.js';
import { processKnowledgeIndex, searchKnowledge } from '../src/services/knowledge-engine.js';
import { embedTexts } from '../src/services/knowledge-local.js';

const owner='knowledge-v2-test.invalid';
const sha='a'.repeat(40);
const run=promisify(execFile);
const root=fileURLToPath(new URL('../../',import.meta.url));

test('scans 313 eligible files and reuses unchanged blobs without reading them',async()=>{
  const files=Array.from({length:313},(_,i)=>({path:'backend/src/file'+i+'.js',hash:i.toString(16).padStart(40,'0')}));
  let reads=0;
  const git=async(_cmd,args)=>{
    if(args[0]==='rev-parse')return {stdout:sha};
    if(args[0]==='ls-tree')return {stdout:files.map(f=>'100644 blob '+f.hash+' 45\t'+f.path+'\0').join('')};
    reads++;return {stdout:'export function renderVideo() { return true; }'};
  };
  const first=await repositoryDocuments(git);
  assert.equal(first.docs.length,313);assert.equal(first.skipped,0);assert.equal(reads,313);
  const previous=new Map(first.docs.map(d=>[d.id,{hash:d.blobHash,complete:true,chunks:1}]));
  files[10].hash='b'.repeat(40);
  const second=await repositoryDocuments(git,previous);
  assert.equal(second.docs.length,1);assert.equal(second.unchanged.length,312);assert.equal(reads,314);
});
test('complete source chunking retains content after 18K chars and physical line numbers',()=>{
  const content=Array.from({length:800},(_,i)=>'def render_audio_'+i+'(): return '+i+'\n').join('');
  const rows=repositoryChunks(owner,{id:'x',title:'backend/media-worker/rendering/studio.py',sourceRef:'source',blobHash:sha,content});
  assert.ok(rows.some(row=>row.text.includes('render_audio_799')));
  assert.equal(rows[0].lineStart,1);
  assert.ok(rows.at(-1).lineEnd>=800);
  assert.ok(rows.every(row=>row.text.length<=LIMITS.chunkChars));
  assert.ok(rows.some(row=>row.symbols.includes('render audio')));
});
test('read-only source and dependency tools reject traversal, secrets, symlinks and missing paths',async()=>{
  const files={'backend/src/render.js':"import {mix} from './audio.js';\nconst password='hidden';\nexport function render(){}",'backend/src/audio.js':'export function mix(){}'};
  const names=Object.keys(files);const hashes=names.map((_,i)=>String(i+1).repeat(40));
  const git=async(_cmd,args)=>{
    if(args[0]==='rev-parse')return {stdout:sha};
    if(args[0]==='ls-tree')return {stdout:names.map((p,i)=>'100644 blob '+hashes[i]+' 100\t'+p+'\0').join('')+'120000 blob '+sha+' 20\tbackend/src/link.js\0'};
    return {stdout:files[names[hashes.indexOf(args[2])]]};
  };
  const item=await readRepositoryFile(names[0],{start:1,end:3,git});
  assert.equal(item.lineStart,1);assert.equal(item.lineEnd,3);assert.ok(!item.excerpt.includes('hidden'));
  const deps=await traceRepositoryDependencies(names[0],{git});
  assert.deepEqual(deps.dependencies,[{path:names[1],line:1}]);
  for(const path of ['../.env','backend/.env','backend/src/link.js','backend/src/missing.js'])await assert.rejects(readRepositoryFile(path,{git}));
});

const moduleDir=process.env.TEST_KNOWLEDGE_PGLITE_DIR;
test('real PostgreSQL+pgvector storage, retrieval and incremental refresh against repository implementation files',{skip:!moduleDir,timeout:180000},async()=>{
  const {PGlite}=await import(pathToFileURL(join(moduleDir,'dist/index.js')).href);
  const {vector}=await import(pathToFileURL(join(moduleDir,'dist/vector/index.js')).href);
  const pg=new PGlite({extensions:{vector}});
  const fixture=await mkdtemp(join(tmpdir(),'mg-v2-'));
  try{
    await pg.exec('CREATE TABLE "AiChatMessage" (id text); CREATE TABLE "StudioProject" (id text, owner text); CREATE TABLE "StudioJob" (id text, "projectId" text); CREATE TABLE "ContentPlan" (id text, owner text); CREATE TABLE "AssistantNotification" (id text, owner text); CREATE TABLE "AiChatThread" (id text, owner text);');
    for(const name of ['20270101050000_knowledge_engine','20270101060000_knowledge_embedding_providers','20270101070000_knowledge_repository_v2']){
      await pg.exec(await readFile(join(root,'backend/prisma/migrations',name,'migration.sql'),'utf8'));
    }
    const paths=['backend/media-worker/rendering/studio.py','backend/src/integrations/media/ffmpeg.js','backend/src/services/studio-worker.js','backend/src/services/studio-jobs.js','backend/src/workers/media.processor.js','frontend/src/features/editor/caption-timing.js','backend/media-worker/rendering/quality_control.py','docs/studio.md','docs/studio-compatible-previews.md','backend/src/modules/publishing/README.md','backend/src/services/ai-directory.js'];
    for(const path of paths){await mkdir(dirname(join(fixture,path)),{recursive:true});await writeFile(join(fixture,path),await readFile(join(root,path)));}
    const git=(cmd,args,opts)=>run(cmd,args,{...opts,cwd:fixture});
    await git('git',['init','-q']);await git('git',['add','.']);await git('git',['-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','fixture']);
    const provider=process.env.TEST_KNOWLEDGE_ONNX==='1'?'onnx':'keyword';
    const settings={owner,enabled:true,repository:true,uploads:false,activity:false,memory:false,shareContext:true,embeddingProvider:provider,updatedAt:new Date()};
    await pg.query('INSERT INTO "KnowledgeSettings" (owner,enabled,repository,uploads,activity,memory,"shareContext","embeddingProvider","updatedAt") VALUES ($1,true,true,false,false,false,true,$2,now())',[owner,provider]);
    const query=async(strings,...params)=>(await pg.query(strings.map((s,i)=>s+(i<params.length?'$'+(i+1):'')).join(''),params)).rows;
    const current={id:'test-run',owner,state:'waiting'};
    const db={
      knowledgeSettings:{findUnique:async()=>settings},
      knowledgeRun:{findUnique:async()=>current,updateMany:async({data})=>{Object.assign(current,data);return{count:1};},update:async({data})=>Object.assign(current,data),deleteMany:async()=>{}},
      knowledgeDocument:{findMany:async()=>[]},knowledgeEvent:{deleteMany:async()=>{}},
      knowledgeChunk:{
        deleteMany:async({where})=>{
          assert.equal(where.owner,owner);
          if(where.kind?.not)return pg.query('DELETE FROM "KnowledgeChunk" WHERE owner=$1 AND kind<>$2',[owner,where.kind.not]);
          if(where.sourceId?.notIn)return pg.query('DELETE FROM "KnowledgeChunk" WHERE owner=$1 AND kind=\'repository\' AND NOT ("sourceId"=ANY($2::text[]))',[owner,where.sourceId.notIn]);
          return pg.query('DELETE FROM "KnowledgeChunk" WHERE owner=$1 AND kind=\'repository\'',[owner]);
        },
        createMany:async({data})=>{
          const columns=['id','owner','sourceId','kind','title','sourceRef','part','text','blobHash','lineStart','lineEnd','symbols'];
          const values=data.flatMap(row=>columns.map(key=>row[key]??null));
          const groups=data.map((_,i)=>'('+columns.map((_,j)=>'$'+(i*columns.length+j+1)).join(',')+')');
          await pg.query('INSERT INTO "KnowledgeChunk" ('+columns.map(c=>'"'+c+'"').join(',')+') VALUES '+groups.join(','),values);
        }
      },$queryRaw:query,$executeRaw:query,$transaction:async fn=>{await pg.exec('BEGIN');try{const r=await fn(db);await pg.exec('COMMIT');return r;}catch(e){await pg.exec('ROLLBACK');throw e;}}
    };
    let embeddingCalls=0;
    const options={repository:(_,previous)=>repositoryDocuments(git,previous),embed:async(texts,p)=>{embeddingCalls++;return embedTexts(texts,p);}};
    const job={data:{id:'test-run'},updateProgress:async()=>{}};
    const first=await processKnowledgeIndex(job,db,options);
    assert.equal(first.repository.indexed,paths.length);
    assert.equal(first.repository.skipped,0);
    const counts=(await pg.query('SELECT count(*)::int AS chunks,count(embedding)::int AS vectors,count(DISTINCT "sourceId")::int AS files FROM "KnowledgeChunk" WHERE owner=$1',[owner])).rows[0];
    assert.equal(counts.files,paths.length);assert.ok(counts.chunks>100);
    if(provider==='onnx')assert.equal(counts.vectors,counts.chunks);
    console.log('Stored real source chunks:',counts);
    // Foreign-owner chunk with a strong exact-name match must never be returned.
    await pg.query('INSERT INTO "KnowledgeChunk" (id,owner,"sourceId",kind,title,"sourceRef",part,text) VALUES ($1,$2,$3,$4,$5,$6,1,$7)',['foreign','other','foreign','repository','audio mixing FFmpeg.js','foreign','FFmpeg audio caption render']);
    for(const [question,expected] of [['Which source files control video rendering FFmpeg processing captions and audio mixing?','backend/media-worker/rendering/studio.py'],['FFmpeg diagnostic runFFmpegDiagnostic','backend/src/integrations/media/ffmpeg.js'],['caption timing','frontend/src/features/editor/caption-timing.js'],['audio mixing amix audio_filter','backend/media-worker/rendering/studio.py']]){
      const result=await searchKnowledge(owner,question,db,{forAI:true,repositoryOnly:true});
      const titles=result.sources.map(s=>s.title);
      console.log(question, titles);
      assert.ok(titles.includes(expected),JSON.stringify(titles));
      if(question.startsWith('Which source files'))for(const path of ['backend/src/integrations/media/ffmpeg.js','frontend/src/features/editor/caption-timing.js','backend/src/services/studio-worker.js'])assert.ok(titles.includes(path),JSON.stringify(titles));
      assert.ok(result.sources.every(s=>s.sourceRef!=='foreign'));
    }
    current.state='waiting';embeddingCalls=0;
    const second=await processKnowledgeIndex(job,db,options);
    assert.equal(second.repository.reused,paths.length);assert.equal(second.repository.changed,0);assert.equal(embeddingCalls,0);
    assert.equal((await pg.query('SELECT count(*)::int AS count FROM "KnowledgeChunk" WHERE owner=$1',[owner])).rows[0].count,counts.chunks);
    const changedPath='frontend/src/features/editor/caption-timing.js';
    const changedText=await readFile(join(fixture,changedPath),'utf8');
    await writeFile(join(fixture,changedPath),changedText+'\nexport const knowledgeV2TestMarker = true;\n');
    const deletedPath='docs/studio-compatible-previews.md';
    await rm(join(fixture,deletedPath));
    await git('git',['add','-A']);await git('git',['-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','changed and removed']);
    current.state='waiting';embeddingCalls=0;
    const third=await processKnowledgeIndex(job,db,options);
    assert.equal(third.repository.changed,1);assert.equal(third.repository.reused,paths.length-2);
    if(provider==='onnx')assert.equal(embeddingCalls,1);
    assert.equal((await pg.query('SELECT count(*)::int AS count FROM "KnowledgeChunk" WHERE owner=$1 AND title=$2',[owner,deletedPath])).rows[0].count,0);
    assert.ok((await pg.query('SELECT text FROM "KnowledgeChunk" WHERE owner=$1 AND title=$2 AND text LIKE $3',[owner,changedPath,'%knowledgeV2TestMarker%'])).rows.length);
    const file=await readRepositoryFile(paths[0],{start:414,end:440,git});
    assert.ok(file.excerpt.includes('audio_filter'));
    const deps=await traceRepositoryDependencies('backend/src/workers/media.processor.js',{git});
    assert.ok(deps.dependencies.some(d=>d.path==='backend/src/services/studio-worker.js'));
  }finally{await pg.close();await rm(fixture,{recursive:true,force:true});}
});
