import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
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
