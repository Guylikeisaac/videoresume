import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { LocateFixed, Maximize2, Pause, PictureInPicture2, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { clamp, clock, type Chapter, type FinishedVideo, type Profile } from './types';
import './studio.css';
import './player.css';

export type PlayerMode = 'full' | 'mini';
export interface PlayerHandle {
  /** Jump to the first answer about this section. False when the video never mentions it. */
  seekTo: (section: string) => boolean;
}

interface Props {
  ref?: Ref<PlayerHandle>;
  profile: Profile;
  video: FinishedVideo;
  src: string;
  poster?: string;
  /** Where the video grows from. */
  origin?: DOMRect;
  /** The viewer scrolled away while the page was following along. */
  detached: boolean;
  onFollow: () => void;
  /** Alongside the profile: the answer now playing. null = full screen, paused at the end, or no match. */
  onCue: (chapter: Chapter | null) => void;
  /** 0–1 through the current answer, every frame. */
  onTick: (p: number) => void;
  onClose: () => void;
}

const MORPH = { duration: 680, easing: 'cubic-bezier(.3, .9, .25, 1)' };
const FACE = { x: 0.5, y: 0.36, w: 0.36 };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One video element that plays in the phone, then shrinks to a circle beside the profile without a hiccup. */
export function ResumePlayer({ ref, profile, video, src, poster, origin, detached, onFollow, onCue, onTick, onClose }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLVideoElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLTimeElement>(null);
  const arcs = useRef<(SVGCircleElement | null)[]>([]);
  const from = useRef<{ rect: DOMRect; radius: string } | null>(origin ? { rect: origin, radius: '12px' } : null);
  const [mode, setMode] = useState<PlayerMode>('full');
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [index, setIndex] = useState(0);
  const [asking, setAsking] = useState(false);

  const chapters = useMemo<Chapter[]>(() => (video.chapters?.length ? video.chapters : [{ start: 0, end: video.duration || 1, focus: null, tag: '', question: '' }]), [video]);
  const total = chapters[chapters.length - 1].end;
  const chapter = chapters[index];
  const matched = chapters.some((c) => c.focus);
  const callbacks = useRef({ onCue, onTick });
  callbacks.current = { onCue, onTick };

  const seek = useCallback((t: number) => {
    const v = el.current!;
    v.currentTime = clamp(t, 0, total);
    setEnded(false);
    void v.play().catch(() => {});
  }, [total]);
  const toggle = () => { const v = el.current!; if (ended) seek(0); else if (v.paused) void v.play().catch(() => {}); else v.pause(); };
  const jump = (d: number) => {
    // Like any music player: back restarts the current answer first.
    if (d < 0 && el.current!.currentTime - chapter.start > 2.5) seek(chapter.start + 0.01);
    else if (chapters[index + d]) seek(chapters[index + d].start + 0.01);
  };
  const change = (next: PlayerMode) => {
    const box = lens.current!;
    from.current = { rect: box.getBoundingClientRect(), radius: getComputedStyle(box).borderRadius };
    setMode(next);
  };

  useImperativeHandle(ref, () => ({
    seekTo: (section) => {
      const c = chapters.find((k) => k.focus?.split(':')[0] === section);
      if (c) seek(c.start + 0.01);
      return !!c;
    },
  }), [chapters, seek]);

  useLayoutEffect(() => {
    const box = lens.current!;
    const f = from.current;
    box.getAnimations().forEach((a) => a.cancel());
    if (!f || calm()) return;
    const to = box.getBoundingClientRect();
    const px = (r: DOMRect, radius: string) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: radius });
    box.animate([px(f.rect, f.radius), px(to, getComputedStyle(box).borderRadius)], MORPH);
  }, [mode]);

  // Full screen owns the page. The circle leaves it usable.
  useEffect(() => {
    root.current!.querySelector<HTMLElement>(`[data-focus-${mode}]`)?.focus({ preventScroll: true });
    if (mode !== 'full') return;
    const app = document.getElementById('root');
    app?.setAttribute('inert', '');
    document.documentElement.style.overflow = 'hidden';
    return () => { app?.removeAttribute('inert'); document.documentElement.style.overflow = ''; };
  }, [mode]);

  useEffect(() => { void el.current!.play().catch(() => {}); }, []);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const v = el.current;
      if (!v) return;
      const t = v.currentTime;
      let i = chapters.findIndex((c) => t < c.end);
      if (i < 0) i = chapters.length - 1;
      setIndex(i);
      const c = chapters[i];
      callbacks.current.onTick(clamp((t - c.start) / (c.end - c.start), 0, 1));
      if (range.current) { range.current.value = String(t); range.current.style.setProperty('--t', String(t / total)); }
      if (time.current) time.current.textContent = `${clock(t)} / ${clock(total)}`;
      arcs.current.forEach((a, k) => {
        if (!a || !chapters[k]) return;
        const n = clamp(t - chapters[k].start, 0, chapters[k].end - chapters[k].start - gap);
        a.style.strokeDasharray = `${n} ${total}`;
        a.style.opacity = n > 0 ? '1' : '0';
      });
    };
    const gap = chapters.length > 1 ? total * 0.018 : 0;
    tick();
    return () => cancelAnimationFrame(raf);
  }, [chapters, total]);

  useEffect(() => { callbacks.current.onCue(mode === 'mini' && !ended ? chapters[index] : null); }, [mode, index, ended, chapters]);

  // The question shows beside the circle just long enough to read.
  useEffect(() => {
    if (mode !== 'mini' || !chapter.question || ended) { setAsking(false); return; }
    setAsking(true);
    const t = setTimeout(() => setAsking(false), 5200);
    return () => clearTimeout(t);
  }, [mode, chapter, ended]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (mode !== 'full' || e.metaKey || e.ctrlKey || e.altKey) return;
      const on = e.target as HTMLElement;
      if (e.key === ' ' && !on.closest('button')) { e.preventDefault(); toggle(); }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && on !== range.current) seek(el.current!.currentTime + (e.key === 'ArrowLeft' ? -5 : 5));
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  const face = chapter.face ?? FACE;
  const zoom = clamp(0.43 / face.w, 1, 2);
  // Percentages of the circle. Clamped so the video always covers it.
  const tall = zoom * (16 / 9);
  const crop: CSSProperties = mode === 'full' ? {} : {
    width: `${zoom * 100}%`, height: `${tall * 100}%`,
    left: `${clamp(0.5 - face.x * zoom, 1 - zoom, 0) * 100}%`, top: `${clamp(0.47 - face.y * tall, 1 - tall, 0) * 100}%`,
  };
  const gap = chapters.length > 1 ? total * 0.018 : 0;
  const PlayIcon = ended ? RotateCcw : playing ? Pause : Play;
  const playLabel = ended ? 'Watch again' : playing ? 'Pause' : 'Play';

  return createPortal(
    <div ref={root} className="vr rp" data-mode={mode} role={mode === 'full' ? 'dialog' : 'region'} aria-modal={mode === 'full' || undefined} aria-label={`${profile.name}’s video resume`}>
      <div className="rp-back" />
      <div className="rp-chrome rp-body" aria-hidden="true"><div className="vr-front"><i className="vr-key vr-key-action" /><i className="vr-key vr-key-up" /><i className="vr-key vr-key-down" /><i className="vr-key vr-key-side" /></div></div>

      <div className="rp-lens" ref={lens}>
        <video ref={el} src={src} poster={poster} playsInline muted={muted} style={crop}
          onPlay={() => { setPlaying(true); setEnded(false); }} onPause={() => setPlaying(false)} onEnded={() => setEnded(true)} />
        <button className="rp-tap" onClick={toggle} aria-label={playLabel} data-show={!playing || undefined}><span><PlayIcon size={26} fill={ended ? 'none' : 'currentColor'} aria-hidden /></span></button>
      </div>

      {mode === 'full' ? (
        <>
          <i className="rp-chrome rp-island" aria-hidden="true" />
          <button className="vr-close" onClick={onClose} aria-label="Close video"><X size={20} /></button>
          {matched && (
            <nav className="vr-rail rp-rail" aria-label="Answers in this video">
              <p>In this video</p>
              <ol>{chapters.map((c, i) => <li key={i}><button aria-current={i === index ? 'step' : undefined} onClick={() => seek(c.start + 0.01)}><time>{clock(c.start)}</time>{c.tag}</button></li>)}</ol>
            </nav>
          )}
          <aside className="rp-aside">
            <h2>{profile.name}</h2>
            <p>{profile.role}</p>
            <button className="vr-btn vr-primary" onClick={() => change('mini')}><PictureInPicture2 size={18} aria-hidden />See it along the profile</button>
            <small>{matched ? 'The video moves to the corner, and the page highlights each part as it comes up.' : 'The video moves to the corner so you can read while you listen.'}</small>
          </aside>
          <div className="rp-dock">
            <input ref={range} className="rp-range" type="range" min={0} max={total} step={0.05} defaultValue={0} aria-label="Position in video" onChange={(e) => { el.current!.currentTime = +e.target.value; setEnded(false); }} />
            <div className="rp-row">
              <button className="rp-icon" data-focus-full="" onClick={toggle} aria-label={playLabel}><PlayIcon size={21} fill={ended ? 'none' : 'currentColor'} aria-hidden /></button>
              <button className="rp-icon" onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute' : 'Mute'}>{muted ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}</button>
              <time ref={time} />
              <button className="vr-btn vr-primary rp-along" onClick={() => change('mini')}><PictureInPicture2 size={17} aria-hidden />Along the profile</button>
            </div>
          </div>
        </>
      ) : (
        <>
          <svg className="rp-ring" viewBox="0 0 100 100" aria-hidden="true">
            {chapters.map((c, i) => {
              const dash = { pathLength: total, strokeDashoffset: -c.start, cx: 50, cy: 50, r: 48.6 };
              return <g key={i}><circle {...dash} strokeDasharray={`${Math.max(0, c.end - c.start - gap)} ${total}`} /><circle {...dash} className="on" ref={(n) => { arcs.current[i] = n; }} strokeDasharray={`0 ${total}`} /></g>;
            })}
          </svg>
          {detached && !ended && matched
            ? <button className="rp-bubble rp-follow" onClick={onFollow}><LocateFixed size={17} aria-hidden />Follow along</button>
            : <p className="rp-bubble" data-on={asking || undefined} aria-live="polite">{asking && chapter.question}</p>}
          <div className="rp-bar" role="group" aria-label="Video controls">
            <button onClick={() => jump(-1)} aria-label="Previous answer"><SkipBack size={17} fill="currentColor" aria-hidden /></button>
            <button onClick={toggle} data-focus-mini="" aria-label={playLabel}><PlayIcon size={18} fill={ended ? 'none' : 'currentColor'} aria-hidden /></button>
            <button onClick={() => jump(1)} disabled={index === chapters.length - 1} aria-label="Next answer"><SkipForward size={17} fill="currentColor" aria-hidden /></button>
            <button onClick={() => change('full')} aria-label="Full screen"><Maximize2 size={17} aria-hidden /></button>
            <button onClick={onClose} aria-label="Close video"><X size={18} aria-hidden /></button>
          </div>
        </>
      )}
    </div>,
    document.body,
  );
}
