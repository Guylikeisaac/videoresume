import type { FaceDetector, ImageSegmenter } from '@mediapipe/tasks-vision';

/** Runtime is self-hosted (npm run assets). Models come from Google's CDN; no video leaves the device. */
const RUNTIME = '/mediapipe';
const MODELS = 'https://storage.googleapis.com/mediapipe-models';

const lib = () => import('@mediapipe/tasks-vision');
type Fileset = Awaited<ReturnType<Awaited<ReturnType<typeof lib>>['FilesetResolver']['forVisionTasks']>>;
let filesetP: Promise<Fileset> | undefined;
const fileset = () => (filesetP ??= lib().then((m) => m.FilesetResolver.forVisionTasks(RUNTIME)));

/** Remember a successful load, but let a failed one be retried. */
function once<T>(load: () => Promise<T>) {
  let p: Promise<T> | undefined;
  return () => (p ??= load().catch((e) => { p = undefined; filesetP = undefined; throw e; }));
}

async function preferGpu<T>(make: (delegate: 'GPU' | 'CPU') => Promise<T>) {
  try { return await make('GPU'); } catch { return make('CPU'); }
}

export const loadFace = once<FaceDetector>(async () => {
  const [m, f] = [await lib(), await fileset()];
  return m.FaceDetector.createFromOptions(f, {
    baseOptions: { modelAssetPath: `${MODELS}/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite`, delegate: 'CPU' },
    runningMode: 'VIDEO',
    minDetectionConfidence: 0.55,
  });
});

const makeSegmenter = async (delegate: 'GPU' | 'CPU') => {
  const [m, f] = [await lib(), await fileset()];
  const segmenter = await m.ImageSegmenter.createFromOptions(f, {
    baseOptions: { modelAssetPath: `${MODELS}/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite`, delegate },
    runningMode: 'VIDEO',
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  // The first run compiles shaders. Pay for that now, not on the first live frame.
  segmenter.segmentForVideo(makeCanvas(64, 64), stamp(), () => {});
  return segmenter;
};
export const loadSegmenter = once<ImageSegmenter>(() => preferGpu(makeSegmenter));
/** For export. On the CPU it doesn't queue behind the video encoder for every frame. */
export const loadOfflineSegmenter = once<ImageSegmenter>(() => makeSegmenter('CPU'));

/** MediaPipe needs strictly increasing timestamps across every call. */
let last = 0;
export const stamp = () => (last = Math.max(last + 1, Math.round(performance.now())));

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Draw any source so it fills w×h, cropping the overflow. */
export function cover(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, w: number, h: number) {
  if (!sw || !sh) return;
  const s = Math.max(w / sw, h / sh);
  ctx.drawImage(src, (w - sw * s) / 2, (h - sh * s) / 2, sw * s, sh * s);
}
