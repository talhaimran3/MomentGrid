import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runFFmpegDiagnostic } from '../src/integrations/media/ffmpeg.js';

test('missing FFmpeg fails and cleans its temporary directory', async () => {
  const root = await mkdtemp(join(tmpdir(), 'momentgrid-test-'));
  try {
    await assert.rejects(runFFmpegDiagnostic({ MEDIA_WORK_DIR: root, FFMPEG_PATH: join(root, 'missing') }), /FFmpeg version check failed/);
    assert.deepEqual(await readdir(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('real FFmpeg renders validated silent H.264 MP4 and cleans up', { skip: process.env.TEST_FFMPEG !== '1' }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'momentgrid-test-'));
  try {
    const result = await runFFmpegDiagnostic({ ...process.env, MEDIA_WORK_DIR: root });
    assert.equal(result.codec, 'h264');
    assert.equal(result.width, 360);
    assert.equal(result.height, 640);
    assert.equal(result.durationSeconds, 1);
    assert.ok(result.sizeBytes > 0);
    assert.deepEqual(await readdir(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
