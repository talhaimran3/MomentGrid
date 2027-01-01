import { captionDefaults, groupWords } from './caption-timing.js';
import { useMemo, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { needsCompatiblePreview, previewSource } from './media-compatibility.js';
import { watchVideoBoundary } from './preview-playback.js';
import { TitleText } from './Typography.jsx';
import { rankingDefaults, videoFrame, rankingRows, rankingRowFont, moveRankingList, moveRankingTitle, rankingTitlePosition, applyRankingDrag, rankingDisplayRows, RANKING_CAPTION_MIN_Y } from './studio-tools.js';

const rankLabelFontFamilies = {
  'sans-serif': 'Arial, "DejaVu Sans", sans-serif',
  serif: '"Times New Roman", "DejaVu Serif", serif',
  monospace: 'Consolas, "DejaVu Sans Mono", monospace'
};

function clock(seconds) {
  const time = Math.max(0, Math.floor(seconds || 0));
  return String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0');
}

export default function VideoPreview({ onNeedProxy, onCreateProxy, onRefreshMedia, proxyBusy, proxyProgress, onFillCanvas, onMediaDimensions, patchClip, asset, clip, position, onPosition, seekRequest, onPrevious, onNext, design, setDesign, mode, rank, count, clips = [], tracks = [], assets = [], absolutePosition = 0 }) {
  const video = useRef(null);
  const drag = useRef(null);
  const [dragPosition, setDragPosition] = useState(null);
  function startDrag(event) {
    if (!clip || !patchClip || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    drag.current = { id: clip.id, x: event.clientX, y: event.clientY, width: rect.width, height: rect.height,
      positionX: clip.positionX ?? 0, positionY: clip.positionY ?? 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function dragPatch(event) {
    const d = drag.current;
    if (!d) return null;
    const clamp = value => Math.max(-100, Math.min(100, Math.round(value)));
    return { positionX: clamp(d.positionX + (event.clientX - d.x) / d.width * 100),
      positionY: clamp(d.positionY + (event.clientY - d.y) / d.height * 100) };
  }
  function endDrag(event) {
    const d = drag.current;
    const patch = dragPatch(event);
    drag.current = null;
    setDragPosition(null);
    if (d && patch && clip?.id === d.id && (patch.positionX !== d.positionX || patch.positionY !== d.positionY)) patchClip(d.id, patch);
  }
  const canvas = useRef(null);
  const overlayDrag = useRef(null);
  const [overlayPatch, setOverlayPatch] = useState(null);
  function beginOverlayDrag(event, kind) {
    if (event.button !== 0 || !canvas.current || !setDesign) return;
    const rect = canvas.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    event.stopPropagation();
    event.preventDefault();
    overlayDrag.current = { kind, design, intro: clip?.role === 'intro',
      pointerId: event.pointerId, x: event.clientX, y: event.clientY, width: rect.width, height: rect.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function getOverlayPatch(event) {
    const d = overlayDrag.current;
    if (!d || d.pointerId !== event.pointerId) return null;
    if (Math.abs(event.clientX - d.x) + Math.abs(event.clientY - d.y) < 3) return null;
    const dx = (event.clientX - d.x) / d.width * 100;
    const dy = (event.clientY - d.y) / d.height * 100;
    const patch = d.kind === 'title' ? moveRankingTitle(d.design, d.intro, dx, dy)
      : moveRankingList(d.design.ranking || {}, dx, dy);
    return { kind: d.kind, patch };
  }
  function cancelOverlayDrag() {
    overlayDrag.current = null;
    setOverlayPatch(null);
  }
  function finishOverlayDrag(event) {
    const result = getOverlayPatch(event);
    cancelOverlayDrag();
    if (result) setDesign(previous => applyRankingDrag(previous, result.kind, result.patch));
  }
  function overlayDragProps(kind) {
    return { className: 'studio-draggable-text', title: 'Drag to reposition ' + (kind === 'title' ? 'title' : 'caption list'),
      onPointerDown: event => beginOverlayDrag(event, kind),
      onPointerMove: event => { if (overlayDrag.current) setOverlayPatch(getOverlayPatch(event)); },
      onPointerUp: finishOverlayDrag, onPointerCancel: cancelOverlayDrag,
      onLostPointerCapture: cancelOverlayDrag };
  }
  const previewDesign = overlayPatch ? applyRankingDrag(design, overlayPatch.kind, overlayPatch.patch) : design;
  const nextClip = clips[rank + 1];
  const nextAsset = assets.find(item => item.id === nextClip?.assetId);
  const [buffering, setBuffering] = useState(false);
  const [useProxy,setUseProxy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const failedSources = useRef(new Set());
  const source = useProxy ? previewSource(asset) : asset?.url;
  const usingProxy = Boolean(asset?.proxyUrl && useProxy);
  const proxyPending = ['waiting','active'].includes(asset?.proxyState);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const [playSequence, setPlaySequence] = useState(false);
  const advance = useRef(null);
  const audioElements = useRef(new Map());
  const style = design.captions || captionDefaults;
  const groups = useMemo(() => groupWords(tracks, style.grouping), [tracks, style.grouping]);
  const activeGroup = groups.find(words => words[0].start <= absolutePosition && absolutePosition < words.at(-1).end);
  const captionY = style.safe ? Math.max(10, Math.min(78, style.y)) : style.y;
  const activeTracks = tracks.filter(t => absolutePosition >= t.start && absolutePosition < t.end);
  const duration = clip ? clip.end - clip.start : 0;

  useEffect(() => {
    failedSources.current.clear();
    setUseProxy(true);
    setError('');
  }, [asset?.id]);

  function previewFailed(message) {
    if (!asset?.id) return;
    const failed = failedSources.current;
    failed.add(usingProxy ? 'proxy' : 'original');
    setError(message);
    setBuffering(false);
    if (asset.proxyUrl && !usingProxy && !failed.has('proxy')) {
      setUseProxy(true);
    } else if (usingProxy && asset.url && !failed.has('original')) {
      setUseProxy(false);
    } else if (!usingProxy && !asset.proxyUrl) {
      onNeedProxy?.(asset.id);
    }
  }

  useEffect(() => {
    const element = video.current;
    if (!element || !playing || !source) return;
    let frameSeen = false;
    const start = element.currentTime;
    const frame = element.requestVideoFrameCallback?.(() => { frameSeen = true; });
    const timer = setTimeout(() => {
      if (document.hidden || element.paused || element.seeking || element.currentTime - start < 0.5) return;
      if (!element.videoWidth || (frame !== undefined && !frameSeen)) {
        previewFailed('Playback advances but no video frames are decoded. A compatible preview is needed.');
      }
    }, 3500);
    return () => {
      clearTimeout(timer);
      if (frame !== undefined) element.cancelVideoFrameCallback?.(frame);
    };
  }, [playing, source, clip?.id]);

  async function refreshMedia() {
    setRefreshing(true);
    try {
      await onRefreshMedia?.();
      failedSources.current.clear();
      setUseProxy(true);
      setError('');
      video.current?.load();
    } catch (error) { setError(error.message); }
    finally { setRefreshing(false); }
  }

  useLayoutEffect(() => {
    const continuePlaying = advance.current === clip?.id;
    setPlaying(continuePlaying && asset?.kind === 'image');
    setError('');
    setBuffering(false);
    if (!continuePlaying || asset?.kind === 'image') advance.current = null;
  }, [clip?.id, source]);

  useEffect(() => {
    if (seekRequest?.id !== clip?.id || !seekRequest?.pause) return;
    video.current?.pause();
    setPlaying(false);
  }, [seekRequest, clip?.id]);

  useEffect(() => {
    const scrubbing = seekRequest?.scrub && seekRequest.id === clip?.id;
    if (asset?.kind === 'image' && scrubbing) setPlaying(false);
    const element = video.current;
    if (element && clip && element.readyState >= 1) {
      if (scrubbing && position >= duration) element.pause();
      const time = clip.start + Math.min(position, duration);
      if (Math.abs(element.currentTime - time) > 0.001) element.currentTime = time;
    }
  }, [seekRequest, clip?.id, clip?.start, clip?.end]);

  const advanceSequence = useEffectEvent(nextInSequence);
  useEffect(() => {
    if (video.current) { video.current.volume = design.volume * (clip?.volume ?? 100) / 10000; video.current.playbackRate = clip?.speed || 1; }
  }, [design.volume, clip?.id, clip?.volume, clip?.speed]);

  useEffect(() => {
    for (const track of tracks.filter(t => ['Audio','Voiceover'].includes(t.kind))) {
      const audio = audioElements.current.get(track.id);
      if (!audio) continue;
      const active = absolutePosition >= track.start && absolutePosition < track.end;
      audio.volume = track.volume / 100;
      if (!active || !playing || buffering) audio.pause();
      if (active && audio.readyState >= 1) {
        const time = track.offset + absolutePosition - track.start;
        if (Math.abs(audio.currentTime - time) > 0.15) audio.currentTime = time;
        if (playing && !buffering && audio.paused) audio.play().catch(() => setError('Separate audio could not play.'));
      }
    }
  }, [tracks, absolutePosition, playing, buffering]);

  useEffect(() => {
    if (asset?.kind !== 'image' || !playing) return;
    const started = performance.now();
    const initial = position;
    const timer = setInterval(() => {
      const next = Math.min(duration, initial + (performance.now() - started) / 1000 * (clip?.speed || 1));
      onPosition(next);
      if (next >= duration) {
        clearInterval(timer);
        setPlaying(false);
        advanceSequence();
      }
    }, 80);
    return () => clearInterval(timer);
  }, [asset?.kind, clip?.id, clip?.speed, playing, duration]);

  function nextInSequence() {
    if (playSequence && nextClip && !advance.current) {
      advance.current = nextClip.id;
      onNext();
    }
  }

  function finishVideo(element) {
    if (element !== video.current || element.seeking || advance.current) return;
    const reachedEndDuringPlayback = !element.paused || element.ended;
    element.pause();
    setPlaying(false);
    onPosition(duration);
    if (reachedEndDuringPlayback) nextInSequence();
  }

  const finishFromClock = useEffectEvent(finishVideo);
  useEffect(() => {
    const element = video.current;
    if (!playing || !element || !clip) return;
    return watchVideoBoundary(element, clip.end, finishFromClock);
  }, [playing, clip?.id, clip?.end, source]);

  function updateVideoPosition(event) {
    const element = event.currentTarget;
    if (element !== video.current || !clip || element.seeking) return;
    if (element.currentTime >= clip.end || element.ended) {
      finishVideo(element);
      return;
    }
    onPosition(Math.max(0, element.currentTime - clip.start));
  }

  async function togglePlay() {
    const element = video.current;
    if (asset?.kind === 'image') {
      if (position >= duration) onPosition(0);
      setPlaying(value => !value);
      return;
    }
    if (!element || !clip) return;
    if (element.paused) {
      if (element.currentTime >= clip.end || element.currentTime < clip.start) element.currentTime = clip.start;
      try { await element.play(); } catch { previewFailed('This video could not be played in your browser.'); }
    } else element.pause();
  }

  const isRank = mode === 'Ranking Videos' && clip && (!clip.role || clip.role === 'rank');
  const settings = { ...rankingDefaults, ...previewDesign.ranking };
  const ranked = rankingDisplayRows(clips, settings.layout, clip?.id);
  const progressRanks = clips.filter(c => c.rank);
  const revealed = new Set(clips.slice(0, rank + 1).map(c => c.id));
  const frame = videoFrame(previewDesign, mode, clip || {});
  const frameStyle = { top: frame.top + '%', bottom: 'auto', left: frame.left + '%', right: frame.right + '%', height: frame.height + '%' };
  const progress = duration ? Math.min(1,Math.max(0,position/duration)) : 0;
  const startX = clip?.cropX ?? 50;
  const startY = clip?.cropY ?? 50;
  const crop = (startX + ((clip?.cropEndX ?? startX)-startX)*progress) + '% ' +
    (startY + ((clip?.cropEndY ?? startY)-startY)*progress) + '%';
  const elapsed = position / (clip?.speed || 1);
  const length = duration / (clip?.speed || 1);
  const fadeTime = Math.min(0.25, length / 3);
  const opacity = clip?.fade && fadeTime > 0 ? Math.min(1, elapsed / fadeTime, Math.max(0, length - elapsed) / fadeTime) : 1;
  const livePosition = dragPosition || clip || {};
  const bandTransform = 'translate(' + (livePosition.positionX ?? 0) + '%,' + (livePosition.positionY ?? 0) + '%)';
  const rotationTransform = 'rotate(' + (clip?.rotation ?? 0) + 'deg) scale(' + (clip?.flipX ? -1 : 1) + ',' + (clip?.flipY ? -1 : 1) + ')';
  const mediaStyle = { objectFit: frame.fit, objectPosition: frame.fit === 'contain' ? '50% 50%' : crop,
    transform: 'scale(' + ((clip?.zoom || 1) + ((clip?.zoomEnd ?? clip?.zoom ?? 1) - (clip?.zoom || 1)) * progress) + ')', transformOrigin: startX + '% ' + startY + '%', opacity,
    filter:'brightness('+(1+(clip?.brightness || 0)/200)+') contrast('+(1+(clip?.contrast || 0)/200)+') saturate('+(1+(clip?.saturation || 0)/100)+')' };
  const listBounds = rankingRows(previewDesign.ranking || {}, design.ratio, ranked.length);
  const titlePosition = rankingTitlePosition(previewDesign, clip?.role === 'intro');
  const legacyTitleStyle = { left: titlePosition.x + '%', right: 'auto', width: '92%', transform: 'translateX(-50%)', top: titlePosition.y + '%', color: design.textColor, fontFamily: settings.font, fontSize: design.fontSize / 1080 * 100 + 'cqw' };
  const rankStroke = settings.outlineWidth * listBounds.pixelScale;
  const outlineAlpha = Math.round(settings.outlineOpacity * 255 / 100).toString(16).padStart(2, '0');
  const rankOutline = settings.outlineColor + outlineAlpha;
  return (
    <section className="studio-preview studio-panel" aria-label="Video preview">
      <div className="studio-panel-heading"><span className="studio-panel-mark">◫</span><h2>Preview</h2><div className="studio-preview-quick">
        <select className="studio-input" aria-label="Preview aspect ratio" value={design.ratio} onChange={e => setDesign(previous => ({ ...previous, ratio:e.target.value }))}><option>9:16</option><option>16:9</option><option>1:1</option></select>
        <button className="studio-button" disabled={!clip} onClick={onFillCanvas}>Fill canvas</button>
        <button className="studio-button" disabled={!clip} onClick={() => patchClip(clip.id,{zoom:1,zoomEnd:undefined,positionX:0,positionY:0,cropX:50,cropY:50,cropEndX:undefined,cropEndY:undefined})}>Reset view</button>
      </div></div>
      <div className="studio-viewport">
        <div ref={canvas} className={'studio-canvas ratio-' + design.ratio.replace(':', '-')} style={{ background: design.background }}>
          {asset && <div className="studio-media-frame is-transformable" style={frameStyle} title="Drag to reposition selected clip"
            onPointerDown={startDrag} onPointerMove={event => { if (drag.current) setDragPosition(dragPatch(event)); }}
            onPointerUp={endDrag} onPointerCancel={() => { drag.current = null; setDragPosition(null); }}
            onLostPointerCapture={() => { drag.current = null; setDragPosition(null); }}>
          <div className="studio-media-transform" style={{ transform:bandTransform, background:design.background, opacity:(clip?.opacity ?? 100)/100 }}>
          <div className="studio-media-rotation" style={{ transform: rotationTransform, background: design.background }}>
          {asset?.kind === 'video' && <video ref={video} key={clip.id + ':' + source} src={source || undefined} playsInline preload="auto" muted={design.muted}
            style={mediaStyle}
            onLoadedMetadata={event => {
              const element = event.currentTarget;
              if (element !== video.current) return;
              if (!usingProxy && element.videoWidth && element.videoHeight) onMediaDimensions?.(asset.id, element.videoWidth, element.videoHeight);
              element.currentTime = clip.start + Math.min(position, duration);
              element.volume = design.volume * (clip.volume ?? 100) / 10000;
              element.playbackRate = clip.speed || 1;
              if (advance.current === clip.id) {
                advance.current = null;
                element.play().catch(() => {
                  if (video.current === element) setError('Press Play to continue.');
                });
              }
            }}
            onLoadedData={() => { if (video.current?.videoWidth) setError(''); }} onPlay={() => setPlaying(true)} onPause={() => { setPlaying(false); setBuffering(false); }}
            onWaiting={() => setBuffering(true)} onStalled={() => setBuffering(true)}
            onPlaying={() => setBuffering(false)} onCanPlay={() => setBuffering(false)} onTimeUpdate={updateVideoPosition} onEnded={updateVideoPosition}
            onError={() => previewFailed('Video could not be decoded or the media URL is unavailable.')} />}
          {asset?.kind === 'image' && <img src={asset.url} alt={asset.name} onLoad={e => onMediaDimensions?.(asset.id, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)} onError={() => setError("This image could not be decoded.")} style={mediaStyle}/>}
          </div></div></div>}
          {!asset && <div className="studio-preview-empty"><span className="studio-empty-symbol">▷</span><strong>Start with media</strong><small>Import a video or image to preview your clip.</small></div>}
          {asset && isRank && <>
            {design.title && (previewDesign.typography ? <TitleText design={previewDesign} top={2.5} dragProps={overlayDragProps('title')}/> : <div {...overlayDragProps('title')} className="studio-ranked-title studio-draggable-text" style={legacyTitleStyle}>{design.title}</div>)}
            <div className="studio-ranked-highlight" style={{ color: settings.activeColor, fontFamily: settings.font, fontSize: design.fontSize / 1080 * 100 + 'cqw' }}>{settings.highlight}</div>
            {settings.layout === 'active' && <div className="studio-ranking-progress" style={{left:'6%',right:'18%',top:'12%'}}>
              {progressRanks.map(item => <span key={item.id} style={{background: revealed.has(item.id) ? settings.activeColor : '#ffffff66'}}/>)}
            </div>}
            <div className="studio-ranking-list" data-align={settings.listAlign} style={{ top: listBounds.top + '%', bottom: (100 - listBounds.bottom) + '%', left: settings.listLeft + '%', right: settings.listRight + '%', fontFamily: rankLabelFontFamilies[settings.labelFont] ?? settings.font, textAlign: settings.listAlign }}>
              {ranked.map(item => {
                const visible = !settings.reveal || revealed.has(item.id);
                const name = item.label || assets.find(a => a.id === item.assetId)?.name || 'Clip';
                const active = item.id === clip.id;
                const text = '#' + item.rank + (visible && settings.layout !== 'active' ? '  ' + name.replace(/\n/g, ' ') : '');
                const fontSize = rankingRowFont(listBounds.fontSize, Math.max(0, 100 - settings.listLeft - settings.listRight - rankStroke * 2), text);
                return <div key={item.id} {...overlayDragProps('list')} style={{
                  color: item.id === clip.id ? settings.activeColor : visible ? settings.listColor : settings.hiddenColor,
                  height: listBounds.rowHeight + 'cqw', marginBottom: listBounds.gap + 'cqw',
                  fontSize: fontSize + 'cqw', WebkitTextStroke: rankStroke * 2 + 'cqw ' + rankOutline,
                  paintOrder: 'stroke fill', textShadow: 'none', overflow: 'visible', whiteSpace: 'pre',
                  opacity: active && settings.animate ? Math.min(1, 0.35 + elapsed / 0.15) : 1,
                  ...(settings.layout === 'active' ? { background: settings.activeColor, color:'#111111', WebkitTextStroke:0, padding:'0 1.5cqw', borderRadius:'0.5cqw' } : {})
                }}>{text}</div>;
              })}
            </div>
          </>}
          {asset && mode === 'Ranking Videos' && clip?.role === 'intro' && !clip.teaser && <>
            {design.title && (previewDesign.typography ? <TitleText design={previewDesign} top={30} dragProps={overlayDragProps('title')}/> : <div {...overlayDragProps('title')} className="studio-ranked-title studio-draggable-text" style={legacyTitleStyle}>{design.title}</div>)}
            <div className="studio-ranked-highlight" style={{ top:'43%', color:settings.activeColor, fontFamily:settings.font, fontSize:design.fontSize/1080*100+'cqw' }}>{settings.highlight}</div>
          </>}
          {asset && mode !== 'Ranking Videos' && design.title && (design.typography ? <TitleText design={design}/> : <div className="studio-overlay-title" style={{ color: design.textColor, fontSize: design.fontSize / 3 }}>{design.title}</div>)}
          {asset && design.caption && <div className="studio-overlay-caption" style={{ color: design.textColor, fontSize: design.fontSize / 3 }}>{design.caption}</div>}
          {asset && activeTracks.filter(t => t.kind === 'Overlay').map(t => <div key={t.id} className="studio-overlay-title" style={{top: '20%', color: design.textColor, fontSize: design.fontSize / 3}}>{t.text}</div>)}
          {asset && activeTracks.filter(t => t.kind === 'Captions' && !t.sourceClipId && !t.sourceJob).map(t => <div key={t.id} className="studio-overlay-caption" style={{bottom: '20%', color: design.textColor, fontSize: design.fontSize / 3}}>{t.text}</div>)}
          {asset && style.enabled && activeGroup && <div className="studio-overlay-caption" style={{
            top: (mode === 'Ranking Videos' && settings.captionSafe ? Math.max(RANKING_CAPTION_MIN_Y, captionY) : captionY) + '%',
            bottom: 'auto', transform: 'translate(-50%,-50%)', left: '50%',
            width: 'max-content', maxWidth: style.safe ? '80%' : '96%', fontFamily: style.font,
            fontSize: style.size / 1080 * 100 + 'cqw', fontWeight: style.bold ? 700 : 400, color: style.color,
            background: 'rgba(0,0,0,' + style.opacity / 100 + ')', WebkitTextStroke: style.outline / 1080 * 100 + 'cqw black',
            textShadow: style.shadow / 1080 * 100 + 'cqw ' + style.shadow / 1080 * 100 + 'cqw black', paintOrder: 'stroke fill'
          }}>{activeGroup.map(word => <span key={word.id} style={{color: style.active && word.start <= absolutePosition && absolutePosition < word.end ? style.highlight : style.color}}>{word.text.trim()} </span>)}</div>}
          {asset && clip?.caption && <div className="studio-overlay-caption" style={settings.layout !== 'legacy' && isRank ? {
            top:'72%', bottom:'auto', left:'6%', width:'76%', color:design.textColor, fontSize:rankingRowFont(design.fontSize / 1080 * 100, 76, clip.caption.replace(/\n/g, ' ')) + 'cqw', whiteSpace:'nowrap',
            WebkitTextStroke:'0.35cqw #000', paintOrder:'stroke fill'
          } : {bottom:'10%', color: design.textColor, fontSize: design.fontSize / 3}}>{clip.caption}</div>}
          {isRank && settings.safeZones && <div className="studio-ranking-safe-guide" aria-hidden="true"/>}
          {asset && design.watermark && <div className="studio-watermark">{design.watermark}</div>}
        </div>
      </div>
      {playSequence && nextAsset?.kind === 'video' && nextAsset.url !== asset?.url &&
        <video className="studio-preload" src={previewSource(nextAsset)} preload="auto" muted playsInline aria-hidden="true"/>}
      {tracks.filter(t => ['Audio','Voiceover'].includes(t.kind)).map(track => <audio key={track.id} ref={element => { if (element) audioElements.current.set(track.id, element); else audioElements.current.delete(track.id); }} src={assets.find(a => a.id === track.assetId)?.url} preload="auto"/>)}
      <div className="studio-playback">
        {asset?.kind === 'video' && <div className="studio-preview-status">
          <small>{asset.codec ? 'Source: ' + asset.codec.toUpperCase() + ' · ' : ''}{usingProxy ? 'H.264 preview' : 'Original video'}</small>
          {!source && <p role="alert">Source media unavailable. Refresh media or check the upload.</p>}
          {proxyPending && <p role="status">Preparing compatible preview… {proxyProgress || 0}% · You can keep editing.</p>}
          {asset.proxyState === 'failed' && <p role="alert">Preview conversion failed{asset.proxyDiagnostic ? ' (' + asset.proxyDiagnostic + ')' : ''}. Retry or check worker connections.</p>}
          {!asset.proxyUrl && !proxyPending &&
            <button className="studio-button" disabled={proxyBusy} onClick={() => onCreateProxy?.(asset.id)}>{asset.proxyState === 'failed' ? 'Retry compatible preview' : 'Create compatible preview'}</button>}
          {!asset.proxyUrl && (error || needsCompatiblePreview(asset.codec)) && !proxyPending && <small>{asset.duration > 600 ? 'Long sources require manual preview generation.' : 'Save the project to enable automatic compatible previews.'}</small>}
          {(error || !source) && <button className="studio-button" disabled={refreshing} onClick={refreshMedia}>{refreshing ? 'Refreshing…' : 'Refresh media'}</button>}
        </div>}
        {asset?.proxyUrl && <label className="studio-check"><input type="checkbox" checked={useProxy} onChange={e=>{failedSources.current.clear();setError('');setUseProxy(e.target.checked);}}/> Lightweight preview (export uses original)</label>}
        <label className="studio-check"><input type="checkbox" checked={playSequence} onChange={e => setPlaySequence(e.target.checked)}/> Play entire timeline</label>
        {buffering && <p role="status" className="studio-muted">Buffering preview…</p>}
        {error && <p className="studio-error" role="alert">{error}</p>}
        <input aria-label="Preview seek" type="range" min="0" max={duration || 1} step="any" value={Math.min(position, duration)} disabled={!asset} onChange={event => {
          const value = Number(event.target.value);
          if (asset?.kind === 'image') setPlaying(false);
          if (video.current) {
            if (value >= duration) video.current.pause();
            video.current.currentTime = clip.start + value;
          }
          onPosition(value);
        }} />
        <div className="studio-playback-row"><span>{clock(elapsed)} / {clock(length)}</span><div className="studio-play-buttons"><button className="studio-button studio-icon-button" onClick={() => { advance.current = null; onPrevious(); }} disabled={rank <= 0} aria-label="Previous clip">◀|</button><button className="studio-button studio-play" onClick={togglePlay} disabled={!asset} aria-label={playing ? 'Pause' : 'Play'}>{playing ? 'Ⅱ' : '▶'}</button><button className="studio-button studio-icon-button" onClick={() => { advance.current = null; onNext(); }} disabled={rank < 0 || rank >= count - 1} aria-label="Next clip">|▶</button></div><div className="studio-preview-volume">
          <button className="studio-button studio-icon-button" aria-label={design.muted ? 'Unmute video' : 'Mute video'} title={design.muted ? 'Unmute video' : 'Mute video'} onClick={() => setDesign(previous => ({ ...previous, muted: !previous.muted }))}>{design.muted ? '🔇' : '🔊'}</button>
          <input aria-label="Video volume" title="Video volume (also applies to export)" type="range" min="0" max="100" value={design.muted ? 0 : design.volume} onChange={e => { const volume = Number(e.target.value); setDesign(previous => ({ ...previous, volume, muted: false })); }}/>
          <span>{design.muted ? 0 : design.volume}%</span>
        </div></div>
      </div>
    </section>
  );
}
