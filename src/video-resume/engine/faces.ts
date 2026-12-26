import { loadFace, makeCanvas, stamp } from './vision';
import type { Chapter } from '../types';

/** Notes where the face is in each chapter while the video renders. A few looks per chapter are enough. */
export async function faceFinder(canvas: HTMLCanvasElement, chapters: Chapter[]) {
  const face = await loadFace().catch(() => null);
  const small = makeCanvas(270, 480);
  let lookAt = 0;
  return (t: number) => {
    const c = chapters.find((k) => t >= k.start && t < k.end);
    if (!face || !c || c.face || t < c.start + Math.min(0.8, (c.end - c.start) / 3) || t < lookAt) return;
    lookAt = t + 0.4;
    small.getContext('2d')!.drawImage(canvas, 0, 0, 270, 480);
    const b = face.detectForVideo(small, stamp()).detections[0]?.boundingBox;
    if (b) c.face = { x: (b.originX + b.width / 2) / 270, y: (b.originY + b.height / 2) / 480, w: b.width / 270 };
  };
}
