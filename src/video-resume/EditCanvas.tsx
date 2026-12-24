import { useEffect, useRef, type MutableRefObject } from 'react';
import { Compositor } from './engine/compositor';
import { Player } from './engine/player';
import { H, W, clamp, type Clip, type Edit, type Profile, type Sticker } from './types';

interface Props {
  clips: Clip[];
  edit: Edit;
  profile: Profile;
  selected: string | null;
  player: MutableRefObject<Player | null>;
  onSelect: (id: string | null) => void;
  onSticker: (id: string, patch: Partial<Sticker>) => void;
  onRemove: (id: string) => void;
  onTime: (time: number, index: number, playing: boolean) => void;
  onEffects: (state: 'ready' | 'loading' | 'error') => void;
  onError: (message: string) => void;
}

export function EditCanvas(p: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(p);
  live.current = p;
  const drag = useRef<{ id: string; mode: 'move' | 'size'; x: number; y: number; start: Sticker; cx: number; cy: number; r: number; a: number } | null>(null);

  useEffect(() => {
    const player = new Player(new Compositor(ref.current!, live.current.profile));
    player.edit = live.current.edit;
    const report = () => live.current.onTime(player.time, player.index, player.playing);
    player.onTime = report;
    player.onEnd = report;
    live.current.player.current = player;
    return () => { player.destroy(); live.current.player.current = null; };
  }, []);

  useEffect(() => {
    p.player.current?.setClips(p.clips).catch((e: Error) => live.current.onError(e.message));
  }, [p.clips]);

  useEffect(() => {
    const player = p.player.current!;
    player.edit = p.edit;
    let stale = false;
    const slow = setTimeout(() => !stale && live.current.onEffects('loading'), 200);
    player.comp.prepare(p.edit).then(
      () => { if (!stale) live.current.onEffects('ready'); },
      () => { if (!stale) live.current.onEffects('error'); },
    ).finally(() => clearTimeout(slow));
    return () => { stale = true; clearTimeout(slow); };
  }, [p.edit]);

  useEffect(() => { if (p.player.current) p.player.current.selected = p.selected; }, [p.selected]);

  const point = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const down = (e: React.PointerEvent) => {
    const { x, y } = point(e);
    const boxes = p.player.current!.comp.boxes;
    const local = (id: string) => {
      const b = boxes.get(id)!;
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle), dx = x - b.cx, dy = y - b.cy;
      return { b, lx: dx * c - dy * s, ly: dx * s + dy * c };
    };
    let hit: string | null = null;
    let mode: 'move' | 'size' = 'move';
    if (p.selected && boxes.has(p.selected)) {
      const { b, lx, ly } = local(p.selected);
      if (Math.hypot(lx - b.w / 2, ly - b.h / 2) < 44) { hit = p.selected; mode = 'size'; }
    }
    const inside = (id: string) => { const { b, lx, ly } = local(id); return Math.abs(lx) < b.w / 2 + 10 && Math.abs(ly) < b.h / 2 + 10; };
    // The selected sticker wins where several overlap; otherwise take the one on top.
    if (!hit && p.selected && boxes.has(p.selected) && inside(p.selected)) hit = p.selected;
    if (!hit) hit = [...boxes.keys()].reverse().find(inside) ?? null;
    p.onSelect(hit);
    if (!hit) return;
    const b = boxes.get(hit)!;
    ref.current!.setPointerCapture(e.pointerId);
    drag.current = { id: hit, mode, x, y, start: p.edit.stickers.find((s) => s.id === hit)!, cx: b.cx, cy: b.cy, r: Math.hypot(x - b.cx, y - b.cy), a: Math.atan2(y - b.cy, x - b.cx) };
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const { x, y } = point(e);
    const s = d.start;
    if (d.mode === 'size') {
      const k = Math.hypot(x - d.cx, y - d.cy) / Math.max(1, d.r);
      const turn = ((Math.atan2(y - d.cy, x - d.cx) - d.a) * 180) / Math.PI;
      p.onSticker(d.id, { rotation: Math.round(s.rotation + turn), size: clamp(s.size * k, 0.08, 1.4), faceSize: clamp(s.faceSize * k, 0.3, 9) });
    } else if (s.pinned) {
      const a = p.player.current!.comp.anchor;
      if (!a) return;
      const c = Math.cos(-a.angle), n = Math.sin(-a.angle), dx = (x - d.x) / a.d, dy = (y - d.y) / a.d;
      p.onSticker(d.id, { faceX: s.faceX + dx * c - dy * n, faceY: s.faceY + dx * n + dy * c });
    } else {
      p.onSticker(d.id, { x: clamp(s.x + (x - d.x) / W, 0, 1), y: clamp(s.y + (y - d.y) / H, 0, 1) });
    }
  };

  const key = (e: React.KeyboardEvent) => {
    const s = p.edit.stickers.find((k) => k.id === p.selected);
    if (!s) return;
    const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (step[e.key]) {
      e.preventDefault();
      const [dx, dy] = step[e.key];
      p.onSticker(s.id, s.pinned ? { faceX: s.faceX + dx * 0.08, faceY: s.faceY + dy * 0.08 } : { x: clamp(s.x + dx * 0.02, 0, 1), y: clamp(s.y + dy * 0.012, 0, 1) });
    } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); p.onRemove(s.id); }
  };

  return (
    <canvas ref={ref} className="vr-canvas" tabIndex={0} role="application"
      aria-label="Video preview. Arrow keys move the selected sticker, Delete removes it."
      onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onKeyDown={key} />
  );
}
