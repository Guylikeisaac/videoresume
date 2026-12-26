import { Compositor } from './compositor';
import { Player, totalLength } from './player';
import { chaptersOf } from '../chapters';
import { faceFinder } from './faces';
import { fastExport } from './fastExport';
import type { Clip, Edit, FinishedVideo, Profile } from '../types';

const pick = (types: string[]) => types.find((t) => MediaRecorder.isTypeSupported(t));

/** Raw takes: WebM where possible, MP4 on Safari. */
export const takeType = () => pick(['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']);
/** Final video: MP4 first, because recruiters open it anywhere. */
const finalType = () => pick(['video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']);

/** Fast where the browser can encode directly, otherwise in real time. `slow` says which one is running. */
export async function exportVideo(
  canvas: HTMLCanvasElement, clips: Clip[], edit: Edit, profile: Profile,
  onProgress: (p: number, slow: boolean) => void, signal: AbortSignal,
): Promise<FinishedVideo> {
  try {
    const video = await fastExport(canvas, clips, edit, profile, (p) => onProgress(p, false), signal);
    if (video) return video;
  } catch (e) {
    if (signal.aborted) throw e;
    console.warn('Fast export failed, recording in real time instead', e);
  }
  onProgress(0, true);
  return recordExport(canvas, clips, edit, profile, (p) => onProgress(p, true), signal);
}

/** Plays the edit into a recorder. Pauses itself if the tab is hidden. */
async function recordExport(
  canvas: HTMLCanvasElement, clips: Clip[], edit: Edit, profile: Profile,
  onProgress: (p: number) => void, signal: AbortSignal,
): Promise<FinishedVideo> {
  const comp = new Compositor(canvas, profile);
  const player = new Player(comp);
  const audio = new AudioContext();
  let onVisible: (() => void) | undefined;
  try {
    await comp.prepare(edit);
    player.edit = edit;
    await player.setClips(clips);
    await audio.resume();
    const out = audio.createMediaStreamDestination();
    for (const el of player.els.values()) audio.createMediaElementSource(el).connect(out);
    await new Promise((r) => setTimeout(r, 250)); // first frame painted, cutout settled
    signal.throwIfAborted();

    const duration = totalLength(clips);
    const chapters = chaptersOf(clips);
    const findFace = await faceFinder(canvas, chapters);
    const stream = canvas.captureStream(30);
    out.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    // 4 Mbps keeps a full 3-minute video under the 100 MB profile limit.
    const rec = new MediaRecorder(stream, { mimeType: finalType(), videoBitsPerSecond: 4_000_000, audioBitsPerSecond: 128_000 });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    let poster: Blob | null = null;
    let posterAsked = false;

    await new Promise<void>((resolve, reject) => {
      const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
      rec.onstop = () => (signal.aborted ? reject(signal.reason) : resolve());
      rec.onerror = () => reject(new Error('The browser could not encode the video'));
      signal.addEventListener('abort', stop, { once: true });
      player.onEnd = stop;
      player.onTime = (t) => {
        onProgress(Math.min(1, t / duration));
        findFace(t);
        if (!posterAsked && t > Math.min(4, duration * 0.5)) {
          posterAsked = true;
          canvas.toBlob((b) => { poster = b; }, 'image/jpeg', 0.85);
        }
      };
      onVisible = () => {
        if (rec.state === 'inactive') return;
        if (document.hidden) { player.pause(); rec.pause(); } else { rec.resume(); void player.play(); }
      };
      document.addEventListener('visibilitychange', onVisible);
      rec.start(1000);
      void player.play();
    });
    return { blob: new Blob(parts, { type: rec.mimeType.split(';')[0] }), poster, duration, chapters };
  } finally {
    if (onVisible) document.removeEventListener('visibilitychange', onVisible);
    player.destroy();
    void audio.close();
  }
}
