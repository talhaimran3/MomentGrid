import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const renderer = fileURLToPath(new URL('../media-worker/rendering/studio.py', import.meta.url));
const options = { skip: process.env.TEST_FFMPEG !== '1', timeout: 90000 };

function ffmpeg(cwd, args) {
  return execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { cwd });
}

function render(cwd) {
  return execFileSync('python', [renderer, '180'], { cwd, stdio: 'pipe' });
}

function document(ends) {
  const assets = ends.map((duration, i) => ({ id: String(i), kind: 'video', name: String(i), duration }));
  return {
    mode: 'Manual Editing',
    assets,
    clips: assets.map((asset, i) => ({ id: String(i), assetId: asset.id, start: 0, end: asset.duration })),
    tracks: [],
    design: { ratio: '9:16', fit: 'contain', background: '#000000', textColor: '#ffffff',
      title: '', caption: '', watermark: '', fontSize: 48, volume: 100, muted: false }
  };
}

test('mixed FPS, audio rates and fractional trims produce a continuous moving 30fps compilation', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-timing-'));
  try {
    for (const [i, rate, sampleRate] of [[0, 24, 44100], [1, 60, 48000], [2, 25, null]]) {
      const args = ['-f', 'lavfi', '-i', 'testsrc2=size=160x120:rate=' + rate];
      if (sampleRate) args.push('-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=' + sampleRate);
      args.push('-t', '3', '-c:v', 'libx264', '-threads', '1');
      if (sampleRate) args.push('-c:a', 'aac');
      ffmpeg(cwd, [...args, '-f', 'mp4', 'media-' + i]);
    }
    const doc = document([1.47, 2.11, 1.38]);
    doc.clips[1].speed = 1.5;
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    render(cwd);
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'frame=best_effort_timestamp_time', '-of', 'json', 'output.mp4'], { cwd }));
    const times = probe.frames.map(frame => Number(frame.best_effort_timestamp_time));
    assert.equal(times.length, Math.round((1.47 + 2.11 / 1.5 + 1.38) * 30));
    for (let i = 0; i < times.length; i++) {
      assert.ok(Math.abs(times[i] - i / 30) < 0.00001, 'continuous frame timestamps');
    }
    const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', 'output.mp4'], { cwd }));
    const audio = info.streams.find(stream => stream.codec_type === 'audio');
    assert.ok(Math.abs(Number(audio.duration) - times.length / 30) < 0.05);
    // A moving synthetic source should never freeze for half a second.
    const result = spawnSync('ffmpeg', ['-hide_banner', '-i', 'output.mp4', '-vf',
      'freezedetect=n=0.001:d=0.5', '-an', '-f', 'null', '-'], { cwd, encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.doesNotMatch(result.stderr, /freeze_start/);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

test('audio extending beyond visible video is rejected instead of freezing the compilation', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-short-video-'));
  try {
    ffmpeg(cwd, ['-f', 'lavfi', '-i', 'testsrc2=size=160x120:rate=24:duration=1',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3', '-c:v', 'libx264',
      '-threads', '1', '-c:a', 'aac', '-f', 'mp4', 'media-0']);
    ffmpeg(cwd, ['-f', 'lavfi', '-i', 'testsrc2=size=160x120:rate=30:duration=2',
      '-c:v', 'libx264', '-threads', '1', '-f', 'mp4', 'media-1']);
    await writeFile(join(cwd, 'document.json'), JSON.stringify(document([3, 2])));
    assert.throws(() => render(cwd), error => {
      assert.match(String(error.stderr), /Clip 1 has fewer video frames/);
      return true;
    });
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

test('automatic voiceover mix and grouped captions render in MP4 and WebM', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-mix-'));
  try {
    ffmpeg(cwd, ['-f','lavfi','-i','testsrc2=size=160x120:rate=30:duration=4',
      '-f','lavfi','-i','sine=frequency=440:duration=4','-threads','1','-c:v','libx264','-c:a','aac','-f','mp4','media-0']);
    ffmpeg(cwd, ['-f','lavfi','-i','sine=frequency=880:duration=2','-f','wav','media-voice']);
    const doc = document([4]);
    doc.design.autoMix = true;
    doc.design.requireNarration = true;
    doc.design.captions = {grouping:'phrase'};
    doc.tracks = [
      {kind:'Voiceover',assetId:'voice',start:1,end:3,offset:0,volume:100},
      {kind:'Captions',sourceClipId:'0',text:'Hello',start:1,end:1.5},
      {kind:'Captions',sourceClipId:'0',text:'world',start:1.5,end:2}
    ];
    await writeFile(join(cwd,'document.json'), JSON.stringify(doc));
    for (const format of ['mp4','webm']) {
      execFileSync('python',[renderer,'180',format],{cwd});
      const report = JSON.parse(await readFile(join(cwd,'quality.json'),'utf8'));
      assert.ok(Number.isFinite(report.lufs) && Number.isFinite(report.truePeak));
      assert.equal(report.narration.audible,true);
      const samples = ffmpeg(cwd,['-i','output.' + format,'-vn','-ac','1','-ar','8000','-f','s16le','-']);
      function amplitude(start, frequency) {
        let x = 0, y = 0;
        for (let i = 0; i < 4000; i++) {
          const sample = samples.readInt16LE(2 * (start * 8000 + i));
          const phase = 2 * Math.PI * frequency * i / 8000;
          x += sample * Math.sin(phase);
          y += sample * Math.cos(phase);
        }
        return Math.hypot(x,y) / 2000;
      }
      assert.ok(amplitude(1.5,880) > 500);
      assert.ok(amplitude(1.5,440) < amplitude(0.25,440) * 0.8);
    }
  } finally {
    await rm(cwd,{recursive:true,force:true});
  }
});

test('black frozen footage is flagged but a deliberate still stays unflagged', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-review-'));
  try {
    ffmpeg(cwd, ['-f','lavfi','-i','color=black:size=160x120:rate=30:duration=2',
      '-threads','1','-c:v','libx264','-f','mp4','media-0']);
    const doc = document([2]);
    await writeFile(join(cwd,'document.json'),JSON.stringify(doc));
    render(cwd);
    const report = JSON.parse(await readFile(join(cwd,'quality.json'),'utf8'));
    assert.equal(report.truePeak,null);
    assert.match(report.warnings.join(' '), /black footage/);
    assert.match(report.warnings.join(' '), /still footage/);
    doc.assets[0].kind = 'image';
    ffmpeg(cwd, ['-f','lavfi','-i','color=black:size=160x120','-frames:v','1',
      '-threads','1','-c:v','png','-f','image2','media-0']);
    await writeFile(join(cwd,'document.json'),JSON.stringify(doc));
    render(cwd);
    const still = JSON.parse(await readFile(join(cwd,'quality.json'),'utf8'));
    assert.deepEqual(still.warnings,[]);
  } finally {
    await rm(cwd,{recursive:true,force:true});
  }
});

test('re-encoded copies are flagged and background audio cannot satisfy required narration', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-sources-'));
  try {
    ffmpeg(cwd, ['-f','lavfi','-i','testsrc2=size=320x240:rate=30:duration=2',
      '-f','lavfi','-i','sine=frequency=440:duration=2','-threads','1','-c:v','libx264','-c:a','aac','-f','mp4','media-0']);
    ffmpeg(cwd, ['-i','media-0','-vf','scale=160:120','-threads','1','-crf','25','-f','mp4','media-1']);
    ffmpeg(cwd, ['-f','lavfi','-i','anullsrc=r=48000:cl=mono','-t','1','-f','wav','media-voice']);
    const doc = document([2,2]);
    doc.assets.push({id:'voice',kind:'audio',name:'silent.wav',duration:1});
    doc.design.requireNarration = true;
    doc.tracks = [{kind:'Voiceover',assetId:'voice',start:0,end:1,volume:100,offset:0}];
    await writeFile(join(cwd,'document.json'),JSON.stringify(doc));
    render(cwd);
    const report = JSON.parse(await readFile(join(cwd,'quality.json'),'utf8'));
    assert.ok(Number.isFinite(report.truePeak));
    assert.equal(report.narration.audible,false);
    assert.match(report.blockers.join(' '), /Required voiceover/);
    assert.deepEqual(report.duplicates,[[1,2]]);
    assert.deepEqual(report.sources.map(item => item.id),['0','1','voice']);
  } finally {
    await rm(cwd,{recursive:true,force:true});
  }
});


test('position, rotation, flip and opacity render into the exported video', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-transform-'));
  try {
    ffmpeg(cwd, ['-f','lavfi','-i','color=c=red:s=160x120:r=30:d=1','-c:v','libx264','-threads','1','-f','mp4','media-0']);
    const doc = document([1]);
    doc.design.fit = 'cover';
    doc.design.background = '#0000ff';
    Object.assign(doc.clips[0], {positionX:50, positionY:0, rotation:90, opacity:50, flipX:true, flipY:true});
    await writeFile(join(cwd,'document.json'),JSON.stringify(doc));
    render(cwd);
    const pixels = ffmpeg(cwd,['-i','output.mp4','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-']);
    const probe = JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames','-of','json','output.mp4'],{cwd}));
    const {width,height,nb_frames} = probe.streams[0];
    assert.equal(Number(nb_frames),30);
    const pixel = (x,y) => [...pixels.subarray((y*width+x)*3,(y*width+x)*3+3)];
    const left = pixel(Math.floor(width*.1),Math.floor(height*.5));
    const right = pixel(Math.floor(width*.75),Math.floor(height*.5));
    assert.ok(left[2]>180 && left[0]<30, 'translated area shows the blue canvas');
    assert.ok(right[0]>65 && right[2]>65, 'opacity mixes red footage with blue background');
  } finally { await rm(cwd,{recursive:true,force:true}); }
});

test('ranking outline and alignment are burned into the exported video', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-rank-style-'));
  try {
    ffmpeg(cwd, ['-f', 'lavfi', '-i', 'color=white:size=180x320:rate=30:duration=1.2',
      '-c:v', 'libx264', '-threads', '1', '-f', 'mp4', 'media-0']);
    const doc = document([1]);
    doc.mode = 'Ranking Videos';
    doc.clips[0].rank = 1;
    doc.clips[0].label = 'Test';
    doc.design.ranking = { listPosition:'over-video', videoTop:0, videoHeight:100,
      fontSize:60, activeColor:'#ff0000', outlineWidth:12, outlineColor:'#0000ff',
      outlineOpacity:100, listAlign:'right' };
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    execFileSync('python', [renderer, '540'], { cwd, stdio:'pipe' });
    const pixels = execFileSync('ffmpeg', ['-v','error','-i','output.mp4','-frames:v','1',
      '-f','rawvideo','-pix_fmt','rgb24','-'], { cwd, maxBuffer: 4 * 1024 * 1024 });
    let red = 0, blue = 0, totalX = 0;
    for (let i = 0; i < pixels.length; i += 3) {
      const [r,g,b] = pixels.subarray(i,i+3);
      if (r > 125 && r > g * 1.5 && r > b * 1.5) { red++; totalX += (i / 3) % 540; }
      if (b > 125 && b > r * 1.5 && b > g * 1.5) blue++;
    }
    assert.ok(red > 5, 'red rank text exists');
    assert.ok(blue > 5, 'blue outline exists');
    assert.ok(totalX / red > 270, 'right-aligned rank is on right side of video');
  } finally {
    await rm(cwd, { recursive:true, force:true });
  }
});

test('changing the rank label font changes its exported glyphs independently of the title', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-rank-font-'));
  try {
    ffmpeg(cwd, ['-f', 'lavfi', '-i', 'color=white:size=180x320:rate=30:duration=0.6',
      '-c:v', 'libx264', '-threads', '1', '-f', 'mp4', 'media-0']);
    const doc = document([0.5]);
    doc.mode = 'Ranking Videos';
    doc.clips[0] = { ...doc.clips[0], rank: 1, label: 'Wide Rank Label' };
    doc.design.title = 'Same Title Font';
    doc.design.ranking = { font: 'sans-serif', labelFont: 'sans-serif', fontSize: 64 };
    const sample = (y, height) => ffmpeg(cwd, ['-i', 'output.mp4', '-frames:v', '1',
      '-vf', 'crop=180:' + height + ':0:' + y + ',format=gray', '-f', 'rawvideo', '-']);
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    render(cwd);
    const ink = raster => raster.map(value => value > 100 ? 255 : 0);
    const originalTitle = ink(sample(4, 26));
    const rankMasks = [ink(sample(42, 50))];
    for (const font of ['serif', 'monospace']) {
      doc.design.ranking.labelFont = font;
      await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
      render(cwd);
      assert.deepEqual(ink(sample(4, 26)), originalTitle);
      const mask = ink(sample(42, 50));
      assert.ok(rankMasks.every(previous => !previous.equals(mask)));
      rankMasks.push(mask);
    }
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

test('dragged title and list positions are used by the export worker', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-ranking-drag-'));
  try {
    ffmpeg(cwd, ['-f','lavfi','-i','color=white:size=180x320:rate=30:duration=1.2',
      '-c:v','libx264','-threads','1','-f','mp4','media-0']);
    const doc = document([1]);
    doc.mode = 'Ranking Videos';
    doc.clips[0].rank = 1;
    doc.clips[0].label = 'Rank';
    doc.design.title = 'Title';
    doc.design.fontSize = 80;
    doc.design.textColor = '#ff0000';
    doc.design.ranking = {captionSafe:false,videoTop:0,videoHeight:100,listPosition:'custom',listTop:20,listBottom:45,
      listLeft:30,listRight:5,titleX:65,titleY:60,activeColor:'#0000ff',outlineWidth:0,fontSize:64};
    await writeFile(join(cwd,'document.json'),JSON.stringify(doc));
    execFileSync('python',[renderer,'540'],{cwd,stdio:'pipe'});
    const pixels = execFileSync('ffmpeg',['-v','error','-i','output.mp4','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],
      {cwd,maxBuffer:4*1024*1024});
    const title = { count:0,x:0,y:0 }, list = {count:0,x:0,y:0};
    for (let i=0;i<pixels.length;i+=3) {
      const [r,g,b] = pixels.subarray(i,i+3);
      let match;
      if (r>125 && r>g*1.5 && r>b*1.5) match=title;
      if (b>125 && b>r*1.5 && b>g*1.5) match=list;
      if (match) { match.count++; match.x+=(i/3)%540; match.y+=Math.floor(i/3/540); }
    }
    assert.ok(title.count>5 && list.count>5);
    assert.ok(title.x/title.count>300 && title.x/title.count<400);
    assert.ok(title.y/title.count>570 && title.y/title.count<635);
    assert.ok(list.x/list.count>160 && list.x/list.count<270);
    assert.ok(list.y/list.count>185 && list.y/list.count<250);
  } finally { await rm(cwd,{recursive:true,force:true}); }
});

test('automatic highlight mix normalizes a quiet source while preserving manual volume when disabled', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-quiet-highlight-'));
  try {
    ffmpeg(cwd, ['-f', 'lavfi', '-i', 'testsrc2=size=160x120:rate=30:duration=4',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=4', '-af', 'volume=0.1',
      '-c:v', 'libx264', '-threads', '1', '-c:a', 'aac', '-f', 'mp4', 'media-0']);
    const doc = document([4]);
    doc.mode = 'AI Clipping';
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    render(cwd);
    const original = JSON.parse(await readFile(join(cwd, 'quality.json'), 'utf8'));
    assert.ok(original.lufs < -25, JSON.stringify(original));
    doc.design.autoMix = true;
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    render(cwd);
    const normalized = JSON.parse(await readFile(join(cwd, 'quality.json'), 'utf8'));
    assert.ok(Math.abs(normalized.lufs + 14) <= 3, JSON.stringify(normalized));
    assert.ok(normalized.truePeak < 0);
    assert.ok(!normalized.warnings.includes('Loudness is outside −14 ±3 LUFS.'));
  } finally { await rm(cwd, { recursive: true, force: true }); }
});

test('same-ratio source and full-screen ranking fill vertically; custom band stays intentional and is flagged', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-framing-'));
  try {
    ffmpeg(cwd, ['-f', 'lavfi', '-i', 'testsrc2=size=180x320:rate=30:duration=2', '-c:v', 'libx264', '-threads', '1', '-f', 'mp4', 'media-0']);
    const doc = document([2]);
    doc.design.background = '#10151d';
    const quality = async () => JSON.parse(await readFile(join(cwd, 'quality.json'), 'utf8'));
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    render(cwd);
    assert.equal((await quality()).framing.detected, false);
    doc.mode = 'Ranking Videos';
    doc.design.ranking = { videoTop: 18, videoHeight: 78, videoLeft: 0, videoRight: 0, videoFit: 'contain' };
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    render(cwd);
    const padded = await quality();
    assert.equal(padded.framing.detected, true);
    assert.ok(padded.framing.marginsPercent.top > 10);
    assert.ok(padded.framing.marginsPercent.left > 5);
    assert.ok(padded.warnings.some(message => message.includes('Possible borders')));
    assert.equal(padded.blockers.length, 0);
    doc.design.ranking = { captionSafe: false, videoTop: 0, videoHeight: 100, videoFit: 'cover', listPosition: 'custom', listTop: 13, listBottom: 43 };
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    render(cwd);
    assert.equal((await quality()).framing.detected, false);
  } finally { await rm(cwd, { recursive: true, force: true }); }
});

test('original extraction ignores project transforms and keeps native landscape aspect and source audio', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-original-'));
  try {
    ffmpeg(cwd, ['-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=2',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', '-c:v', 'libx264', '-threads', '1', '-c:a', 'aac', '-f', 'mp4', 'media-0']);
    const { originalDocumentForClip } = await import('../src/services/studio-document.js');
    const doc = document([2]);
    doc.mode = 'Ranking Videos';
    doc.design.muted = true;
    doc.design.title = 'Ranking title';
    doc.clips[0] = { ...doc.clips[0], speed: 2, positionX: 25, zoom: 2, caption: 'Custom text' };
    const raw = originalDocumentForClip(doc, doc.clips[0]);
    assert.deepEqual(raw.clips[0], { id: '0', assetId: '0', start: 0, end: 2 });
    assert.equal(raw.design.muted, false);
    assert.equal(raw.design.title, '');
    assert.deepEqual(raw.tracks, []);
    await writeFile(join(cwd, 'document.json'), JSON.stringify(raw));
    execFileSync('python', [renderer, '720', 'mp4', 'original'], { cwd, stdio: 'pipe' });
    const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', 'output.mp4'], { cwd }));
    assert.deepEqual([info.streams[0].width, info.streams[0].height], [320, 180]);
    assert.ok(Math.abs(Number(info.format.duration) - 2) < 0.1);
    const report = JSON.parse(await readFile(join(cwd, 'quality.json'), 'utf8'));
    assert.equal(report.framing.detected, false);
    assert.ok(report.truePeak !== null);
  } finally { await rm(cwd, { recursive: true, force: true }); }
});

test('non-square source pixels use display aspect ratio without adding margins', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-display-ratio-'));
  try {
    ffmpeg(cwd, ['-f', 'lavfi', '-i', 'testsrc2=size=90x320:rate=30:duration=2',
      '-vf', 'setsar=2', '-c:v', 'libx264', '-threads', '1', '-f', 'mp4', 'media-0']);
    const doc = document([2]);
    await writeFile(join(cwd, 'document.json'), JSON.stringify(doc));
    render(cwd);
    const report = JSON.parse(await readFile(join(cwd, 'quality.json'), 'utf8'));
    assert.equal(report.framing.detected, false);
  } finally { await rm(cwd, { recursive: true, force: true }); }
});

test('both ranking templates render countdown, teaser, progress and animated zoom', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-ranking-templates-'));
  try {
    for (const i of [0,1]) ffmpeg(cwd, ['-f','lavfi','-i','testsrc2=size=180x320:rate=30:duration=2',
      '-c:v','libx264','-threads','1','-f','mp4','media-'+i]);
    const doc = document([1,1]);
    doc.mode = 'Ranking Videos';
    doc.clips[0] = {...doc.clips[0], rank:1, label:'First'};
    doc.clips[1] = {...doc.clips[1], rank:2, label:'Second', zoom:1, zoomEnd:1.15, caption:'Too confident'};
    doc.clips.unshift({...doc.clips[0], id:'teaser', role:'intro', rank:undefined, teaser:true, end:0.5});
    doc.tracks.push({ kind:'Captions', text:'Linked to first', start:0.6, end:0.8,
      sourceClipId:'0', sourceStart:0.1, sourceEnd:0.3 });
    doc.design.title = 'Top 2';
    doc.design.fit = 'cover';
    doc.design.captions = { y:24 };
    for (const layout of ['countdown','active']) {
      doc.design.ranking = {layout, animate:true, videoTop:0, videoHeight:100, videoFit:'cover',
        listPosition:'custom', listTop:16, listBottom:43, listLeft:6,listRight:18,fontSize:64};
      await writeFile(join(cwd,'document.json'),JSON.stringify(doc));
      render(cwd);
      const probe = JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json','output.mp4'],{cwd}));
      assert.equal(probe.streams[0].nb_frames,'75');
      const labels = await readFile(join(cwd,'segment-text-1-1.txt'),'utf8');
      assert.equal(labels,layout === 'active' ? '#2' : '#2  Second');
      const lastRank = await readFile(join(cwd, layout === 'active' ? 'segment-text-2-1.txt' : 'segment-text-2-2.txt'),'utf8');
      assert.equal(lastRank, layout === 'active' ? '#1' : '#1  First');
      const subtitles = await readFile(join(cwd,'captions.ass'),'utf8');
      assert.match(subtitles, /0:00:01\.60,0:00:01\.80/);
      assert.ok(subtitles.includes('\\pos(90,147)'));
    }
  } finally { await rm(cwd,{recursive:true,force:true}); }
});


test('exports all three portrait resolutions with even dimensions', options, async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'studio-resolution-'));
  try {
    ffmpeg(cwd, ['-f','lavfi','-i','testsrc2=size=720x1280:rate=30','-t','0.6','-c:v','libx264','-threads','2','-f','mp4','media-0']);
    await writeFile(join(cwd, 'document.json'), JSON.stringify(document([0.6])));
    for (const [resolution, height] of [[480,854],[720,1280],[1080,1920]]) {
      execFileSync('python', [renderer, String(resolution)], { cwd, stdio:'pipe' });
      const probe = JSON.parse(execFileSync('ffprobe', ['-v','error','-select_streams','v:0',
        '-show_entries','stream=codec_name,width,height','-of','json','output.mp4'], { cwd }));
      assert.deepEqual(probe.streams[0], { codec_name:'h264', width:resolution, height });
    }
  } finally { await rm(cwd, { recursive:true, force:true }); }
});
