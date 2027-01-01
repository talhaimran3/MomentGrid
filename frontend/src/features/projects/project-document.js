import { inspectMp4Video } from '../editor/media-compatibility.js';
import { rankingPreset, MAX_SOURCE_BYTES, MAX_SOURCE_SECONDS } from '../editor/studio-tools.js';

export function emptyProject(details = {}) {
  return { name:details.name || 'Untitled project', folder:details.folder || '', mode:'AI Clipping',
    script:'', researchBrief:'', assets:[], clips:[], tracks:[], design:{
    ratio:'9:16', fit:'contain', ranking:rankingPreset({},'countdown'), background:'#10151d',
    title:'', caption:'', fontSize:48, textColor:'#ffffff', watermark:'', volume:100, muted:false
  }};
}

export function assetMetadata(asset) {
  const {id,name,kind,duration,license,sourceNote,width,height,codec} = asset;
  return {id,name,kind,duration,license,sourceNote,...(codec?{codec}:{}),...(width&&height?{width,height}:{})};
}

export function editDocument(doc) {
  const {name,folder,mode,script,researchBrief,design,clips,tracks,assets} = doc;
  return {name,folder,mode,script,researchBrief,design,clips,tracks,assets:assets.map(assetMetadata)};
}

export async function inspectMedia(file) {
  const kind = file.type.split('/')[0];
  if (!['image','video','audio'].includes(kind) || file.type==='image/svg+xml' || file.size>MAX_SOURCE_BYTES || !file.size) {
    throw new Error('Unsupported file or file exceeds 400 MiB.');
  }
  const url = URL.createObjectURL(file);
  try {
    const container = kind === 'video' ? await inspectMp4Video(file) : null;
    const metadata = await new Promise((resolve,reject)=>{
      const element = kind==='image'?new Image():document.createElement(kind);
      const timer = setTimeout(()=>finish(false),10000);
      function finish(ok) {
        clearTimeout(timer);
        const duration = kind==='image'?5:element.duration;
        const width = kind==='image'?element.naturalWidth:element.videoWidth;
        const height = kind==='image'?element.naturalHeight:element.videoHeight;
        element.onload = element.onloadedmetadata = element.onerror = null;
        element.removeAttribute('src');
        if (!ok || !Number.isFinite(duration) || duration<=0 || duration>MAX_SOURCE_SECONDS) reject(new Error('Unsupported media or source exceeds 4 hours.'));
        else resolve({duration,...(width&&height?{width,height}:{})});
      }
      element.onerror=()=>finish(false);
      if(kind==='image') element.onload=()=>finish(true);
      else {element.preload='metadata';element.onloadedmetadata=()=>finish(true);}
      element.src=url;
    }).catch(error => { if (container) return container; throw error; });
    if (metadata.duration > MAX_SOURCE_SECONDS) throw new Error('Source exceeds 4 hours.');
    return {id:crypto.randomUUID(),name:file.name.slice(0,255),kind,file,...container,...metadata};
  } finally {URL.revokeObjectURL(url);}
}
