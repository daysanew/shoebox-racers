// Paint jobs, wheel faces, number stickers and the shared toy materials.
import { THREE, canvas, texture } from './kit.js';
import { part } from './parts.js';
import { rng } from './track.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, ...o });
export const MAT = {
  glass: std('#1c2a3a', { roughness: 0.08, metalness: 0.4 }), rubber: std('#26262b', { roughness: 0.85 }), dark: std('#303039', { roughness: 0.6 }),
  chrome: std('#e9eef4', { metalness: 1, roughness: 0.16 }), gold: std('#ffbf3a', { metalness: 1, roughness: 0.24 }), white: std('#f7f5ee'), cream: std('#f1deb0'),
  red: std('#e3262e'), orange: std('#ff7a18'), yellow: std('#ffcf2b'), green: std('#2f9e4c'), blue: std('#2a7de1'), pink: std('#ff7fb0'), brown: std('#7a4a26', { roughness: 0.7 }), wood: std('#e3ab6d', { roughness: 0.6 }),
  waffle: std('#d99a4e', { roughness: 0.75 }), black: std('#15151a'), purple: std('#7a35c9'),
  lamp: std('#fff3c4', { emissive: '#ffe9a0', emissiveIntensity: 0.7 }), tail: std('#ff3b30', { emissive: '#ff2a1a', emissiveIntensity: 0.5 }),
  siren: std('#3aa0ff', { emissive: '#1f7bff', emissiveIntensity: 1.2 }), flame: new THREE.MeshBasicMaterial({ color: '#ffb02e' }),
};

const mix = (hex, to, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color(to), k).getHexString();
const starPath = (g, x, y, r, n = 5, inner = 0.45, rot = -Math.PI / 2) => {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath();
};

// 512 square: rows 0-256 are the view from above (front on the left), 256-512 the side view (road at the bottom).
function drawPaint(g, base, trim, pattern, rainbow) {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  if (rainbow) {
    const k = g.createLinearGradient(0, 0, 512, 0);
    for (let i = 0; i <= 12; i++) k.addColorStop(i / 12, `hsl(${(i * 60) % 360} 95% 58%)`);
    g.fillStyle = k; g.fillRect(0, 0, 512, 512);
  }
  g.fillStyle = trim; g.strokeStyle = trim;
  const r = rng(11), both = fn => { for (const y0 of [0, 256]) { g.save(); g.beginPath(); g.rect(0, y0, 512, 256); g.clip(); g.translate(0, y0); fn(y0 === 0); g.restore(); } };
  if (pattern === 'stripes') { g.fillRect(0, 86, 512, 28); g.fillRect(0, 142, 512, 28); g.fillRect(0, 512 - 76, 512, 12); }
  if (pattern === 'spots') both(() => { for (let i = 0; i < 46; i++) { g.beginPath(); g.arc((i % 12) * 46 + (Math.floor(i / 12) % 2) * 23, Math.floor(i / 12) * 60 + 40, 14, 0, 7); g.fill(); } });
  if (pattern === 'checks') both(() => { for (let x = 0; x < 16; x++) for (let y = 0; y < 8; y++) if ((x + y) % 2) g.fillRect(x * 32, y * 32, 32, 32); });
  if (pattern === 'stars') both(() => { for (let i = 0; i < 34; i++) { starPath(g, (i % 9) * 60 + (Math.floor(i / 9) % 2) * 30, Math.floor(i / 9) * 62 + 36, 13 + (i % 3) * 5); g.fill(); } });
  if (pattern === 'bolt') both(top => {
    const y = top ? 128 : 172;
    g.beginPath(); [[20, 0], [210, -44], [190, -8], [330, -46], [300, -6], [500, -34], [290, 40], [318, 8], [170, 46], [196, 12]].forEach(([a, b]) => g.lineTo(a, y + b)); g.closePath();
    g.lineJoin = 'round'; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
  });
  if (pattern === 'flames') for (const [col, len, off] of [[trim, 1, 0], ['#ff8a1e', 0.76, 0], ['#ffe14d', 0.5, 0]]) {
    g.fillStyle = col;
    both(() => {
      g.beginPath(); g.moveTo(0, 0);
      for (let i = 0; i < 6; i++) {
        const y = i * 44, L = (170 + ((i * 97) % 130)) * len;
        g.lineTo(60 * len + 40, y + 4); g.bezierCurveTo(L * 0.7, y - 2, L * 0.8, y + 26, L + 60, y + 16); g.bezierCurveTo(L * 0.8, y + 44, L * 0.5, y + 30, 60 * len + 36, y + 44);
      }
      g.lineTo(0, 264); g.closePath(); g.fill();
    });
  }
  if (pattern === 'camo') for (const col of [trim, mix(base, '#000000', 0.35), mix(base, '#ffffff', 0.3)]) {
    g.fillStyle = col;
    for (let i = 0; i < 22; i++) { const x = r() * 512, y = r() * 512; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 60, y + (r() - 0.5) * 34, 14 + r() * 26, 8 + r() * 14, r() * 3, 0, 7); g.fill(); } }
  }
  if (pattern === 'tiger') both(() => {
    for (let i = 0; i < 9; i++) for (const up of [0, 1]) {
      const x = 40 + i * 54 + up * 22, tip = up ? 60 + (i % 3) * 22 : 196 - (i % 3) * 22, y = up ? 256 : 0;
      g.beginPath(); g.moveTo(x - 13, y); g.quadraticCurveTo(x - 20, 128, x + 10, tip + (up ? 0 : 0)); g.quadraticCurveTo(x + 4, 128, x + 14, y); g.closePath(); g.fill();
    }
  });
  if (pattern === 'splat') both(() => {
    for (let i = 0; i < 7; i++) {
      const x = 30 + r() * 450, y = 50 + r() * 160, R = 18 + r() * 22;
      g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + r(), q = R + 8 + r() * 26; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, 4 + r() * 5, 0, 7); g.fill(); }
    }
  });
}

const paintCache = new Map(), trimCache = new Map(), wheelCache = new Map(), numCache = new Map();

export function paintMat(cfg) {
  const key = [cfg.paint, cfg.trim, cfg.pattern].join();
  if (!paintCache.has(key)) {
    const p = part('paint', cfg.paint), trim = part('paint', cfg.trim).c;
    const tex = texture(canvas(512, 512, g => drawPaint(g, p.c, trim, cfg.pattern, p.rainbow)));
    if (p.rainbow && cfg.pattern === 'none') tex.wrapS = THREE.RepeatWrapping;
    const m = std('#ffffff', { map: tex, roughness: p.metal ? 0.18 : 0.3, metalness: p.metal ? 0.55 : 0.02 });
    if (p.glow) { m.emissive.set('#ffffff'); m.emissiveMap = tex; m.emissiveIntensity = 0.75; }
    m.userData.planar = true; m.userData.cycle = p.rainbow && cfg.pattern === 'none';
    paintCache.set(key, m);
  }
  return paintCache.get(key);
}
export function trimMat(id) {
  if (!trimCache.has(id)) trimCache.set(id, std(part('paint', id).c, { roughness: 0.35 }));
  return trimCache.get(id);
}

export function numberMat(n) {
  if (!numCache.has(n)) {
    const t = texture(canvas(128, 128, g => {
      g.fillStyle = '#15151a'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill();
      g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();
      g.fillStyle = '#15151a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${n > 9 ? 62 : 78}px "Bowlby One", Impact, sans-serif`; g.fillText(String(n), 64, 70);
    }));
    numCache.set(n, std('#ffffff', { map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  return numCache.get(n);
}
export function refreshNumbers() { for (const m of numCache.values()) { m.map.dispose(); m.dispose(); } numCache.clear(); }

const disc = (g, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(64, 64, r, 0, 7); g.fill(); };
const FACES = {
  classic(g) { disc(g, 64, '#26262b'); disc(g, 42, '#d9dfe6'); g.fillStyle = '#4a4f5a'; for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.beginPath(); g.arc(64 + Math.cos(a) * 25, 64 + Math.sin(a) * 25, 9, 0, 7); g.fill(); } disc(g, 9, '#8a919c'); },
  retro(g) { disc(g, 64, '#26262b'); disc(g, 54, '#fbf8ee'); disc(g, 38, '#26262b'); disc(g, 33, '#e8edf2'); disc(g, 14, '#e3262e'); },
  button(g) { disc(g, 64, '#2a7de1'); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.stroke(); g.fillStyle = '#12305c'; for (const [x, y] of [[50, 50], [78, 50], [50, 78], [78, 78]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } g.strokeStyle = '#ffd23a'; g.lineWidth = 6; g.beginPath(); g.moveTo(50, 50); g.lineTo(78, 78); g.moveTo(78, 50); g.lineTo(50, 78); g.stroke(); },
  cookie(g) { disc(g, 64, '#b9783a'); disc(g, 57, '#d59a55'); g.fillStyle = '#4b2a16'; for (const [x, y, r] of [[40, 40, 9], [80, 34, 8], [92, 70, 9], [60, 66, 10], [36, 82, 8], [70, 98, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } },
  smiley(g) { disc(g, 64, '#e6a900'); disc(g, 58, '#ffd52e'); g.fillStyle = '#2b1d14'; for (const x of [44, 84]) { g.beginPath(); g.ellipse(x, 48, 8, 13, 0, 0, 7); g.fill(); } g.strokeStyle = '#2b1d14'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(64, 64, 34, 0.35, 2.8); g.stroke(); },
  melon(g) { disc(g, 64, '#1d7a37'); disc(g, 56, '#e9f7d2'); disc(g, 50, '#ff4b5c'); g.fillStyle = '#2b1210'; for (let i = 0; i < 10; i++) { const a = i * 0.628, r = i % 2 ? 36 : 22; g.beginPath(); g.ellipse(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 5, 3, a, 0, 7); g.fill(); } },
  pizza(g) { disc(g, 64, '#c98a3e'); disc(g, 54, '#ffcf4f'); g.fillStyle = '#d63a26'; for (const [x, y] of [[44, 40], [84, 44], [90, 80], [60, 72], [36, 84], [66, 102]]) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); } g.fillStyle = '#3f8f3c'; for (let i = 0; i < 9; i++) g.fillRect(30 + (i * 37) % 66, 34 + (i * 53) % 62, 8, 4); g.strokeStyle = 'rgba(120,60,10,.4)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(64 - Math.cos(i * 0.785) * 54, 64 - Math.sin(i * 0.785) * 54); g.lineTo(64 + Math.cos(i * 0.785) * 54, 64 + Math.sin(i * 0.785) * 54); g.stroke(); } },
  record(g) { disc(g, 64, '#17171b'); g.strokeStyle = '#3c3c46'; g.lineWidth = 2; for (let r = 28; r < 62; r += 6) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } disc(g, 22, '#ff5fa2'); g.fillStyle = '#fff'; g.fillRect(50, 50, 28, 4); disc(g, 4, '#17171b'); },
  ball(g) { disc(g, 64, '#fbfbf7'); g.fillStyle = '#1d1d22'; starPath(g, 64, 64, 22, 5, 0.81); g.fill(); g.strokeStyle = '#1d1d22'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; g.beginPath(); g.moveTo(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20); g.lineTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); g.stroke(); g.save(); g.translate(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); starPath(g, 0, 0, 16, 5, 0.81, a); g.fill(); g.restore(); } },
  monster(g) { disc(g, 64, '#1e1e22'); disc(g, 36, '#ffcf2b'); disc(g, 28, '#1e1e22'); g.fillStyle = '#ffcf2b'; for (let i = 0; i < 6; i++) { g.save(); g.translate(64, 64); g.rotate(i * 1.047); g.fillRect(-5, -34, 10, 34); g.restore(); } disc(g, 10, '#d9dfe6'); },
};
const RIM = { classic: '#26262b', retro: '#26262b', button: '#2160b0', cookie: '#b9783a', smiley: '#f2bd12', melon: '#1d7a37', pizza: '#c98a3e', record: '#17171b', ball: '#f4f4ee', monster: '#1e1e22' };
export function wheelMats(id) {
  if (!wheelCache.has(id)) {
    const face = std('#ffffff', { map: texture(canvas(128, 128, g => FACES[id](g))), roughness: 0.55 });
    wheelCache.set(id, { rim: std(RIM[id], { roughness: 0.7 }), face });
  }
  return wheelCache.get(id);
}
export { starPath, std, mix };
