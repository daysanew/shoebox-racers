// What each room looks like: light, floor, walls, plastic and clutter.
import { starPath } from './paint.js';

// painters get a canvas context; walls are 2048 x 512 wrapped all the way round
const vgrad = (g, h, stops) => { const k = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, c]) => k.addColorStop(p, c)); return k; };
const rnd = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function windowPane(g, x, y, w, h, sky, frame, curtain) {
  g.fillStyle = frame; g.fillRect(x - 10, y - 10, w + 20, h + 20);
  g.fillStyle = vgrad(g, 512, sky); g.fillRect(x, y, w, h);
  g.fillStyle = frame; g.fillRect(x + w / 2 - 4, y, 8, h); g.fillRect(x, y + h / 2 - 4, w, 8); g.fillRect(x - 18, y + h + 8, w + 36, 12);
  if (curtain) { g.fillStyle = curtain; for (const s of [0, 1]) { g.beginPath(); const X = s ? x + w + 34 : x - 34, d = s ? -1 : 1; g.moveTo(X, y - 26); g.lineTo(X + d * 78, y - 26); g.quadraticCurveTo(X + d * 66, y + h * 0.5, X + d * 26, y + h + 30); g.lineTo(X, y + h + 30); g.fill(); } g.fillRect(x - 50, y - 34, w + 100, 12); }
}
function shelf(g, x, y, w, h, wood, seed) {
  const r = rnd(seed), cols = ['#c94b4b', '#3f77b5', '#4d9a5b', '#e0a53a', '#7b57a8', '#d9d2c0'];
  g.fillStyle = wood; g.fillRect(x, y, w, h);
  for (let row = 0; row < 3; row++) {
    const ry = y + 10 + row * (h - 10) / 3, rh = (h - 10) / 3 - 12; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 10, ry, w - 20, rh);
    for (let q = x + 14; q < x + w - 26;) { const bw = 8 + r() * 14, bh = rh * (0.62 + r() * 0.34); g.fillStyle = cols[Math.floor(r() * 6)]; if (r() < 0.85) g.fillRect(q, ry + rh - bh, bw, bh); q += bw + 1; }
  }
}
const stars = (g, w, h, n, seed, col = '#fff') => { const r = rnd(seed); g.fillStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.fillRect(r() * w, r() * h, 2 + r() * 2, 2 + r() * 2); } g.globalAlpha = 1; };
const speck = (g, w, h, n, cols, seed, s = 3) => { const r = rnd(seed); for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.25 + r() * 0.5; g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s); } g.globalAlpha = 1; };

export const THEMES = {
  playroom: {
    sun: ['#fff0d2', 1.89], hemi: ['#ffffff', '#c98a5a', 0.72], fog: ['#f3dcc0', 170, 430], env: 0.55,
    road: { base: '#ff7d1f', edge: '#e2620c', line: '#fff3dc', dash: '#ffd9a6' }, lips: ['#1f74d8', '#ffc91f'], under: '#c9520a', pillar: ['#e3262e', '#1767d8', '#1f9d49', '#ffc91f'],
    floor(g, w, h) { g.fillStyle = '#5aa6a0'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#6fb8b1', '#4b948e', '#7cc4bd'], 3, 4); g.strokeStyle = '#f4e3c0'; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 150, 0, 7); g.stroke(); g.fillStyle = '#f2a541'; g.beginPath(); g.arc(256, 256, 70, 0, 7); g.fill(); for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]]) { g.fillStyle = '#e8705a'; g.beginPath(); g.arc(x, y, 84, 0, 7); g.fill(); } }, floorSize: 120,
    wall(g, w, h) { g.fillStyle = '#f6e2c3'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = '#f0d4ab'; g.fillRect(x, 0, 32, h); } windowPane(g, 260, 110, 210, 200, [[0, '#8fd0ff'], [1, '#e8f7ff']], '#fffaf0', '#e8705a'); windowPane(g, 1330, 110, 210, 200, [[0, '#8fd0ff'], [1, '#e8f7ff']], '#fffaf0', '#e8705a'); shelf(g, 700, 170, 300, 270, '#a56a3a', 7); g.fillStyle = '#8fb9d8'; g.fillRect(1760, 150, 170, 290); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(1905, 300, 8, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.fillRect(0, 430, w, 82); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 430, w, 5); },
    props: [['letters', 26, 7, [0.8, 1.5]], ['crayon', 9, 3, [0.8, 1.2], ['#1f9d49']], ['crayon', 9, 3, [0.8, 1.2], ['#7a35c9']], ['pencil', 12, 14, [0.8, 1.2]], ['brick', 14, 5, [0.9, 1.6], ['#e3262e']], ['brick', 12, 5, [0.9, 1.6], ['#1767d8']], ['rings', 7, 6, [0.9, 1.5]], ['beachball', 6, 6, [0.8, 1.6]], ['books', 8, 9, [0.9, 1.4]], ['dominoes', 6, 16, [1, 1.3]]],
    hero: ['teddy', -8, 28, 1.5, 0.3], mover: 'mouse', sticky: '#8a4fd0',
  },
  kitchen: {
    sun: ['#fff6e2', 1.97], hemi: ['#ffffff', '#e0c8a8', 0.76], fog: ['#fbeed6', 180, 440], env: 0.6,
    road: { base: '#25a59d', edge: '#14857e', line: '#fffaf0', dash: '#a9ece6' }, lips: ['#e3262e', '#fffaf0'], under: '#0f6f69', pillar: ['#fffaf0', '#e3262e', '#ffc91f'],
    floor(g, w, h) { g.fillStyle = '#fdf6ea'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(224,58,52,.42)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 128, 0, 64, h); g.fillRect(0, i * 128, w, 64); } }, floorSize: 64,
    wall(g, w, h) { g.fillStyle = '#fff3dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#a7d8d3'; g.fillRect(0, 250, w, 262); g.strokeStyle = '#ffffff'; g.lineWidth = 5; for (let y = 250; y < h; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = ((y / 52) % 2) * 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 52); g.stroke(); } } windowPane(g, 420, 60, 260, 190, [[0, '#7cc6ff'], [1, '#ecf8ff']], '#fffdf6', '#ffcf5a'); g.fillStyle = '#e8705a'; for (const x of [900, 1130, 1700]) { g.fillRect(x, 30, 200, 170); g.fillStyle = '#c9553f'; g.fillRect(x + 97, 30, 6, 170); g.fillStyle = '#e8705a'; } g.fillStyle = '#d7dde4'; g.fillRect(40, 60, 230, 452); g.fillStyle = '#aab3bd'; g.fillRect(40, 240, 230, 6); g.fillRect(240, 130, 10, 80); g.fillRect(240, 270, 10, 120); },
    props: [['mug', 8, 8, [1, 1.6], ['#1767d8']], ['mug', 6, 8, [1, 1.6], ['#ffc91f']], ['donut', 9, 6, [1, 1.7], ['#ff7fb0']], ['donut', 8, 6, [1, 1.7], ['#6b3b22']], ['orange', 11, 5, [0.9, 1.5]], ['milk', 7, 6, [1, 1.6]], ['cereal', 6, 9, [1, 1.4]], ['toast', 9, 7, [1, 1.6]], ['egg', 7, 9, [1, 1.5]], ['sugar', 14, 5, [0.9, 1.6]]],
    hero: ['cereal', -42, 4, 2.1, 0.5], mover: 'orange', sticky: '#fdfdff',
  },
  garden: {
    sun: ['#fff4c8', 2.30], hemi: ['#cfeaff', '#5f8f3a', 0.79], fog: ['#cfeedd', 150, 430], env: 0.55, sky: true,
    road: { base: '#a9743f', edge: '#8a5a2c', line: '#f3dfb4', dash: '#d9a868' }, lips: ['#8fd14a', '#fff3c9'], under: '#6d4520', pillar: ['#7a5230', '#8d6239'],
    floor(g, w, h) { g.fillStyle = '#69b544'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#7fca55', '#559a36', '#8fd867', '#4d8d31'], 5, 5); }, floorSize: 90,
    wall(g, w, h) { g.fillStyle = vgrad(g, h, [[0, '#4fb4f2'], [0.7, '#c9efff'], [1, '#dff6ea']]); g.fillRect(0, 0, w, h); const r = rnd(9); g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const x = r() * w, y = 70 + r() * 150; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 28 - 70, y + (k % 2) * 12, 40, 24, 0, 0, 7); g.fill(); } } for (let x = 0; x < w; x += 46) { g.fillStyle = x % 92 ? '#e9dcc4' : '#f4e9d5'; g.beginPath(); g.moveTo(x, 512); g.lineTo(x, 330); g.lineTo(x + 21, 306); g.lineTo(x + 42, 330); g.lineTo(x + 42, 512); g.fill(); } g.fillStyle = '#d8c8aa'; g.fillRect(0, 370, w, 16); g.fillStyle = '#4b9a3c'; for (let i = 0; i < 80; i++) { g.beginPath(); g.arc(r() * w, 505, 26 + r() * 40, 0, 7); g.fill(); } },
    props: [['grass', 70, 4, [0.9, 2.1]], ['flower', 14, 4, [0.9, 1.7], ['#ff5fa2']], ['flower', 12, 4, [0.9, 1.7], ['#ffffff']], ['flower', 10, 4, [0.9, 1.7], ['#8a5fe0']], ['mushroom', 14, 5, [0.9, 2.2], ['#e3262e']], ['mushroom', 9, 5, [0.8, 1.6], ['#c98a4a']], ['pebble', 20, 4, [0.9, 2]], ['snail', 5, 7, [0.9, 1.3]], ['gnome', 3, 7, [1.2, 1.5]]],
    hero: ['wateringcan', -78, 8, 1.3, 0.6], mover: 'ladybird', sticky: '#5a3c22',
  },
  sandbox: {
    sun: ['#fff0c4', 2.38], hemi: ['#d8f0ff', '#e0b878', 0.76], fog: ['#fdeccb', 170, 440], env: 0.55, sky: true,
    road: { base: '#2b83e6', edge: '#1a62b8', line: '#ffffff', dash: '#9fd0ff' }, lips: ['#ffc91f', '#ff5a3c'], under: '#15508f', pillar: ['#ffc91f', '#ff5a3c', '#1f9d49'],
    floor(g, w, h) { g.fillStyle = '#efcf90'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#f8dfa8', '#dcb772', '#cfa761'], 7, 3); g.strokeStyle = 'rgba(190,145,80,.35)'; g.lineWidth = 6; for (let i = 0; i < 8; i++) { g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, i * 64 + 32 + Math.sin(x / 512 * Math.PI * 4 + i) * 10); g.stroke(); } }, floorSize: 90,
    wall(g, w, h) { g.fillStyle = vgrad(g, h, [[0, '#2fa6ee'], [0.66, '#bfeaff'], [0.7, '#58c3d8'], [0.84, '#2f9fc4'], [0.845, '#fdeccb'], [1, '#fdeccb']]); g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; const r = rnd(4); for (let i = 0; i < 7; i++) { const x = r() * w, y = 60 + r() * 140; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 32, y + (k % 2) * 10, 42, 20, 0, 0, 7); g.fill(); } } for (const x of [300, 980, 1620]) { g.fillStyle = ['#e3262e', '#ffc91f', '#ffffff'][x % 3]; g.beginPath(); g.moveTo(x, 372); g.lineTo(x, 270); g.lineTo(x + 58, 366); g.fill(); g.fillStyle = '#7a4a26'; g.fillRect(x - 24, 374, 84, 12); } g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 60; i++) g.fillRect(r() * w, 368 + r() * 60, 18 + r() * 30, 3); },
    props: [['bucket', 8, 6, [1, 1.7], ['#e3262e']], ['bucket', 7, 6, [1, 1.7], ['#1f9d49']], ['spade', 8, 5, [1, 1.6], ['#1767d8']], ['shell', 18, 4, [1, 2.4], ['#ffb3a0']], ['starfish', 14, 6, [1, 1.8]], ['icelolly', 9, 6, [1, 1.8], ['#ff4b6b']], ['beachball', 6, 6, [1, 1.8]], ['umbrella', 5, 7, [1, 1.5]], ['castle', 5, 13, [0.7, 1]], ['pebble', 12, 4, [0.8, 1.4]]],
    hero: ['castle', -4, -74, 1.7, 0.4], mover: 'crab', sticky: '#4fc3e0',
  },
  tree: {
    sun: ['#ffd9a0', 1.39], hemi: ['#ffcf9a', '#5a2f3a', 0.68], fog: ['#4a2230', 130, 420], env: 0.42,
    road: { base: '#1f7a50', edge: '#14593a', line: '#ffe9b8', dash: '#7fcfa0' }, lips: ['#e3262e', '#fffaf0'], under: '#0f4229', pillar: ['#c0202a', '#fffaf0', '#1f7a50'], bulbs: ['#ff5a4a', '#ffd24a', '#5ab4ff', '#7dff8a'],
    floor(g, w, h) { for (let i = 0; i < 8; i++) { g.fillStyle = ['#8a5330', '#7d4a2a', '#935a35', '#865030'][i % 4]; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(40,15,5,.5)'; g.fillRect(0, i * 64, w, 3); g.fillRect((i * 190) % 512, i * 64, 3, 64); } speck(g, w, h, 1600, ['#5e3318', '#a86c42'], 8, 7); }, floorSize: 110,
    wall(g, w, h) { g.fillStyle = '#6b2f3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#773845'; for (let x = 0; x < w; x += 64) for (let y = 0; y < 400; y += 64) { g.save(); g.translate(x + ((y / 64) % 2) * 32, y + 30); g.rotate(0.785); g.fillRect(-10, -10, 20, 20); g.restore(); } windowPane(g, 300, 70, 230, 230, [[0, '#0f1f4a'], [0.6, '#28407a'], [1, '#c9d8f0']], '#f0dcc0', '#a8202c'); stars(g, 0, 0, 0, 1); g.save(); g.beginPath(); g.rect(300, 70, 230, 230); g.clip(); g.translate(300, 70); stars(g, 230, 200, 60, 12); g.restore(); g.fillStyle = '#8a4a34'; g.fillRect(1180, 130, 330, 382); g.fillStyle = '#1c0f0c'; g.fillRect(1240, 270, 210, 242); g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(1270, 512); g.quadraticCurveTo(1290, 380, 1340, 330); g.quadraticCurveTo(1360, 420, 1420, 512); g.fill(); g.fillStyle = '#ffe07a'; g.beginPath(); g.moveTo(1310, 512); g.quadraticCurveTo(1330, 430, 1350, 400); g.quadraticCurveTo(1360, 460, 1385, 512); g.fill(); g.fillStyle = '#f0dcc0'; g.fillRect(1160, 116, 370, 24); for (const [x, c] of [[1200, '#d1202c'], [1290, '#2f8f55'], [1390, '#d1202c'], [1470, '#2f8f55']]) { g.fillStyle = c; g.fillRect(x, 140, 26, 62); g.fillRect(x, 186, 46, 22); g.fillStyle = '#fffaf0'; g.fillRect(x - 3, 138, 32, 14); } shelf(g, 700, 180, 260, 280, '#5a2f22', 5); g.fillStyle = '#4a1f2a'; g.fillRect(0, 440, w, 72); },
    props: [['gift', 9, 7, [1, 2], ['#e3262e', '#ffc91f']], ['gift', 9, 7, [1, 2], ['#1767d8', '#fffaf0']], ['gift', 8, 7, [1, 2], ['#2f9e4c', '#e3262e']], ['gift', 6, 7, [1, 1.7], ['#7a35c9', '#ffd24a']], ['candycane', 14, 5, [1, 1.7]], ['bauble', 9, 5, [0.9, 1.7], ['#1767d8']], ['bauble', 9, 5, [0.9, 1.7], ['#c0202a']], ['bauble', 7, 5, [0.9, 1.7], ['#e0a020']], ['gingerbread', 9, 5, [1, 1.6]], ['letters', 6, 7, [0.8, 1.2]]],
    hero: ['firTree', -2, 14, 1.0, 0], mover: 'snowball', sticky: '#fff6e0',
  },
  night: {
    sun: ['#8fa0ff', 0.74], hemi: ['#6a70d8', '#251a4a', 0.68], fog: ['#141033', 110, 400], env: 0.3,
    road: { base: '#33276e', edge: '#221a52', line: '#5dffe0', dash: '#ff6ad0', glow: 0.85 }, lips: ['*#33f0d0', '*#ff4fc0'], under: '#1a1340', pillar: ['#3f4a80', '#5a6fb8'], bulbs: null,
    floor(g, w, h) { g.fillStyle = '#2a2358'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#352c6a', '#211b48'], 6, 4); g.fillStyle = '#3b3278'; for (let i = 0; i < 9; i++) { starPath(g, 60 + (i % 3) * 190, 70 + Math.floor(i / 3) * 180, 30); g.fill(); } }, floorSize: 110,
    wall(g, w, h) { g.fillStyle = vgrad(g, h, [[0, '#0b0822'], [0.8, '#1f1850'], [1, '#141033']]); g.fillRect(0, 0, w, h); const r = rnd(3); for (let i = 0; i < 90; i++) { g.fillStyle = ['#c8ff6a', '#9dffd0', '#ffe98a'][i % 3]; g.globalAlpha = 0.5 + r() * 0.5; starPath(g, r() * w, r() * 380, 4 + r() * 11); g.fill(); } g.globalAlpha = 1; windowPane(g, 900, 90, 230, 230, [[0, '#101a4a'], [1, '#33509a']], '#4a4488', '#5a3f9a'); g.fillStyle = '#fff3c8'; g.beginPath(); g.arc(1070, 160, 30, 0, 7); g.fill(); g.fillStyle = '#0f0b2a'; g.fillRect(200, 250, 520, 262); g.fillRect(180, 170, 40, 342); g.fillStyle = '#3a2f86'; g.fillRect(215, 260, 500, 90); g.fillStyle = '#0f0b2a'; shelf(g, 1500, 180, 280, 280, '#1c1546', 6); g.fillStyle = 'rgba(15,10,45,.6)'; g.fillRect(1500, 180, 280, 280); },
    props: [['lavalamp', 9, 5, [1, 1.7], ['*#ff5fd0']], ['lavalamp', 7, 5, [1, 1.7], ['*#7dff6a']], ['planet', 7, 8, [1, 1.8], ['*#ff9d5a', '*#ffe08a']], ['planet', 6, 8, [1, 1.6], ['*#5ac8ff', '*#ff8ad8']], ['glowstar', 26, 5, [0.8, 1.6]], ['robot', 9, 6, [1, 1.7], ['#5a6fb8']], ['robot', 6, 6, [1, 1.5], ['#a8508a']], ['letters', 8, 7, [0.8, 1.3]], ['mushroom', 9, 5, [1, 1.8], ['*#ff7ad0']]],
    hero: ['moonlamp', -22, 56, 1.2, 0], mover: 'ufo', sticky: '#5dff3b',
  },
};
