import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, mkdtemp, rm, writeFile, stat } from 'node:fs/promises';
import { createWriteStream, createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import prisma from '../config/prisma.js';
import { createR2Storage } from '../integrations/storage/r2.js';
import { validateDocument, validId, assetKey, outputKey, MAX_FILE } from './studio-document.js';

const run = promisify(execFile);
const worker = fileURLToPath(new URL('../../media-worker/', import.meta.url));
export async function processStudioJob(job, db = prisma, makeStorage = createR2Storage) {
  const { id, projectId, doc, clipId, resolution } = job.data;
  if (!validId(id) || !validId(projectId)) throw new Error('Invalid Studio job.');
  const record = await db.studioJob.findFirst({ where: { id, projectId } });
  if (!record || record.kind !== job.name.slice(7)) throw new Error('Unknown Studio job.');
  let directory;
  async function update(state, progress, result) {
    await db.studioJob.update({ where: { id }, data: { state, progress, ...(result ? { result } : {}) } });
    await job.updateProgress(progress);
  }
  try {
    if (!validateDocument(doc)) throw new Error('Empty project.');
    const storage = makeStorage();
    const root = process.env.MEDIA_WORK_DIR || tmpdir();
    await mkdir(root, { recursive: true });
    directory = await mkdtemp(join(root, 'momentgrid-studio-'));
    await update('active', 5);
    const clip = doc.clips.find(c => c.id === clipId);
    const ids = record.kind === 'transcription' ? [clip.assetId] :
      [...new Set([...doc.clips, ...doc.tracks].map(c => c.assetId).filter(Boolean))];
    for (const asset of ids) {
      const response = await storage.get(assetKey(projectId, asset));
      if (!response.ContentLength || response.ContentLength > MAX_FILE) {
        response.Body?.destroy();
        throw new Error('Media exceeds worker limit.');
      }
      await pipeline(response.Body, createWriteStream(join(directory, 'media-' + asset)));
    }
    await update('active', 25);
    const options = { cwd: directory, timeout: 900000, killSignal: 'SIGKILL', maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, HF_HUB_OFFLINE: '1', HF_HUB_DISABLE_TELEMETRY: '1' } };
    if (record.kind === 'transcription') {
      // Extract only the selected trim range before transcribing.
      await run(process.env.FFMPEG_PATH || 'ffmpeg', ['-nostdin', '-loglevel', 'error', '-protocol_whitelist', 'file,pipe',
        '-format_whitelist', 'mov,matroska,webm,avi,mpegts', '-ss', String(clip.start), '-i', 'media-' + clip.assetId, '-t', String(clip.end - clip.start),
        '-vn', '-ar', '16000', '-ac', '1', 'speech.wav'], { ...options, timeout: 120000 });
      const response = await run(process.env.PYTHON_PATH || 'python', [join(worker, 'analysis_cli.py'), 'transcription', join(directory, 'speech.wav')], options);
      const result = JSON.parse(response.stdout);
      await update('completed', 100, { ...result, clip });
    } else {
      if (![720, 1080].includes(resolution)) throw new Error('Invalid resolution.');
      await writeFile(join(directory, 'document.json'), JSON.stringify(doc));
      await run(process.env.PYTHON_PATH || 'python', [join(worker, 'rendering/studio.py'), String(resolution)], options);
      const output = join(directory, 'output.mp4');
      const { size } = await stat(output);
      const previous = await db.studioJob.findMany({ where: { projectId, kind: 'render', state: 'completed' }, select: { result: true } });
      const used = previous.reduce((sum, row) => sum + (row.result?.size || 0), 0);
      if (!size || size + used > 250 * 1024 * 1024) throw new Error('Export exceeds output limit.');
      await update('active', 90);
      await storage.put(outputKey(projectId, id), createReadStream(output), 'video/mp4', size);
      await update('completed', 100, { size });
    }
    return { ok: true };
  } catch {
    await db.studioJob.update({ where: { id }, data: { state: 'failed' } });
    throw new Error('Studio processing failed. Check worker dependencies, source media and resource limits.');
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}
