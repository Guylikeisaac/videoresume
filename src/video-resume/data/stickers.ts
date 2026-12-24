import type { Motion } from '../types';

export interface StickerDef {
  id: string;
  name: string;
  group: 'Memes' | 'Office' | 'Reactions' | 'Wear it';
  box: [number, number];
  body: string;
  motion: Motion;
  size?: number;
  /** Sticks to the face: x, y and width measured in eye distances. */
  face?: [number, number, number];
}

const F = `font-family="Impact,'Arial Black',sans-serif" font-weight="900"`;
const B = `font-family="'Arial Black',Arial,sans-serif" font-weight="900"`;
const txt = (x: number, y: number, size: number, len: number, fill: string, s: string, font = F, extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" textLength="${len}" lengthAdjust="spacingAndGlyphs" fill="${fill}" ${font} ${extra}>${s}</text>`;
const px = (cells: string, u: number, fill: string) =>
  cells.trim().split('\n').map((row, y) => [...row.trim()].map((c, x) => (c === '#' ? `<rect x="${x * u}" y="${y * u}" width="${u + 0.4}" height="${u + 0.4}" fill="${fill}"/>` : c === 'o' ? `<rect x="${x * u}" y="${y * u}" width="${u + 0.4}" height="${u + 0.4}" fill="#fff"/>` : '')).join('')).join('');
const burst = (cx: number, cy: number, r1: number, r2: number, n: number, fill: string) =>
  `<path d="M${Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1, a = (i * Math.PI) / n; return `${(cx + Math.sin(a) * r).toFixed(1)} ${(cy - Math.cos(a) * r).toFixed(1)}`; }).join('L')}Z" fill="${fill}"/>`;

export const STICKERS: StickerDef[] = [
  // Memes: original drawings that riff on the format, so nothing here needs an image licence.
  { id: 'sixseven', name: '6 7', group: 'Memes', box: [240, 170], motion: 'wiggle', body: `<g transform="rotate(-10 70 90)">${txt(70, 142, 160, 92, '#ff4d5e', '6')}</g><g transform="rotate(9 172 90)">${txt(172, 136, 160, 88, '#3a84e9', '7')}</g>` },
  { id: 'aura', name: '+1000 aura', group: 'Memes', box: [260, 180], motion: 'pulse', body: `${burst(130, 90, 88, 62, 16, '#5b2bd8')}${burst(130, 90, 70, 52, 16, '#8f5bff')}${txt(130, 92, 62, 196, '#fff', '+1000', F, 'stroke="#2b0f7a" stroke-width="9" paint-order="stroke"')}${txt(130, 134, 40, 112, '#ffe45c', 'AURA', F, 'stroke="#2b0f7a" stroke-width="8" paint-order="stroke"')}` },
  { id: 'stonks', name: 'Stonks', group: 'Memes', box: [260, 190], motion: 'bob', body: `<path d="M14 150L84 92L122 122L196 50L178 32L244 18L230 84L212 66L122 156L84 124L30 170Z" fill="#ff7a1a"/>${txt(120, 184, 46, 190, '#123a86', 'STONKS')}` },
  { id: 'cook', name: 'Let me cook', group: 'Memes', box: [220, 200], motion: 'wiggle', body: `<ellipse cx="96" cy="82" rx="74" ry="26" fill="#2b2e35"/><ellipse cx="96" cy="76" rx="62" ry="18" fill="#4b505b"/><rect x="160" y="70" width="58" height="17" rx="8" fill="#7a4a2a"/><circle cx="82" cy="72" r="24" fill="#fff"/><circle cx="84" cy="70" r="11" fill="#ffb92e"/><path d="M52 34q-12 -14 0 -26M92 28q-12 -14 0 -26M130 34q-12 -14 0 -26" stroke="#9aa3b0" stroke-width="7" fill="none" stroke-linecap="round"/>${txt(110, 148, 44, 186, '#e0321f', 'LET ME')}${txt(110, 192, 50, 130, '#e0321f', 'COOK')}` },
  { id: 'eww', name: 'Eww, no', group: 'Memes', box: [230, 170], motion: 'wiggle', body: `<path d="M20 12H210Q224 12 224 26V104Q224 118 210 118H92L52 156L58 118H20Q6 118 6 104V26Q6 12 20 12Z" fill="#c8f04a"/>${txt(115, 84, 58, 184, '#203000', 'Eww, no.', B)}` },
  { id: 'damage', name: 'Emotional damage', group: 'Memes', box: [270, 190], motion: 'pulse', body: `<g transform="translate(0 28.5) scale(1 .7)">${burst(135, 95, 132, 96, 13, '#ffd21f')}</g>${txt(135, 88, 44, 176, '#d3201a', 'EMOTIONAL', F, 'transform="rotate(-6 135 95)"')}${txt(135, 132, 52, 156, '#111', 'DAMAGE', F, 'transform="rotate(-6 135 95)"')}` },
  { id: 'muchhire', name: 'Much hire', group: 'Memes', box: [272, 184], motion: 'bob', body: `<g font-family="'Comic Sans MS','Comic Neue',cursive" font-weight="700" stroke="#1a1a1a" stroke-width="5" paint-order="stroke"><text x="10" y="44" font-size="34" fill="#ff5ea8">much skill</text><text x="104" y="92" font-size="36" fill="#4ad7ff">very hire</text><text x="22" y="132" font-size="32" fill="#ffe14a">so roadmap</text><text x="150" y="172" font-size="38" fill="#7dff6b">wow</text></g>` },
  { id: 'brain', name: 'Brain buffering', group: 'Memes', box: [210, 200], motion: 'pulse', body: `<path d="M104 14c-24 -14 -52 0 -52 24c-28 2 -38 36 -18 52c-12 26 12 50 36 44c10 14 34 10 34 -8Z" fill="#ff9fb0"/><path d="M106 14c24 -14 52 0 52 24c28 2 38 36 18 52c12 26 -12 50 -36 44c-10 14 -34 10 -34 -8Z" fill="#ff8aa0"/><path d="M52 40q18 0 22 18M34 90q22 -8 34 6M158 40q-18 0 -22 18M176 90q-22 -8 -34 6M105 14v114" stroke="#c9506c" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="10" y="152" width="190" height="34" rx="17" fill="#16181d"/><rect x="16" y="158" width="62" height="22" rx="11" fill="#4ade80"/>${txt(136, 176, 19, 92, '#fff', 'buffering', B)}` },
  { id: 'sidecat', name: 'Judging cat', group: 'Memes', box: [200, 190], motion: 'still', body: `<path d="M24 74L30 6L78 38H122L170 6L176 74Q190 170 100 178Q10 170 24 74Z" fill="#f0e8dc"/><path d="M38 50L41 26L62 42ZM162 50L159 26L138 42Z" fill="#f5a9a0"/><path d="M78 38H122L112 66H88Z" fill="#8a6a50"/><ellipse cx="66" cy="96" rx="25" ry="17" fill="#fff" stroke="#3a2c22" stroke-width="5"/><ellipse cx="134" cy="96" rx="25" ry="17" fill="#fff" stroke="#3a2c22" stroke-width="5"/><circle cx="80" cy="97" r="11" fill="#17120e"/><circle cx="148" cy="97" r="11" fill="#17120e"/><path d="M38 82L92 86M108 86L162 82" stroke="#3a2c22" stroke-width="8" stroke-linecap="round"/><path d="M92 120h16l-8 9Z" fill="#e0706c"/><path d="M80 144q20 -12 40 0" stroke="#3a2c22" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M14 118l36 6M12 138l38 -2M186 118l-36 6M188 138l-38 -2" stroke="#b7a690" stroke-width="4"/>` },
  { id: 'fine', name: 'This is fine', group: 'Memes', box: [210, 210], motion: 'still', body: `<path d="M20 150Q0 90 44 60Q42 92 66 96Q58 40 104 8Q100 58 134 74Q144 56 138 34Q200 80 188 150Z" fill="#ff6a1f"/><path d="M50 150Q40 112 68 96Q74 116 92 112Q90 78 114 62Q116 96 144 104Q162 122 154 150Z" fill="#ffc531"/><path d="M62 104H140V156Q140 168 128 168H74Q62 168 62 156Z" fill="#fff"/><path d="M140 116q28 0 28 20t-28 18" stroke="#fff" stroke-width="10" fill="none"/><path d="M82 130v6M118 130v6M88 150h24" stroke="#222" stroke-width="6" stroke-linecap="round"/>${txt(105, 204, 34, 180, '#1b1b1b', 'THIS IS FINE')}` },
  { id: 'skeleton', name: 'Skeleton hype', group: 'Memes', box: [220, 200], motion: 'wiggle', body: `<path d="M52 20C100 -10 150 18 142 74C140 92 128 96 126 116H66C64 96 50 92 48 74C46 50 44 30 52 20Z" fill="#f5f1e6"/><circle cx="76" cy="66" r="15" fill="#16181d"/><circle cx="116" cy="66" r="15" fill="#16181d"/><path d="M96 80l-7 14h14Z" fill="#16181d"/><path d="M78 104v14M90 104v16M102 104v16M114 104v14" stroke="#16181d" stroke-width="4"/><path d="M118 104H210V142Q206 178 164 194Q122 178 118 142Z" fill="#8b2f2a"/><path d="M130 116H198V142Q194 168 164 180Q134 168 130 142Z" fill="#c9463c"/><circle cx="164" cy="142" r="14" fill="#f0c04a"/><path d="M18 184L96 128" stroke="#aab2bd" stroke-width="12" stroke-linecap="round"/><path d="M28 156L50 184" stroke="#c99a3a" stroke-width="11" stroke-linecap="round"/>` },

  { id: 'hire', name: 'Hire me stamp', group: 'Office', box: [250, 130], motion: 'still', body: `<g transform="rotate(-7 125 65)"><rect x="16" y="20" width="218" height="90" rx="12" fill="#fff" stroke="#1f9d57" stroke-width="9"/>${txt(125, 88, 62, 184, '#1f9d57', 'HIRE ME')}</g>` },
  { id: 'majdoor', name: 'Corporate majdoor', group: 'Office', box: [260, 130], motion: 'still', body: `<rect x="6" y="8" width="248" height="114" rx="14" fill="#ffc21a"/><path d="M6 96h248v12q0 14 -14 14H20q-14 0 -14 -14Z" fill="#17181b"/><path d="M20 122l18 -26h22l-18 26ZM74 122l18 -26h22l-18 26ZM128 122l18 -26h22l-18 26ZM182 122l18 -26h22l-18 26Z" fill="#ffc21a"/>${txt(130, 48, 34, 204, '#17181b', 'CORPORATE')}${txt(130, 88, 40, 204, '#17181b', 'MAJDOOR')}` },
  { id: 'chai', name: 'Runs on chai', group: 'Office', box: [190, 210], motion: 'bob', body: `<path d="M52 44H138L126 152H64Z" fill="#dff1f7"/><path d="M56 66H134L125 148H65Z" fill="#c67a3c"/><path d="M56 66H134L133 78H57Z" fill="#e7b07a"/><path d="M76 48L82 150M114 48L108 150" stroke="#fff" stroke-width="6" opacity=".55"/><path d="M78 34q-12 -14 0 -28M110 34q-12 -14 0 -28" stroke="#a9b2bd" stroke-width="7" fill="none" stroke-linecap="round"/>${txt(95, 198, 38, 178, '#8a4517', 'RUNS ON CHAI')}` },
  { id: 'mute', name: 'You’re on mute', group: 'Office', box: [250, 90], motion: 'wiggle', body: `<rect x="6" y="8" width="238" height="74" rx="37" fill="#17181b"/><circle cx="43" cy="45" r="27" fill="#ef4444"/><path d="M43 29a7 7 0 0 1 7 7v9a7 7 0 0 1 -14 0v-9a7 7 0 0 1 7 -7ZM30 45a13 13 0 0 0 26 0M43 58v6M29 30L57 60" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/>${txt(156, 54, 25, 158, '#fff', 'You’re on mute', B)}` },
  { id: 'email', name: 'Per my last email', group: 'Office', box: [240, 170], motion: 'still', body: `<rect x="8" y="10" width="224" height="150" rx="14" fill="#3a84e9"/><path d="M8 24L120 104L232 24Q230 10 218 10H22Q10 10 8 24Z" fill="#7db2ff"/>${txt(120, 134, 30, 196, '#fff', 'per my last email', B)}` },
  { id: 'ship', name: 'Ships fast', group: 'Office', box: [190, 210], motion: 'bob', body: `<path d="M95 6C136 40 138 98 122 134H68C52 98 54 40 95 6Z" fill="#f4f6f8"/><path d="M95 6C112 20 122 38 127 58H63C68 38 78 20 95 6Z" fill="#e0321f"/><circle cx="95" cy="82" r="17" fill="#3a84e9" stroke="#1d3c70" stroke-width="6"/><path d="M60 98L30 146L70 134ZM130 98L160 146L120 134Z" fill="#e0321f"/><path d="M72 136H118L95 178Z" fill="#ff9a1f"/><path d="M82 136H108L95 160Z" fill="#ffe45c"/>${txt(95, 206, 34, 160, '#1d3c70', 'SHIPS FAST')}` },
  { id: 'wlb', name: '404 balance', group: 'Office', box: [250, 140], motion: 'still', body: `<rect x="6" y="8" width="238" height="124" rx="12" fill="#fff"/><path d="M6 36V20Q6 8 18 8H232Q244 8 244 20V36Z" fill="#c9ced6"/><circle cx="22" cy="22" r="6" fill="#ef4444"/><circle cx="40" cy="22" r="6" fill="#f5b82e"/><circle cx="58" cy="22" r="6" fill="#33b864"/>${txt(125, 84, 48, 90, '#17181b', '404')}${txt(125, 116, 20, 208, '#5a616b', 'work-life balance', B)}` },

  { id: 'hundred', name: 'Hundred', group: 'Reactions', box: [200, 150], motion: 'pulse', body: `<g transform="rotate(-8 100 70)">${txt(100, 104, 110, 176, '#e3202b', '100', F, 'font-style="italic"')}<path d="M30 124Q100 108 172 118M50 142Q100 130 156 136" stroke="#e3202b" stroke-width="9" fill="none" stroke-linecap="round"/></g>` },
  { id: 'lol', name: 'Crying laughing', group: 'Reactions', box: [200, 180], motion: 'wiggle', body: `<circle cx="100" cy="90" r="78" fill="#ffcf33"/><path d="M50 74q16 -20 32 0M118 74q16 -20 32 0" stroke="#5b3a10" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M50 96H150Q146 148 100 148Q54 148 50 96Z" fill="#5b2210"/><path d="M58 98H142L138 112H62Z" fill="#fff"/><path d="M36 88q-34 14 -26 40q18 14 32 -4q6 -14 -6 -36ZM164 88q34 14 26 40q-18 14 -32 -4q-6 -14 6 -36Z" fill="#4fb4ff"/>` },
  { id: 'dead', name: 'I’m dead', group: 'Reactions', box: [180, 190], motion: 'wiggle', body: `<path d="M90 8C150 8 172 52 160 96C156 112 138 116 136 132V150Q136 160 126 160H54Q44 160 44 150V132C42 116 24 112 20 96C8 52 30 8 90 8Z" fill="#eef0f3"/><circle cx="60" cy="80" r="22" fill="#17181b"/><circle cx="120" cy="80" r="22" fill="#17181b"/><path d="M90 100l-10 18h20Z" fill="#17181b"/><path d="M66 134v26M82 134v26M98 134v26M114 134v26" stroke="#17181b" stroke-width="6"/>` },
  { id: 'fire', name: 'Fire', group: 'Reactions', box: [160, 200], motion: 'pulse', body: `<path d="M84 6Q92 52 124 78Q160 112 146 154Q130 194 80 194Q28 194 14 150Q6 110 40 82Q42 104 58 108Q48 50 84 6Z" fill="#ff5a1f"/><path d="M84 88Q92 112 108 126Q124 150 108 174Q96 188 78 188Q50 186 44 162Q42 140 60 126Q64 140 74 140Q70 110 84 88Z" fill="#ffd23e"/>` },
  { id: 'heart', name: 'Heart', group: 'Reactions', box: [180, 160], motion: 'pulse', body: `<path d="M90 150C20 104 6 74 10 46C16 10 66 0 90 36C114 0 164 10 170 46C174 74 160 104 90 150Z" fill="#ff3860"/><path d="M36 48q4 -20 24 -20" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" opacity=".8"/>` },
  { id: 'sparkle', name: 'Sparkles', group: 'Reactions', box: [180, 180], motion: 'bob', body: `<path d="M76 20Q84 86 150 96Q84 106 76 172Q68 106 4 96Q68 86 76 20Z" fill="#ffd13b"/><path d="M144 6Q148 32 174 36Q148 40 144 66Q140 40 114 36Q140 32 144 6Z" fill="#ffe37a"/><path d="M146 122Q149 140 168 144Q149 148 146 168Q143 148 124 144Q143 140 146 122Z" fill="#ffe37a"/>` },

  { id: 'shades', name: 'Deal with it', group: 'Wear it', box: [280, 60], motion: 'still', size: 0.5, face: [0, 0.08, 2.75], body: '<g shape-rendering="crispEdges">' + px(`
############################
############################
..############..############
..##oo##oo####..##oo##oo####
...##oo##oo##....##oo##oo##.
....########......########..`, 10, '#0d0d10') + '</g>' },
  { id: 'hardhat', name: 'Hard hat', group: 'Wear it', box: [260, 140], motion: 'still', face: [0, -1.95, 3.5], body: `<path d="M34 104Q34 14 130 14Q226 14 226 104Z" fill="#ffc21a"/><path d="M108 16H152V104H108Z" fill="#ffd95e"/><path d="M8 100H252Q256 128 130 128Q4 128 8 100Z" fill="#e8a500"/>` },
  { id: 'crown', name: 'Main character', group: 'Wear it', box: [240, 150], motion: 'still', face: [0, -2.1, 2.7], body: `<path d="M20 132L10 34L70 82L120 12L170 82L230 34L220 132Z" fill="#ffc93c"/><path d="M20 112H220V140H20Z" fill="#e59a0c"/><circle cx="120" cy="96" r="13" fill="#e3365a"/><circle cx="60" cy="126" r="8" fill="#3a84e9"/><circle cx="180" cy="126" r="8" fill="#3a84e9"/><circle cx="120" cy="126" r="8" fill="#33b864"/>` },
  { id: 'nose', name: 'Clown nose', group: 'Wear it', box: [100, 100], motion: 'still', face: [0, 0.72, 0.8], body: `<circle cx="50" cy="50" r="44" fill="#e8222e"/><ellipse cx="36" cy="32" rx="13" ry="9" fill="#fff" opacity=".75"/>` },
  { id: 'tache', name: 'Fancy moustache', group: 'Wear it', box: [240, 90], motion: 'still', face: [0, 1.08, 1.7], body: `<path d="M120 26C94 4 60 16 50 40C42 56 22 58 8 42C10 78 70 92 120 54C170 92 230 78 232 42C218 58 198 56 190 40C180 16 146 4 120 26Z" fill="#2a1b12"/>` },
];

const PAD = 14;
const images = new Map<string, HTMLImageElement>();

/** Adds the white die-cut edge and shadow, then caches the image. */
export function stickerImage(id: string) {
  let img = images.get(id);
  if (!img) {
    const s = STICKERS.find((d) => d.id === id) ?? STICKERS[0];
    const plain = s.group === 'Wear it';
    const pad = plain ? 0 : PAD;
    const [w, h] = [s.box[0] + pad * 2, s.box[1] + pad * 2];
    const cut = '<filter id="cut" x="-15%" y="-15%" width="130%" height="135%"><feMorphology in="SourceAlpha" operator="dilate" radius="6" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="e"/><feDropShadow in="e" dx="0" dy="3" stdDeviation="3" flood-opacity=".35" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="${-pad} ${-pad} ${w} ${h}">${plain ? '' : cut}<g ${plain ? '' : 'filter="url(#cut)"'}>${s.body}</g></svg>`);
    images.set(id, img);
  }
  return img;
}
