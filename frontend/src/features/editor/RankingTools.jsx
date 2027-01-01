import { useEffect, useState } from 'react';
import { defaults as typographyDefaults } from './Typography.jsx';
import RankingAnalysis from './RankingAnalysis.jsx';
import { getAIUsage, approvedTaskChain } from '../../api/ai.js';
import { clipDuration, fullScreenRanking, rankingDefaults, rankingListBounds, rankingTitlePosition, applyRankingDrag, rankingPreset } from './studio-tools.js';

const fontChoices = [
  ['sans-serif', 'Sans serif'], ['serif', 'Serif'], ['monospace', 'Monospace']
];

function ClipTrimForm({ clip, source, applyBlocked, onTrim }) {
  return <form onSubmit={event => {
    event.preventDefault();
    if (applyBlocked) return;
    const { trimIn, trimOut } = event.currentTarget.elements;
    onTrim(clip.id, trimIn.valueAsNumber, trimOut.valueAsNumber);
  }}>
    <div className="studio-field-row">
      <label>In (seconds)<input className="studio-input" type="number" name="trimIn" required
        min="0" max={source.duration} step="any" defaultValue={clip.start}/></label>
      <label>Out (seconds)<input className="studio-input" type="number" name="trimOut" required
        min="0" max={source.duration} step="any" defaultValue={clip.end}/></label>
    </div>
    <button className="studio-button" type="submit" disabled={applyBlocked}>Apply trim</button>
  </form>;
}

export default function RankingTools({ clips, assets, selectedId, onSelect, onPatch, onTrim, trimLockReason, onRank, onReorder, onOrder, design, setDesign, duration, job, busy, onGenerateCommentary, onApplyCommentary, analysisJob, onAnalyze, onApplyRecommendations, onGenerateVoiceover, onTeaser, onSoundEffect, onSaveGroup, groups = [], editBusy = false, voiceoverBusy, script = '', setScript = () => {} }) {
  const [groupSelection,setGroupSelection]=useState([]);
  const [targetGroup,setTargetGroup]=useState('');
  const [dragId, setDragId] = useState(null);
  const [target, setTarget] = useState(30);
  const [effectId, setEffectId] = useState('');
  const [teaserSeconds, setTeaserSeconds] = useState(1);
  const [chain, setChain] = useState([]);
  const [chainLoading, setChainLoading] = useState(false);
  const [chainError, setChainError] = useState('');
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [transcriptConsent, setTranscriptConsent] = useState(false);
  const [lastCommentary, setLastCommentary] = useState(null);
  const [commentaryApplied, setCommentaryApplied] = useState(false);
  const ranking = { ...rankingDefaults, ...design.ranking };
  const ranked = clips.filter(c => c.rank);
  const listBounds = rankingListBounds(design.ranking || {});
  const listTop = listBounds.top;
  const listBottom = listBounds.bottom;
  const titlePosition = rankingTitlePosition(design, clips.find(c => c.id === selectedId)?.role === 'intro');
  const videoBottom = Math.max(0, 100 - ranking.videoTop - ranking.videoHeight);
  function change(key, value) {
    setDesign(previous => ({ ...previous, ranking: { ...rankingDefaults, ...previous.ranking, [key]: value } }));
  }
  function changeTitleFont(font) {
    setDesign(previous => {
      const settings = { ...rankingDefaults, ...previous.ranking };
      return { ...previous, ranking: { ...settings, labelFont: settings.labelFont ?? settings.font, font } };
    });
  }
  function selectTemplate(layout) {
    if (onOrder('countdown') === false) return;
    setDesign(previous => ({ ...previous, ranking: rankingPreset(previous.ranking, layout) }));
  }
  async function loadApprovedChain() {
    setChainLoading(true);
    setChainError('');
    setTranscriptConsent(false);
    try {
      const usage = await getAIUsage();
      setChain(approvedTaskChain(usage.policy, 'ranking-commentary'));
      if (!approvedTaskChain(usage.policy, 'ranking-commentary').length) setChainError('No free AI models are configured. Add them in AI Models → Usage & fallback.');
    } catch (error) {
      setChain([]);
      setChainError(error.message || 'Could not load the approved free AI chain.');
    } finally {
      setChainLoading(false);
    }
  }
  const commentaryJob = job?.kind === 'ranking-commentary' ? job : null;
  useEffect(() => {
    if (commentaryJob?.state === 'completed' && commentaryJob.result) {
      setLastCommentary(commentaryJob.result);
      setCommentaryApplied(false);
    }
  }, [commentaryJob?.id, commentaryJob?.state]);
  const commentaryResult = commentaryJob?.state === 'completed' ? commentaryJob.result : lastCommentary;
  const canGenerateCommentary = ranked.length > 0 && ranked.length <= 20 && chain.length > 0 &&
    rightsConfirmed && transcriptConsent && !busy && !chainLoading;
  return <div className="studio-tool-stack">
    <h3>Ranking template</h3>
    <div className="studio-tool-actions">
      <button className="studio-button" aria-pressed={ranking.layout === 'countdown'} onClick={() => selectTemplate('countdown')}>A · Countdown list</button>
      <button className="studio-button" aria-pressed={ranking.layout === 'active'} onClick={() => selectTemplate('active')}>B · Active rank + progress</button>
      <button className="studio-button" aria-pressed={ranking.layout === 'legacy'} onClick={() => change('layout', 'legacy')}>Custom / classic</button>
    </div>
    <label className="studio-check"><input type="checkbox" checked={ranking.animate} onChange={e => change('animate', e.target.checked)}/> Animate active rank</label>
    <label className="studio-check"><input type="checkbox" checked={ranking.safeZones} onChange={e => change('safeZones', e.target.checked)}/> Show preview safe-zone guides</label>
    <h3>Playback order</h3>
    <div className="studio-tool-actions">
      <button className="studio-button" disabled={!ranked.length} onClick={() => onOrder('countdown')}>Countdown</button>
      <button className="studio-button" disabled={!ranked.length} onClick={() => onOrder('ascending')}>Ascending</button>
      <button className="studio-button" disabled={!ranked.length} onClick={() => onOrder('shuffle')}>Shuffle</button>
    </div>
    <p className="studio-muted studio-small">Exports play from the highest rank number down to #1. Choose Countdown to preview that order.</p>
    <h3>Opening teaser</h3>
    <label>Teaser duration<select className="studio-input" value={teaserSeconds} onChange={e => setTeaserSeconds(Number(e.target.value))}><option value={0.5}>0.5 seconds</option><option value={1}>1 second</option></select></label>
    <button className="studio-button" disabled={!selectedId || editBusy || !onTeaser} onClick={() => onTeaser(teaserSeconds)}>Add teaser from playhead</button>
    <p className="studio-small studio-muted">Duplicates the chosen source range at the beginning without changing the original clip.</p>
    <h3>Sound effects</h3>
    <select className="studio-input" aria-label="Sound effect asset" value={effectId} onChange={e => setEffectId(e.target.value)}><option value="">Choose imported audio</option>{assets.filter(a => a.kind === 'audio').map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
    <button className="studio-button" disabled={!effectId || editBusy || !onSoundEffect} onClick={() => onSoundEffect(effectId)}>Add sound at playhead</button>
    {onSaveGroup && ranked.length>0 && <><h3>Save clips to group</h3><div className="studio-tool-actions"><button className="studio-button" onClick={()=>setGroupSelection(ranked.map(c=>c.id))}>Select all</button><button className="studio-button" onClick={()=>setGroupSelection([])}>Clear</button></div><label>Destination<select className="studio-input" value={targetGroup} onChange={e=>setTargetGroup(e.target.value)}><option value="">New ranking group</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label><button className="studio-button" disabled={editBusy||!ranked.some(c=>groupSelection.includes(c.id))} onClick={()=>onSaveGroup(ranked.filter(c=>groupSelection.includes(c.id)).map(c=>c.id),targetGroup)}>Save selected clips</button></>}
    {!clips.length && <p className="studio-muted">Import clips from Media.</p>}
    {trimLockReason && clips.length > 0 && <p className="studio-muted studio-small" role="status">{trimLockReason}</p>}
    {clips.map((clip, index) => {
      const source = assets.find(asset => asset.id === clip.assetId);
      return <div className={'studio-ranking-card' + (selectedId === clip.id ? ' is-selected' : '')} key={clip.id}
      draggable onDragStart={e => { setDragId(clip.id); e.dataTransfer.setData('text/plain', clip.id); }} onDragEnd={() => setDragId(null)}
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (dragId) onReorder(dragId, clip.id); setDragId(null); }}>
      <div className="studio-tool-row">
        {onSaveGroup&&clip.rank&&<input type="checkbox" aria-label={'Select rank '+clip.rank+' for group'} checked={groupSelection.includes(clip.id)} onChange={()=>setGroupSelection(old=>old.includes(clip.id)?old.filter(id=>id!==clip.id):[...old,clip.id])}/>}
        <button className="studio-button" onClick={() => onSelect(clip.id)}>▶ {index+1}</button>
        <strong>{clip.label || source?.name || 'Clip'}</strong>
        <small>{clipDuration(clip).toFixed(1)}s</small>
      </div>
      <div className="studio-tool-row">
        <button className="studio-button" disabled={!index} aria-label="Move earlier" onClick={() => onReorder(clip.id, clips[index-1].id)}>↑</button>
        <button className="studio-button" disabled={index === clips.length-1} aria-label="Move later" onClick={() => onReorder(clip.id, clips[index+1].id)}>↓</button>
        <select className="studio-input" aria-label="Clip role" value={clip.role || 'rank'} onChange={e => onPatch(clip.id, { role: e.target.value, teaser: undefined })}>
          <option value="rank">Ranked clip</option><option value="intro">Intro / cover</option><option value="outro">Outro</option>
        </select>
        {clip.rank && <select className="studio-input" aria-label="Rank number" value={clip.rank} onChange={e => onRank(clip.id, Number(e.target.value))}>
          {ranked.map((_, i) => <option value={i+1} key={i}>#{i+1}</option>)}
        </select>}
      </div>
      {source?.kind === 'video' && onTrim && <ClipTrimForm key={clip.start + ':' + clip.end} clip={clip}
        source={source} applyBlocked={Boolean(trimLockReason)} onTrim={onTrim}/>}
      <input className="studio-input" aria-label="Rank label" placeholder="Rank label" maxLength={60} value={clip.label || ''} onChange={e => onPatch(clip.id, { label: e.target.value })}/>
      <input className="studio-input" aria-label="Clip caption" placeholder="Clip caption" maxLength={180} value={clip.caption || ''} onChange={e => onPatch(clip.id, { caption: e.target.value })}/>
      {clip.commentary && <p className="studio-small"><strong>AI commentary:</strong> {clip.commentary}</p>}
    </div>;
    })}
    <RankingAnalysis clips={clips} job={analysisJob} busy={busy} onAnalyze={onAnalyze} onApply={onApplyRecommendations}/>
    <h3>AI hook and clip commentary</h3>
    <p className="studio-muted studio-small">Uses locally transcribed speech plus your clip labels and captions. It does not visually understand the footage or predict virality.</p>
    <button className="studio-button" disabled={busy || chainLoading} onClick={loadApprovedChain}>{chainLoading ? 'Loading approved AI chain…' : 'Load approved free AI chain'}</button>
    {chain.map(item => <small key={item.provider + ':' + item.model}>{item.provider} · {item.model}</small>)}
    {chainError && <p className="studio-error" role="alert">{chainError}</p>}
    <label className="studio-check"><input type="checkbox" checked={rightsConfirmed} onChange={event => setRightsConfirmed(event.target.checked)}/> I have permission to process every ranked clip.</label>
    <label className="studio-check"><input type="checkbox" checked={transcriptConsent} onChange={event => setTranscriptConsent(event.target.checked)} disabled={!chain.length}/> I consent to sending the locally transcribed words and clip labels/captions to these approved free AI providers.</label>
    <button className="studio-button studio-primary" disabled={!canGenerateCommentary} onClick={() => onGenerateCommentary({ rightsConfirmed, consent: true, chain })}>Generate hook and commentary</button>
    {commentaryJob?.state === 'waiting' || commentaryJob?.state === 'active'
      ? <p className="studio-muted studio-small" role="status">Generating ranking commentary… {commentaryJob.progress || 0}%</p>
      : null}
    {commentaryJob?.state === 'failed' && <p className="studio-error" role="alert">{commentaryJob.result?.diagnostic?.detail || 'Ranking commentary failed. Check the free AI chain and media worker.'}</p>}
    {job?.kind === 'voiceover' && ['waiting', 'active'].includes(job.state) &&
      <p className="studio-muted studio-small" role="status">Generating local Piper narration and word timings… {job.progress || 0}%</p>}
    {job?.kind === 'voiceover' && job.state === 'failed' &&
      <p className="studio-error" role="alert">{job.result?.diagnostic?.detail || 'Piper voiceover generation failed. Check PIPER_MODEL_PATH and the local media worker.'}</p>}
    {commentaryResult && <>
      <label>Generated hook<textarea className="studio-input" rows="2" readOnly value={commentaryResult.hook || ''}/></label>
      {commentaryResult.clips?.map(item => <div className="studio-ranking-card" key={item.clipId}>
        <strong>#{item.rank} commentary</strong>
        <p className="studio-small">{item.commentary}</p>
      </div>)}
      <p className="studio-muted studio-small">{commentaryResult.evidence}</p>
      {commentaryResult.attempts?.map((attempt, index) => <small key={index}>{attempt.provider} · {attempt.model} · {attempt.status}{attempt.reason ? ' · ' + attempt.reason : ''}</small>)}
      <button className="studio-button" disabled={busy} onClick={() => {
        onApplyCommentary(commentaryResult);
        setCommentaryApplied(true);
      }}>Apply commentary to ranked clips and script</button>
      <label>Review / edit narration script<textarea className="studio-input" rows="6" maxLength={5000} value={script} onChange={event => setScript(event.target.value)}/></label>
      <button className="studio-button studio-primary" disabled={busy || voiceoverBusy || !commentaryApplied || !script.trim() || script.length > 5000} onClick={() => onGenerateVoiceover(script)}>Generate local Piper voiceover</button>
    </>}
    <h3>Timing planner</h3>
    <label>Target duration (s)<input className="studio-input" type="number" min="1" max="600" value={target} onChange={e => setTarget(e.target.valueAsNumber)}/></label>
    <p className="studio-small">Current: {duration.toFixed(1)}s · Suggested per ranked clip: {ranked.length && Number.isFinite(target) ? Math.max(0, (target - clips.filter(c => !c.rank).reduce((sum,c) => sum+clipDuration(c),0))/ranked.length).toFixed(1) + 's' : '—'}</p>
    <h3>Ranking appearance</h3>
    <button className="studio-button" onClick={()=>setDesign(previous=>({...previous,fontSize:64,textColor:'#ffffff',
      typography:{...typographyDefaults,...previous.typography,font:'sans-serif',stroke:5,strokeColor:'#000000',shadow:2,
        highlightColor:'#f7d64a',x:50,y:4.5,align:'center'}}))}>Bold outlined title preset</button>
    <small className="studio-muted">Use Text properties to select highlighted words and adjust the title.</small>
    <label>Title<input className="studio-input" maxLength={100} value={design.title} onChange={e => setDesign(previous => ({ ...previous, title: e.target.value }))}/></label>
    <p className="studio-muted studio-small">Drag the title or a rank label directly in the preview. The new position is saved for export.</p>
    <label>Title horizontal position ({titlePosition.x}%)<input aria-label="Ranking title horizontal position" type="range" min="0" max="100" step="0.1" value={titlePosition.x} onChange={e => setDesign(previous => applyRankingDrag(previous, 'title', { x: Number(e.target.value) }))}/></label>
    <label>Title vertical position ({titlePosition.y}%)<input aria-label="Ranking title vertical position" type="range" min="0" max="90" step="0.1" value={titlePosition.y} onChange={e => setDesign(previous => applyRankingDrag(previous, 'title', { y: Number(e.target.value) }))}/></label>
    <button type="button" className="studio-button" onClick={() => setDesign(previous => applyRankingDrag(previous, 'title', { x:50, y:null }))}>Reset title position</button>
    <label>Highlighted title line<input className="studio-input" maxLength={60} value={ranking.highlight} onChange={e => change('highlight', e.target.value)}/></label>
    <label>Title and highlight font<select className="studio-input" value={ranking.font} onChange={e => changeTitleFont(e.target.value)}>
      {fontChoices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
    <label>Rank label font<select className="studio-input" value={ranking.labelFont ?? ranking.font} onChange={e => change('labelFont', e.target.value)}>
      {fontChoices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
    <label>Rank font size<input type="range" min="20" max="64" value={ranking.fontSize} onChange={e => change('fontSize', Number(e.target.value))}/></label>
    {['activeColor','hiddenColor','listColor'].map(key => <label className="studio-tool-row" key={key}>{key === 'activeColor' ? 'Active rank' : key === 'hiddenColor' ? 'Unrevealed rank' : 'Revealed rank'}<input type="color" value={ranking[key]} onChange={e => change(key, e.target.value)}/></label>)}
    <h4>{ranking.layout === 'active' ? 'Active rank placement' : 'Caption list'}</h4>
    <label>Outline width ({ranking.outlineWidth}px)<input aria-label="Rank outline width" type="range" min="0" max="12" step="1" value={ranking.outlineWidth} onChange={e => change('outlineWidth', Number(e.target.value))}/></label>
    <label className="studio-tool-row">Outline color<input aria-label="Rank outline color" type="color" value={ranking.outlineColor} onChange={e => change('outlineColor', e.target.value)}/></label>
    <label>Outline opacity ({ranking.outlineOpacity}%)<input aria-label="Rank outline opacity" type="range" min="0" max="100" step="5" value={ranking.outlineOpacity} onChange={e => change('outlineOpacity', Number(e.target.value))}/></label>
    <label>Text alignment<select aria-label="Rank text alignment" className="studio-input" value={ranking.listAlign} onChange={e => change('listAlign', e.target.value)}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
    <h4>Rank list layout</h4>
    <label className="studio-check"><input type="checkbox" checked={ranking.captionSafe} onChange={e => change('captionSafe', e.target.checked)}/> Keep rank labels above footage and captions</label>
    {!ranking.captionSafe && <><label>Rank list position<select aria-label="Rank list position" className="studio-input" value={listBounds.position} onChange={event => {
      const listPosition = event.target.value;
      setDesign(previous => ({
        ...previous,
        ranking: {
          ...rankingDefaults,
          ...previous.ranking,
          listPosition,
          ...(listPosition === 'custom' ? { listTop, listBottom } : {})
        }
      }));
    }}>
      <option value="above-video">Above video</option>
      <option value="below-video">Below video</option>
      <option value="over-video">Over video</option>
      <option value="custom">Custom (set top and bottom)</option>
    </select></label>
    <p className="studio-muted studio-small">Choose where the rank names appear relative to the video. Custom lets you set an exact vertical area.</p>
    {listBounds.position === 'custom' && <>
      <label>Rank list top ({listTop}%)<input aria-label="Rank list top" className="studio-input" type="range" step="0.1" min="0" max={Math.max(0, listBottom - 1)} value={listTop} onChange={e => change('listTop', Number(e.target.value))}/></label>
      <label>Rank list bottom ({listBottom}%)<input aria-label="Rank list bottom" className="studio-input" type="range" step="0.1" min={listTop + 1} max="100" value={listBottom} onChange={e => change('listBottom', Number(e.target.value))}/></label>
    </>}
    </>}
    <label>Rank list left ({ranking.listLeft}%)<input aria-label="Rank list left" className="studio-input" type="range" step="0.1" min="0" max={90 - ranking.listRight} value={ranking.listLeft} onChange={e => change('listLeft', Number(e.target.value))}/></label>
    <label>Rank list right ({ranking.listRight}%)<input aria-label="Rank list right" className="studio-input" type="range" step="0.1" min="0" max={90 - ranking.listLeft} value={ranking.listRight} onChange={e => change('listRight', Number(e.target.value))}/></label>
    <label>Rank list spacing ({ranking.listSpacing.toFixed(1)}%)<input aria-label="Rank list spacing" className="studio-input" type="range" min="0" max="2" step="0.1" value={ranking.listSpacing} onChange={e => change('listSpacing', Number(e.target.value))}/></label>
    <h4>Video layout</h4>
    <button className="studio-button" onClick={() => setDesign(previous => ({ ...previous, ranking: fullScreenRanking(previous.ranking) }))}>Full-screen ranking preset</button>
    <label>Video top ({ranking.videoTop}%)<input aria-label="Video top" className="studio-input" type="range" min="0" max={100 - ranking.videoHeight} value={ranking.videoTop} onChange={e => change('videoTop', Number(e.target.value))}/></label>
    <label>Video bottom ({videoBottom}%)<input aria-label="Video bottom" className="studio-input" type="range" min="0" max={100 - ranking.videoHeight} value={videoBottom} onChange={e => change('videoTop', 100 - Number(e.target.value) - ranking.videoHeight)}/></label>
    <label>Video left ({ranking.videoLeft}%)<input aria-label="Video left" className="studio-input" type="range" min="0" max={90 - ranking.videoRight} value={ranking.videoLeft} onChange={e => change('videoLeft', Number(e.target.value))}/></label>
    <label>Video right ({ranking.videoRight}%)<input aria-label="Video right" className="studio-input" type="range" min="0" max={90 - ranking.videoLeft} value={ranking.videoRight} onChange={e => change('videoRight', Number(e.target.value))}/></label>
    <label>Video height ({ranking.videoHeight}%)<input aria-label="Video height" className="studio-input" type="range" min="10" max={100 - ranking.videoTop} value={ranking.videoHeight} onChange={e => change('videoHeight', Number(e.target.value))}/></label>
    <label>Ranking video fit<select aria-label="Ranking video fit" className="studio-input" value={ranking.videoFit} onChange={e => change('videoFit', e.target.value)}><option value="">Clip / project default</option><option value="contain">Contain</option><option value="cover">Cover</option></select></label>
    <label className="studio-check"><input type="checkbox" checked={ranking.reveal} onChange={e => change('reveal', e.target.checked)}/> Reveal ranks as clips play</label>
    <label className="studio-check"><input type="checkbox" checked={design.requireNarration === true} onChange={event => setDesign(previous => ({ ...previous, requireNarration: event.target.checked }))}/> Require audible narration before ranking export</label>
  </div>;
}
