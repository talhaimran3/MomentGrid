import { randomUUID } from 'node:crypto';
import { defaultKnowledgeSettings, EMBEDDING_PROVIDERS, LIMITS, digest, makeChunks, lexicalTerms, publicError, redactText, validVector } from './knowledge-safety.js';
import { embedTexts, extractKnowledgeFile, modelConfigured } from './knowledge-local.js';
import { repositoryChunks } from './knowledge-repository.js';
import { repositoryDocuments, activityDocuments, conversationDocuments } from './knowledge-sources.js';

export async function knowledgeSettings(owner, db) {
  if (!db.knowledgeSettings) return { ...defaultKnowledgeSettings };
  return { ...defaultKnowledgeSettings, ...await db.knowledgeSettings.findUnique({where:{owner}}) };
}
export async function saveKnowledgeSettings(owner, body, db) {
  const current = await knowledgeSettings(owner,db);
  const next = {};
  for (const key of Object.keys(defaultKnowledgeSettings)) {
    if (key === "embeddingProvider") {
      if (body?.[key] !== undefined && !EMBEDDING_PROVIDERS.includes(body[key])) throw publicError(400,"Invalid embedding provider.");
      next[key] = body?.[key] ?? current[key];
      continue;
    }
    if (body?.[key] !== undefined && typeof body[key] !== 'boolean') throw publicError(400,'Invalid knowledge setting.');
    next[key] = body?.[key] ?? current[key];
  }
  if (!next.enabled) { next.shareContext=false; next.allowRefresh=false; next.dailyRefresh=false; }
  return db.knowledgeSettings.upsert({where:{owner},create:{owner,...next},update:next});
}
export async function knowledgeStatus(owner, db) {
  const settings = await knowledgeSettings(owner,db);
  const [documents,runs,chunks,stats,coverage] = await Promise.all([
    db.knowledgeDocument.findMany({where:{owner},take:LIMITS.documents,orderBy:{updatedAt:'desc'},
      select:{id:true,kind:true,title:true,updatedAt:true}}),
    db.knowledgeRun.findMany({where:{owner},take:5,orderBy:{createdAt:'desc'}}),
    db.knowledgeChunk.count({where:{owner}}),
    db.$queryRaw`SELECT COUNT(*)::int AS embedded FROM "KnowledgeChunk" WHERE "owner"=${owner} AND "embedding" IS NOT NULL AND "embeddingProvider"=${settings.embeddingProvider}`,
    db.$queryRaw`SELECT COUNT(DISTINCT "sourceId")::int AS files, COUNT(*)::int AS chunks FROM "KnowledgeChunk" WHERE owner=${owner} AND kind='repository'`
  ]);
  return {settings,documents,runs,chunks,repositoryFiles:coverage[0]?.files||0,repositoryChunks:coverage[0]?.chunks||0,embedded:stats[0]?.embedded || 0,
    embeddingModel:settings.embeddingProvider === 'keyword' ? 'PostgreSQL full-text search' : 'sentence-transformers/all-MiniLM-L6-v2',dimensions:384,modelConfigured:modelConfigured(settings.embeddingProvider),
    providers:EMBEDDING_PROVIDERS.map(id=>({id,configured:modelConfigured(id)||id==='keyword'})),
    limits:LIMITS,mode:stats[0]?.embedded && modelConfigured(settings.embeddingProvider) ? 'hybrid' : 'keyword',cloudEmbedding:false};
}

export async function addKnowledgeDocument(owner, body, db) {
  const settings=await knowledgeSettings(owner,db);
  const kind=body?.kind==='memory'?'memory':'uploads';
  if (!settings.enabled || !settings[kind]) throw publicError(409,'Enable this knowledge source first.');
  if (typeof body?.title!=='string' || (!body.base64 && typeof body?.content!=='string')) throw publicError(400,'Provide a document name and text or file.');
  if(body.base64 && /(?:secret|credential|password|session|\.env|\.pem|\.key|\.p12)/i.test(body.title)) throw publicError(400,'Credential and session files cannot be indexed.');
  const title=redactText(body.title).trim().slice(0,160);
  if (!title) throw publicError(400,'Provide a document name.');
  const content=body?.base64 ? await extractKnowledgeFile(title,body.base64)
    : redactText(body?.content).trim().slice(0,LIMITS.textChars);
  if (!content) throw publicError(400,'Provide readable text.');
  return db.$transaction(async tx=>{
    if (await tx.knowledgeDocument.count({where:{owner}})>=LIMITS.documents) throw publicError(409,'Knowledge document limit reached. Remove an old document.');
    const doc=await tx.knowledgeDocument.create({data:{id:randomUUID(),owner,kind,title,content},
      select:{id:true,kind:true,title:true,updatedAt:true}});
    return doc;
  },{isolationLevel:'Serializable'});
}

export async function deleteKnowledgeDocument(owner,id,db) {
  return db.$transaction(async tx=>{
    const found=await tx.knowledgeDocument.deleteMany({where:{owner,id}});
    if (!found.count) throw publicError(404,'Document not found.');
    await tx.knowledgeChunk.deleteMany({where:{owner,sourceId:id}});
    return {ok:true};
  });
}

export async function queueKnowledgeRefresh(owner, db, queue, {automatic=false}={}) {
  const settings=await knowledgeSettings(owner,db);
  if (!settings.enabled || (automatic && !settings.allowRefresh && !settings.dailyRefresh)) throw publicError(409,'Knowledge refresh is not enabled.');
  const now=new Date();
  let job;
  try {
    job=await db.$transaction(async tx=>{
      await tx.knowledgeRun.updateMany({where:{owner,state:{in:['waiting','active']},updatedAt:{lt:new Date(now.getTime()-30*60000)}},data:{state:'failed',result:{error:'Index job expired; retry manually.'}}});
      if (await tx.knowledgeRun.findFirst({where:{owner,state:{in:['waiting','active']}}})) throw publicError(409,'A knowledge refresh is already running.');
      if (await tx.knowledgeRun.findFirst({where:{owner,createdAt:{gte:new Date(now.getTime()-LIMITS.refreshMinutes*60000)}}})) throw publicError(429,'Wait 15 minutes between index refreshes.');
      return tx.knowledgeRun.create({data:{id:randomUUID(),owner,state:'waiting'}});
    },{isolationLevel:'Serializable'});
  } catch(error) {
    if (['P2002','P2034'].includes(error.code)) throw publicError(409,'Another refresh was requested. Try again later.');
    throw error;
  }
  try {
    await queue.add('knowledge-index',{id:job.id},{jobId:job.id,attempts:1,removeOnComplete:20,removeOnFail:20});
  } catch {
    await db.knowledgeRun.update({where:{id:job.id},data:{state:'failed',result:{error:'Queue unavailable. Check Redis and worker connections.'}}});
    throw publicError(503,'Queue unavailable. No refresh started.');
  }
  return {id:job.id,state:'waiting'};
}

export async function processKnowledgeIndex(job,db,{embed=embedTexts,repository=repositoryDocuments}={}) {
  const run=await db.knowledgeRun.findUnique({where:{id:job.data.id}});
  if (!run || run.state!=='waiting') return {skipped:true};
  const claimed=await db.knowledgeRun.updateMany({where:{id:run.id,state:'waiting'},data:{state:'active',progress:5}});
  if (!claimed.count) return {skipped:true};
  const owner=run.owner;
  const update=async progress=>{
    await db.knowledgeRun.update({where:{id:run.id},data:{progress}});
    await job.updateProgress(progress);
  };
  try {
    const settings=await knowledgeSettings(owner,db);
    if (!settings.enabled) throw publicError(409,'Knowledge storage disabled.');
    const documents=await db.knowledgeDocument.findMany({where:{owner},take:LIMITS.documents});
    const manual=documents.filter(doc=>settings[doc.kind]).map(doc=>({...doc,sourceRef:'uploaded:'+doc.id}));
    const provider=settings.embeddingProvider;
    const previous=new Map();
    if(settings.repository){
      const stored=await db.$queryRaw`SELECT "sourceId", MIN("blobHash") AS hash, COUNT(*)::int AS chunks,
        COUNT(*) FILTER (WHERE "blobHash" IS NOT NULL)::int AS hashed,
        COUNT(*) FILTER (WHERE embedding IS NOT NULL AND "embeddingProvider"=${provider})::int AS embedded
        FROM "KnowledgeChunk" WHERE owner=${owner} AND kind='repository' GROUP BY "sourceId"`;
      for(const row of stored)previous.set(row.sourceId,{hash:row.hash,chunks:row.chunks,
        embedded:row.embedded,complete:row.chunks===row.hashed&&(provider==='keyword'||row.chunks===row.embedded)});
    }
    const repo=settings.repository?await repository(undefined,previous):{docs:[],unchanged:[],status:'disabled'};
    const activity=settings.activity?await activityDocuments(owner,db):[];
    const memory=settings.memory?await conversationDocuments(owner,db):[];
    const nonRepoRows=makeChunks(owner,[...manual,...activity,...memory]);
    const reused=(repo.unchanged||[]);
    const retainedIds=[];
    let repoCount=0, reusedCount=0, budgetSkipped=0;
    for(const file of reused){
      if(repoCount+file.chunks>LIMITS.repoChunks){budgetSkipped++;continue;}
      retainedIds.push(file.id);repoCount+=file.chunks;reusedCount+=file.chunks;
    }
    const repoRows=[];
    let changedFiles=0;
    for(const doc of repo.docs){
      const parts=repositoryChunks(owner,doc);
      if(repoCount+parts.length>LIMITS.repoChunks){budgetSkipped++;continue;}
      repoRows.push(...parts);repoCount+=parts.length;changedFiles++;
    }
    const rows=[...nonRepoRows,...repoRows];
    await update(30);
    const batches=[];
    let generated=0,lastProgress=30;
    // Bound each inference request; don't re-embed unchanged repository chunks.
    for(let i=0;i<rows.length;i+=200){
      const batch=rows.slice(i,i+200);
      const vectors=provider==='keyword'?null:await embed(batch.map(row=>row.text),provider);
      if(Array.isArray(vectors)&&vectors.length===batch.length&&vectors.every(validVector)){
        batches.push(JSON.stringify(batch.map((row,n)=>({id:row.id,embedding:JSON.stringify(vectors[n])}))));
        generated+=batch.length;
      }
      const progress=30+Math.floor(45*Math.min(i+200,rows.length)/rows.length);
      if(progress-lastProgress>=5){await update(progress);lastProgress=progress;}
    }
    await update(80);
    const preserved=repo.status==='unavailable'?[...previous.values()]:[];
    const preservedChunks=preserved.reduce((sum,row)=>sum+row.chunks,0);
    const embedded=generated+(provider==='keyword'?0:reusedCount+preserved.reduce((sum,row)=>sum+row.embedded,0));
    const result={embeddingProvider:provider,chunks:rows.length+reusedCount+preservedChunks,embedded,mode:embedded?'hybrid':'keyword',
      repository:{status:budgetSkipped?'partial':repo.status,revision:repo.revision||null,available:repo.available||0,
        indexed:changedFiles+retainedIds.length+preserved.length,changed:changedFiles,reused:retainedIds.length,skipped:(repo.skipped||0)+budgetSkipped,
        skippedExamples:repo.skippedExamples||[],bytes:repo.bytes||0,preservedPrevious:repo.status==='unavailable'},
      sourceCounts:{uploads:manual.length,activity:activity.length,memory:memory.length},
      capped:nonRepoRows.length>=LIMITS.chunks||budgetSkipped>0,modelNote:embedded?'Local 384-dimensional embeddings ready.':provider==='keyword'?'Keyword-only indexing selected.':'Local model unavailable or not configured; keyword search remains available.'};
    await db.$transaction(async tx=>{
      const latest=await tx.knowledgeSettings.findUnique({where:{owner}});
      if (!latest?.enabled || latest.updatedAt.getTime()!==settings.updatedAt.getTime()) throw publicError(409,'Knowledge settings changed; refresh again.');
      const current=await tx.knowledgeRun.findUnique({where:{id:run.id}});
      if(current?.state!=='active') throw publicError(409,'Index run expired.');
      // Protect the last committed repository index if Git is temporarily unavailable.
      await tx.knowledgeChunk.deleteMany({where:{owner,kind:{not:'repository'}}});
      if(repo.status!=='unavailable'){
        await tx.knowledgeChunk.deleteMany({where:{owner,kind:'repository',...(retainedIds.length?{sourceId:{notIn:retainedIds}}:{})}});
      }
      for(let i=0;i<rows.length;i+=200)await tx.knowledgeChunk.createMany({data:rows.slice(i,i+200)});
      for(const payload of batches){
        await tx.$executeRaw`UPDATE "KnowledgeChunk" AS k SET "embedding" = v.embedding::vector, "embeddingProvider" = ${provider}
          FROM jsonb_to_recordset(${payload}::jsonb) AS v(id text, embedding text)
          WHERE k.id = v.id AND k.owner = ${owner}`;
      }
      await tx.knowledgeEvent.deleteMany({where:{owner,createdAt:{lt:new Date(Date.now()-30*86400000)}}});
      await tx.knowledgeRun.deleteMany({where:{owner,id:{not:run.id},createdAt:{lt:new Date(Date.now()-30*86400000)}}});
      await tx.knowledgeRun.update({where:{id:run.id},data:{state:'completed',progress:100,result}});
    },{isolationLevel:'Serializable',timeout:120000});
    await job.updateProgress(100);
    return result;
  } catch(error) {
    await db.knowledgeRun.updateMany({where:{id:run.id,state:'active'},data:{state:'failed',result:{error:error.status?error.message:'Knowledge indexing failed. Check database migration, checkout and worker.'}}});
    throw new Error('Knowledge indexing failed.');
  }
}

export async function searchKnowledge(owner, query, db,{forAI=false,embed=embedTexts,repositoryOnly=false}={}) {
  let settings=await knowledgeSettings(owner,db);
  if (!settings.enabled || (forAI && !settings.shareContext)) return {mode:'disabled',sources:[]};
  const clean=redactText(query).trim().slice(0,400);
  if (!clean) return {mode:'keyword',sources:[]};
  const terms=lexicalTerms(clean);
  const codeIntent=repositoryOnly||/\b(?:file|files|source|code|function|module|implementation|ffmpeg|rendering|captions?|audio|error|stack)\b/i.test(clean);
  const provider=settings.embeddingProvider;
  const available=provider==='keyword'?[]:await db.$queryRaw`SELECT EXISTS(SELECT 1 FROM "KnowledgeChunk" WHERE "owner"=${owner} AND embedding IS NOT NULL AND "embeddingProvider"=${provider}) AS ready`;
  const vectors=available[0]?.ready ? await embed([clean],provider) : null;
  let vector=validVector(vectors?.[0])?JSON.stringify(vectors[0]):null;
  settings=await knowledgeSettings(owner,db);
  if (!settings.enabled || (forAI && !settings.shareContext)) return {mode:'disabled',sources:[]};
  if (settings.embeddingProvider!==provider) vector=null;
  // Only fixed, parameterized SQL. Recheck owner and current source settings at lookup.
  // A deleted upload/conversation cannot be retrieved from an old index.
  const rows=await db.$queryRaw`
    WITH candidates AS (
      SELECT k.id,k."sourceId",k.kind,k.title,k."sourceRef",k.part,k.text,k."indexedAt",k."lineStart",k."lineEnd",
        CASE WHEN ${terms}='' THEN 0 ELSE ts_rank(to_tsvector('english',replace(replace(replace(k.title,'/',' '),'.',' '),'_',' ')),to_tsquery('english',${terms})) END AS name_rank,
        CASE WHEN ${terms}='' THEN 0 ELSE ts_rank(to_tsvector('english',replace(replace(replace(k.title,'/',' '),'.',' '),'_',' ') || ' ' || COALESCE(k.symbols,'')),to_tsquery('english',${terms})) END AS path_rank,
        CASE WHEN ${terms}='' THEN 0 ELSE ts_rank(to_tsvector('english',k.text),to_tsquery('english',${terms})) END AS lexical,
        CASE WHEN k.embedding IS NULL OR k."embeddingProvider" IS DISTINCT FROM ${provider} OR ${vector}::text IS NULL OR NOT EXISTS (SELECT 1 FROM "KnowledgeSettings" s WHERE s.owner=k.owner AND s."embeddingProvider"=${provider}) THEN 0 ELSE 1-(k.embedding <=> ${vector}::vector) END AS semantic
      FROM "KnowledgeChunk" k
      WHERE k.owner=${owner} AND (NOT ${repositoryOnly} OR k.kind='repository') AND EXISTS (SELECT 1 FROM "KnowledgeSettings" s WHERE s.owner=k.owner AND s.enabled AND (NOT ${forAI} OR s."shareContext")) AND (
        (k.kind='repository' AND ${settings.repository}) OR
        (k.kind='activity' AND ${settings.activity} AND k."indexedAt">NOW()-INTERVAL '30 days' AND (
          EXISTS(SELECT 1 FROM "StudioProject" p WHERE p.id=substring(k."sourceRef" from 10) AND p.owner=k.owner) OR
          EXISTS(SELECT 1 FROM "StudioJob" j JOIN "StudioProject" p ON p.id=j."projectId" WHERE j.id=substring(k."sourceRef" from 10) AND p.owner=k.owner) OR
          EXISTS(SELECT 1 FROM "ContentPlan" p WHERE p.id=substring(k."sourceRef" from 10) AND p.owner=k.owner) OR
          EXISTS(SELECT 1 FROM "KnowledgeEvent" e WHERE e.id=substring(k."sourceRef" from 10) AND e.owner=k.owner) OR
          EXISTS(SELECT 1 FROM "AssistantNotification" n WHERE n.id=substring(k."sourceRef" from 10) AND n.owner=k.owner)
        )) OR
        (k.kind='uploads' AND ${settings.uploads} AND EXISTS(SELECT 1 FROM "KnowledgeDocument" d WHERE d.id=k."sourceId" AND d.owner=k.owner)) OR
        (k.kind='memory' AND ${settings.memory} AND (
          EXISTS(SELECT 1 FROM "KnowledgeDocument" d WHERE d.id=k."sourceId" AND d.owner=k.owner) OR
          (k."sourceRef" LIKE 'memory:%' AND EXISTS(SELECT 1 FROM "AiChatThread" t WHERE t.id=substring(k."sourceRef" from 8) AND t.owner=k.owner))
        ))
      )
    )
    , scored AS (
      SELECT *, (lexical*2 + path_rank*4 + name_rank*12 + semantic +
        CASE WHEN ${codeIntent} AND kind='repository' AND title ~ '[.](js|jsx|ts|tsx|py|mjs|cjs|prisma|sql|sh)$' THEN 0.28 ELSE 0 END) AS score
      FROM candidates WHERE lexical>0 OR path_rank>0 OR semantic>=0.30
    ), diverse AS (
      SELECT *,ROW_NUMBER() OVER(PARTITION BY kind,"sourceId" ORDER BY score DESC,id) AS source_rank FROM scored
    )
    SELECT id,kind,title,"sourceRef",part,text,"indexedAt","lineStart","lineEnd",lexical,semantic
    FROM diverse ORDER BY (score - (source_rank-1)*0.9) DESC,id LIMIT ${LIMITS.resultCount}
  `;
  return {mode:vector?'hybrid':'keyword',sources:rows.map((row,i)=>({id:'K'+(i+1),kind:row.kind,title:redactText(row.title),
    sourceRef:redactText(row.sourceRef),part:row.part,lineStart:row.lineStart??null,lineEnd:row.lineEnd??null,indexedAt:row.indexedAt,excerpt:redactText(row.text).slice(0,750)}))};
}

export async function recordKnowledgeEvent(owner, area, route, method, status, db) {
  if (!owner || !['ai','studio','workspace','automation','publishing','youtube','github'].includes(area)) return;
  if (status<400 && !['POST','PUT','DELETE','PATCH'].includes(method)) return;
  const settings=await knowledgeSettings(owner,db);
  if(!settings.enabled || !settings.activity)return;
  const path=typeof route==='string'&&/^[/a-zA-Z0-9:_-]{1,120}$/.test(route)?route:'unknown';
  const hour=new Date().toISOString().slice(0,13);
  const id=digest(owner+'|'+area+'|'+path+'|'+method+'|'+status+'|'+hour);
  await db.knowledgeEvent.upsert({where:{id},create:{id,owner,area,route:path,method,status},update:{occurrences:{increment:1}}});
}

export async function syncDailyKnowledge(db,queueFactory) {
  const settings=await db.knowledgeSettings.findMany({where:{enabled:true,dailyRefresh:true},take:10,select:{owner:true}});
  for(const {owner} of settings){
    const latest=await db.knowledgeRun.findFirst({where:{owner,createdAt:{gte:new Date(Date.now()-86400000)}}});
    if(!latest) {try{await queueKnowledgeRefresh(owner,db,queueFactory(),{automatic:true});}catch{/* bounded retry next scheduled pass */}}
  }
}

export async function purgeKnowledge(owner,db) {
  return db.$transaction(async tx=>{
    await tx.knowledgeSettings.updateMany({where:{owner},data:{enabled:false,shareContext:false,allowRefresh:false,dailyRefresh:false}});
    await tx.knowledgeChunk.deleteMany({where:{owner}});
    await tx.knowledgeDocument.deleteMany({where:{owner}});
    await tx.knowledgeRun.deleteMany({where:{owner}});
    await tx.knowledgeEvent.deleteMany({where:{owner}});
    return {ok:true};
  });
}
