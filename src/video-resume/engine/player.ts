import type { Clip, Edit } from '../types';
import type { Compositor } from './compositor';

const until = (el: HTMLElement, event: string, ms: number) =>
  new Promise<void>((r) => {
    const done = () => { clearTimeout(t); el.removeEventListener(event, done); r(); };
    const t = setTimeout(done, ms);
    el.addEventListener(event, done);
  });

export const totalLength = (clips: Clip[]) => clips.reduce((n, c) => n + c.trimOut - c.trimIn, 0);

/** MediaRecorder files often report an infinite duration until they are scanned to the end. */
export async function openVideo(blob: Blob) {
  const el = document.createElement('video');
  el.playsInline = true;
  el.preload = 'auto';
  el.src = URL.createObjectURL(blob);
  if (el.readyState < 1) await until(el, 'loadedmetadata', 8000);
  if (!el.videoWidth) throw new Error('This file has no video the browser can read');
  if (!Number.isFinite(el.duration)) {
    el.currentTime = 1e7;
    for (let i = 0; i < 20 && !Number.isFinite(el.duration); i++) await until(el, 'durationchange', 150);
  }
  return el;
}

/** Plays trimmed clips back to back and paints every frame through the compositor. */
export class Player {
  playing = false;
  index = 0;
  clips: Clip[] = [];
  readonly els = new Map<string, HTMLVideoElement>();
  edit!: Edit;
  selected: string | null = null;
  onTime?: (time: number, index: number) => void;
  onEnd?: () => void;
  private raf = 0;
  private dead = false;
  private lastReport = -1;

  constructor(readonly comp: Compositor) {}

  async setClips(clips: Clip[]) {
    const currentId = this.clips[this.index]?.id;
    await Promise.all(clips.map(async (c) => {
      if (this.els.has(c.id)) return;
      const el = await openVideo(c.blob);
      if (this.dead) { this.release(el); return; }
      this.els.set(c.id, el);
      el.currentTime = c.trimIn;
      await until(el, 'seeked', 2000);
    }));
    if (this.dead) return;
    for (const [id, el] of this.els) if (!clips.some((c) => c.id === id)) { this.release(el); this.els.delete(id); }
    this.clips = clips;
    this.index = Math.max(0, clips.findIndex((c) => c.id === currentId));
    if (!this.raf) this.loop();
  }

  get time() {
    const c = this.clips[this.index];
    const el = c && this.els.get(c.id);
    if (!el) return 0;
    return totalLength(this.clips.slice(0, this.index)) + Math.max(0, el.currentTime - c.trimIn);
  }

  async play() {
    if (!this.clips.length) return;
    if (this.time >= totalLength(this.clips) - 0.08) await this.seek(0);
    this.playing = true;
    await this.current()?.play().catch(() => { this.playing = false; });
  }

  pause() {
    this.playing = false;
    this.current()?.pause();
  }

  async seek(t: number) {
    let i = 0;
    while (i < this.clips.length - 1 && t >= this.clips[i].trimOut - this.clips[i].trimIn) {
      t -= this.clips[i].trimOut - this.clips[i].trimIn;
      i++;
    }
    if (i !== this.index) this.current()?.pause();
    this.index = i;
    const el = this.current();
    if (!el) return;
    el.currentTime = Math.min(this.clips[i].trimOut, this.clips[i].trimIn + t);
    if (this.playing) void el.play().catch(() => {});
    await until(el, 'seeked', 1500);
  }

  current() {
    const c = this.clips[this.index];
    return c && this.els.get(c.id);
  }

  private loop = () => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    const clip = this.clips[this.index];
    const el = this.current();
    if (!clip || !el) return;
    if (this.playing && (el.currentTime >= clip.trimOut - 0.02 || el.ended)) {
      el.pause();
      if (this.index < this.clips.length - 1) {
        this.index++;
        const next = this.current()!;
        const c = this.clips[this.index];
        if (Math.abs(next.currentTime - c.trimIn) > 0.05) next.currentTime = c.trimIn;
        void next.play().catch(() => {});
      } else {
        this.playing = false;
        this.report();
        this.onEnd?.();
      }
      return;
    }
    this.comp.draw(el, clip, this.edit, el.currentTime - clip.trimIn, this.index === 0, this.playing, this.selected);
    this.report();
  };

  private report() {
    const t = this.time + this.index * 1000 + (this.playing ? 0.001 : 0);
    if (Math.abs(t - this.lastReport) < 0.0005) return;
    this.lastReport = t;
    this.onTime?.(this.time, this.index);
  }

  private release(el: HTMLVideoElement) {
    el.pause();
    URL.revokeObjectURL(el.src);
    el.removeAttribute('src');
    el.load();
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    for (const el of this.els.values()) this.release(el);
    this.els.clear();
  }
}
