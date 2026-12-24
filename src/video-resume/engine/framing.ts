import type { FaceDetector, ImageSegmenter } from '@mediapipe/tasks-vision';
import { cover, makeCanvas, stamp } from './vision';

export interface Framing {
  face: boolean;
  shoulders: boolean;
  light: boolean;
  hint: string;
}

const w = 270;
const h = 480;
let canvas: HTMLCanvasElement | undefined;

/**
 * Reads the body outline just below the chin. Shoulders are in frame when the outline there is
 * much wider than the face (not only neck or hair) and doesn't run off both sides of the picture.
 */
function shouldersInFrame(segmenter: ImageSegmenter, face: { originX: number; originY: number; width: number; height: number }) {
  const chin = face.originY + face.height;
  const row = Math.round(chin + face.height * 0.85);
  const slope = Math.round(chin + face.height * 0.6);
  if (row > h * 0.97) return false;
  let ok = false;
  segmenter.segmentForVideo(canvas!, stamp(), (r) => {
    const m = r.confidenceMasks?.at(-1)?.getAsFloat32Array();
    if (!m) return;
    let wide = 0;
    for (let x = 0; x < w; x++) if (m[row * w + x] > 0.5) wide++;
    const cut = m[slope * w + 3] > 0.5 && m[slope * w + w - 4] > 0.5;
    ok = wide > face.width * 1.9 && !cut;
  });
  return ok;
}

/** Looks at exactly the 9:16 crop that gets recorded, so "in frame" means in the final video. */
export function checkFraming(video: HTMLVideoElement, faceModel: FaceDetector, segmenter: ImageSegmenter | null): Framing {
  canvas ??= makeCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  cover(ctx, video, video.videoWidth, video.videoHeight, w, h);

  const faces = faceModel.detectForVideo(canvas, stamp()).detections;
  const no = (hint: string): Framing => ({ face: false, shoulders: false, light: false, hint });
  if (!faces.length) return no('Looking for your face');
  if (faces.length > 1) return no('Just you in the frame, please');

  const b = faces[0].boundingBox!;
  const size = b.height / h;
  const cx = (b.originX + b.width / 2) / w;
  const cy = (b.originY + b.height / 2) / h;
  if (size > 0.36) return no('Lean back a little');
  if (size < 0.1) return no('Come a little closer');
  // The camera is not mirrored here, so a high x means the person sits towards their own left.
  if (cx > 0.66) return no('Shift to your right');
  if (cx < 0.34) return no('Shift to your left');
  if (cy < 0.16) return no('Tilt the camera up');
  if (cy > 0.62) return no('Tilt the camera down');

  const px = ctx.getImageData(Math.max(0, b.originX), Math.max(0, b.originY), Math.max(1, b.width), Math.max(1, b.height)).data;
  let sum = 0;
  for (let i = 0; i < px.length; i += 16) sum += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
  const luma = sum / (px.length / 16);
  const light = luma > 50 && luma < 235;

  if (!segmenter) return { face: true, shoulders: false, light, hint: 'Face looks good. Shoulders next' };
  const shoulders = shouldersInFrame(segmenter, b);
  if (!shoulders) return { face: true, shoulders, light, hint: 'Lean back so your shoulders show' };
  return { face: true, shoulders, light, hint: light ? 'Hold it right there' : luma <= 50 ? 'Good, but dark. Face a lamp or window' : 'Good, but bright. Turn from the light' };
}
