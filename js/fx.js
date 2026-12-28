// One pool of sprites for every puff, spark and scrap of confetti.
import { THREE, canvas } from './kit.js';
import { starPath } from './paint.js';

const N = 700, SHAPE = { puff: 0, star: 1, bubble: 2, heart: 3, square: 4, flame: 5, spark: 6, disc: 7, flake: 8, note: 9, bolt: 10, coin: 11 };
const pick = a => a[Math.floor(Math.random() * a.length)], R = (a = 1) => (Math.random() - 0.5) * 2 * a;
const PARTY = ['#ff4b6b', '#ffd02e', '#3ad0ff', '#7dff6a', '#b06aff', '#ff8a1e'];
const col = new THREE.Color();

function atlas() {
  const c = canvas(512, 384, g => {
    const cell = (i, fn) => { g.save(); g.translate((i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 64); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; fn(); g.restore(); };
    const soft = (r, a, b) => { const k = g.createRadialGradient(0, 0, 0, 0, 0, r); k.addColorStop(0, `rgba(255,255,255,${a})`); k.addColorStop(0.6, `rgba(255,255,255,${b})`); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
    cell(0, () => soft(58, 0.95, 0.7));
    cell(1, () => { g.lineJoin = 'round'; g.lineWidth = 10; starPath(g, 0, 4, 48); g.fill(); g.stroke(); });
    cell(2, () => { g.globalAlpha = 0.28; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill(); g.globalAlpha = 1; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); g.beginPath(); g.ellipse(-18, -22, 13, 7, -0.7, 0, 7); g.fill(); });
    cell(3, () => { g.beginPath(); g.moveTo(0, 48); g.bezierCurveTo(-70, 0, -44, -56, 0, -22); g.bezierCurveTo(44, -56, 70, 0, 0, 48); g.fill(); });
    cell(4, () => g.fillRect(-36, -22, 72, 44));
    cell(5, () => { soft(58, 1, 0.85); });
    cell(6, () => { g.beginPath(); g.moveTo(0, -56); g.quadraticCurveTo(7, -7, 56, 0); g.quadraticCurveTo(7, 7, 0, 56); g.quadraticCurveTo(-7, 7, -56, 0); g.quadraticCurveTo(-7, -7, 0, -56); g.fill(); });
    cell(7, () => { g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill(); });
    cell(8, () => { g.lineCap = 'round'; g.lineWidth = 10; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -50); g.moveTo(0, -28); g.lineTo(-14, -42); g.moveTo(0, -28); g.lineTo(14, -42); g.stroke(); } });
    cell(9, () => { for (const x of [-26, 24]) { g.beginPath(); g.ellipse(x, 34 - (x > 0 ? 8 : 0), 18, 13, -0.4, 0, 7); g.fill(); } g.fillRect(-16, -38, 9, 72); g.fillRect(34, -46, 9, 72); g.beginPath(); g.moveTo(-16, -40); g.lineTo(43, -50); g.lineTo(43, -30); g.lineTo(-16, -20); g.fill(); });
    cell(10, () => { g.beginPath(); [[12, -56], [-34, 8], [-4, 8], [-14, 56], [34, -12], [4, -12]].forEach(q => g.lineTo(...q)); g.fill(); });
    cell(11, () => { g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.45; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; });
  });
  const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = false; return t;
}

export class Particles {
  constructor() {
    const g = this.geo = new THREE.BufferGeometry(), attr = (name, z) => { const a = new THREE.BufferAttribute(new Float32Array(N * z), z); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a.array; };
    this.pos = attr('position', 3); this.col = attr('tint', 4); this.inf = attr('info', 3); // size, turn, shape
    this.p = Array.from({ length: N }, () => ({ life: 0 })); this.at = 0;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: atlas() }, scale: { value: 500 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 tint; attribute vec3 info; varying vec4 vT; varying vec2 vI; uniform float scale; void main(){ vT=tint; vI=info.yz; vec4 m=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*m; gl_PointSize=min(220.0, info.x*scale/max(0.1,-m.z)); }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vT; varying vec2 vI; void main(){ vec2 q=gl_PointCoord-0.5; float c=cos(vI.x),s=sin(vI.x); q=mat2(c,s,-s,c)*q; if(max(abs(q.x),abs(q.y))>0.49) discard; q+=0.5; float i=floor(vI.y+0.5); vec2 cell=vec2(mod(i,4.0),floor(i/4.0)); vec4 t=texture2D(map, vec2((cell.x+q.x)/4.0, 1.0-(cell.y+q.y)/3.0)); gl_FragColor=vec4(vT.rgb, t.a*vT.a); if(gl_FragColor.a<0.01) discard; #include <colorspace_fragment>\n }'.replace('#include', '\n#include'),
    });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  add(o) {
    const p = this.p[this.at]; this.at = (this.at + 1) % N;
    col.set(o.color || '#ffffff');
    Object.assign(p, { x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: o.life || 0.6, max: o.life || 0.6, size: o.size || 1, grow: o.grow || 0, g: o.g || 0, drag: o.drag ?? 1.5, a: o.alpha ?? 1, turn: o.turn ?? R(3), spin: o.spin ?? R(3), shape: SHAPE[o.shape || 'puff'], r: col.r, gg: col.g, b: col.b });
  }
  clear() { for (const p of this.p) p.life = 0; }
  update(dt) {
    for (let i = 0; i < N; i++) {
      const p = this.p[i], a = i * 3, c = i * 4;
      if (p.life <= 0) { this.inf[a] = 0; this.col[c + 3] = 0; continue; }
      p.life -= dt; const k = Math.exp(-p.drag * dt), t = Math.max(0, p.life / p.max);
      p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.turn += p.spin * dt;
      this.pos[a] = p.x; this.pos[a + 1] = p.y; this.pos[a + 2] = p.z;
      this.col[c] = p.r; this.col[c + 1] = p.gg; this.col[c + 2] = p.b; this.col[c + 3] = p.a * Math.min(1, t * 2);
      this.inf[a] = Math.max(0, p.size + p.grow * (1 - t)); this.inf[a + 1] = p.turn; this.inf[a + 2] = p.shape;
    }
    for (const n of ['position', 'tint', 'info']) this.geo.attributes[n].needsUpdate = true;
  }

  // the boost trail each player picks in the garage; `at` is a point behind the car, `v` the car's velocity
  trail(id, at, v, t) {
    const b = { x: at.x + R(0.35), y: at.y + R(0.2), z: at.z + R(0.35), vx: v.x * 0.25 + R(1.5), vy: 1 + Math.random() * 2, vz: v.z * 0.25 + R(1.5) };
    if (id === 'smoke') this.add({ ...b, color: pick(['#ffffff', '#e9eef4', '#cfd8e2']), size: 0.8, grow: 2.4, life: 0.7, alpha: 0.75 });
    if (id === 'stars') this.add({ ...b, shape: 'star', color: pick(['#ffe14d', '#fff6b0', '#ffc02e']), size: 1.25, life: 0.8 });
    if (id === 'bubbles') this.add({ ...b, shape: 'bubble', color: pick(['#bff2ff', '#ffffff', '#d9c9ff']), size: 0.7 + Math.random() * 0.9, grow: 0.3, vy: 2.6, life: 1.1, spin: 0, turn: 0 });
    if (id === 'hearts') this.add({ ...b, shape: 'heart', color: pick(['#ff4b7d', '#ff8ab0', '#ff2f5a']), size: 1.15, life: 0.9, turn: R(0.4), spin: R(0.8), vy: 2.4 });
    if (id === 'confetti') for (let i = 0; i < 2; i++) this.add({ ...b, shape: 'square', color: pick(PARTY), size: 0.75, life: 1, g: 5, vy: 4 + R(1), vx: b.vx + R(2), vz: b.vz + R(2), spin: R(12) });
    if (id === 'fire') { this.add({ ...b, shape: 'flame', color: pick(['#ff5a1e', '#ff8a1e', '#ffc92e']), size: 1.5, grow: -0.9, life: 0.45, vy: 2.5 }); this.add({ ...b, shape: 'flame', color: '#fff0a0', size: 0.8, grow: -0.5, life: 0.25 }); }
    if (id === 'snow') this.add({ ...b, shape: 'flake', color: pick(['#ffffff', '#cdefff', '#e8f8ff']), size: 1.05, life: 1, g: 1, spin: R(3) });
    if (id === 'notes') this.add({ ...b, shape: 'note', color: pick(['#ff5fa2', '#3ad0ff', '#ffe14d', '#ffffff']), size: 1.2, life: 1, vy: 3, turn: R(0.3), spin: R(0.6) });
    if (id === 'slime') this.add({ ...b, shape: 'disc', color: pick(['#5dff3b', '#8dff5a', '#37d61f']), size: 0.5 + Math.random() * 0.6, grow: -0.2, life: 0.8, g: 9, vy: 3.5 });
    if (id === 'bolts') this.add({ ...b, shape: 'bolt', color: pick(['#fff35a', '#ffffff', '#7fe9ff']), size: 1.3, life: 0.4, turn: R(0.8), spin: 0 });
    if (id === 'coins') this.add({ ...b, shape: 'coin', color: pick(['#ffc52e', '#ffe07a']), size: 0.95, life: 0.9, g: 8, vy: 5, turn: 0, spin: 0 });
    if (id === 'rainbow') this.add({ ...b, shape: 'disc', color: `hsl(${(t * 420) % 360}, 95%, 62%)`, size: 1.2, grow: 0.3, life: 1, vx: 0, vz: 0, vy: 0.6 });
  }
  burst(at, n, o) { for (let i = 0; i < n; i++) this.add({ x: at.x, y: at.y + 0.6, z: at.z, vx: R(o.speed || 8), vy: Math.random() * (o.up || 7), vz: R(o.speed || 8), life: 0.5 + Math.random() * 0.5, g: 12, ...o, color: o.colors ? pick(o.colors) : o.color }); }
  party(at, n = 24) { this.burst(at, n, { shape: 'square', colors: PARTY, size: 0.8, speed: 9, up: 13, spin: 9 }); }
}
export { PARTY };
