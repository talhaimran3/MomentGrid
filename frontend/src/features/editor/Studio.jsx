import { syncCaptions, detachRetimed } from './caption-timing.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import StudioLayout from '../../layouts/StudioLayout.jsx';
import { useSearchParams, useLocation, useNavigate, Link } from 'react-router-dom';
import StudioToolbar, { MODES } from './StudioToolbar.jsx';
import MediaPanel from './MediaPanel.jsx';
import VideoPreview from './VideoPreview.jsx';
import { positionAfterTrim } from './preview-playback.js';
import { inspectMp4Video, shouldQueuePreview } from './media-compatibility.js';
import { assetMetadata } from '../projects/project-document.js';
import InspectorPanel from './InspectorPanel.jsx';
import Timeline from './Timeline.jsx';
import ClipDialog from './ClipDialog.jsx';
import ProjectDetailsDialog from '../projects/ProjectDetailsDialog.jsx';
import './studio.css';
import { createProject, loadProject, saveProject, uploadAsset, startJob, getJob, cancelJob, downloadVoiceover, createEditGroup, getProjectActivity } from '../../api/studio.js';
import ClippingTools from './ClippingTools.jsx';
import RankingTools from './RankingTools.jsx';
import StudioEditAssistant from './StudioEditAssistant.jsx';
import { commitStudioHistory, undoStudioHistory, redoStudioHistory } from './studio-history.js';
import { applyRankingRecommendations } from './ranking-recommendations.js';
import { fullScreenRanking, fillClipTransform, framingWarnings, needsRankingCountdown, rankingPreset, rankingWarnings, teaserClip, MAX_SOURCE_SECONDS, MAX_SOURCE_BYTES, MAX_TIMELINE_SECONDS, MAX_RANKS, clipDuration, timelineDuration, normalizeRanks, assignRank, orderRanks, locateTimelinePosition, splitBoundary, splitVideoClip } from './studio-tools.js';

const initialDesign = {
  ratio: '9:16', fit: 'contain', ranking: rankingPreset({}, 'countdown'), background: '#10151d', title: '', caption: '',
  fontSize: 48, textColor: '#ffffff', watermark: '', volume: 100, muted: false
};

function getMediaMetadata(url, kind) {
  return new Promise((resolve, reject) => {
    const media = document.createElement(kind === 'audio' ? 'audio' : 'video');
    function finish(error) {
      clearTimeout(timer);
      const duration = media.duration;
      const dimensions = kind === 'video' ? { width: media.videoWidth, height: media.videoHeight } : {};
      media.onloadedmetadata = null;
      media.onerror = null;
      media.removeAttribute('src');
      media.load();
      if (error || !Number.isFinite(duration) || duration <= 0) reject(new Error('Unsupported video'));
      else resolve({ duration, ...dimensions });
    }
    const timer = setTimeout(() => finish(true), 10000);
    media.preload = 'metadata';
    media.onloadedmetadata = () => finish(false);
    media.onerror = () => finish(true);
    media.src = url;
  });
}

function newClip(asset) {
  return { id: crypto.randomUUID(), assetId: asset.id, start: 0, end: asset.duration };
}

export default function Studio() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const groupId = params.get('group') || null;
  const [groups,setGroups] = useState([]);
  const [sourceId,setSourceId] = useState(null);
  const [projectJobs,setProjectJobs] = useState([]);
  const revision = useRef(null);
  const initialPlan = !params.get('project') ? location.state : null;
  const [name, setName] = useState(initialPlan?.name?.slice(0,80) || 'Untitled project');
  const [folder, setFolder] = useState('');
  const [projectDetailsDialog, setProjectDetailsDialog] = useState(null);
  const detailsResolver = useRef(null);
  const [projectId, setProjectId] = useState(params.get('project'));
  const [loading, setLoading] = useState(Boolean(params.get('project')));
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [job, setJob] = useState(null);
  const [resolution, setResolution] = useState(1080);
  const [jobs, setJobs] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const downloaded = useRef(null);
  const voiceoverImportJob = useRef(null);
  const rankingVoiceoverPending = useRef(false);
  const saveLock = useRef(false);
  const [processing, setProcessing] = useState(false);
  const [initialMode] = useState(() => MODES.includes(params.get('mode')) ? params.get('mode') : MODES[0]);
  const [assets, setAssets] = useState([]);
  const [previewFailures, setPreviewFailures] = useState({});
  const autoPreviewAttempts = useRef(new Set());
  const [history, setHistory] = useState({ past: [], present: { clips: [], tracks: [], title: initialDesign.title, mode: initialMode }, future: [] });
  const [selectedId, setSelectedId] = useState(null);
  const [position, setPosition] = useState(0);
  const [seekRequest, setSeekRequest] = useState(null);
  const [researchBrief, setResearchBrief] = useState(initialPlan?.researchBrief?.slice(0, 20000) || '');
  const [script, setScript] = useState(initialPlan?.script?.slice(0,20000) || '');
  const [designSettings, setDesignSettings] = useState(initialDesign);
  const design = useMemo(() => ({ ...designSettings, title: history.present.title }), [designSettings, history.present.title]);
  const designRef = useRef(design);
  designRef.current = design;
  // Title participates in the existing edit history; other design controls keep
  // their current behavior, so undoing a clip edit does not reset styling.
  function setDesign(update) {
    const previous = designRef.current;
    const next = typeof update === 'function' ? update(previous) : update;
    designRef.current = next;
    setDesignSettings(next);
    if (next.title !== previous.title) {
      setHistory(old => commitStudioHistory(old, { title: next.title }));
    }
  }
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const urls = useRef(new Set());
  const { clips, tracks, mode } = history.present;
  function setTracks(update) {
    setHistory(previous => {
      const current = previous.present;
      const next = update(current.tracks);
      const tracks = detachRetimed(current.tracks, next);
      return { past: [...previous.past, current].slice(-50),
        present: { ...current, tracks }, future: [] };
    });
  }
  const selected = clips.find(clip => clip.id === selectedId) || clips[0];
  const asset = assets.find(item => item.id === selected?.assetId);
  const selectedIndex = clips.findIndex(clip => clip.id === selected?.id);
  const duration = timelineDuration(clips);
  const absolutePosition = timelineDuration(clips.slice(0, Math.max(0, selectedIndex))) + position / (selected?.speed || 1);
  const snapshot = { name, folder, mode, script, researchBrief, design, clips, tracks, assets: assets.map(assetMetadata) };
  const serialized = JSON.stringify(snapshot);
  const hasDraft = savedSnapshot ? serialized !== savedSnapshot : tracks.length > 0 || assets.length > 0 || script !== '' || researchBrief !== '' || name !== 'Untitled project' || folder !== '' ||
    mode !== initialMode || Object.keys(initialDesign).some(key => design[key] !== initialDesign[key]);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    loadProject(projectId,groupId).then(doc => {
      if (!active) return;
      const { assets: loaded, jobs, ...data } = doc;
      revision.current = doc.revision;
      setGroups(doc.groups || []); setSourceId(doc.sourceId);
      setProjectJobs(doc.activeJobs || []);
      setName(data.name); setFolder(data.folder || ''); setScript(data.script); setResearchBrief(data.researchBrief || ''); setDesignSettings(data.design);
      const loadedClips = normalizeRanks(data.clips);
      setHistory({ past: [], present: { clips: loadedClips, tracks: data.tracks, title: data.design.title, mode: data.mode }, future: [] });
      setAssets(loaded);
      setSavedSnapshot(JSON.stringify({ name: data.name, folder: data.folder || '', mode: data.mode, script: data.script, researchBrief: data.researchBrief || '',
        design: data.design, clips: loadedClips, tracks: data.tracks,
        assets: loaded.map(assetMetadata) }));
      if (jobs?.length) { setJobs(jobs); setJob(jobs.find(j => ['waiting','active'].includes(j.state)) || jobs[0]); }
    }).catch(e => { if (active) { setError(e.message); setLoadFailed(true); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // Only load the project identified when Studio first opens.
  }, []);
  useEffect(() => {
    if (!job?.id || !projectId) return;
    let stopped = false;
    let timer;
    async function poll() {
      try {
        const next = await getJob(projectId, job.id);
        if (stopped) return;
        setJob(next);
        setJobs(previous => [next, ...previous.filter(j => j.id !== next.id)].slice(0,20));
        if (!['completed', 'failed', 'cancelled'].includes(next.state)) timer = setTimeout(poll, 3000);
      } catch (e) { if (!stopped) { setError(e.message); timer = setTimeout(poll, 5000); } }
    }
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [job?.id, projectId]);

  useEffect(() => {
    if(job?.kind!=='proxy'||!['completed','failed','cancelled'].includes(job.state)||!projectId)return;
    refreshPreviewAssets(false).catch(e=>setError(e.message));
  },[job?.id,job?.state,projectId]);

  useEffect(() => {
    if (job?.kind === 'voiceover' && ['failed', 'cancelled'].includes(job.state)) {
      rankingVoiceoverPending.current = false;
      return;
    }
    if (job?.kind !== 'voiceover' || job.state !== 'completed' || !projectId ||
        voiceoverImportJob.current === job.id) return;
    voiceoverImportJob.current = job.id;
    (async () => {
      const audio = await downloadVoiceover(projectId, job.id);
      const file = new File([audio], 'momentgrid-voiceover.wav', { type: 'audio/wav' });
      const imported = await importFiles([file]);
      if (!imported?.added || !imported.assets?.[0]) throw new Error('The generated voiceover could not be added. Check the media library limit.');
      if (rankingVoiceoverPending.current) {
        const voiceAsset = imported.assets[0];
        if (duration <= 0 || tracks.length >= 1000) throw new Error('No available timeline space for the generated voiceover.');
        const voiceTrack = {
          id: crypto.randomUUID(), kind: 'Voiceover', assetId: voiceAsset.id,
          start: 0, end: Math.min(duration, voiceAsset.duration), offset: 0, volume: 100
        };
        const words = (job.result?.segments || []).flatMap(segment => segment.words || []);
        const timedWords = words.filter(word => typeof word.text === 'string' && word.text.trim() &&
          Number.isFinite(word.start) && Number.isFinite(word.end) && word.end > word.start && word.start < duration);
        const captionLimit = Math.max(0, 999 - tracks.length);
        const captionTracks = timedWords.slice(0, captionLimit)
          .map(word => ({
            id: crypto.randomUUID(), kind: 'Captions', sourceJob: job.id,
            text: word.text.trim().slice(0, 180), start: Math.max(0, word.start),
            end: Math.min(duration, word.end)
          }))
          .filter(track => track.end > track.start);
        setTracks(previous => [...previous, voiceTrack, ...captionTracks]);
        rankingVoiceoverPending.current = false;
        const overrun = voiceAsset.duration > duration + 0.1;
        const captionNotice = job.result?.captionWarning
          ? ' ' + job.result.captionWarning
          : !captionTracks.length
            ? ' No word-level captions were added; check the local Whisper model.'
            : captionTracks.length < timedWords.length
              ? ' Captions were added up to the Studio track limit.'
              : ' Word-by-word captions were added from local Whisper timestamps.';
        setNotice('Piper voiceover and captions were added to the editable timeline.' +
          (overrun ? ' Narration is longer than the video timeline and will be cut off; extend the video or shorten the script before export.' : '') +
          captionNotice);
      } else {
        setNotice('English voiceover generated and added to your media library.');
      }
    })().catch(e => {
      rankingVoiceoverPending.current = false;
      voiceoverImportJob.current = null;
      setError(e.message);
    });
  }, [job?.id, job?.kind, job?.state, projectId]);

  useEffect(() => {
    if (!projectId || loadFailed) return;
    const timer = setInterval(() => {
      loadProject(projectId,groupId).then(data => {
        mergePreviewAssets(data.assets);
      }).catch(e => setError(e.message));
    }, 12 * 60 * 1000);
    return () => clearInterval(timer);
  }, [projectId, loadFailed]);

  useEffect(()=>{
    if(!projectId)return;
    let stopped=false;
    async function refresh(){
      if(document.hidden)return;
      try {
        const data=await getProjectActivity(projectId);
        if(stopped)return;
        setProjectJobs(data.jobs||[]);
        if (assets.some(item => ['waiting','active'].includes(item.proxyState))) await refreshPreviewAssets(false);
      }catch{}
    }
    const timer=setInterval(refresh,15000);
    return()=>{stopped=true;clearInterval(timer);};
  },[projectId,groupId,assets.some(item => ['waiting','active'].includes(item.proxyState))]);
  useEffect(()=>{
    if(job && ['completed','failed','cancelled'].includes(job.state))setProjectJobs(old=>old.filter(item=>item.id!==job.id));
  },[job?.id,job?.state]);

  async function saveGroup(ids = [], target = '') {
    const title = target ? '' : window.prompt('Name the ranking group');
    if(!target && !title?.trim()) return;
    try {
      const id=await persist();
      if(!id)return;
      const result=await createEditGroup(id,{name:title,sourceGroupId:groupId,clipIds:ids,targetGroupId:target||undefined,revision:revision.current});
      revision.current=result.revision;setGroups(result.groups);
      setNotice('Ranking group saved. Original timeline was not changed. Select the group to edit or export.');
    } catch(e){setError(e.message);}
  }
  async function switchGroup(id) {
    if(id===groupId || (!id&&!groupId))return;
    try{
      let project=projectId;
      if(!project || hasDraft)project=await persist();
      if(!project)return;
      navigate('/studio?project='+project+(id?'&group='+id:''));
    }catch(e){setError(e.message);}
  }

  function finishProjectDetails(details) {
    const resolve = detailsResolver.current;
    detailsResolver.current = null;
    setProjectDetailsDialog(null);
    resolve?.(details);
  }

  function askProjectDetails() {
    return new Promise(resolve => {
      detailsResolver.current = resolve;
      setProjectDetailsDialog({ name, folder });
    });
  }

  useEffect(() => () => { detailsResolver.current?.(null); detailsResolver.current = null; }, []);

  async function persist(explicitSave = false) {
    if (loadFailed) throw new Error('Reload the project before saving.');
    if (loading || saving || importing || saveLock.current) throw new Error('Wait for the current operation.');
    saveLock.current = true;
    setSaving(true);
    setError('');
    try {
      let id = projectId;
      let nextSnapshot = snapshot;
      if ((explicitSave && !groupId) || !id) {
        const details = await askProjectDetails();
        if (!details) return null;
        nextSnapshot = { ...snapshot, ...details };
        setName(details.name);
        setFolder(details.folder);
      }
      if (!id) {
        const created = await createProject({ ...nextSnapshot, assets: [], clips: [], tracks: [] });
        id = created.id;
        setProjectId(id);
        setParams(previous => { const next = new URLSearchParams(previous); next.set('project', id); return next; }, { replace: true });
      }
      for (const asset of assets) if (asset.file && !asset.uploaded) {
        await uploadAsset(id, asset);
        setAssets(previous => previous.map(a => a.id === asset.id ? { ...a, uploaded: true } : a));
      }
      const saved = await saveProject(id, nextSnapshot,groupId,revision.current);
      revision.current = saved.revision || revision.current;
      setSavedSnapshot(JSON.stringify(nextSnapshot));
      if (explicitSave) setNotice('Project saved in Projects' + (nextSnapshot.folder ? ' / ' + nextSnapshot.folder : '') + '.');
      return id;
    } finally { saveLock.current = false; setSaving(false); }
  }

  useEffect(() => {
    // Autosave metadata only after the first explicit save; new media needs explicit Save.
    if (!savedSnapshot || !hasDraft || loading || loadFailed || saving || importing ||
        assets.some(a => a.file && !a.uploaded)) return;
    const timer = setTimeout(() => {
      if (saveLock.current) return;
      saveLock.current = true;
      setSaving(true);
      saveProject(projectId, snapshot,groupId,revision.current).then(saved => {revision.current=saved.revision||revision.current;setSavedSnapshot(serialized);}).catch(e => { setError(e.message); setSavedSnapshot(''); }).finally(() => { saveLock.current = false; setSaving(false); });
    }, 1600);
    return () => clearTimeout(timer);
  }, [serialized, savedSnapshot, saving, loading, importing, projectId]);

  function mergePreviewAssets(freshAssets, refreshUrls = true) {
    setAssets(previous => previous.map(item => {
      const fresh = freshAssets.find(a => a.id === item.id);
      if (!fresh) return item;
      return { ...item, url: item.file || (!refreshUrls && item.url) ? item.url : fresh.url,
        proxyUrl: refreshUrls ? fresh.proxyUrl : (item.proxyUrl || fresh.proxyUrl), proxyState: fresh.proxyState,
        proxyProgress: fresh.proxyProgress, proxyDiagnostic: fresh.proxyDiagnostic, codec: fresh.codec || item.codec };
    }));
  }

  async function refreshPreviewAssets(refreshUrls = true) {
    if (!projectId) return;
    const data = await loadProject(projectId, groupId);
    mergePreviewAssets(data.assets, refreshUrls);
  }

  function reportPreviewFailure(id) {
    setPreviewFailures(previous => previous[id] ? previous : { ...previous, [id]: true });
  }

  async function createPreview(id) {
    const result = await submit('proxy', { sourceId: id });
    if (result) setAssets(previous => previous.map(item => item.id === id
      ? { ...item, proxyState: 'waiting', proxyProgress: 0 } : item));
    return result;
  }

  async function cancel() {
    try {
      await cancelJob(projectId, job.id);
      setJob(previous => ({ ...previous, state: 'cancelled' }));
    } catch (e) { setError(e.message); }
  }

  async function submit(kind, settings = {}) {
    if (processing || activeJob || projectJobs.length) {setError('A project job is already running. Continue editing while it completes.');return;}
    setProcessing(true);
    try {
      const id = await persist();
      if (!id) return;
      const result = await startJob(id, { kind, clipId: selected?.id, resolution, ...settings },groupId);
      const next = { id: result.id, kind, state: 'waiting', progress: 0, ...(kind === 'proxy' ? { result: { sourceId: settings.sourceId } } : {}) };
      setJob(next); setJobs(previous => [next, ...previous]); setProjectJobs([next]); window.dispatchEvent(new Event('momentgrid-job-started'));
      return next.id;
    } catch (e) { setError(e.message); }
    finally { setProcessing(false); }
  }

  function applyTranscript() {
    const original = job?.result?.clip;
    const index = clips.findIndex(c => c.id === original?.id && c.start === original.start && c.end === original.end);
    if (index === -1) { setError('The transcribed clip has changed. Transcribe it again.'); return; }
    const words = job.result.segments.flatMap(segment => segment.words);
    const linked = words.filter(w => w.text && Number.isFinite(w.start) && Number.isFinite(w.end))
      .map(w => ({ id: crypto.randomUUID(), kind: 'Captions', text: w.text, sourceJob: job.id,
        sourceClipId: original.id, sourceStart: original.start + Math.max(0, w.start),
        sourceEnd: Math.min(original.end, original.start + w.end) }));
    const mapped = syncCaptions(linked, clips);
    if (!mapped.length) { setError('No timed speech was found.'); return; }
    const kept = tracks.filter(t => t.sourceClipId !== original.id && (t.sourceClipId || t.sourceJob !== job.id));
    commitEdit({ clips, tracks: [...kept, ...mapped] });
  }

  useEffect(() => () => {
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current.clear();
  }, []);

  useEffect(() => {
    if (!hasDraft) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasDraft]);

  useEffect(() => {
    if (!selected) setPosition(0);
    else setPosition(value => Math.min(value, selected.end - selected.start));
  }, [selected?.id, selected?.start, selected?.end]);

  function commitEdit(present) {
    if (present.tracks.length > 1000) {
      setError('This edit exceeds the 1,000 track limit.');
      return false;
    }
    setHistory(previous => commitStudioHistory(previous, present));
    return true;
  }

  function editClips(transform, split) {
    const next = normalizeRanks(transform(normalizeRanks(clips)));
    return commitEdit({ clips: next, tracks: syncCaptions(tracks, next, split) });
  }

  function undo() {
    setHistory(previous => {
      return undoStudioHistory(previous);
    });
  }

  function redo() {
    setHistory(previous => {
      return redoStudioHistory(previous);
    });
  }

  async function importFiles(files) {
    if (importing || loading || saving || loadFailed) return;
    setImporting(true);
    setError('');
    setNotice('');
    const added = [];
    const rejected = [];
    for (const file of files) {
      if (!file.type.startsWith('video/') && !file.type.startsWith('image/') && !file.type.startsWith('audio/')) {
        rejected.push(file.name);
        continue;
      }
      if (assets.length + added.length >= 30) { rejected.push(file.name); continue; }
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      try {
        const kind = file.type.split('/')[0];
        const container = kind === 'video' ? await inspectMp4Video(file) : null;
        const metadata = kind === 'image' ? { duration: 5 } :
          await getMediaMetadata(url, kind).catch(error => { if (container) return container; throw error; });
        const { duration } = metadata;
        if (file.size > MAX_SOURCE_BYTES || duration > MAX_SOURCE_SECONDS || file.type === 'image/svg+xml') throw new Error('Media exceeds limits');
        added.push({ id: crypto.randomUUID(), name: file.name, kind, url, ...container, ...metadata, file });
      } catch {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
        rejected.push(file.name);
      }
    }
    setAssets(previous => [...previous, ...added]);
    if (added.length) {
      const imported = [];
      let remaining = MAX_TIMELINE_SECONDS - duration;
      for (const a of added.filter(a => a.kind !== 'audio')) {
        if (clips.length + imported.length >= 100 || a.duration > remaining || (mode === 'Ranking Videos' && clips.length + imported.length >= MAX_RANKS)) continue;
        imported.push(newClip(a)); remaining -= a.duration;
      }
      if (imported.length) {
        setHistory(previous => ({
          past: [...previous.past, previous.present].slice(-50),
          present: { ...previous.present, clips: mode === 'Ranking Videos' && !previous.present.clips.length ? orderRanks(normalizeRanks(imported), 'countdown') : normalizeRanks([...previous.present.clips, ...imported]) },
          future: []
        }));
      }
      if (imported.length) selectClip(imported[0].id);
      if (imported.length < added.filter(a => a.kind !== 'audio').length) {
        setNotice('Media imported. For sources that exceed available timeline space, use Clipping to select a shorter range.');
      }
    }
    if (rejected.length) setError('Could not import (supported media, 400 MB and 4-hour source limits): ' + rejected.join(', '));
    setImporting(false);
    return { added: added.length, rejected, assets: added };
  }

  function addVoiceoverAsset(id, sourceOverride = null, startAtZero = false) {
    const source = sourceOverride || assets.find(item => item.id === id && item.kind === 'audio');
    if (!source || source.kind !== 'audio') return;
    if (duration <= 0) {
      setError('Add a video or image to the timeline before adding a voiceover.');
      return;
    }
    const start = startAtZero ? 0 : Math.min(absolutePosition, Math.max(0, duration - 0.01));
    const end = Math.min(duration, start + source.duration);
    if (end - start < 0.01) {
      setError('There is no available timeline space for this voiceover.');
      return;
    }
    setTracks(previous => [...previous, {
      id: crypto.randomUUID(), kind: 'Voiceover', assetId: source.id,
      start, end, offset: 0, volume: 100
    }]);
    setError('');
  }

  function addClip(id) {
    const source = assets.find(item => item.id === id);
    if (!source) return;
    if (source.kind === 'audio') {
      if (duration <= 0) { setError('Add a video or image before adding audio.'); return; }
      setTracks(previous => [...previous, { id: crypto.randomUUID(), kind: 'Audio', assetId: source.id, start: 0, end: Math.min(source.duration, duration), offset: 0, volume: 100 }]);
      return;
    }
    if (clips.length >= 100 || source.duration + duration > MAX_TIMELINE_SECONDS || (mode === 'Ranking Videos' && clips.length >= MAX_RANKS)) { setError('Choose a shorter source range in Clipping, or free timeline space.'); return; }
    const clip = newClip(source);
    editClips(previous => [...previous, clip]);
    selectClip(clip.id);
  }

  function selectClip(id, pause = false) {
    setSelectedId(id);
    setPosition(0);
    setSeekRequest({ id, position: 0, pause });
  }

  function moveClip(direction) {
    const nextIndex = selectedIndex + direction;
    if (nextIndex < 0 || nextIndex >= clips.length || !selected) return;
    editClips(previous => {
      const next = [...previous];
      [next[selectedIndex], next[nextIndex]] = [next[nextIndex], next[selectedIndex]];
      return next;
    });
  }

  function removeClip() {
    if (!selected) return;
    editClips(previous => previous.filter(clip => clip.id !== selected.id));
    selectClip(clips[selectedIndex + 1]?.id || clips[selectedIndex - 1]?.id || null);
  }

  function updateClip(key, value) {
    if (!selected || !asset || !Number.isFinite(value)) return;
    const start = key === 'start' ? Math.max(0, Math.min(selected.end - 0.1, value)) : selected.start;
    const end = key === 'end' ? Math.min(asset.duration, Math.max(start + 0.1, value)) : selected.end;
    trimClip(selected.id, start, end);
  }

  function trimClip(id, start, end, preview = false) {
    const clip = clips.find(item => item.id === id);
    const source = assets.find(item => item.id === clip?.assetId);
    if (!source || !Number.isFinite(start) || !Number.isFinite(end) ||
        start < 0 || end < start + 0.01 || end > source.duration) {
      setError('Set In and Out within the source, at least 0.01 seconds apart.');
      return;
    }
    const next = { ...clip, start, end };
    if (duration - clipDuration(clip) + clipDuration(next) > MAX_TIMELINE_SECONDS) {
      setError('Timeline limit is 10 minutes.');
      return;
    }
    if ((start !== clip.start || end !== clip.end) &&
        !editClips(previous => previous.map(item => item.id === id ? next : item))) return;
    if (preview) selectClip(id, true);
    else setPosition(positionAfterTrim(clip.start + position, start, end));
    setError('');
  }

  const canSplit = asset?.kind === 'video' && selected && selected.end - selected.start >= 0.02 &&
    clips.length < (mode === 'Ranking Videos' ? MAX_RANKS : 100);
  function splitClip(at = position) {
    if (!canSplit) return;
    const pair = splitVideoClip(selected, at, crypto.randomUUID());
    if (!pair) {
      setDialog({ kind: 'split', clipId: selected.id, position: (selected.end - selected.start) / 2 });
      return;
    }
    editClips(previous => previous.flatMap(clip => clip.id === selected.id ? pair : [clip]), pair);
    selectClip(pair[1].id);
    setDialog(null);
  }

  function seekTimeline(time) {
    const target = locateTimelinePosition(clips, time);
    if (!target) return;
    setSelectedId(target.id);
    setPosition(target.position);
    setSeekRequest({ ...target, scrub: true });
  }

  function openDownload() {
    if (selected && !busy) setDialog({ kind: 'download', clipId: selected.id, resolution, format: 'mp4', exportStyle: 'styled' });
  }

  async function downloadSelected() {
    if (!dialog || busy || !clips.some(c => c.id === dialog.clipId)) return;
    if (dialog.exportStyle !== 'original' && !confirmFraming(clips.filter(c => c.id === dialog.clipId), 'AI Clipping')) return;
    const id = await submit('extract', { clipIds: [dialog.clipId], resolution: dialog.resolution, format: dialog.format, exportStyle: dialog.exportStyle });
    if (id) setDialog(previous => previous ? { ...previous, jobId: id } : previous);
  }

  useEffect(() => {
    if (!dialog?.jobId || job?.id !== dialog.jobId || job.state !== 'completed' || downloaded.current === job.id) return;
    const file = job.downloads?.find(item => item.id === dialog.clipId);
    if (!file?.url) return;
    downloaded.current = job.id;
    const link = document.createElement('a');
    link.href = file.url;
    link.download = 'momentgrid-clip.' + (file.format || 'mp4');
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, [dialog, job]);

  function onLeave(event) {
    if (hasDraft && !window.confirm('Your changes are not saved. Leave Studio and discard them?')) event.preventDefault();
  }

  function patchClip(id, patch) {
    const item = clips.find(c => c.id === id);
    if (!item) return;
    if (duration - clipDuration(item) + clipDuration({ ...item, ...patch }) > MAX_TIMELINE_SECONDS) { setError('Timeline limit is 10 minutes.'); return; }
    editClips(previous => previous.map(c => c.id === id ? { ...c, ...patch } : c));
  }

  function setCreationMode(next) {
    if (next === 'Ranking Videos' && clips.length > MAX_RANKS) { setError('Ranking Studio supports up to 20 clips.'); return false; }
    if (next !== mode) commitEdit({ clips, tracks, mode: next });
    return true;
  }

  function addRanges(id, ranges, label) {
    const source = assets.find(a => a.id === id && a.kind === 'video');
    if (!source || !ranges.length || ranges.some(r => !Number.isFinite(r.start) || !Number.isFinite(r.end) || r.start < 0 || r.end > source.duration + 0.001 || r.end-r.start < 0.1)) { setError('Invalid source range.'); return false; }
    const added = ranges.map((range, i) => ({ ...newClip(source), start: range.start, end: Math.min(range.end, source.duration), ...(Number.isFinite(range.cropX) && Number.isFinite(range.cropY) ? { fit: 'cover', cropX: range.cropX, cropY: range.cropY } : {}), label: label ? (ranges.length === 1 ? label : label.slice(0, 55) + ' ' + (i+1)) : 'Clip ' + (clips.length+i+1) }));
    if (mode === 'Ranking Videos' && clips.length + added.length > MAX_RANKS) { setError('Ranking Studio supports up to 20 clips.'); return false; }
    if (clips.length + added.length > 100 || duration + timelineDuration(added) > MAX_TIMELINE_SECONDS) { setError('Timeline limit: 100 clips and 10 minutes. Select shorter ranges.'); return false; }
    editClips(previous => [...previous, ...added]);
    selectClip(added[0].id);
    setError('');
    return true;
  }

  function reorder(fromId, toId) {
    editClips(previous => {
      const next = [...previous];
      const from = next.findIndex(c => c.id === fromId);
      const to = next.findIndex(c => c.id === toId);
      if (from < 0 || to < 0) return next;
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function rankSelected(ids) {
    if (ids.length !== clips.length && !window.confirm('Use only the selected clips in this ranking? Other clips remain in the media library. Undo can restore the previous timeline.')) return;
    if (tracks.some(t => !t.sourceClipId) && !window.confirm('Independent timed tracks are project-relative. Review their positions after changing playback order. Continue?')) return;
    const next = orderRanks(normalizeRanks(clips.filter(c => ids.includes(c.id)).map(c => ({ ...c, role: 'rank', teaser: undefined }))), 'countdown');
    if (next.length > MAX_RANKS) { setError('Ranking Studio supports up to 20 clips.'); return; }
    commitEdit({ clips: next, tracks: syncCaptions(tracks, next), mode: 'Ranking Videos' });
    selectClip(ids[0]);
  }

  async function refreshJob() {
    if (!job || !projectId) return;
    try { setJob(await getJob(projectId, job.id)); } catch (e) { setError(e.message); }
  }

  function applyRecommendations(result, selection) {
    try {
      const { timingChanged, independentTracks, outsideTimeline, ...next } =
        applyRankingRecommendations(history.present, result, selection);
      if (independentTracks && !window.confirm('Independent audio and text tracks stay at their current project times.' +
          (outsideTimeline ? ' Some extend past the new timeline.' : '') + ' Review their timing after applying. Continue?')) return false;
      commitEdit(next);
      if (timingChanged) {
        setPosition(0);
        if (selected) setSeekRequest({ id: selected.id, position: 0 });
      }
      setNotice('Ranking recommendations applied. Undo or edit them before export.');
      setError('');
      return true;
    } catch (error) { setError(error.message); return false; }
  }

  function applyRankingCommentary(result) {
    const commentary = new Map((result?.clips || []).map(item => [item.clipId, item.commentary]));
    editClips(previous => previous.map(clip => commentary.has(clip.id)
      ? { ...clip, commentary: commentary.get(clip.id) }
      : clip));
    const narration = typeof result?.narrationText === 'string'
      ? result.narrationText.slice(0, 5000)
      : [result?.hook, ...(result?.clips || []).map(item => 'At number ' + item.rank + '. ' + item.commentary)].filter(Boolean).join(' ').slice(0, 5000);
    setScript(narration);
    setDesign(previous => {
      const next = {
        ...previous,
        requireNarration: true,
        title: previous.title?.trim() ? previous.title : (result?.hook || '').slice(0, 100)
      };
      if (previous.captions) next.captions = { ...previous.captions, enabled: true, grouping: 'word' };
      return next;
    });
    setNotice('Generated hook and per-clip commentary applied. Review the narration script before creating the voiceover.');
  }

  async function generateRankingVoiceover(text) {
    rankingVoiceoverPending.current = true;
    const id = await submit('voiceover', { text, transcribeCaptions: true });
    if (!id) rankingVoiceoverPending.current = false;
    return id;
  }

  function fillCanvas() {
    if (!selected) return;
    patchClip(selected.id, fillClipTransform());
    if (mode === 'Ranking Videos') {
      setDesign(previous => ({ ...previous, ranking: fullScreenRanking(previous.ranking) }));
    }
  }

  function fillAllClips() {
    if (!clips.length || !window.confirm('Fill all clips? This resets their crop, zoom, position, rotation and flips.')) return;
    editClips(previous => previous.map(clip => ({ ...clip, ...fillClipTransform() })));
    setDesign(previous => ({ ...previous, fit: 'cover',
      ...(mode === 'Ranking Videos' ? { ranking: fullScreenRanking(previous.ranking) } : {}) }));
  }

  function confirmFraming(items, exportMode = mode) {
    const warnings = framingWarnings(design, exportMode, items, assets);
    return !warnings.length || window.confirm('Possible unused canvas or rotation on: ' +
      warnings.slice(0, 5).join(', ') + '. Keep this intentional framing and export?');
  }

  function exportClips(ids, exportStyle = 'styled') {
    if (exportStyle === 'original' || confirmFraming(clips.filter(c => ids.includes(c.id)), 'AI Clipping')) {
      submit('extract', { clipIds: ids, exportStyle });
    }
  }
  function changeRankOrder(direction) {
    if (tracks.some(t => !t.sourceClipId) && !window.confirm('Independent audio and text tracks stay at their current times. Review their timing after reordering. Continue?')) return false;
    editClips(previous => orderRanks(previous, direction));
    return true;
  }

  function addTeaser(seconds) {
    if (!selected || asset?.kind !== 'video' || selected.role === 'intro') { setError('Select a ranked video and seek to the opening action.'); return; }
    if (clips.length >= MAX_RANKS || duration + seconds > MAX_TIMELINE_SECONDS) { setError('Free timeline space before adding a teaser.'); return; }
    const teaser = teaserClip(selected, position, seconds, crypto.randomUUID());
    if (!teaser) { setError('Seek earlier so at least half a second remains.'); return; }
    if (tracks.some(t => !t.sourceClipId) && !window.confirm('Adding a teaser shifts clips, but independent tracks stay at their current times. Continue?')) return;
    editClips(previous => [teaser, ...previous]);
    selectClip(teaser.id);
    setNotice('Opening teaser added. Review the timing before export.');
  }

  function addSoundEffect(id) {
    const source = assets.find(a => a.id === id && a.kind === 'audio');
    if (!source || absolutePosition >= duration) { setError('Choose an audio file and seek within the timeline.'); return; }
    const end = Math.min(duration, absolutePosition + source.duration);
    if (end - absolutePosition < 0.01) return;
    setTracks(previous => [...previous, { id: crypto.randomUUID(), kind: 'Audio', assetId: id,
      start: absolutePosition, end, offset: 0, volume: 50 }]);
  }

  function exportCurrent() {
    if (mode === 'AI Clipping') openDownload();
    else {
      const warnings = mode === 'Ranking Videos' ? rankingWarnings(design, clips, tracks) : [];
      if (mode === 'Ranking Videos' && needsRankingCountdown(clips) && tracks.some(track => !track.sourceClipId)) {
        warnings.push('The export counts down to #1. Independent audio and text tracks keep their current timeline positions.');
      }
      if (warnings.length && !window.confirm(warnings.join('\n') + '\nExport anyway?')) return;
      if (confirmFraming(clips)) submit('render');
    }
  }
  const activeJob = job && !['completed', 'failed', 'cancelled'].includes(job.state);
  const editBusy = loadFailed || saving || loading || importing || processing;
  const trimLockReason = loadFailed ? 'Reload the project to apply trims.'
    : loading || importing || processing ? 'You can enter trim times now and apply them when the current operation finishes.'
    : '';
  const busy = editBusy || Boolean(activeJob) || projectJobs.length > 0;
  useEffect(() => {
    // Queue at most once per source per editor session, only after a saved
    // document is available; never initiate an upload or project creation silently.
    if (!projectId || !savedSnapshot || hasDraft || busy || (asset?.file && !asset.uploaded) ||
        !shouldQueuePreview(asset, previewFailures[asset?.id]) || autoPreviewAttempts.current.has(asset.id)) return;
    autoPreviewAttempts.current.add(asset.id);
    createPreview(asset.id);
  }, [projectId, savedSnapshot, hasDraft, busy, asset?.id, asset?.codec, asset?.proxyUrl, asset?.proxyState, previewFailures]);
  useEffect(()=>{
    function shortcuts(event){
      if(event.target.closest?.('input,textarea,select,button,[contenteditable]') || event.altKey)return;
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){
        event.preventDefault();if(event.shiftKey)redo();else undo();
      }
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){
        event.preventDefault();if(!editBusy)persist(true).catch(e=>setError(e.message));
      }
      if(!event.ctrlKey&&!event.metaKey&&event.key.toLowerCase()==='s'&&canSplit){event.preventDefault();splitClip();}
    }
    window.addEventListener('keydown',shortcuts);
    return()=>window.removeEventListener('keydown',shortcuts);
  });
  return (
    <StudioLayout
      toolbar={<><StudioToolbar name={name} setName={setName} mode={mode} setMode={setCreationMode} clipCount={clips.length} duration={duration}
        canUndo={history.past.length > 0} canRedo={history.future.length > 0} onUndo={undo} onRedo={redo} onLeave={onLeave} saving={saving || loading || importing || loadFailed} saved={!hasDraft && Boolean(projectId)} onSave={() => persist(true).catch(e => setError(e.message))} onExport={exportCurrent} exportDisabled={!clips.length || busy}/>
        {projectId && <div className="studio-group-bar">
          <Link to={'/projects?project='+projectId} onClick={onLeave} className="studio-button">Project media</Link>
          <label>Timeline<select className="studio-input" disabled={editBusy} value={groupId||''} onChange={e=>switchGroup(e.target.value||null)}><option value="">Main timeline</option>{groups.map(group=><option key={group.id} value={group.id}>{group.name} · {group.kind==='media'?'Media':'Ranking'}</option>)}</select></label>
          <button className="studio-button" disabled={editBusy} onClick={()=>saveGroup()}>New group</button>
          {projectJobs.length>0&&<small role="status">Worker running · editing available · next job after completion</small>}
        </div>}
        <StudioEditAssistant present={history.present} assets={assets} selectedId={selected?.id} jobs={jobs} busy={busy}
          onApply={next => {
            commitEdit(next);
            if (selected && !next.clips.some(clip => clip.id === selected.id)) selectClip(next.clips[0]?.id || null);
          }} onScan={settings => submit('moments', settings)}/>
        {researchBrief && <details className="studio-notification" style={{ display: 'block' }}>
          <summary>Research brief</summary>
          <p>Reference only. Review originality and rights before importing media. This is not narration.</p>
          <textarea className="studio-input" rows={5} maxLength={20000} value={researchBrief} onChange={event => setResearchBrief(event.target.value)} aria-label="Research brief"/>
        </details>}
        {(error || notice || importing || loading) && <div className="studio-notification" role={error ? 'alert' : 'status'}>{error || (loading ? 'Loading project…' : importing ? 'Reading local media…' : notice)}{(error || notice) && <button className="studio-button studio-icon-button" onClick={() => { setError(''); setNotice(''); }} aria-label="Dismiss message">×</button>}</div>}</>}
      library={tool => <MediaPanel requestedTool={tool} assets={assets} onProxy={createPreview} proxyBusy={busy} onAssetMetadata={(id,patch)=>setAssets(previous=>previous.map(asset=>asset.id===id?{...asset,...patch}:asset))} onImport={importFiles} onAdd={addClip} mode={mode} script={script} setScript={setScript} onError={setError}
        onGenerateVoiceover={() => submit('voiceover', { text: script })} onAddVoiceover={addVoiceoverAsset} voiceoverBusy={busy} voiceoverJob={job?.kind === 'voiceover' ? job : null}
        openClipping={() => setCreationMode('AI Clipping')} openRanking={() => setCreationMode('Ranking Videos')}
        clippingTools={<ClippingTools assets={assets} clips={clips} selectedId={selected?.id} onSelect={selectClip} onAddRanges={addRanges} onExport={exportClips} onRankSelected={rankSelected} onSaveGroup={saveGroup} groups={groups.filter(g=>g.kind==='ranking'&&g.id!==groupId)} sourceIdOverride={sourceId} editBusy={editBusy} onScenes={settings => submit('scenes', settings)} onMoments={settings => submit('moments', settings)} busy={busy} job={job} jobs={jobs} onCancel={cancel} onError={setError}/>}
        rankingTools={<RankingTools clips={clips} assets={assets} selectedId={selected?.id} onSelect={selectClip} onPatch={patchClip} onTrim={(id, start, end) => trimClip(id, start, end, true)} trimLockReason={trimLockReason} onRank={(id, rank) => editClips(previous => assignRank(previous,id,rank))} onReorder={reorder} onOrder={changeRankOrder} onTeaser={addTeaser} onSoundEffect={addSoundEffect} onSaveGroup={saveGroup} groups={groups.filter(g=>g.kind==='ranking'&&g.id!==groupId)} editBusy={editBusy} design={design} setDesign={setDesign} duration={duration} job={job} busy={busy} voiceoverBusy={busy} script={script} setScript={setScript} onGenerateCommentary={settings => submit('ranking-commentary', settings)} analysisJob={jobs.find(item => item.kind === 'ranking-analysis')} onAnalyze={settings => submit('ranking-analysis', settings)} onApplyRecommendations={applyRecommendations} onApplyCommentary={applyRankingCommentary} onGenerateVoiceover={generateRankingVoiceover}/>}/>}
      preview={<VideoPreview onNeedProxy={reportPreviewFailure} onCreateProxy={createPreview} onRefreshMedia={refreshPreviewAssets} proxyBusy={busy} proxyProgress={job?.kind === 'proxy' && job.result?.sourceId === asset?.id ? job.progress : asset?.proxyProgress} onFillCanvas={fillCanvas} onMediaDimensions={(id, width, height) => setAssets(previous => previous.map(a => a.id === id && width > 0 && height > 0 && (a.width !== width || a.height !== height) ? { ...a, width, height } : a))} patchClip={patchClip} clips={clips} tracks={tracks} assets={assets} absolutePosition={absolutePosition} asset={asset} clip={selected} position={position} onPosition={setPosition} seekRequest={seekRequest} design={design} setDesign={setDesign} mode={mode} rank={selectedIndex} count={clips.length}
        onPrevious={() => clips[selectedIndex - 1] && selectClip(clips[selectedIndex - 1].id)}
        onNext={() => clips[selectedIndex + 1] && selectClip(clips[selectedIndex + 1].id)}/>}
      inspector={property => <InspectorPanel requestedProperty={property} projectId={projectId} onFillCanvas={fillCanvas} onFillAllClips={fillAllClips} asset={asset} clip={selected} updateClip={updateClip} patchClip={patchClip} mode={mode} design={design} setDesign={setDesign}
        resolution={resolution} setResolution={setResolution} onExport={exportCurrent} onDownload={openDownload} onTranscribe={() => submit('transcription')}
        busy={busy} job={job} jobs={jobs} onJobSelect={setJob} onRefreshJob={refreshJob} onApply={applyTranscript} onCancel={cancel}/>}
      timeline={<div className="studio-timeline-area"><Timeline clips={clips} assets={assets} selectedId={selected?.id} onSelect={id => { if (id !== selected?.id) selectClip(id); }} onMove={moveClip} onReorder={reorder} onRemove={removeClip} onSplit={() => splitClip()} canSplit={canSplit} onDownload={openDownload} downloadDisabled={busy} position={absolutePosition} onSeek={seekTimeline} caption={design.caption} ranking={mode === "Ranking Videos"} tracks={tracks} setTracks={setTracks} design={design} setDesign={setDesign} onUndo={undo} onRedo={redo} canUndo={history.past.length>0} canRedo={history.future.length>0}/>
        {projectDetailsDialog && <ProjectDetailsDialog initial={projectDetailsDialog}
          onConfirm={finishProjectDetails} onCancel={() => finishProjectDetails(null)}/>}
        {dialog && <ClipDialog dialog={dialog} setDialog={setDialog} clip={clips.find(c => c.id === dialog.clipId)}
          asset={assets.find(a => a.id === clips.find(c => c.id === dialog.clipId)?.assetId)}
          job={job?.id === dialog.jobId ? job : null} busy={processing || saving} error={error}
          onSplit={() => { if (selected?.id === dialog.clipId && splitBoundary(selected, dialog.position) !== null) splitClip(dialog.position); }}
          onDownload={downloadSelected} onRefresh={refreshJob} onCancel={cancel}/>}
      </div>}
    />
  );
}
