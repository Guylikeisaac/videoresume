import { useCallback, useEffect, useRef, useState } from 'react';
import type { Chapter } from '../video-resume';

export const domId = (focus: string) => 'p-' + focus.replace(':', '-');

/** Keeps the page in step with the video: scrolls to the part being talked about and says what to light up. */
export function useTour(phrases: Record<string, number>) {
  const [cue, setCue] = useState<Chapter | null>(null);
  const [step, setStep] = useState(0);
  const [following, setFollowing] = useState(true);
  const tabs = useRef<HTMLElement>(null);
  const focus = cue?.focus ?? null;

  /** The strip of page between the tab bar and the video circle. */
  const view = () => {
    const top = tabs.current!.offsetHeight + parseFloat(getComputedStyle(tabs.current!).top) + 18;
    return { top, room: innerHeight - top - (innerWidth < 760 ? 220 : 40) };
  };
  const go = (y: number) => scrollTo({ top: scrollY + y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  const reveal = useCallback((target: string) => {
    const item = document.getElementById(domId(target));
    const block = document.getElementById(domId(target.split(':')[0]));
    if (!item || !block) return;
    const { top, room } = view();
    const a = item.getBoundingClientRect(), b = block.getBoundingClientRect();
    // Show the section heading too when it fits or sits right above. Otherwise centre the item itself.
    const y = a.bottom - b.top <= room || a.top - b.top < 90 ? b.top - top - Math.max(0, Math.min(60, (room - (a.bottom - b.top)) / 3)) : a.top - top - Math.max(0, (room - a.height) / 2);
    go(y);
  }, []);

  useEffect(() => { if (focus && following) reveal(focus); }, [cue, focus, following, reveal]);

  // Long entries on small screens: keep the phrase being selected clear of the circle.
  useEffect(() => {
    if (!focus || !following || !step) return;
    const r = document.querySelector('#' + CSS.escape(domId(focus)) + ' [data-s=now]')?.getBoundingClientRect();
    const { top, room } = view();
    if (r && (r.top < top || r.bottom > top + room)) go(r.top - top - room * 0.35);
  }, [step, focus, following]);

  // The viewer's own scrolling always wins.
  useEffect(() => {
    if (!focus) return;
    const leave = () => setFollowing(false);
    const key = (e: KeyboardEvent) => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) leave(); };
    addEventListener('wheel', leave, { passive: true });
    addEventListener('touchmove', leave, { passive: true });
    addEventListener('keydown', key);
    return () => { removeEventListener('wheel', leave); removeEventListener('touchmove', leave); removeEventListener('keydown', key); };
  }, [focus]);

  // On small screens the tab bar scrolls sideways; keep the current one in view.
  useEffect(() => {
    const bar = tabs.current, tab = bar?.querySelector<HTMLElement>('[aria-current]');
    if (focus && bar && tab) bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
  }, [focus]);

  const onCue = useCallback((c: Chapter | null) => { setCue(c); setStep(0); if (!c) setFollowing(true); }, []);
  const onTick = useCallback((p: number) => {
    tabs.current?.style.setProperty('--p', String(p));
    const n = (focus && phrases[focus]) || 1;
    // Real moments when the speaker marked them, otherwise spread evenly.
    const marks = cue?.cues, t = cue ? p * (cue.end - cue.start) : 0;
    setStep(Math.min(n - 1, marks && marks.length > 1 ? Math.max(0, marks.filter((m) => m <= t).length - 1) : Math.floor(p * n)));
  }, [cue, focus, phrases]);

  return { tabs, focus, step, following, lit: !!focus && following, follow: () => setFollowing(true), onCue, onTick, reveal };
}
