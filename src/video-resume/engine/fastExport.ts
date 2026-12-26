import type { InputAudioTrack } from 'mediabunny';
import { Compositor } from './compositor';
import { faceFinder } from './faces';
import { totalLength } from './player';
import { chaptersOf } from '../chapters';
import { H, W, type Clip, type Edit, type FinishedVideo, type Profile } from '../types';

const FPS = 30;
const RATE = 48000;

/** Let clicks and paints through. Unlike a timer, this isn't slowed down in a background tab. */
const breathe = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

/** Decodes, paints and encodes frame by frame, as fast as the machine allows. Returns null when this browser can't. */
export async function fastExport(
  canvas: HTMLCanvasElement, clips: Clip[], edit: Edit, profile: Profile,
  onProgress: (p: number) => void, signal: AbortSignal,
  /** Resolves when it is fine to carry on. Lets a background render step aside for the preview. */
  hold?: () => Promise<void>,
): Promise<FinishedVideo | null> {
  if (!('VideoEncoder' in window) || !('AudioEncoder' in window)) return null;
  const mb = await import('mediabunny');
  const video = { bitrate: 4_000_000 }, sound = { numberOfChannels: 2, sampleRate: RATE, bitrate: 128_000 };
  if (!(await mb.canEncodeVideo('avc', { width: W, height: H, ...video })) || !(await mb.canEncodeAudio('aac', sound))) return null;

  // One input per recording: the two halves of a split clip share theirs.
  const inputs = new Map(clips.map((c) => [c.blob, new mb.Input({ source: new mb.BlobSource(c.blob), formats: mb.ALL_FORMATS })]));
  let output: InstanceType<typeof mb.Output> | undefined;
  try {
    const sources = [];
    for (const clip of clips) {
      const input = inputs.get(clip.blob)!;
      const picture = await input.getPrimaryVideoTrack();
      const audio: InputAudioTrack | null = await input.getPrimaryAudioTrack();
      if (!picture || !(await picture.canDecode()) || (audio && !(await audio.canDecode()))) return null;
      sources.push({ clip, audio, firstFrame: await picture.getFirstTimestamp(), sink: new mb.CanvasSink(picture, { width: W, height: H, fit: 'cover', poolSize: 2 }) });
    }

    const comp = new Compositor(canvas, profile);
    await comp.prepare(edit, true);
    const duration = totalLength(clips);
    const chapters = chaptersOf(clips);
    const findFace = await faceFinder(canvas, chapters);
    signal.throwIfAborted();

    const target = new mb.BufferTarget();
    output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const pictures = new mb.CanvasSource(canvas, { codec: 'avc', ...video });
    const audioOut = new mb.AudioBufferSource({ codec: 'aac', bitrate: sound.bitrate });
    output.addVideoTrack(pictures, { frameRate: FPS });
    output.addAudioTrack(audioOut);
    await output.start();

    // Lay every clip's sound on one timeline first. This takes a moment, not minutes.
    const mix = new OfflineAudioContext(2, Math.ceil(duration * RATE), RATE);
    for (const [i, { clip, audio }] of sources.entries()) {
      if (!audio) continue;
      for await (const { buffer, timestamp } of new mb.AudioBufferSink(audio).buffers(clip.trimIn, clip.trimOut)) {
        signal.throwIfAborted();
        const skip = Math.max(0, clip.trimIn - timestamp);
        const length = Math.min(buffer.duration - skip, clip.trimOut - timestamp - skip);
        if (length <= 0) continue;
        const node = mix.createBufferSource();
        node.buffer = buffer;
        node.connect(mix.destination);
        node.start(chapters[i].start + timestamp + skip - clip.trimIn, skip, length);
      }
    }
    const soundDone = audioOut.add(await mix.startRendering()).then(() => audioOut.close());
    soundDone.catch(() => {});

    const frames = Math.max(1, Math.round(duration * FPS));
    const posterAt = Math.floor(Math.min(4, duration * 0.5) * FPS);
    let poster: Blob | null = null;
    let n = 0;
    let rested = performance.now();
    for (const [i, { clip, sink, firstFrame }] of sources.entries()) {
      const { start, end } = chapters[i];
      const times: number[] = [];
      const last = i === sources.length - 1 ? frames : Math.min(frames, Math.ceil(end * FPS));
      for (let k = n; k < last; k++) times.push(Math.max(firstFrame, clip.trimIn + k / FPS - start));
      for await (const shot of sink.canvasesAtTimestamps(times)) {
        signal.throwIfAborted();
        const t = n / FPS;
        if (shot) comp.paint({ image: shot.canvas, w: W, h: H, at: shot.timestamp }, clip, edit, Math.max(0, t - start), i === 0, true, t);
        findFace(t);
        await pictures.add(t, 1 / FPS);
        if (n === posterAt) poster = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
        n++;
        if (performance.now() - rested > 60) { onProgress(n / frames); await breathe(); await hold?.(); rested = performance.now(); }
      }
    }
    pictures.close();
    await soundDone;
    await output.finalize();
    signal.throwIfAborted();
    onProgress(1);
    return { blob: new Blob([target.buffer!], { type: 'video/mp4' }), poster, duration, chapters };
  } catch (e) {
    if (output && output.state !== 'finalized') await output.cancel().catch(() => {});
    throw e;
  } finally {
    inputs.forEach((input) => input.dispose());
  }
}
