import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export type IslandMode = 'idle' | 'status' | 'card';

/** The Dynamic Island narrates the whole flow: framing hints, questions, timer, progress. */
export function Island({ mode, tone, children }: { mode: IslandMode; tone?: 'good' | 'warn' | 'live'; children?: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(30);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el || mode === 'idle') { setHeight(30); return; }
    const measure = () => setHeight(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);
  return (
    <div className="vr-island" data-mode={mode} data-tone={tone} style={{ height }} aria-live="polite">
      <div className="vr-island-inner" ref={inner} key={mode}>{mode === 'idle' ? null : children}</div>
      <i className="vr-lens" aria-hidden="true" />
    </div>
  );
}

export function Phone({ island, screen, dock, arriving, onArrived }: {
  island: ReactNode; screen: ReactNode; dock: ReactNode; arriving: boolean; onArrived: () => void;
}) {
  return (
    <div className="vr-phone" data-arriving={arriving || undefined} onAnimationEnd={(e) => e.target === e.currentTarget && onArrived()}>
      <div className="vr-front">
        <i className="vr-key vr-key-action" /><i className="vr-key vr-key-up" /><i className="vr-key vr-key-down" /><i className="vr-key vr-key-side" />
        <div className="vr-screen">
          <div className="vr-view">{screen}</div>
          <div className="vr-dock">{dock}</div>
          {island}
          <i className="vr-home" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
