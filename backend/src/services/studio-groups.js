import { randomUUID } from 'node:crypto';
import { validateDocument, validId, MAX_RANKS, MAX_DURATION, clipDuration } from './studio-document.js';

export const MAX_GROUPS = 20;
export const groupRows = doc => doc.groups === undefined ? [] : doc.groups;
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

export function scopedDocument(doc, groupId) {
  const { groups, ...main } = doc;
  if (!groupId) return main;
  const group = groupRows(doc).find(item => item.id === groupId);
  if (!group) fail(404, 'Edit group not found.');
  return { ...group.document, assets: main.assets };
}

export function groupSummaries(doc) {
  return groupRows(doc).map(group => ({ id: group.id, name: group.document.name,
    kind: group.kind, sourceId: group.sourceId, clipCount: group.document.clips.length,
    duration: group.document.clips.reduce((sum, clip) => sum + clipDuration(clip), 0) }));
}

export function validateWorkspaceDocument(doc) {
  validateDocument(doc);
  const groups = groupRows(doc);
  if (!Array.isArray(groups) || groups.length > MAX_GROUPS) fail(400, 'Invalid group list.');
  const ids = new Set();
  for (const group of groups) {
    if (!group || !validId(group.id) || ids.has(group.id) || !['ranking', 'media'].includes(group.kind) ||
        (group.sourceId && !doc.assets.some(asset => asset.id === group.sourceId))) fail(400, 'Invalid group.');
    ids.add(group.id);
    validateDocument(scopedDocument(doc, group.id));
  }
}

function withoutAssets(doc) {
  const { assets, groups, ...edit } = doc;
  return edit;
}

export function mergeScope(parent, groupId, incoming) {
  validateDocument(incoming);
  // Source removal is only possible through the explicit media deletion route.
  const assets = new Map(parent.assets.map(asset => [asset.id, asset]));
  for (const asset of incoming.assets) assets.set(asset.id, asset);
  const all = [...assets.values()];
  let next;
  if (!groupId) next = { ...withoutAssets(incoming), assets: all, ...(parent.groups ? {groups: parent.groups} : {}) };
  else {
    scopedDocument(parent, groupId);
    next = { ...parent, assets: all, groups: groupRows(parent).map(group => group.id === groupId
      ? { ...group, document: withoutAssets(incoming) } : group) };
  }
  validateWorkspaceDocument(next);
  return next;
}

function groupName(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 80) fail(400, 'Enter a group name (1–80 characters).');
  return value.trim();
}

function appendClips(target, source, ids) {
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
      ids.some(id => !source.clips.some(clip => clip.id === id))) fail(400, 'Select valid clips.');
  const chosen = source.clips.filter(clip => ids.includes(clip.id));
  if (target.clips.length + chosen.length > MAX_RANKS) fail(400, 'Ranking groups support up to 20 clips.');
  const map = new Map();
  const existingRanks = target.clips.filter(clip=>!clip.role||clip.role==='rank').slice().sort((a,b)=>(a.rank||Infinity)-(b.rank||Infinity));
  const rankMap=new Map(existingRanks.map((clip,index)=>[clip.id,index+1]));
  const count=existingRanks.length;
  // Preserve source playback order with a descending rank for new clips.
  const copied = chosen.map((clip, index) => {
    const id = randomUUID();
    map.set(clip.id, id);
    const {teaser,...rest}=clip;
    return { ...rest, id, role: 'rank', rank: count + chosen.length - index };
  });
  const clips = [...target.clips.map(clip=>rankMap.has(clip.id)?{...clip,rank:rankMap.get(clip.id)}:clip), ...copied];
  const offsets = new Map();
  let duration = 0;
  for (const clip of clips) { offsets.set(clip.id, duration); duration += clipDuration(clip); }
  const tracks = [...target.tracks];
  for (const track of source.tracks) {
    if (!map.has(track.sourceClipId)) continue;
    const clip = copied.find(item => item.id === map.get(track.sourceClipId));
    const from = Math.max(clip.start, track.sourceStart);
    const to = Math.min(clip.end, track.sourceEnd);
    if ((to - from) / (clip.speed || 1) < 0.01) continue;
    tracks.push({ ...track, id: randomUUID(), sourceClipId: clip.id,
      start: offsets.get(clip.id) + (from - clip.start) / (clip.speed || 1),
      end: offsets.get(clip.id) + (to - clip.start) / (clip.speed || 1) });
  }
  return { ...target, clips, tracks };
}

export function createEditGroup(parent, options) {
  const groups = groupRows(parent);
  const source = scopedDocument(parent, options.sourceGroupId);
  if (options.assetId) {
    const asset = parent.assets.find(item => item.id === options.assetId && item.kind !== 'audio');
    if (!asset) fail(404, 'Video or image not found.');
    const existing = groups.find(group => group.kind === 'media' && group.sourceId === asset.id);
    if (existing) return { document: parent, id: existing.id };
    const group = { id: randomUUID(), kind: 'media', sourceId: asset.id, document: {
      ...withoutAssets(source), name: asset.name.slice(0,80), mode: 'AI Clipping', script:'', researchBrief:'',
      design: { ...source.design, title:'',caption:'',watermark:'' },
      clips: asset.duration <= MAX_DURATION ? [{id:randomUUID(),assetId:asset.id,start:0,end:asset.duration,rank:1}] : [],
      tracks: []
    }};
    if (groups.length >= MAX_GROUPS) fail(409, 'Project edit group limit reached (20).');
    const document = {...parent,groups:[...groups,group]};
    validateWorkspaceDocument(document);
    return {document,id:group.id};
  }
  const existing = options.targetGroupId && groups.find(group => group.id === options.targetGroupId && group.kind === 'ranking');
  if (options.targetGroupId && !existing) fail(404, 'Ranking group not found.');
  if (!existing && groups.length >= MAX_GROUPS) fail(409, 'Project edit group limit reached (20).');
  let edit = existing ? existing.document : {...withoutAssets(source), name:groupName(options.name),
    mode:'Ranking Videos', script:'', clips:[], tracks:[], design:{...source.design,ratio:'9:16'}};
  if (options.clipIds?.length || existing) edit = appendClips(edit, source, options.clipIds);
  const group = {id:existing?.id || randomUUID(),kind:'ranking',document:edit};
  const document = {...parent,groups:existing ? groups.map(item=>item.id===group.id?group:item) : [...groups,group]};
  validateWorkspaceDocument(document);
  return {document,id:group.id};
}

export function assetInUse(doc, id) {
  return groupRows(doc).some(group => group.sourceId === id) ||
    [doc, ...groupRows(doc).map(group => group.document)].some(edit =>
      [...edit.clips, ...edit.tracks].some(item => item.assetId === id));
}
