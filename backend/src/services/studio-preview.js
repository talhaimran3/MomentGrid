export function previewArguments(source, output, inputFormats) {
  return ['-nostdin', '-v', 'error', '-protocol_whitelist', 'file,pipe',
    '-format_whitelist', inputFormats, '-i', source, '-map', '0:v:0', '-map', '0:a:0?',
    '-vf', 'scale=-2:360:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,fps=24',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', '-threads', '2', output];
}
