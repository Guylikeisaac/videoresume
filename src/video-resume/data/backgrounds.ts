import { H, W } from '../types';

type Ctx = CanvasRenderingContext2D;
export interface Scene {
  id: string;
  name: string;
  group: 'serious' | 'clumsy';
  svg: string;
  /** Depth of field for believable rooms. 0 = sharp. */
  soften?: number;
  animate?: (ctx: Ctx, t: number) => void;
}

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const plant = (x: number, y: number, s: number, pot = '#b9653f') => `<g transform="translate(${x} ${y}) scale(${s})">
  ${[-62, -40, -18, 6, 28, 52].map((a, i) => `<path d="M0 0C-26 -70 -22 -150 0 -${190 + (i % 3) * 30}C22 -150 26 -70 0 0Z" fill="${i % 2 ? '#3f7a52' : '#2f6143'}" transform="rotate(${a})"/>`).join('')}
  <path d="M-52 -14H52L38 96H-38Z" fill="${pot}"/><path d="M-58 -26H58V4H-58Z" fill="${pot}"/><path d="M-58 4H58V10H-58Z" fill="#0003"/></g>`;

/* ---------- serious ---------- */

function studio() {
  return `<defs><radialGradient id="g" cx=".5" cy=".34" r=".75"><stop offset="0" stop-color="#8b9bb0"/><stop offset=".5" stop-color="#4c5a6e"/><stop offset="1" stop-color="#1b212b"/></radialGradient></defs>${rect(0, 0, W, H, 'url(#g)')}`;
}

function office() {
  const r = seeded(11);
  const towers = (n: number, base: number, min: number, max: number, fill: string, lit: number) =>
    times(n, (i) => {
      const w = 60 + r() * 50, h = min + r() * (max - min), x = 40 + (i * 640) / n;
      let s = rect(x, base - h, w, h, fill);
      for (let yy = base - h + 14; yy < base - 14; yy += 22)
        for (let xx = x + 9; xx < x + w - 12; xx += 17) if (r() < lit) s += rect(xx, yy, 8, 11, r() < 0.75 ? '#ffd79a' : '#cfe4ff', 'opacity=".8"');
      return s;
    });
  return `<defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="#31477a"/><stop offset=".55" stop-color="#c0788a"/><stop offset="1" stop-color="#f6b884"/></linearGradient>
  <linearGradient id="w" x2="0" y2="1"><stop offset="0" stop-color="#39404c"/><stop offset="1" stop-color="#232831"/></linearGradient></defs>
  ${rect(0, 0, W, H, 'url(#w)')}${rect(36, 70, 648, 800, 'url(#s)')}
  ${towers(8, 870, 260, 520, '#54507c', 0.16)}${towers(7, 870, 120, 330, '#2b2f4f', 0.34)}
  ${rect(24, 58, 672, 16, '#14171d')}${rect(24, 866, 672, 26, '#14171d')}${rect(24, 58, 14, 820, '#14171d')}${rect(682, 58, 14, 820, '#14171d')}${rect(246, 70, 9, 800, '#14171d')}${rect(466, 70, 9, 800, '#14171d')}
  ${rect(0, 1090, W, 190, '#4a372b')}${rect(0, 1090, W, 10, '#6d5140')}
  ${plant(84, 1010, 1.5, '#d8d4cc')}
  <path d="M640 1090V860L570 800" fill="none" stroke="#c9ccd2" stroke-width="9"/><path d="M520 830L585 770L622 830Z" fill="#e8b34b"/><ellipse cx="571" cy="838" rx="54" ry="12" fill="#fff3cf"/>`;
}

function library() {
  const r = seeded(29);
  const colors = ['#7a2f2b', '#23415a', '#2f5a45', '#a7793a', '#51355c', '#c9b48c', '#3a3a3f', '#8c4a2f', '#1f5662'];
  let books = '';
  for (let s = 0; s < 6; s++) {
    const floor = 205 + s * 212;
    let x = 14;
    while (x < 700) {
      if (r() < 0.07) { x += 40 + r() * 40; continue; }
      const w = 20 + r() * 26, h = 118 + r() * 60, c = colors[Math.floor(r() * colors.length)];
      const lean = r() < 0.06 ? `transform="rotate(8 ${x} ${floor})"` : '';
      books += `<g ${lean}>${rect(x, floor - h, w, h, c, 'rx="2"')}${rect(x, floor - h + 18, w, 5, '#e6cf93', 'opacity=".65"')}${rect(x, floor - 30, w, 4, '#e6cf93', 'opacity=".5"')}${rect(x, floor - h, 4, h, '#fff', 'opacity=".12"')}</g>`;
      x += w + 2;
    }
    books += rect(0, floor, W, 20, '#5a3a24') + rect(0, floor + 20, W, 12, '#000', 'opacity=".4"');
  }
  return `<defs><radialGradient id="v" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#ffcf87" stop-opacity=".28"/><stop offset=".55" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".68"/></radialGradient></defs>
  ${rect(0, 0, W, H, '#2a1a10')}${books}${rect(0, 0, W, H, 'url(#v)')}`;
}

function whiteboard() {
  const r = seeded(7);
  const box = (x: number, y: number, c: string) => `<rect x="${x}" y="${y}" width="120" height="70" rx="10" fill="none" stroke="${c}" stroke-width="5"/><path d="M${x + 20} ${y + 28}h80M${x + 20} ${y + 46}h52" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".6"/>`;
  const notes = ['#ffd65c', '#ff9d8a', '#9ad9a5', '#8fc4ff', '#ffd65c', '#d6b0f5', '#9ad9a5', '#ffd65c', '#ff9d8a'];
  return `${rect(0, 0, W, H, '#cfcbc4')}${rect(44, 88, 640, 740, '#0002', 'rx="14"')}${rect(36, 76, 648, 740, '#aeb4bb', 'rx="14"')}${rect(50, 90, 620, 712, '#f8f9f8', 'rx="6"')}
  <g>${box(84, 130, '#2459b8')}${box(300, 130, '#2459b8')}${box(514, 130, '#1d8a5a')}
  <path d="M210 165h78m-16-14 16 14-16 14M426 165h76m-16-14 16 14-16 14" fill="none" stroke="#333" stroke-width="5" stroke-linecap="round"/>
  <path d="M84 250h180M84 280h120" stroke="#c0392b" stroke-width="6" stroke-linecap="round" opacity=".75"/>
  <path d="M574 206C574 330 420 250 372 210" fill="none" stroke="#c0392b" stroke-width="5" stroke-dasharray="12 10"/></g>
  ${notes.map((c, i) => { const x = i < 5 ? 76 : 556, y = i < 5 ? 330 + i * 92 : 330 + (i - 5) * 96, a = (r() - 0.5) * 12; return `<g transform="rotate(${a} ${x + 38} ${y + 38})">${rect(x, y, 80, 78, c)}<path d="M${x + 13} ${y + 24}h52M${x + 13} ${y + 42}h40" stroke="#0007" stroke-width="5" stroke-linecap="round"/></g>`; }).join('')}
  ${rect(150, 812, 420, 16, '#8f959c')}${rect(190, 802, 70, 11, '#2459b8')}${rect(280, 802, 70, 11, '#c0392b')}
  ${plant(640, 1070, 1.35, '#f0ece4')}${rect(0, 1160, W, 120, '#a88f73')}`;
}

function loft() {
  const r = seeded(17);
  const tones = ['#84513f', '#935c47', '#784736', '#8b5642', '#6f4132'];
  let bricks = '';
  for (let y = 0; y < 1120; y += 40) for (let x = (y / 40) % 2 ? -48 : 0; x < W; x += 96) bricks += rect(x + 2, y + 2, 92, 36, tones[Math.floor(r() * 5)], 'rx="2"');
  const lamp = (x: number, l: number) => `<path d="M${x} 0V${l}" stroke="#111" stroke-width="5"/><circle cx="${x}" cy="${l + 60}" r="150" fill="url(#l)"/><path d="M${x - 58} ${l + 56}C${x - 50} ${l - 8} ${x + 50} ${l - 8} ${x + 58} ${l + 56}Z" fill="#16181b"/><circle cx="${x}" cy="${l + 60}" r="20" fill="#fff1c4"/>`;
  return `<defs><radialGradient id="l"><stop offset="0" stop-color="#ffd98f" stop-opacity=".85"/><stop offset="1" stop-color="#ffd98f" stop-opacity="0"/></radialGradient></defs>
  ${rect(0, 0, W, H, '#4e3026')}${bricks}${rect(0, 0, W, H, '#1a0d08', 'opacity=".26"')}${lamp(150, 170)}${lamp(570, 250)}
  ${rect(20, 560, 200, 16, '#2c1c12')}${plant(80, 520, 0.6, '#e6e0d5')}${rect(140, 470, 18, 90, '#dcd3c2')}${rect(160, 480, 22, 80, '#3a6ea5')}${rect(184, 462, 16, 98, '#c98a2b')}
  ${plant(650, 1080, 1.6, '#2b2e33')}${rect(0, 1160, W, 120, '#5b4030')}`;
}

/* ---------- clumsy ---------- */

function onFire() {
  return `<defs><linearGradient id="w" x2="0" y2="1"><stop offset="0" stop-color="#7a4b2c"/><stop offset=".5" stop-color="#d97f33"/><stop offset="1" stop-color="#ffb23e"/></linearGradient></defs>
  ${rect(0, 0, W, H, 'url(#w)')}${times(9, (i) => rect(i * 84, 0, 5, H, '#0000001c'))}
  <g transform="rotate(-9 170 330)">${rect(70, 230, 200, 170, '#5b3015')}${rect(84, 244, 172, 142, '#f6e2b8')}<text x="170" y="306" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-weight="700" fill="#5b3015">Q3 is</text><text x="170" y="346" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-weight="700" fill="#5b3015">on track</text></g>
  <g>${rect(470, 210, 190, 250, '#5b3015')}${rect(484, 224, 162, 222, '#ffd873')}${rect(560, 224, 9, 222, '#5b3015')}${rect(484, 330, 162, 9, '#5b3015')}</g>
  ${rect(0, 1010, 250, 18, '#5b3015')}${rect(30, 1028, 18, 252, '#5b3015')}
  <g transform="translate(120 1010)"><path d="M-40 -74H40V-12Q40 0 28 0H-28Q-40 0 -40 -12Z" fill="#f4f1ea"/><path d="M40 -58q32 0 32 24t-32 22" fill="none" stroke="#f4f1ea" stroke-width="11"/><path d="M-32 -74H32V-66H-32Z" fill="#4a2a17"/></g>`;
}
function flames(ctx: Ctx, t: number) {
  // Teardrop tongues, tallest at the sides so they show around the person.
  const layers: [string, number, number][] = [['#c92a12', 1, 120], ['#f4631e', 0.74, 104], ['#ffae2b', 0.48, 88], ['#ffe680', 0.24, 74]];
  layers.forEach(([color, scale, step], n) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let x = -40 + n * 22; x < W + 60; x += step * 0.62) {
      const side = Math.abs(x / W - 0.5) * 2;
      const tall = scale * (190 + 400 * side ** 1.5) * (0.84 + 0.13 * Math.sin(t * 5.5 + x * 0.6) + 0.09 * Math.sin(t * 9.1 + x));
      const tip = x + Math.sin(t * 3.4 + x * 0.3) * 24;
      const w = step * 0.62;
      ctx.moveTo(x - w, H + 10);
      ctx.bezierCurveTo(x - w * 1.35, H - tall * 0.42, x - w * 0.1, H - tall * 0.5, tip, H - tall);
      ctx.bezierCurveTo(x + w * 0.25, H - tall * 0.62, x + w * 1.4, H - tall * 0.4, x + w, H + 10);
    }
    ctx.fill();
  });
  for (let i = 0; i < 9; i++) {
    const x = ((i * 97 + t * 26) % (W + 300)) - 150;
    ctx.fillStyle = 'rgba(38,28,26,.5)';
    ctx.beginPath();
    ctx.ellipse(x, 24 + (i % 3) * 38 + Math.sin(t + i) * 10, 150, 62, 0, 0, 7);
    ctx.fill();
  }
}

function laundry() {
  const r = seeded(41);
  const cloth = ['#e4572e', '#f2b134', '#4a8fe7', '#76b041', '#f5efe6', '#b56bd6', '#2d3142', '#ff8fa3', '#50b7a5'];
  const heap = (cx: number, base: number, n: number, spread: number, tall: number) =>
    times(n, (i) => { const k = i / n; const x = cx + (r() - 0.5) * spread * (1 - k * 0.7), y = base - k * tall; return `<path d="M${x - 80} ${y}q20 -58 74 -46q62 -26 86 34q18 38 -30 40q-90 14 -130 -28Z" fill="${cloth[Math.floor(r() * 9)]}" stroke="#0002" stroke-width="3" transform="rotate(${(r() - 0.5) * 60} ${x} ${y})"/>`; });
  const sock = (x: number, y: number, a: number, c: string) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-16 0H16V62Q18 74 40 80Q56 88 46 104H2Q-16 100 -16 80Z" fill="${c}"/><path d="M-16 0H16V14H-16Z" fill="#fff"/><path d="M-16 26H16V34H-16Z" fill="#fff8"/></g>`;
  return `${rect(0, 0, W, H, '#7897a8')}${rect(0, 1080, W, 200, '#a37f5c')}${rect(0, 1068, W, 16, '#e9eef0')}
  <g transform="rotate(5 160 330)">${rect(60, 190, 210, 270, '#fdf6e3')}${rect(76, 206, 178, 160, '#f0a13a')}<circle cx="165" cy="292" r="44" fill="#fdf6e3"/><text x="165" y="420" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="23" fill="#2d3142" textLength="170">I TIDIED</text></g>
  <path d="M560 1080V560" stroke="#3a3f47" stroke-width="12"/><path d="M480 580L520 440H610L650 580Z" fill="#ffe9b0"/>${sock(596, 432, 12, '#e4572e')}
  ${rect(20, 850, 26, 260, '#6b4a30')}${rect(230, 960, 20, 150, '#6b4a30')}${rect(20, 960, 230, 24, '#6b4a30')}${heap(140, 960, 26, 210, 330)}
  ${heap(620, 1190, 20, 260, 180)}${sock(330, 1120, 70, '#4a8fe7')}
  <path d="M0 120Q360 190 720 90" fill="none" stroke="#39434a" stroke-width="5"/>`;
}
function socksOnLine(ctx: Ctx, t: number) {
  const colors = ['#f2b134', '#4a8fe7', '#f5efe6', '#ff8fa3', '#76b041'];
  colors.forEach((c, i) => {
    const x = 90 + i * 136;
    const u = x / W;
    const y = 120 * (1 - u) ** 2 + 2 * 190 * u * (1 - u) + 90 * u * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 1.7 + i * 1.3) * 0.16);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.lineTo(15, 58);
    ctx.quadraticCurveTo(18, 70, 38, 76); ctx.quadraticCurveTo(52, 92, 40, 98);
    ctx.lineTo(0, 98); ctx.quadraticCurveTo(-15, 94, -15, 74);
    ctx.fill();
    ctx.fillStyle = '#c98d55';
    ctx.fillRect(-4, -14, 8, 24);
    ctx.restore();
  });
}

const CATS: [number, number, number, string, string][] = [[120, 330, 1, '#e08a3c', '#b9641d'], [560, 330, 1.1, '#3b3d45', '#24252b'], [610, 640, 0.9, '#f1ece2', '#d1c6b2'], [100, 690, 1.15, '#8d8f99', '#6b6d77'], [350, 268, 0.8, '#d9b48a', '#a97e51']];
function cats() {
  const cat = ([x, y, s, c, d]: (typeof CATS)[number]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-58 0Q-66 -96 0 -104Q66 -96 58 0Z" fill="${c}"/><path d="M-50 -128L-46 -196L-8 -168ZM50 -128L46 -196L8 -168Z" fill="${c}"/><path d="M-41 -146L-39 -180L-20 -166ZM41 -146L39 -180L20 -166Z" fill="#f5a9a0"/><ellipse cy="-124" rx="56" ry="48" fill="${c}"/><path d="M-10 -170v20M0 -172v24M10 -170v20" stroke="${d}" stroke-width="6" stroke-linecap="round"/><path d="M0 -112l-7 -8h14ZM0 -112q-9 14 -18 4M0 -112q9 14 18 4" fill="#f08a86" stroke="#4a2b22" stroke-width="3"/><path d="M-30 -112h-40M-30 -106l-38 9M30 -112h40M30 -106l38 9" stroke="#fff9" stroke-width="2.5"/><ellipse cx="-24" cy="-4" rx="18" ry="11" fill="${d}"/><ellipse cx="24" cy="-4" rx="18" ry="11" fill="${d}"/></g>`;
  return `${rect(0, 0, W, H, '#b7c9b4')}${times(12, (i) => rect(i * 62, 0, 30, H, '#aebfab'))}
  ${rect(20, 330, 680, 20, '#7a5636')}${rect(490, 640, 210, 20, '#7a5636')}${rect(10, 690, 220, 20, '#7a5636')}
  ${CATS.map(cat).join('')}
  ${rect(560, 900, 90, 380, '#d8bd92')}${times(12, (i) => rect(560, 912 + i * 32, 90, 6, '#b39566'))}${rect(520, 880, 170, 26, '#7e97a8')}
  ${rect(0, 1190, W, 90, '#96734f')}<g transform="translate(90 1190)"><path d="M-60 0L-46 -40H46L60 0Z" fill="#d9534f"/><path d="M-40 -40q40 -26 80 0Z" fill="#7b4a2b"/></g>`;
}
function catLife(ctx: Ctx, t: number) {
  CATS.forEach(([x, y, s, c], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = c;
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(42, 8);
    const k = Math.sin(t * 1.8 + i * 1.4) * 34;
    ctx.bezierCurveTo(70, 40, 40 + k, 70, 56 + k, 112);
    ctx.stroke();
    const blink = (t + i * 0.9) % 4.2 < 0.14;
    const look = Math.sin(t * 0.7 + i) * 4 + (x > W / 2 ? -3 : 3);
    for (const ex of [-22, 22]) {
      ctx.fillStyle = blink ? c : '#e9e05a';
      ctx.beginPath(); ctx.ellipse(ex, -132, 12, blink ? 2 : 12, 0, 0, 7); ctx.fill();
      if (blink) { ctx.fillStyle = '#222'; ctx.fillRect(ex - 11, -133, 22, 3); continue; }
      ctx.fillStyle = '#16171a';
      ctx.beginPath(); ctx.ellipse(ex + look, -130, 4, 10, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
  });
}

function zeroG() {
  const r = seeded(3);
  return `<defs><radialGradient id="p" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffc48a"/><stop offset=".6" stop-color="#d1607a"/><stop offset="1" stop-color="#4a2563"/></radialGradient><clipPath id="c"><rect x="90" y="150" width="540" height="560" rx="150"/></clipPath></defs>
  ${rect(0, 0, W, H, '#c3cad3')}${times(6, (i) => rect(0, i * 220, W, 6, '#97a1ad'))}${rect(52, 112, 616, 636, '#8f99a6', 'rx="186"')}${rect(76, 136, 568, 588, '#eef1f4', 'rx="164"')}
  <g clip-path="url(#c)">${rect(90, 150, 540, 560, '#0c1030')}${times(70, () => `<circle cx="${90 + r() * 540}" cy="${150 + r() * 560}" r="${1 + r() * 2.6}" fill="#fff" opacity="${0.4 + r() * 0.6}"/>`)}<circle cx="500" cy="330" r="150" fill="url(#p)"/><ellipse cx="500" cy="330" rx="240" ry="34" fill="none" stroke="#f6d9a8" stroke-width="12" opacity=".75" transform="rotate(-18 500 330)"/></g>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${i < 3 ? 30 : 690}" cy="${210 + (i % 3) * 210}" r="9" fill="#7b8592"/>`).join('')}
  ${rect(20, 880, 170, 250, '#aab3be', 'rx="18"')}${['#e4572e', '#f2b134', '#5bbf7a', '#4a8fe7', '#e4572e', '#5bbf7a', '#f2b134', '#4a8fe7', '#5bbf7a'].map((c, i) => `<circle cx="${56 + (i % 3) * 48}" cy="${930 + Math.floor(i / 3) * 62}" r="15" fill="${c}"/>`).join('')}
  ${rect(530, 880, 170, 170, '#22303f', 'rx="18"')}<path d="M546 970l26 -34 24 46 28 -62 26 40 34 -16" fill="none" stroke="#6be08f" stroke-width="6"/>`;
}
function floating(ctx: Ctx, t: number) {
  const item = (x: number, y: number, seed: number, draw: () => void) => {
    ctx.save();
    ctx.translate(x + Math.sin(t * 0.5 + seed) * 34, y + Math.cos(t * 0.63 + seed * 2) * 40);
    ctx.rotate(Math.sin(t * 0.33 + seed * 3) * 0.9);
    draw();
    ctx.restore();
  };
  item(110, 420, 1, () => {
    ctx.fillStyle = '#f7f4ee'; ctx.strokeStyle = '#f7f4ee'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.roundRect(-36, -36, 72, 76, 10); ctx.fill();
    ctx.beginPath(); ctx.arc(40, 2, 20, -1.5, 1.5); ctx.stroke();
    ctx.fillStyle = '#6b3f22';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-14 + i * 18, -62 - i * 22 + Math.sin(t * 2 + i) * 5, 11 - i * 2, 0, 7); ctx.fill(); }
  });
  item(610, 560, 2.4, () => {
    ctx.fillStyle = '#2b2f36'; ctx.beginPath(); ctx.roundRect(-74, -52, 148, 96, 9); ctx.fill();
    ctx.fillStyle = '#5aa2ff'; ctx.fillRect(-64, -43, 128, 78);
    ctx.fillStyle = '#fff'; ctx.font = '700 23px ui-monospace, monospace'; ctx.fillText('404: floor', -58, 2, 116);
    ctx.fillStyle = '#c9ced6'; ctx.beginPath(); ctx.roundRect(-88, 44, 176, 14, 6); ctx.fill();
  });
  item(120, 730, 4.1, () => {
    ctx.fillStyle = '#fff'; ctx.fillRect(-44, -56, 88, 112);
    ctx.fillStyle = '#9aa3ad'; for (let i = 0; i < 6; i++) ctx.fillRect(-32, -42 + i * 16, i % 3 === 2 ? 38 : 64, 5);
  });
  item(590, 180, 5.6, () => {
    ctx.fillStyle = '#ffc24a'; ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(-44, -40); ctx.quadraticCurveTo(0, -62, 44, -40); ctx.fill();
    ctx.fillStyle = '#c97a35'; ctx.beginPath(); ctx.moveTo(-46, -38); ctx.quadraticCurveTo(0, -74, 46, -38); ctx.quadraticCurveTo(0, -56, -46, -38); ctx.fill();
    ctx.fillStyle = '#d23c2a'; for (const [a, b] of [[-12, -22], [14, -18], [0, 14]]) { ctx.beginPath(); ctx.arc(a, b, 9, 0, 7); ctx.fill(); }
  });
}

function underwater() {
  return `<defs><linearGradient id="w" x2="0" y2="1"><stop offset="0" stop-color="#54cfd6"/><stop offset=".5" stop-color="#1c7fa6"/><stop offset="1" stop-color="#0c3c66"/></linearGradient></defs>
  ${rect(0, 0, W, H, 'url(#w)')}${[60, 230, 420, 600].map((x, i) => `<path d="M${x} 0L${x + 70} 0L${x - 60 + i * 40} 980L${x - 200 + i * 40} 980Z" fill="#fff" opacity=".09"/>`).join('')}
  <path d="M0 1150Q180 1090 360 1140T720 1110V1280H0Z" fill="#d8bf88"/><path d="M0 1200Q200 1150 420 1200T720 1180V1280H0Z" fill="#c1a56b"/>
  <g transform="translate(500 205)"><path d="M-190 20Q-110 -80 60 -56L104 -128L122 -40Q170 -20 196 -74L188 60Q150 24 120 32Q-60 104 -190 20Z" fill="#64788c"/><path d="M-190 20Q-60 104 120 32Q0 44 -190 20Z" fill="#dfe7ec"/><circle cx="-116" cy="-14" r="10" fill="#111"/><circle cx="-113" cy="-17" r="3" fill="#fff"/><path d="M-160 30l10 13 10 -11 10 14 10 -12 10 13 10 -13 10 11" fill="none" stroke="#fff" stroke-width="5"/><path d="M-66 50l22 -4 8 20 -8 74 -20 16 -14 -20 6 -70Z" fill="#d23c2a"/><path d="M-66 50l22 -4 4 18 -26 4Z" fill="#9f2318"/></g>
  ${rect(26, 930, 190, 16, '#7b5637')}${rect(44, 946, 14, 230, '#7b5637')}${rect(186, 946, 14, 230, '#7b5637')}${rect(70, 836, 116, 80, '#22282f', 'rx="6"')}${rect(78, 844, 100, 64, '#9be3ff')}${rect(118, 916, 18, 16, '#22282f')}`;
}
function sea(ctx: Ctx, t: number) {
  ctx.lineCap = 'round';
  [[36, 260], [262, 180], [500, 210], [640, 320], [690, 220]].forEach(([x, tall], i) => {
    ctx.strokeStyle = i % 2 ? '#2f8f5b' : '#1f6f52';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(x, 1190);
    const k = Math.sin(t * 1.3 + i) * 34;
    ctx.bezierCurveTo(x - k, 1190 - tall * 0.35, x + k, 1190 - tall * 0.7, x + k * 0.6, 1190 - tall);
    ctx.stroke();
  });
  [['#ff9f43', 480, 60, 1], ['#ffe066', 660, 44, -1], ['#ff6b81', 150, 76, 1], ['#ff9f43', 790, 90, -1]].forEach(([c, y, v, dir], i) => {
    const span = W + 240;
    const p = (t * (v as number) + i * 260) % span;
    ctx.save();
    ctx.translate(dir === 1 ? p - 120 : W + 120 - p, (y as number) + Math.sin(t * 2 + i) * 12);
    ctx.scale(dir as number, 1);
    ctx.fillStyle = c as string;
    ctx.beginPath(); ctx.ellipse(0, 0, 44, 26, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-72, -26 + Math.sin(t * 9 + i) * 7); ctx.lineTo(-72, 26 + Math.sin(t * 9 + i) * 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-6, -24, 9, 48);
    ctx.beginPath(); ctx.arc(24, -6, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(26, -6, 4, 0, 7); ctx.fill();
    ctx.restore();
  });
  ctx.strokeStyle = 'rgba(255,255,255,.65)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const y = H - ((t * (70 + (i % 5) * 24) + i * 190) % (H + 60));
    ctx.beginPath(); ctx.arc(30 + ((i * 173) % 660) + Math.sin(t * 2 + i) * 12, y, 6 + (i % 4) * 5, 0, 7); ctx.stroke();
  }
}

function fridge() {
  const shelf = (y: number) => rect(30, y, 660, 14, '#ffffff', 'opacity=".95"') + rect(30, y + 14, 660, 8, '#9fb9c9', 'opacity=".6"');
  const jar = (x: number, y: number, c: string) => rect(x, y - 96, 70, 96, c, 'rx="10"') + rect(x + 4, y - 112, 62, 20, '#d23c2a', 'rx="5"') + rect(x + 8, y - 68, 54, 38, '#fff', 'opacity=".85"');
  return `<defs><radialGradient id="f" cx=".5" cy=".08" r="1"><stop offset="0" stop-color="#fffdf0"/><stop offset=".4" stop-color="#dcebf3"/><stop offset="1" stop-color="#95b2c4"/></radialGradient></defs>
  ${rect(0, 0, W, H, 'url(#f)')}${rect(0, 0, 30, H, '#c4d4de')}${rect(690, 0, 30, H, '#c4d4de')}${rect(250, 26, 220, 30, '#fffbe0', 'rx="15"')}
  ${shelf(330)}${shelf(640)}${shelf(950)}
  <g><path d="M60 330V170L100 120H170L200 170V330Z" fill="#fff"/><path d="M60 170H200V230H60Z" fill="#3a84e9"/><path d="M100 120L60 170H200L170 120Z" fill="#dfe8ee"/><text x="130" y="212" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="30" fill="#fff">MILK?</text></g>
  ${jar(230, 330, '#f0b93a')}${jar(312, 330, '#7bb661')}${times(4, (i) => `<ellipse cx="${436 + i * 58}" cy="304" rx="25" ry="33" fill="${i === 2 ? '#e8c39c' : '#fbf3e6'}"/>`)}${rect(404, 306, 236, 24, '#9aa8b2', 'rx="6"')}${times(4, (i) => i === 1 ? `<path d="M484 296h8M500 296h8M487 308q9 8 18 0" stroke="#333" stroke-width="4" fill="none"/>` : '')}
  ${rect(48, 540, 150, 100, '#ff8f5c', 'rx="10"')}${rect(42, 526, 162, 22, '#fff', 'rx="6"')}<g transform="rotate(-6 122 596)">${rect(64, 568, 118, 52, '#ffe66b')}<text x="123" y="590" text-anchor="middle" font-family="Arial" font-weight="700" font-size="18" fill="#333">NOT YOURS</text><text x="123" y="611" text-anchor="middle" font-family="Arial" font-weight="700" font-size="17" fill="#333">(since 2023)</text></g>
  <path d="M560 640a58 58 0 0 1 116 0Z" fill="#ffd94a"/><path d="M572 640a46 46 0 0 1 92 0Z" fill="#fff3b0"/>${rect(508, 510, 44, 130, '#c62f22', 'rx="12"')}${rect(518, 480, 24, 34, '#fff', 'rx="5"')}
  ${rect(44, 880, 190, 34, '#c08a55')}${rect(44, 914, 190, 36, '#d29b62')}<path d="M560 950c-40 -90 -10 -150 30 -160c50 14 80 80 60 160Z" fill="#5aa35a"/><path d="M590 790q10 -40 36 -44" stroke="#3b7d3b" stroke-width="9" fill="none"/>
  ${rect(40, 1020, 640, 230, '#e8f2f7', 'rx="16" opacity=".8"')}${rect(270, 1050, 180, 16, '#9fb9c9', 'rx="8"')}`;
}
function mist(ctx: Ctx, t: number) {
  for (let i = 0; i < 7; i++) {
    const x = ((i * 150 + t * 32) % (W + 400)) - 200;
    const y = 1180 + (i % 3) * 34 - i * 12;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 190);
    g.addColorStop(0, 'rgba(255,255,255,.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 190, y - 190, 380, 380);
  }
}

export const SCENES: Scene[] = [
  { id: 'studio', name: 'Studio', group: 'serious', svg: studio() },
  { id: 'office', name: 'Corner office', group: 'serious', svg: office(), soften: 5 },
  { id: 'library', name: 'Library', group: 'serious', svg: library(), soften: 5 },
  { id: 'whiteboard', name: 'Whiteboard', group: 'serious', svg: whiteboard(), soften: 4 },
  { id: 'loft', name: 'Brick loft', group: 'serious', svg: loft(), soften: 5 },
  { id: 'fire', name: 'All under control', group: 'clumsy', svg: onFire(), animate: flames },
  { id: 'cats', name: 'Cat committee', group: 'clumsy', svg: cats(), animate: catLife },
  { id: 'fridge', name: 'Inside the fridge', group: 'clumsy', svg: fridge(), animate: mist },
  { id: 'laundry', name: 'Laundry day', group: 'clumsy', svg: laundry(), animate: socksOnLine },
  { id: 'sea', name: 'Deep dive sync', group: 'clumsy', svg: underwater(), animate: sea },
  { id: 'space', name: 'Zero gravity', group: 'clumsy', svg: zeroG(), animate: floating },
];

const ready = new Map<string, HTMLCanvasElement>();
const loading = new Map<string, Promise<HTMLCanvasElement>>();

/** Rasterise a scene once, softened like an out-of-focus room. */
export function sceneCanvas(id: string): Promise<HTMLCanvasElement> {
  let p = loading.get(id);
  if (!p) {
    p = (async () => {
      const scene = SCENES.find((s) => s.id === id)!;
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${scene.svg}</svg>`);
      await img.decode();
      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const ctx = out.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      if (scene.soften) {
        const tmp = document.createElement('canvas');
        tmp.width = W / scene.soften;
        tmp.height = H / scene.soften;
        const t = tmp.getContext('2d')!;
        t.imageSmoothingQuality = 'high';
        t.drawImage(img, 0, 0, tmp.width, tmp.height);
        ctx.drawImage(tmp, 0, 0, W, H);
      } else ctx.drawImage(img, 0, 0);
      ready.set(id, out);
      return out;
    })();
    loading.set(id, p);
  }
  return p;
}
sceneCanvas.ready = (id: string) => ready.get(id);

const thumbs = new Map<string, Promise<string>>();
export function sceneThumb(id: string) {
  let p = thumbs.get(id);
  if (!p) {
    p = sceneCanvas(id).then((art) => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(art, 0, 0);
      SCENES.find((s) => s.id === id)?.animate?.(ctx, 3);
      const small = document.createElement('canvas');
      small.width = 198; small.height = 352;
      const s = small.getContext('2d')!;
      s.imageSmoothingQuality = 'high';
      s.drawImage(c, 0, 0, 198, 352);
      return small.toDataURL('image/jpeg', 0.86);
    });
    thumbs.set(id, p);
  }
  return p;
}
