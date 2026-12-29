import { useEffect, useRef, useState } from 'react';

function clock(seconds) {
  const time = Math.max(0, Math.floor(seconds || 0));
  return String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0');
}

export default function VideoPreview({ asset, clip, position, onPosition, onPrevious, onNext, design, mode, rank, count, tracks = [], assets = [], absolutePosition = 0 }) {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const audioElements = useRef(new Map());
  const activeTracks = tracks.filter(t => absolutePosition >= t.start && absolutePosition < t.end);
  const duration = clip ? clip.end - clip.start : 0;

  useEffect(() => {
    setPlaying(false);
    setError('');
    if (video.current) {
      video.current.pause();
      if (video.current.readyState >= 1) video.current.currentTime = clip?.start || 0;
    }
  }, [clip?.id]);

  useEffect(() => {
    if (video.current && clip && video.current.readyState >= 1) {
      const target = clip.start + position;
      if (Math.abs(video.current.currentTime - target) > 0.3) video.current.currentTime = target;
    }
  }, [position, clip?.start, clip?.end]);

  useEffect(() => {
    if (video.current) video.current.volume = design.volume / 100;
  }, [design.volume, clip?.id]);

  useEffect(() => {
    for (const track of tracks.filter(t => ['Audio','Voiceover'].includes(t.kind))) {
      const audio = audioElements.current.get(track.id);
      if (!audio) continue;
      const active = absolutePosition >= track.start && absolutePosition < track.end;
      audio.volume = track.volume / 100;
      if (!active || !playing) audio.pause();
      if (active && audio.readyState >= 1) {
        const time = track.offset + absolutePosition - track.start;
        if (Math.abs(audio.currentTime - time) > 0.35) audio.currentTime = time;
        if (playing && audio.paused) audio.play().catch(() => setError('Separate audio could not play.'));
      }
    }
  }, [tracks, absolutePosition, playing]);

  useEffect(() => {
    if (asset?.kind !== 'image' || !playing) return;
    const started = performance.now();
    const initial = position;
    const timer = setInterval(() => {
      const next = Math.min(duration, initial + (performance.now() - started) / 1000);
      onPosition(next);
      if (next >= duration) setPlaying(false);
    }, 80);
    return () => clearInterval(timer);
  }, [asset?.kind, clip?.id, playing, duration]);

  function stopAtBoundary() {
    const element = video.current;
    if (!element || !clip) return;
    if (element.currentTime >= clip.end) {
      element.pause();
      onPosition(duration);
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
      try { await element.play(); } catch { setError('This video could not be played in your browser.'); }
    } else element.pause();
  }

  return (
    <section className="studio-preview studio-panel" aria-label="Video preview">
      <div className="studio-panel-heading"><span className="studio-panel-mark">◫</span><h2>Preview</h2><span className="studio-preview-ratio">{design.ratio}</span></div>
      <div className="studio-viewport">
        <div className={'studio-canvas ratio-' + design.ratio.replace(':', '-')} style={{ background: design.background }}>
          {asset?.kind === 'video' && <video ref={video} key={clip.id} src={asset.url} playsInline preload="metadata" muted={design.muted}
            style={{ objectFit: design.fit }}
            onLoadedMetadata={() => { if (video.current) { video.current.currentTime = clip.start; video.current.volume = design.volume / 100; } }}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={stopAtBoundary}
            onError={() => setError('Unsupported video or media could not be decoded.')} />}
          {asset?.kind === 'image' && <img src={asset.url} alt={asset.name} onError={() => setError("This image could not be decoded.")} style={{ objectFit: design.fit }}/>}
          {!asset && <div className="studio-preview-empty"><span className="studio-empty-symbol">▷</span><strong>Start with media</strong><small>Import a video or image to preview your clip.</small></div>}
          {asset && mode === 'Ranking Videos' && <div className="studio-rank">#{rank + 1} / {count}</div>}
          {asset && design.title && <div className="studio-overlay-title" style={{ color: design.textColor, fontSize: design.fontSize / 3 }}>{design.title}</div>}
          {asset && design.caption && <div className="studio-overlay-caption" style={{ color: design.textColor, fontSize: design.fontSize / 3 }}>{design.caption}</div>}
          {asset && activeTracks.filter(t => t.kind === 'Overlay').map(t => <div key={t.id} className="studio-overlay-title" style={{top: '20%', color: design.textColor, fontSize: design.fontSize / 3}}>{t.text}</div>)}
          {asset && activeTracks.filter(t => t.kind === 'Captions').map(t => <div key={t.id} className="studio-overlay-caption" style={{bottom: '20%', color: design.textColor, fontSize: design.fontSize / 3}}>{t.text}</div>)}
          {asset && design.watermark && <div className="studio-watermark">{design.watermark}</div>}
        </div>
      </div>
      {tracks.filter(t => ['Audio','Voiceover'].includes(t.kind)).map(track => <audio key={track.id} ref={element => { if (element) audioElements.current.set(track.id, element); else audioElements.current.delete(track.id); }} src={assets.find(a => a.id === track.assetId)?.url} preload="auto"/>)}
      <div className="studio-playback">
        {error && <p className="studio-error" role="alert">{error}</p>}
        <input aria-label="Preview seek" type="range" min="0" max={duration || 1} step=".1" value={Math.min(position, duration)} disabled={!asset} onChange={event => {
          const value = Number(event.target.value);
          if (asset?.kind === 'image') setPlaying(false);
          if (video.current) video.current.currentTime = clip.start + value;
          onPosition(value);
        }} />
        <div className="studio-playback-row"><span>{clock(position)} / {clock(duration)}</span><div className="studio-play-buttons"><button className="studio-button studio-icon-button" onClick={onPrevious} disabled={rank <= 0} aria-label="Previous clip">◀|</button><button className="studio-button studio-play" onClick={togglePlay} disabled={!asset} aria-label={playing ? 'Pause' : 'Play'}>{playing ? 'Ⅱ' : '▶'}</button><button className="studio-button studio-icon-button" onClick={onNext} disabled={rank < 0 || rank >= count - 1} aria-label="Next clip">|▶</button></div><span className="studio-muted">{design.muted ? 'Muted' : 'Audio on'}</span></div>
      </div>
    </section>
  );
}
