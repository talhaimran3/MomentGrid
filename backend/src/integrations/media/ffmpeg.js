import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = promisify(execFile);

async function runBinary(binary, args, label, timeout) {
  try {
    return await run(binary, args, {
      timeout, killSignal: 'SIGKILL', maxBuffer: 1024 * 1024
    });
  } catch {
    // Do not expose executable paths, environment variables or raw stderr in Redis.
    throw new Error(`${label} failed or timed out.`);
  }
}

// Generate synthetic footage only. No user paths, URLs or FFmpeg flags are accepted.
export async function runFFmpegDiagnostic(env = process.env) {
  const ffmpeg = env.FFMPEG_PATH || 'ffmpeg';
  const ffprobe = env.FFPROBE_PATH || 'ffprobe';
  const root = env.MEDIA_WORK_DIR || tmpdir();
  await mkdir(root, { recursive: true });
  const directory = await mkdtemp(join(root, 'momentgrid-ffmpeg-'));
  const output = join(directory, 'diagnostic.mp4');
  try {
    const version = await runBinary(ffmpeg, ['-version'], 'FFmpeg version check', 5000);
    await runBinary(ffmpeg, [
      '-nostdin', '-hide_banner', '-loglevel', 'error',
      '-f', 'lavfi', '-i', 'testsrc2=size=360x640:rate=24',
      '-t', '1', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-threads', '1', '-movflags', '+faststart', output
    ], 'FFmpeg render', 30000);
    const probe = await runBinary(ffprobe, [
      '-v', 'error', '-show_streams', '-show_format', '-of', 'json', output
    ], 'FFprobe validation', 10000);
    const { streams, format } = JSON.parse(probe.stdout);
    const video = streams.find(stream => stream.codec_type === 'video');
    const duration = Number(format.duration);
    const size = (await stat(output)).size;
    if (!video || streams.length !== 1 || video.codec_name !== 'h264' ||
        video.width !== 360 || video.height !== 640 ||
        !Number.isFinite(duration) || duration < 0.9 || duration > 1.1 || size === 0) {
      throw new Error('FFmpeg output validation failed.');
    }
    return {
      version: version.stdout.split('\n')[0].split(' ')[2] || 'unknown',
      codec: video.codec_name, width: video.width, height: video.height,
      durationSeconds: duration, sizeBytes: size
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
