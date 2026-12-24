import { useEffect, useRef, type RefObject } from 'react';
import { Compositor } from './engine/compositor';
import { emptyEdit, type Background, type Clip, type Profile } from './types';

const LIVE_CLIP: Clip = { id: 'live', questionId: '', tag: '', question: '', blob: new Blob(), duration: 1, trimIn: 0, trimOut: 1 };

/** The camera (mirrored) or a take, shown with the chosen background. Takes are still recorded clean, so it can be changed afterwards. */
export function LiveBackground({ video, background, profile, mirror = false, onEffects }: {
  video: RefObject<HTMLVideoElement | null>;
  background: Background;
  profile: Profile;
  mirror?: boolean;
  onEffects: (state: 'ready' | 'loading' | 'error') => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const comp = useRef<Compositor | null>(null);
  const report = useRef(onEffects);
  report.current = onEffects;

  useEffect(() => {
    let raf = 0;
    let stale = false;
    comp.current ??= new Compositor(ref.current!, profile, mirror);
    const edit = { ...emptyEdit, background, titles: 'none' as const, nameTag: false };
    const slow = setTimeout(() => report.current('loading'), 200);
    const draw = () => {
      if (stale) return;
      raf = requestAnimationFrame(draw);
      if (video.current) comp.current!.draw(video.current, LIVE_CLIP, edit, 0, false, true);
    };
    comp.current.prepare(edit)
      .then(() => { if (!stale) { report.current('ready'); draw(); } }, () => { if (!stale) report.current('error'); })
      .finally(() => clearTimeout(slow));
    return () => { stale = true; clearTimeout(slow); cancelAnimationFrame(raf); };
  }, [background, profile, video, mirror]);

  return <canvas ref={ref} className="vr-live-bg" aria-hidden="true" />;
}
