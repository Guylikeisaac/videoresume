import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Circle, Download, LoaderCircle, Pause, Pencil, Play, RotateCcw, ScanFace, Shuffle, Sun, Upload, UserRound, Video, X } from 'lucide-react';
import { EditCanvas } from './EditCanvas';
import { Backgrounds, EditPanel } from './EditPanel';
import { Asked, Source } from './Highlight';
import { LiveBackground } from './LiveBackground';
import { Island, Phone, type IslandMode } from './Phone';
import type { Guide, Question } from './data/questions';
import { focusOf } from './chapters';
import { exportVideo, takeType } from './engine/export';
import { Prerender } from './engine/prerender';
import { checkFraming, type Framing } from './engine/framing';
import { openVideo, totalLength, type Player } from './engine/player';
import { loadFace, loadSegmenter } from './engine/vision';
import { loadDraft, saveDraft } from './store';
import { CLIP_LIMIT, H, TOTAL_LIMIT, W, clock, emptyEdit, uid, type Clip, type Edit, type FinishedVideo, type Profile, type Sticker } from './types';
import './studio.css';

type Phase = 'arrive' | 'prime' | 'frame' | 'setup' | 'ask' | 'count' | 'rec' | 'review' | 'edit' | 'render' | 'done';

interface Props {
  profile: Profile;
  /** Questions written from this person's profile: `buildGuide(facts)`. Keep the same object between renders. */
  guide: Guide;
  /** Start in the editor with this video instead of the camera. */
  upload?: File | null;
  /** The card the finished video flies into. */
  target?: () => HTMLElement | null;
  onSave: (video: FinishedVideo) => void | Promise<void>;
  onClose: () => void;
}

const NO_FRAME: Framing = { face: false, shoulders: false, light: false, hint: 'Looking for your face' };
/** Also recognises clips from older drafts, by the part of the profile they cover. */
const isAnswer = (x: Question, c: Clip) => c.questionId === x.id || (!!c.question && x.prompts.some((p) => p.focus === focusOf(c) || p.focus.split(':')[0] === focusOf(c)));
const LIVE: Phase[] = ['frame', 'setup', 'ask', 'count', 'rec'];

function cameraMessage(e: unknown) {
  const name = (e as DOMException)?.name;
  if (name === 'NotAllowedError') return 'Camera access is blocked. Allow camera and microphone in your browser’s address bar, then try again.';
  if (name === 'NotFoundError') return 'No camera or microphone found. Plug one in, or upload a video instead.';
  if (name === 'NotReadableError') return 'Another app is using your camera. Close it, then try again.';
  return 'The camera didn’t start. Try again, or upload a video instead.';
}

export function VideoResumeStudio({ profile, guide, upload, target, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const liveVideo = useRef<HTMLVideoElement>(null);
  const takeVideo = useRef<HTMLVideoElement>(null);
  const renderCanvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<Player | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const abort = useRef<AbortController | null>(null);
  const ahead = useRef<Prerender>(null!);
  ahead.current ??= new Prerender();
  const gone = useRef(false);
  const history = useRef<Edit[]>([]);
  const lastKey = useRef({ key: '', at: 0 });
  const uploadStarted = useRef(false);

  const [phase, setPhase] = useState<Phase>('arrive');
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const [framing, setFraming] = useState<Framing>(NO_FRAME);
  const [q, setQ] = useState(0);
  const [variant, setVariant] = useState<Record<string, number>>({});
  const [count, setCount] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [point, setPoint] = useState(0);
  const cues = useRef<number[]>([]);
  const recStart = useRef(0);
  const [take, setTake] = useState<{ blob: Blob; url: string; duration: number } | null>(null);
  const [clips, setClips] = useState<Clip[]>([]);
  const [edit, setEdit] = useState<Edit>(emptyEdit);
  const [selected, setSelected] = useState<string | null>(null);
  const [transport, setTransport] = useState({ time: 0, index: 0, playing: false });
  const [effects, setEffects] = useState<'ready' | 'loading' | 'error'>('ready');
  const [progress, setProgress] = useState(0);
  const [slow, setSlow] = useState(false);
  const [result, setResult] = useState<(FinishedVideo & { url: string }) | null>(null);
  const [saving, setSaving] = useState(false);

  const QUESTIONS = guide.questions;
  const question = QUESTIONS[q];
  const prompt = question.prompts[(variant[question.id] ?? 0) % question.prompts.length];
  const length = useMemo(() => totalLength(clips), [clips]);
  const answered = (x: Question) => clips.some((c) => isAnswer(x, c));
  const previous = clips.find((c) => isAnswer(question, c));
  /** Seconds this answer may take, so the whole video stays within the limit. */
  const limit = Math.min(CLIP_LIMIT, TOTAL_LIMIT - length + (previous ? previous.trimOut - previous.trimIn : 0));

  /* ----- lifecycle ----- */

  const stopCamera = useCallback(() => {
    if (recorder.current && recorder.current.state !== 'inactive') { recorder.current.onstop = null; recorder.current.stop(); }
    recorder.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    gone.current = false;
    dialog.current!.showModal();
    void loadDraft().then((d) => {
      if (d?.clips.length) { setClips(d.clips); setEdit(d.edit); }
    }).catch(() => {}).finally(() => setLoaded(true));
    // Warm up the models while the phone is flying in.
    void loadFace().catch(() => {});
    void loadSegmenter().catch(() => {});
    return () => { gone.current = true; abort.current?.abort(); ahead.current.cancel(); stopCamera(); };
  }, [stopCamera]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => void saveDraft({ clips, edit }).catch(() => {}), 500);
    return () => clearTimeout(t);
  }, [clips, edit, loaded]);

  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  useEffect(() => {
    if (LIVE.includes(phase) && liveVideo.current && liveVideo.current.srcObject !== stream.current) {
      liveVideo.current.srcObject = stream.current;
      void liveVideo.current.play().catch(() => {});
    }
    if (!LIVE.includes(phase) && phase !== 'review') stopCamera();
    if (phase !== 'arrive') dialog.current?.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
  }, [phase, stopCamera]);

  const arrived = () => {
    if (phase !== 'arrive') return;
    if (upload && !uploadStarted.current) { uploadStarted.current = true; setPhase('prime'); void addUpload(upload); return; }
    setPhase(clips.length ? 'edit' : 'prime');
  };

  const close = () => {
    abort.current?.abort();
    stopCamera();
    // Don't lose the last half second of edits.
    if (loaded) void saveDraft({ clips, edit }).catch(() => {});
    onClose();
  };

  /* ----- camera ----- */

  const openCamera = async (next: Phase) => {
    setError('');
    setStarting(true);
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('unsupported');
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      if (gone.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s;
      s.getVideoTracks()[0].onended = () => {
        if (!gone.current && stream.current === s) { stopCamera(); setError('The camera was disconnected. Reconnect it and try again.'); setPhase('prime'); }
      };
      setFraming(NO_FRAME);
      setPhase(next);
    } catch (e) {
      setError(cameraMessage(e));
      setPhase('prime');
    } finally {
      setStarting(false);
    }
  };

  // Face first, then shoulders, then hold still. During a take it only nudges.
  useEffect(() => {
    if (phase !== 'frame' && phase !== 'rec') return;
    let stop = false;
    let good = 0;
    let timer = 0;
    void (async () => {
      // Start with the face; shoulders join as soon as their model has loaded.
      let face: Awaited<ReturnType<typeof loadFace>>;
      let outline: Awaited<ReturnType<typeof loadSegmenter>> | null = null;
      try {
        const later = loadSegmenter().then((s) => { outline = s; });
        later.catch(() => { if (!stop && phase === 'frame') setFraming({ ...NO_FRAME, hint: 'Shoulder check unavailable. Line up by eye.' }); stop = true; });
        face = await loadFace();
      } catch {
        if (!stop && phase === 'frame') setFraming({ ...NO_FRAME, hint: 'Frame check unavailable. Line up by eye.' });
        return;
      }
      const tick = () => {
        if (stop) return;
        const v = liveVideo.current;
        if (v && v.readyState >= 2) {
          const f = checkFraming(v, face, outline);
          setFraming(f);
          const now = performance.now();
          if (!f.face || !f.shoulders) good = 0;
          else if (!good) good = now;
          // Low light is a warning, not a wall: it only takes a bit longer to pass.
          else if (phase === 'frame' && now - good > (f.light ? 1300 : 3500)) { setPhase('setup'); return; }
        }
        timer = window.setTimeout(tick, phase === 'frame' ? 110 : 600);
      };
      tick();
    })();
    return () => { stop = true; clearTimeout(timer); };
  }, [phase]);

  /* ----- recording ----- */

  useEffect(() => {
    if (phase !== 'count') return;
    setCount(3);
    let n = 3;
    const t = setInterval(() => { n -= 1; if (n > 0) setCount(n); else { clearInterval(t); startTake(); } }, 800);
    return () => clearInterval(t);
  }, [phase]);

  const startTake = () => {
    if (!stream.current) return;
    const rec = new MediaRecorder(stream.current, { mimeType: takeType(), videoBitsPerSecond: 8_000_000 });
    const parts: Blob[] = [];
    let begun = performance.now();
    rec.onstart = () => { begun = performance.now(); };
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(parts, { type: rec.mimeType });
      setTake({ blob, url: URL.createObjectURL(blob), duration: Math.min(limit, (performance.now() - begun) / 1000) });
      setPhase('review');
    };
    recorder.current = rec;
    rec.start(500);
    recStart.current = performance.now();
    cues.current = [0];
    setPoint(0);
    setElapsed(0);
    setPhase('rec');
  };

  const nextPoint = () => {
    if (point >= prompt.hints.length - 1) return;
    cues.current.push((performance.now() - recStart.current) / 1000);
    setPoint(point + 1);
  };
  const stopTake = () => { if (recorder.current?.state === 'recording') recorder.current.stop(); };

  useEffect(() => {
    if (phase !== 'rec') return;
    const start = performance.now();
    const t = setInterval(() => {
      const s = (performance.now() - start) / 1000;
      setElapsed(Math.min(limit, s));
      if (s >= limit) stopTake();
    }, 100);
    return () => clearInterval(t);
  }, [phase]);

  const nextQuestion = (list: Clip[]) => {
    const order = QUESTIONS.map((_, i) => (q + 1 + i) % QUESTIONS.length);
    return order.find((i) => !list.some((c) => isAnswer(QUESTIONS[i], c)));
  };

  const keepTake = async () => {
    if (!take) return;
    let duration = take.duration;
    try { const el = await openVideo(take.blob); if (Number.isFinite(el.duration)) duration = el.duration; URL.revokeObjectURL(el.src); } catch { /* the measured length is close enough */ }
    const old = previous;
    const clip: Clip = { id: uid(), questionId: question.id, tag: prompt.tag ?? question.tag, question: prompt.text, focus: prompt.focus, cues: cues.current.length > 1 ? cues.current : undefined, blob: take.blob, duration, trimIn: 0, trimOut: duration };
    const list = old ? clips.map((c) => (c === old ? clip : c)) : [...clips, clip];
    if (old) setEdit((e) => ({ ...e, stickers: e.stickers.map((s) => (s.clipId === old.id ? { ...s, clipId: clip.id } : s)) }));
    setClips(list);
    setTake(null);
    const n = nextQuestion(list);
    if (old || n === undefined || TOTAL_LIMIT - totalLength(list) < 5) setPhase('edit');
    else { setQ(n); setPhase('ask'); }
  };

  const skip = () => {
    const pool = QUESTIONS.map((_, i) => (q + 1 + i) % QUESTIONS.length).filter((i) => i !== q && !answered(QUESTIONS[i]));
    if (pool.length) setQ(pool[0]);
  };

  const goTo = (i: number) => { setQ(i); if (phase === 'review') { setTake(null); setPhase('ask'); } };

  const addUpload = async (f: File) => {
    setError('');
    if (f.size > 100 * 1024 * 1024) { setError('That video is over 100 MB. Pick a smaller file.'); return; }
    setStarting(true);
    try {
      const el = await openVideo(f);
      const duration = el.duration;
      URL.revokeObjectURL(el.src);
      const room = TOTAL_LIMIT - length;
      if (room < 1) throw new Error('You’re at the 3 minute limit. Trim or delete a clip first.');
      const clip: Clip = { id: uid(), questionId: 'upload-' + uid(), tag: 'Uploaded clip', question: '', blob: f, duration, trimIn: 0, trimOut: Math.min(duration, room) };
      if (gone.current) return;
      setClips((c) => [...c, clip]);
      setPhase('edit');
    } catch (e) {
      setError((e as Error).message);
      setPhase((p) => (p === 'edit' ? p : 'prime'));
    } finally { setStarting(false); }
  };

  /* ----- editing ----- */

  const change = (patch: Partial<Edit>, key = '') => {
    const now = Date.now();
    // One slider drag or sticker move is one undo step.
    if (!key || key !== lastKey.current.key || now - lastKey.current.at > 700) history.current = [...history.current.slice(-39), edit];
    lastKey.current = { key, at: now };
    setEdit((e) => ({ ...e, ...patch }));
  };
  const undo = () => { const prev = history.current.pop(); if (prev) { setEdit(prev); setSelected(null); lastKey.current.key = ''; } };
  const patchSticker = (id: string, patch: Partial<Sticker>) =>
    change({ stickers: edit.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)) }, id + Object.keys(patch).join());
  const removeSticker = (id: string) => { change({ stickers: edit.stickers.filter((s) => s.id !== id) }); setSelected(null); };

  const changeClips = (list: Clip[], jump?: { index: number; at: number }) => {
    setClips(list);
    if (!list.length) { setEdit((e) => ({ ...e, stickers: e.stickers.filter((s) => !s.clipId) })); setPhase('prime'); return; }
    if (jump && player.current) {
      player.current.pause();
      player.current.clips = list;
      void player.current.seek(totalLength(list.slice(0, jump.index)) + jump.at);
    }
  };

  const toggle = () => { const p = player.current; if (!p) return; if (p.playing) p.pause(); else { setSelected(null); void p.play(); } setTransport((t) => ({ ...t, playing: p.playing })); };

  const finish = () => {
    if (length > TOTAL_LIMIT + 0.5) { setError(`Your video is ${clock(length)}. Trim it to 3:00 or less.`); return; }
    setError('');
    setSelected(null);
    setProgress(0);
    setPhase('render');
  };

  // Get a head start on the final video whenever the editor goes quiet.
  useEffect(() => {
    if (phase === 'render' || phase === 'done') return;
    if (phase !== 'edit' || !ahead.current.matches(clips, edit)) ahead.current.cancel();
    if (phase !== 'edit' || !clips.length || length > TOTAL_LIMIT + 0.5) return;
    const t = setTimeout(() => ahead.current.start(clips, edit, profile), 1500);
    return () => clearTimeout(t);
  }, [phase, clips, edit, length]);
  useEffect(() => { ahead.current.pause(phase === 'edit' && transport.playing); }, [phase, transport.playing]);

  useEffect(() => {
    if (phase !== 'render') return;
    const ctl = new AbortController();
    abort.current = ctl;
    const canvas = renderCanvas.current!;
    canvas.width = W;
    canvas.height = H;
    const started = ahead.current.take(clips, edit, (p, picture) => { setProgress(p); setSlow(false); canvas.getContext('2d')!.drawImage(picture, 0, 0); });
    const work = (async () => {
      const ready = await started;
      ctl.signal.throwIfAborted();
      return ready ?? exportVideo(canvas, clips, edit, profile, (p, s) => { setProgress(p); setSlow(s); }, ctl.signal);
    })();
    work.then(
      (v) => { if (!ctl.signal.aborted) { setResult({ ...v, url: URL.createObjectURL(v.blob) }); setPhase('done'); } },
      (e: Error) => { if (gone.current || ctl.signal.aborted) return; setError('The video couldn’t be finished. ' + e.message); setPhase('edit'); },
    );
    return () => { ctl.abort(); ahead.current.release(); };
  }, [phase]);

  const save = async () => {
    if (!result) return;
    setSaving(true);
    try { await onSave({ blob: result.blob, poster: result.poster, duration: result.duration, chapters: result.chapters }); } catch {
      setSaving(false);
      setError('Couldn’t save to your profile. Download the video so you don’t lose it, then try again.');
      return;
    }
    const card = target?.();
    const phone = stage.current?.querySelector<HTMLElement>('.vr-phone');
    if (card && phone && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      card.scrollIntoView({ block: 'center' });
      const a = phone.getBoundingClientRect(), b = card.getBoundingClientRect();
      stage.current!.dataset.leaving = '';
      const s = Math.min(b.width / a.width, b.height / a.height);
      await phone.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.8 }, { transform: `translate(${b.x + b.width / 2 - a.x - a.width / 2}px, ${b.y + b.height / 2 - a.y - a.height / 2}px) scale(${s})`, opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' }).finished;
    }
    onClose();
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = `${profile.name.toLowerCase().replace(/\s+/g, '-')}-video-resume.${result.blob.type.includes('mp4') ? 'mp4' : 'webm'}`;
    a.click();
  };

  /* ----- what the island says ----- */

  let mode: IslandMode = 'idle';
  let tone: 'good' | 'warn' | 'live' | undefined;
  let island: React.ReactNode = null;
  if (phase === 'frame') {
    const ok = framing.face && framing.shoulders;
    mode = 'status'; tone = ok ? 'good' : undefined;
    island = <div className="vr-status">{ok ? <Check size={17} aria-hidden /> : <ScanFace size={17} aria-hidden />}{framing.hint}</div>;
  } else if (phase === 'ask') {
    mode = 'card';
    island = (
      <div className="vr-question" key={prompt.text}>
        <p className="vr-tag">{prompt.tag ?? question.tag}<span>{q + 1} of {QUESTIONS.length}</span></p>
        <h2><Asked prompt={prompt} /></h2>
        <ul>{prompt.hints.map((h) => <li key={h}>{h}</li>)}</ul>
        <p className="vr-fine vr-how">Press Next point as you move on. Your profile highlights in step.</p>
        <button onClick={() => setVariant((v) => ({ ...v, [question.id]: (v[question.id] ?? 0) + 1 }))}><Shuffle size={15} aria-hidden />Ask me something else</button>
      </div>
    );
  } else if (phase === 'rec') {
    const lost = !framing.face || (!framing.shoulders && framing.hint.startsWith('Lean'));
    mode = 'status'; tone = lost ? 'warn' : 'live';
    const hint = prompt.hints[point];
    island = <div className="vr-status"><i className="vr-dot" aria-hidden="true" /><time aria-hidden="true">{clock(limit - elapsed)}</time><span>{lost ? framing.hint : <span className="vr-sel" data-s="now" key={hint}>{hint}</span>}</span></div>;
  } else if (phase === 'render') {
    mode = 'status';
    island = <div className="vr-status"><LoaderCircle size={17} className="vr-spin" aria-hidden />Putting it together</div>;
  } else if (phase === 'done') {
    mode = 'status'; tone = 'good';
    island = <div className="vr-status"><Check size={17} aria-hidden />That’s a wrap</div>;
  }

  /* ----- phone screen and dock ----- */

  let screen: React.ReactNode = null;
  let dock: React.ReactNode = null;
  if (phase === 'arrive' || phase === 'prime') {
    screen = (
      <div className="vr-hello" data-on={phase === 'prime' || undefined}>
        <span className="vr-hello-ring"><Video size={30} aria-hidden /></span>
        <h2>Lights, camera, {profile.name}.</h2>
        <p>{QUESTIONS.length} questions from your own profile. Up to 30 seconds each, 3 minutes in total. Skip any you like.</p>
        {error ? <p className="vr-error" role="alert">{error}</p> : <p className="vr-fine">Your video stays on this device until you add it to your profile.</p>}
      </div>
    );
    if (phase === 'prime') dock = (
      <div className="vr-dock-col">
        <button className="vr-btn vr-primary" data-focus disabled={starting} onClick={() => openCamera('frame')}>{starting ? <LoaderCircle size={17} className="vr-spin" aria-hidden /> : <Video size={17} aria-hidden />}{error ? 'Try the camera again' : 'Turn on camera'}</button>
        <label className="vr-link"><Upload size={15} aria-hidden />Upload a video instead<input type="file" accept="video/mp4,video/webm,video/quicktime" className="vr-sr" onChange={(e) => { const f = e.target.files?.[0]; if (f) void addUpload(f); e.target.value = ''; }} /></label>
      </div>
    );
  } else if (LIVE.includes(phase)) {
    screen = (
      <>
        <video ref={liveVideo} className="vr-live" muted playsInline autoPlay aria-label="Your camera" />
        {phase !== 'frame' && edit.background.kind !== 'none' && <LiveBackground mirror video={liveVideo} background={edit.background} profile={profile} onEffects={setEffects} />}
        {phase === 'frame' && <Silhouette f={framing} />}
        {phase === 'count' && <div className="vr-count" key={count} role="status">{count}</div>}
      </>
    );
    if (phase === 'frame') dock = (
      <div className="vr-dock-col">
        <ul className="vr-checks">
          {([['Face', framing.face, UserRound], ['Shoulders', framing.shoulders, ScanFace], ['Light', framing.light, Sun]] as const).map(([name, ok, Icon]) => <li key={name} data-ok={ok || undefined}>{ok ? <Check size={15} aria-hidden /> : <Icon size={15} aria-hidden />}{name}<span className="vr-sr">{ok ? ' ready' : ' not ready'}</span></li>)}
        </ul>
        <button className="vr-link" data-focus onClick={() => setPhase('setup')}>Skip the check</button>
      </div>
    );
    else if (phase === 'setup') dock = <button className="vr-link" onClick={() => { setFraming(NO_FRAME); setPhase('frame'); }}><ScanFace size={15} aria-hidden />Check my framing again</button>;
    else if (phase === 'ask') dock = (
      <div className="vr-dock-row">
        <button className="vr-text" onClick={skip}>Skip</button>
        <button className="vr-shutter" data-focus aria-label="Start recording" onClick={() => setPhase('count')}><i /></button>
        {clips.length ? <button className="vr-text" onClick={() => setPhase('edit')}>Edit {clips.length}</button> : <button className="vr-text" onClick={() => setPhase('setup')}>Background</button>}
      </div>
    );
    else if (phase === 'rec') dock = (
      <div className="vr-dock-row"><span className="vr-text" />
        <button className="vr-shutter" data-live data-focus aria-label="Stop recording" onClick={stopTake} style={{ '--p': elapsed / limit } as React.CSSProperties}><i /></button>
        {point < prompt.hints.length - 1 ? <button className="vr-text vr-next" onClick={nextPoint}>Next point</button> : <span className="vr-text" />}</div>
    );
    else dock = <div className="vr-dock-row"><button className="vr-text" data-focus onClick={() => setPhase('ask')}>Wait, not yet</button></div>;
  } else if (phase === 'review' && take) {
    screen = (
      <>
        <video ref={takeVideo} className="vr-live vr-unflip" src={take.url} autoPlay loop playsInline aria-label="Your take" />
        {edit.background.kind !== 'none' && <LiveBackground video={takeVideo} background={edit.background} profile={profile} onEffects={setEffects} />}
        <button className="vr-tap" aria-label="Play or pause your take" onClick={() => { const v = takeVideo.current; if (v) { if (v.paused) void v.play(); else v.pause(); } }} />
      </>
    );
    dock = (
      <div className="vr-dock-pair">
        <button className="vr-btn" onClick={() => { setTake(null); setPhase('ask'); }}><RotateCcw size={16} aria-hidden />Retake</button>
        <button className="vr-btn vr-primary" data-focus onClick={keepTake}><Check size={16} aria-hidden />Keep it</button>
      </div>
    );
  } else if (phase === 'edit') {
    screen = (
      <>
        <EditCanvas clips={clips} edit={edit} profile={profile} selected={selected} player={player} onSelect={setSelected} onSticker={patchSticker} onRemove={removeSticker}
          onTime={(time, index, playing) => setTransport({ time, index, playing })} onEffects={setEffects} onError={setError} />
        {effects === 'loading' && <div className="vr-busy"><LoaderCircle size={22} className="vr-spin" aria-hidden /></div>}
      </>
    );
    dock = (
      <div className="vr-transport">
        <button className="vr-play" data-focus aria-label={transport.playing ? 'Pause' : 'Play'} onClick={toggle}>{transport.playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</button>
        <input type="range" aria-label="Position in video" min={0} max={length || 1} step={0.05} value={Math.min(length, transport.time)} onChange={(e) => void player.current?.seek(+e.target.value)} />
        <time>{clock(transport.time)} / {clock(length)}</time>
      </div>
    );
  } else if (phase === 'render') {
    screen = <canvas ref={renderCanvas} className="vr-canvas" aria-label="Your video being rendered" />;
    dock = (
      <div className="vr-dock-col">
        <progress max={1} value={progress} aria-label="Rendering" />
        <p className="vr-fine">{Math.round(progress * 100)}%{slow ? '. This browser records it in real time, so keep this tab open.' : ''}</p>
        <button className="vr-link" data-focus onClick={() => setPhase('edit')}>Cancel</button>
      </div>
    );
  } else if (phase === 'done' && result) {
    screen = <video className="vr-live vr-unflip" src={result.url} controls playsInline autoPlay loop aria-label="Your finished video resume" />;
    dock = (
      <div className="vr-dock-col">
        {error && <p className="vr-error" role="alert">{error}</p>}
        <button className="vr-btn vr-primary" data-focus onClick={save} disabled={saving}>Add to profile</button>
        <div className="vr-dock-links"><button className="vr-link" onClick={download}><Download size={15} aria-hidden />Download</button><button className="vr-link" onClick={() => setPhase('edit')}><Pencil size={15} aria-hidden />Keep editing</button></div>
      </div>
    );
  }

  const asking = phase === 'ask' || phase === 'count' || phase === 'rec' || phase === 'review' || phase === 'frame';

  return (
    <dialog ref={dialog} className="vr" aria-label="Video resume studio"
      onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); if (selected) setSelected(null); else close(); }}
      onKeyDown={(e) => { if (phase === 'rec' && e.key === 'ArrowRight') { e.preventDefault(); nextPoint(); } if (phase === 'edit' && (e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); } }}>
      <div className="vr-stage" ref={stage} data-phase={phase} data-split={phase === 'edit' || phase === 'setup' || undefined} onClick={() => phase === 'arrive' && stage.current!.querySelector('.vr-phone')!.getAnimations().forEach((a) => a.finish())}>
        <button className="vr-close" onClick={close} aria-label="Close. Your clips are kept as a draft."><X size={20} /></button>

        {asking && (
          <nav className="vr-rail" aria-label="Questions">
            <p>Your profile, out loud</p>
            <ol>
              {QUESTIONS.map((x, i) => (
                <li key={x.id}><button aria-current={i === q ? 'step' : undefined} data-done={answered(x) || undefined} disabled={phase !== 'ask' && phase !== 'review'} onClick={() => goTo(i)}>
                  {answered(x) ? <Check size={17} aria-hidden /> : <Circle size={17} aria-hidden />}{x.tag}{answered(x) && <span className="vr-sr"> answered</span>}
                </button></li>
              ))}
            </ol>
          </nav>
        )}

        {(phase === 'ask' || phase === 'count' || phase === 'rec') && prompt.source && <Source key={prompt.text} source={prompt.source} point={phase === 'rec' ? point : null} />}

        <div className="vr-phone-spot">
          <Phone arriving={phase === 'arrive'} onArrived={arrived} island={<Island mode={mode} tone={tone}>{island}</Island>} screen={screen} dock={dock} />
        </div>

        {phase === 'setup' && (
          <div className="vr-side">
            <section className="vr-panel" aria-labelledby="vr-setup-title">
              <header className="vr-setup-head"><h2 id="vr-setup-title">Pick your background</h2><p>You’ll see it live while you answer.</p></header>
              <div className="vr-tabpanel"><Backgrounds edit={edit} onEdit={change} effects={effects} /></div>
              <footer className="vr-setup-foot">
                <p className="vr-later"><strong>Wanna edit more?</strong> Complete the video first. Stickers, titles, looks and trimming come after.</p>
                <button className="vr-btn vr-primary" data-focus onClick={() => setPhase('ask')}>Start the interview</button>
              </footer>
            </section>
          </div>
        )}

        {phase === 'edit' && (
          <div className="vr-side">
            {error && <p className="vr-error vr-banner" role="alert">{error}</p>}
            <EditPanel focuses={guide.focuses} time={transport.time} clips={clips} currentClip={transport.index} edit={edit} selected={selected} effects={effects} canUndo={history.current.length > 0}
              onEdit={change} onSelect={(id) => { player.current?.pause(); setSelected(id); }} onSticker={patchSticker} onRemove={removeSticker} onClips={changeClips}
              onRetake={(c) => { const i = QUESTIONS.findIndex((x) => isAnswer(x, c)); setQ(Math.max(0, i)); void openCamera('ask'); }}
              onAddClip={() => { if (TOTAL_LIMIT - length < 5) { setError('You’re at the 3 minute limit. Trim or delete a clip first.'); return; } const n = nextQuestion(clips); if (n !== undefined) setQ(n); void openCamera('ask'); }}
              onUploadClip={addUpload} onUndo={undo} onFinish={finish} />
          </div>
        )}
      </div>
    </dialog>
  );
}

/** Head lights up first, shoulders second: the same order the check runs in. */
function Silhouette({ f }: { f: Framing }) {
  return (
    <svg className="vr-silhouette" viewBox="0 0 360 640" aria-hidden="true">
      <path data-ok={f.face || undefined} pathLength={100} d="M180 150C226 150 248 186 246 232C244 284 216 320 180 320C144 320 116 284 114 232C112 186 134 150 180 150Z" />
      <path data-ok={f.shoulders || undefined} data-wait={!f.face || undefined} pathLength={100} d="M22 560C24 452 62 414 120 396C146 388 152 372 152 338M208 338C208 372 214 388 240 396C298 414 336 452 338 560" />
    </svg>
  );
}
