import { H, W } from '../types';

type Ctx = CanvasRenderingContext2D;
interface Look {
  id: string;
  name: string;
  /** CSS equivalent, for the swatch. */
  swatch: string;
  apply?: (ctx: Ctx, now: number, time: number) => void;
}

const wash = (mode: GlobalCompositeOperation, color: string) => (ctx: Ctx) => {
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
};
const vignette = (ctx: Ctx, a: number) => {
  const g = ctx.createRadialGradient(W / 2, H * 0.45, W * 0.45, W / 2, H * 0.5, H * 0.68);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
};
const contrast = (ctx: Ctx, a: number) => {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = a;
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.restore();
};

export const LOOKS: Look[] = [
  { id: 'natural', name: 'Natural', swatch: 'linear-gradient(160deg,#d8a888,#7f8fa3)' },
  { id: 'golden', name: 'Golden hour', swatch: 'linear-gradient(160deg,#ffc078,#b0603a)', apply: wash('soft-light', 'rgba(255,146,48,.42)') },
  { id: 'cool', name: 'Cool', swatch: 'linear-gradient(160deg,#a9c6e8,#38568c)', apply: wash('soft-light', 'rgba(40,120,255,.4)') },
  { id: 'punch', name: 'Punchy', swatch: 'linear-gradient(160deg,#ff9166,#2b3a9e)', apply: (c) => contrast(c, 0.6) },
  { id: 'mono', name: 'Mono', swatch: 'linear-gradient(160deg,#d6d6d6,#3b3b3b)', apply: (c) => { wash('saturation', '#000')(c); contrast(c, 0.4); vignette(c, 0.4); } },
  {
    id: 'camcorder', name: 'Camcorder', swatch: 'repeating-linear-gradient(0deg,#6f7f8a 0 3px,#93a3a3 3px 6px)',
    apply: (ctx, now, time) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighten';
      ctx.globalAlpha = 0.35;
      ctx.drawImage(ctx.canvas, 5 + Math.sin(now * 9) * 2, 0);
      ctx.restore();
      wash('soft-light', 'rgba(90,120,160,.35)')(ctx);
      ctx.fillStyle = 'rgba(0,0,0,.14)';
      for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
      vignette(ctx, 0.45);
      ctx.font = '600 32px ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fff';
      const s = Math.floor(time);
      ctx.fillText(`PLAY  0:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, 44, 150);
    },
  },
];
