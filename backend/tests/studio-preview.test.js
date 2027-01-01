import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { previewArguments } from '../src/services/studio-preview.js';
import { EXPORT_RESOLUTIONS } from '../src/services/studio-document.js';

test('480p, 720p and 1080p are supported Studio output choices', () => {
  assert.deepEqual(EXPORT_RESOLUTIONS, [480, 720, 1080]);
});
test('portrait proxy conversion produces even H.264 dimensions and compatible pixel format', {
  skip: process.env.TEST_FFMPEG !== '1', timeout: 90000
}, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'studio-preview-'));
  try {
    const source = join(dir, 'source.mp4');
    const output = join(dir, 'proxy.mp4');
    execFileSync('ffmpeg', ['-v','error','-f','lavfi','-i','testsrc2=size=720x1280:rate=30',
      '-t','1','-c:v','libx264','-threads','2',source]);
    execFileSync('ffmpeg', previewArguments(source, output, 'mov'));
    const probe = JSON.parse(execFileSync('ffprobe', ['-v','error','-select_streams','v:0',
      '-show_entries','stream=codec_name,width,height,pix_fmt','-of','json',output]));
    assert.deepEqual(probe.streams[0], { codec_name:'h264', width:202, height:360, pix_fmt:'yuv420p' });
  } finally { await rm(dir, { recursive:true, force:true }); }
});
