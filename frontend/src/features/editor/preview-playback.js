export function watchVideoBoundary(video, end, onBoundary) {
  let frame;
  function check() {
    if (video.paused) return;
    if (!video.seeking && video.currentTime >= end) {
      onBoundary(video);
      return;
    }
    frame = requestAnimationFrame(check);
  }
  frame = requestAnimationFrame(check);
  return () => cancelAnimationFrame(frame);
}

export function positionAfterTrim(sourceTime, start, end) {
  return sourceTime >= start && sourceTime < end ? sourceTime - start : 0;
}
