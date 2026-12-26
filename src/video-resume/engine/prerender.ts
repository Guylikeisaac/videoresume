import { fastExport } from './fastExport';
import { H, W, type Clip, type Edit, type FinishedVideo, type Profile } from '../types';

interface Job {
  clips: Clip[];
  edit: Edit;
  canvas: HTMLCanvasElement;
  abort: AbortController;
  progress: number;
  video: Promise<FinishedVideo | null>;
}

/** Renders the current edit ahead of time while the editor is idle, so "Finish video" has little or nothing left to do. */
export class Prerender {
  private job: Job | null = null;
  private unsupported = false;
  private paused = false;
  private resume: (() => void)[] = [];
  private watch: ((p: number, canvas: HTMLCanvasElement) => void) | null = null;

  matches(clips: Clip[], edit: Edit) { return !!this.job && this.job.clips === clips && this.job.edit === edit; }

  start(clips: Clip[], edit: Edit, profile: Profile) {
    if (this.unsupported || this.matches(clips, edit)) return;
    this.cancel();
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const job: Job = { clips, edit, canvas, abort: new AbortController(), progress: 0, video: Promise.resolve(null) };
    this.job = job;
    job.video = fastExport(canvas, clips, edit, profile, (p) => { job.progress = p; if (this.job === job) this.watch?.(p, canvas); }, job.abort.signal,
      async () => { if (this.paused && !job.abort.signal.aborted) await new Promise<void>((r) => this.resume.push(r)); })
      .then((v) => { if (!v) this.unsupported = true; return v; })
      .catch((e) => {
        if (!job.abort.signal.aborted) console.warn('Background render failed', e);
        if (this.job === job) this.job = null;
        return null;
      });
  }

  /** The preview needs the machine while it plays. */
  pause(on: boolean) {
    this.paused = on;
    if (!on) this.resume.splice(0).forEach((r) => r());
  }

  /** Follow the matching render to its end. null = there is none, render normally. */
  take(clips: Clip[], edit: Edit, onProgress: (p: number, canvas: HTMLCanvasElement) => void) {
    if (!this.matches(clips, edit)) { this.cancel(); return null; }
    this.watch = onProgress;
    this.pause(false);
    onProgress(this.job!.progress, this.job!.canvas);
    return this.job!.video;
  }

  release() { this.watch = null; }

  cancel() {
    this.job?.abort.abort();
    this.job = null;
    this.watch = null;
    this.resume.splice(0).forEach((r) => r());
  }
}
