import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { posix } from 'node:path';
import { LIMITS, allowedRepositoryPath, digest, redactText, publicError } from './knowledge-safety.js';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../../../', import.meta.url));
const gitOptions = { cwd: root, timeout: 10000, maxBuffer: LIMITS.repoFileBytes + 1024,
  env: { PATH: process.env.PATH, HOME: process.env.HOME, GIT_NO_LAZY_FETCH:'1', GIT_TERMINAL_PROMPT:'0' } };
const shaPattern = /^[a-f0-9]{40,64}$/;

export function codeWords(text) {
  return String(text || '').replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/[_./-]/g,' ').toLowerCase();
}
export function sourceSymbols(text) {
  const names = [];
  for(const line of text.split('\n')){
    const match=line.match(/^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|class|def|const|let|interface|type)\s+([\w$]+)/);
    if(match && !names.includes(match[1])) names.push(match[1]);
  }
  return names.slice(0,30).join(' ');
}
export function redactSource(text) {
  // Retain physical line numbering even when a multiline key is removed.
  return redactText(text.replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?-----END [^-]*PRIVATE KEY-----/g,
    match=>'[private key removed]'+'\n'.repeat(match.split('\n').length-1)));
}
export async function repositoryManifest(git=run) {
  const commit=(await git('git',['rev-parse','HEAD'],gitOptions)).stdout.trim();
  if(!shaPattern.test(commit)) throw publicError(503,'Repository revision unavailable.');
  const tree=(await git('git',['ls-tree','-r','-z','-l',commit],{...gitOptions,maxBuffer:4*1024*1024})).stdout;
  const files=tree.split('\0').map(row=>{
    const tab=row.indexOf('\t');
    if(tab<0)return {};
    const header=row.slice(0,tab),path=row.slice(tab+1);
    const [mode,type,sha,size]=header.trim().split(/\s+/);
    return {mode,type,sha,path,size:Number(size),id:typeof path==='string'?digest('repo:'+path):null};
  }).filter(f=>f.type==='blob'&&['100644','100755'].includes(f.mode)&&shaPattern.test(f.sha)&&allowedRepositoryPath(f.path));
  return {commit,files};
}
async function readBlob(file,git=run) {
  if(Number.isFinite(file.size)&&file.size>LIMITS.repoFileBytes)throw publicError(413,'File exceeds the repository safety limit.');
  const {stdout}=await git('git',['cat-file','blob',file.sha],gitOptions);
  if(stdout.includes('\0')||Buffer.byteLength(stdout)>LIMITS.repoFileBytes)throw publicError(413,'Binary or excessive source file.');
  return redactSource(stdout);
}

export async function repositoryDocuments(git=run, previous=new Map()) {
  const docs=[], unchanged=[], skipped=[];
  let manifest;
  try{manifest=await repositoryManifest(git);}catch{return {docs,unchanged,skipped:0,status:'unavailable'};}
  const {commit,files}=manifest;
  const deadline=Date.now()+120000;
  let bytes=0;
  for(const file of files){
    if(Date.now()>deadline){skipped.push({path:file.path,reason:'scan timeout'});continue;}
    const prior=previous.get(file.id);
    if(prior?.hash===file.sha && prior.complete && Number.isFinite(file.size)){
      if(bytes+file.size>LIMITS.repoBytes){skipped.push({path:file.path,reason:'storage budget'});continue;}
      bytes+=file.size;
      unchanged.push({id:file.id,path:file.path,chunks:prior.chunks});
      continue;
    }
    try{
      const content=await readBlob(file,git);
      const used=Number.isFinite(file.size)?file.size:Buffer.byteLength(content);
      if(bytes+used>LIMITS.repoBytes){skipped.push({path:file.path,reason:'storage budget'});continue;}
      bytes+=used;
      if(!content.trim()){skipped.push({path:file.path,reason:'empty file'});continue;}
      docs.push({id:file.id,kind:'repository',title:file.path,sourceRef:file.path+' @ '+commit.slice(0,12),content,blobHash:file.sha});
    }catch(error){skipped.push({path:file.path,reason:error.status===413?'binary or oversized':'read failed'});}
  }
  return {docs,unchanged,manifestIds:files.map(file=>file.id),status:skipped.length?'partial':'ready',revision:commit.slice(0,12),available:files.length,
    skipped:skipped.length,skippedExamples:skipped.slice(0,10),bytes};
}

export function repositoryChunks(owner, doc) {
  const text=doc.content;
  const rows=[];
  let line=1, start=0;
  for(let part=1;start<text.length;part++){
    let end=Math.min(start+LIMITS.chunkChars,text.length);
    const newline=text.lastIndexOf('\n',end);
    if(end<text.length && newline>start+450)end=newline+1;
    const excerpt=text.slice(start,end);
    const lineEnd=line+excerpt.split('\n').length-1-(excerpt.endsWith('\n')?1:0);
    if(excerpt.trim())rows.push({id:digest(owner+':'+doc.id+':'+part),owner,sourceId:doc.id,kind:'repository',
      title:doc.title,sourceRef:doc.sourceRef,part,text:excerpt,blobHash:doc.blobHash,
      lineStart:line,lineEnd:Math.max(line,lineEnd),symbols:codeWords(doc.title+' '+sourceSymbols(excerpt))});
    if(end===text.length)break;
    // Overlap only at whole-line boundaries when possible.
    const overlap=text.indexOf('\n',Math.max(start+1,end-100));
    const next=overlap>=start+1&&overlap<end-1?overlap+1:end;
    line+=text.slice(start,next).split('\n').length-1;
    start=next;
  }
  return rows;
}

export async function readRepositoryFile(path,{start=1,end,git=run}={}) {
  if(!allowedRepositoryPath(path))throw publicError(400,'Choose an eligible tracked repository path.');
  const {commit,files}=await repositoryManifest(git);
  const file=files.find(f=>f.path===path);
  if(!file)throw publicError(404,'Tracked source file not found.');
  const content=await readBlob(file,git);
  const lines=content.split('\n');
  const first=Math.max(1,Math.floor(Number(start)||1));
  const last=Math.min(lines.length,first+79,Math.max(first,Math.floor(Number(end)||first+79)));
  if(first>lines.length)throw publicError(400,'Start line exceeds file length.');
  const excerpt=lines.slice(first-1,last).join('\n').slice(0,3000);
  return {path,revision:commit.slice(0,12),lineStart:first,lineEnd:first+excerpt.split('\n').length-1,totalLines:lines.length,excerpt};
}

export async function traceRepositoryDependencies(path,{git=run}={}) {
  if(!allowedRepositoryPath(path))throw publicError(400,'Choose an eligible tracked repository path.');
  const {commit,files}=await repositoryManifest(git);
  const file=files.find(f=>f.path===path);
  if(!file)throw publicError(404,'Tracked source file not found.');
  const text=await readBlob(file,git);
  const paths=new Set(files.map(f=>f.path)), dependencies=[], unresolved=[];
  const add=(specifier,candidates,line)=>{
    const resolved=candidates.find(p=>paths.has(p));
    if(resolved&&!dependencies.some(d=>d.path===resolved))dependencies.push({path:resolved,line});
    else if(!resolved&&!unresolved.includes(specifier))unresolved.push(specifier);
  };
  const lines=text.split('\n');
  for(let index=0;index<lines.length;index++){
    const line=lines[index], lineNumber=index+1;
    for(const match of line.matchAll(/(?:from\s+|import\s*\(\s*|import\s+|require\s*\(\s*)['"]([^'"]+)['"]/g)){
      const spec=match[1];
      if(!spec.startsWith('.'))continue;
      const candidate=posix.normalize(posix.join(posix.dirname(path),spec));
      add(spec,[candidate,...['.js','.jsx','.ts','.tsx','.mjs','.json'].map(ext=>candidate+ext),candidate+'/index.js'],lineNumber);
    }
    if(path.endsWith('.py')){
      const match=line.match(/^\s*(?:from\s+([.\w]+)\s+import|import\s+([\w.]+))/);
      if(match){
        const spec=match[1]||match[2], name=spec.replace(/^\.+/,'').replace(/\./g,'/');
        let dir=posix.dirname(path);
        const dots=spec.match(/^\.+/)?.[0].length||0;
        for(let n=1;n<dots;n++)dir=posix.dirname(dir);
        const bases=[posix.join(dir,name),posix.join('backend/media-worker',name)];
        add(spec,bases.flatMap(base=>[base+'.py',base+'/__init__.py']),lineNumber);
      }
    }
  }
  return {path,revision:commit.slice(0,12),dependencies:dependencies.slice(0,20),unresolved:unresolved.slice(0,12),note:'Static direct import references only; runtime and dynamic dependencies may be missing.'};
}
