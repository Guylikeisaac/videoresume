import { SCENES, sceneCanvas } from '../data/backgrounds';
import { stickerImage } from '../data/stickers';
import { LOOKS } from '../data/looks';
import { H, W, type Clip, type Edit, type Profile, type Sticker } from '../types';
import { cover, loadFace, loadOfflineSegmenter, loadSegmenter, makeCanvas, stamp } from './vision';
import type { FaceDetector, ImageSegmenter } from '@mediapipe/tasks-vision';

const MW = 256;
const MH = 456;

export interface Box { cx: number; cy: number; w: number; h: number; angle: number }
/** One decoded picture and its time within the recording. */
export interface Frame { image: CanvasImageSource; w: number; h: number; at: number }
interface Anchor { x: number; y: number; d: number; angle: number }
type Ctx = CanvasRenderingContext2D;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const backOut = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

const blobImages = new WeakMap<Blob, HTMLImageElement>();
export function blobImage(blob: Blob) {
  let img = blobImages.get(blob);
  if (!img) {
    img = new Image();
    img.src = URL.createObjectURL(blob);
    blobImages.set(blob, img);
  }
  return img;
}

/** Everything the viewer sees is painted here, so the preview and the exported file match. */
export class Compositor {
  readonly ctx: Ctx;
  readonly boxes = new Map<string, Box>();
  anchor: Anchor | null = null;

  private small = makeCanvas(MW, MH);
  private maskCanvas = makeCanvas(MW, MH);
  private person = makeCanvas(W, H);
  private tiny = makeCanvas(1, 1);
  private tiny2 = makeCanvas(1, 1);
  private flipped = makeCanvas(1, 1);
  private maskPixels = new ImageData(MW, MH);
  private maskState: Float32Array | null = null;
  private hasMask = false;
  private segKey = '';
  private maskAt = 0;
  private offline = false;
  private faceKey = '';
  private lastClip = '';
  private lastTime = 0;
  private segmenter?: ImageSegmenter;
  private face?: FaceDetector;

  /** `mirror` flips only the camera (selfie view), never the scene behind it. */
  constructor(readonly canvas: HTMLCanvasElement, private profile: Profile, private mirror = false) {
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d')!;
  }

  /** Load whatever models this edit needs. Preview works without them; export waits. */
  async prepare(edit: Edit, offline = false) {
    this.offline = offline;
    const jobs: Promise<unknown>[] = [];
    if (edit.background.kind !== 'none') jobs.push((offline ? loadOfflineSegmenter() : loadSegmenter()).then((s) => { this.segmenter = s; }));
    if (edit.stickers.some((s) => s.pinned)) jobs.push(loadFace().then((f) => { this.face = f; }));
    if (edit.background.kind === 'scene') jobs.push(sceneCanvas(edit.background.id));
    if (edit.background.kind === 'custom') jobs.push(blobImage(edit.background.blob).decode());
    for (const s of edit.stickers) jobs.push((s.blob ? blobImage(s.blob) : stickerImage(s.source)).decode());
    await Promise.all(jobs);
  }

  draw(video: HTMLVideoElement, clip: Clip, edit: Edit, time: number, first: boolean, playing: boolean, selected?: string | null) {
    if (video.readyState < 2 || video.seeking) return; // keep the last frame until the new one is decoded
    this.paint({ image: video, w: video.videoWidth, h: video.videoHeight, at: video.currentTime }, clip, edit, time, first, playing, performance.now() / 1000, selected);
  }

  /** `now` drives the looping animations. Export passes video time, so they run at normal speed however fast it renders. */
  paint(frame: Frame, clip: Clip, edit: Edit, time: number, first: boolean, playing: boolean, now: number, selected?: string | null) {
    const { ctx } = this;
    if (clip.id !== this.lastClip) {
      this.lastClip = clip.id;
      this.maskState = null;
      this.hasMask = false;
      this.anchor = null;
      this.segKey = this.faceKey = '';
    }
    // After a jump the previous mask and face position belong to another moment.
    if (Math.abs(frame.at - this.lastTime) > 0.25) { this.maskState = null; this.anchor = null; }
    this.lastTime = frame.at;
    const key = clip.id + frame.at;
    const bg = edit.background;
    let src = frame.image;
    let sw = frame.w, sh = frame.h;
    if (this.mirror) {
      if (this.flipped.width !== W) { this.flipped.width = W; this.flipped.height = H; }
      const f = this.flipped.getContext('2d')!;
      f.setTransform(-1, 0, 0, 1, W, 0);
      cover(f, src, sw, sh, W, H);
      [src, sw, sh] = [this.flipped, W, H];
    }
    // Export refreshes the cutout every second frame. It is the slowest step and people barely move in 1/30 s.
    const recent = this.offline && this.hasMask && !!this.maskState && frame.at - this.maskAt < 0.05;
    const needMask = bg.kind !== 'none' && !!this.segmenter && this.segKey !== key && !recent;
    const needFace = !!this.face && this.faceKey !== key && edit.stickers.some((s) => s.pinned);
    if (needMask || needFace) {
      cover(this.small.getContext('2d', { willReadFrequently: true })!, src, sw, sh, MW, MH);
    }
    if (needMask) { this.segKey = key; this.maskAt = frame.at; this.updateMask(); }
    if (needFace) { this.faceKey = key; this.updateFace(); }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingQuality = 'high';

    if (bg.kind === 'none' || !this.hasMask) {
      cover(ctx, src, sw, sh, W, H);
    } else {
      const p = this.person.getContext('2d')!;
      p.globalCompositeOperation = 'source-over';
      p.clearRect(0, 0, W, H);
      cover(p, src, sw, sh, W, H);
      p.globalCompositeOperation = 'destination-in';
      p.imageSmoothingQuality = 'high';
      p.drawImage(this.maskCanvas, 0, 0, W, H);

      if (bg.kind === 'blur') this.drawBlur(src, sw, sh, bg.amount);
      else if (bg.kind === 'custom') {
        const img = blobImage(bg.blob);
        cover(ctx, img, img.naturalWidth, img.naturalHeight, W, H);
      } else {
        const scene = SCENES.find((s) => s.id === bg.id);
        const art = sceneCanvas.ready(bg.id);
        if (art) ctx.drawImage(art, 0, 0, W, H);
        scene?.animate?.(ctx, now);
      }
      ctx.drawImage(this.person, 0, 0);
    }

    LOOKS.find((l) => l.id === edit.look)?.apply?.(ctx, now, time);
    this.drawTitles(clip, edit, time, first, playing);
    this.boxes.clear();
    for (const s of edit.stickers) {
      if (s.clipId && s.clipId !== clip.id) continue;
      this.drawSticker(s, now, playing ? time : 9, s.id === selected);
    }
  }

  private updateMask() {
    this.segmenter!.segmentForVideo(this.small, stamp(), (result) => {
      const masks = result.confidenceMasks;
      if (!masks?.length) return;
      const m = masks[masks.length - 1].getAsFloat32Array();
      const prev = this.maskState;
      const out = this.maskPixels.data;
      const state = prev ?? new Float32Array(m.length);
      for (let i = 0; i < m.length; i++) {
        // Blend with the previous frame so the edge doesn't shimmer.
        const v = prev ? prev[i] * 0.35 + m[i] * 0.65 : m[i];
        state[i] = v;
        out[i * 4 + 3] = smooth(0.35, 0.8, v) * 255;
      }
      this.maskState = state;
      this.maskCanvas.getContext('2d')!.putImageData(this.maskPixels, 0, 0);
      this.hasMask = true;
    });
  }

  private updateFace() {
    const d = this.face!.detectForVideo(this.small, stamp()).detections[0];
    if (!d) return;
    const [r, l] = d.keypoints;
    const ax = r.x * W, ay = r.y * H, bx = l.x * W, by = l.y * H;
    const next = { x: (ax + bx) / 2, y: (ay + by) / 2, d: Math.hypot(bx - ax, by - ay), angle: Math.atan2(by - ay, bx - ax) };
    const a = this.anchor;
    const k = 0.55;
    this.anchor = a
      ? { x: a.x + (next.x - a.x) * k, y: a.y + (next.y - a.y) * k, d: a.d + (next.d - a.d) * k, angle: a.angle + (next.angle - a.angle) * k }
      : next;
  }

  /** Blur by shrinking: works in Safari too, where canvas filters are unreliable. */
  private drawBlur(src: CanvasImageSource, sw: number, sh: number, amount: number) {
    const f = 6 + amount * 34;
    const w = Math.max(10, Math.round(W / f)), h = Math.max(18, Math.round(H / f));
    if (this.tiny.width !== w) {
      this.tiny.width = w; this.tiny.height = h;
      this.tiny2.width = w * 4; this.tiny2.height = h * 4;
    }
    const m = this.tiny2.getContext('2d')!;
    const t = this.tiny.getContext('2d')!;
    // Remove the person first, then let the surrounding colours grow into the hole: no halo.
    m.globalCompositeOperation = 'source-over';
    m.clearRect(0, 0, w * 4, h * 4);
    cover(m, src, sw, sh, w * 4, h * 4);
    m.globalCompositeOperation = 'destination-out';
    m.drawImage(this.maskCanvas, 0, 0, w * 4, h * 4);
    t.imageSmoothingQuality = 'high';
    t.clearRect(0, 0, w, h);
    t.drawImage(this.tiny2, 0, 0, w, h);
    m.globalCompositeOperation = 'source-over';
    m.imageSmoothingQuality = 'high';
    m.clearRect(0, 0, w * 4, h * 4);
    // Build up opacity while it's still small: stacking full-size layers is what made this slow.
    for (let i = 0; i < 4; i++) m.drawImage(this.tiny, 0, 0, w * 4, h * 4);
    cover(this.ctx, src, sw, sh, W, H);
    this.ctx.imageSmoothingQuality = 'medium';
    this.ctx.drawImage(this.tiny2, 0, 0, W, H);
    this.ctx.imageSmoothingQuality = 'high';
  }

  private drawSticker(s: Sticker, now: number, time: number, selected: boolean) {
    const img = s.blob ? blobImage(s.blob) : stickerImage(s.source);
    if (!img.complete || !img.naturalWidth) return;
    let cx = s.x * W, cy = s.y * H, w = s.size * W, angle = (s.rotation * Math.PI) / 180;
    if (s.pinned) {
      const a = this.anchor;
      if (!a) return;
      const c = Math.cos(a.angle), n = Math.sin(a.angle);
      cx = a.x + (s.faceX * c - s.faceY * n) * a.d;
      cy = a.y + (s.faceX * n + s.faceY * c) * a.d;
      w = s.faceSize * a.d;
      angle += a.angle;
    }
    const h = (w * img.naturalHeight) / img.naturalWidth;
    this.boxes.set(s.id, { cx, cy, w, h, angle });

    let scale = time < 0.45 ? Math.max(0, backOut(time / 0.45)) : 1;
    let dy = 0;
    const phase = now * 2.6 + s.id.charCodeAt(0);
    let turn = angle;
    if (s.motion === 'bob') dy = Math.sin(phase) * w * 0.045;
    if (s.motion === 'wiggle') turn += Math.sin(phase * 2) * 0.12;
    if (s.motion === 'pulse') scale *= 1 + Math.sin(phase * 1.6) * 0.06;
    if (s.motion === 'spin') turn += now * 1.4;

    const { ctx } = this;
    ctx.save();
    ctx.translate(cx, cy + dy);
    ctx.rotate(turn);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();

    if (selected) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 17, 0, 7);
      ctx.fillStyle = '#3a84e9';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawTitles(clip: Clip, edit: Edit, time: number, first: boolean, playing: boolean) {
    const { ctx } = this;
    const show = (from: number, to: number) =>
      time < from || time > to ? 0 : playing ? Math.min(smooth(from, from + 0.35, time), 1 - smooth(to - 0.3, to, time)) : 1;

    // On a short first clip, the question makes way early so the name tag still gets its turn.
    const length = clip.trimOut - clip.trimIn;
    const tag = first && edit.nameTag;
    const hasQuestion = edit.titles !== 'none' && !!clip.question;
    const questionEnd = tag && length < 7 ? Math.min(3.4, length * 0.5) : 3.4;
    const q = hasQuestion ? show(0, questionEnd) : 0;
    if (q > 0) {
      ctx.save();
      ctx.globalAlpha = q;
      ctx.translate(0, (1 - q) * 40);
      ctx.textBaseline = 'alphabetic';
      if (edit.titles === 'bubble') {
        ctx.font = "600 34px 'Inter Variable', system-ui, sans-serif";
        const lines = wrap(ctx, clip.question, 500);
        const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60;
        const h = lines.length * 44 + 42;
        const y = 1170 - h;
        ctx.fillStyle = '#3a84e9';
        ctx.beginPath();
        ctx.roundRect(44, y, w, h, 34);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(52, y + h - 40);
        ctx.quadraticCurveTo(52, y + h + 2, 26, y + h + 6);
        ctx.quadraticCurveTo(62, y + h + 8, 84, y + h - 8);
        ctx.fill();
        ctx.fillStyle = '#fff';
        lines.forEach((l, i) => ctx.fillText(l, 74, y + 56 + i * 44));
      } else {
        const g = ctx.createLinearGradient(0, 820, 0, H);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,.82)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 780, W, H - 780 + 40);
        ctx.font = "800 62px 'Inter Variable', system-ui, sans-serif";
        ctx.letterSpacing = '-2px';
        const lines = wrap(ctx, clip.question, 620);
        ctx.fillStyle = '#fff';
        lines.forEach((l, i) => ctx.fillText(l, 50, 1190 - (lines.length - 1 - i) * 66));
        ctx.letterSpacing = '0px';
      }
      ctx.restore();
    }

    const start = hasQuestion ? questionEnd + 0.1 : 0.3;
    const n = tag ? show(start, Math.max(start + 0.7, Math.min(start + 4, length))) : 0;
    if (n > 0) {
      ctx.save();
      ctx.globalAlpha = n;
      ctx.translate((1 - n) * -50, 0);
      ctx.font = "700 40px 'Inter Variable', system-ui, sans-serif";
      const nameW = ctx.measureText(this.profile.name).width;
      ctx.font = "500 27px 'Inter Variable', system-ui, sans-serif";
      const w = Math.max(nameW, ctx.measureText(this.profile.role).width) + 60;
      ctx.fillStyle = 'rgba(9,9,11,.82)';
      ctx.beginPath();
      ctx.roundRect(44, 1050, w, 122, 20);
      ctx.fill();
      ctx.fillStyle = '#c9ccd1';
      ctx.fillText(this.profile.role, 74, 1144);
      ctx.fillStyle = '#fff';
      ctx.font = "700 40px 'Inter Variable', system-ui, sans-serif";
      ctx.fillText(this.profile.name, 74, 1103);
      ctx.restore();
    }
  }
}

function wrap(ctx: Ctx, text: string, max: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
}
