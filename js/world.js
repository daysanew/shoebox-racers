// Turns track data plus a theme into a 3D scene, and keeps the moving bits moving.
import { THREE, Kit, canvas, texture, box, cyl } from './kit.js';
import { frameAt, makeFrame, worldAt, rng, mod, rampHeight } from './track.js';
import { moverD } from './sim.js';
import { PROPS, MOVERS, bake, letterBlock } from './props.js';
import { THEMES } from './themes.js';
import { MAT } from './paint.js';

const vcMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
const f0 = makeFrame(), p0 = [0, 0, 0], Mx = new THREE.Matrix4(), Vx = new THREE.Vector3(), Vy = new THREE.Vector3(), Vz = new THREE.Vector3(), Ry = new THREE.Matrix4(), Sc = new THREE.Matrix4();

// Sit something on the road: writes a matrix whose -z faces along the track.
export function roadMatrix(track, s, d, h, yaw, out, scale = 1) {
  worldAt(track, s, d, h, f0, p0);
  Vx.set(...f0.r).normalize(); Vy.set(...f0.u).normalize(); Vz.copy(Vx).cross(Vy).normalize();
  out.makeBasis(Vx, Vy, Vz).setPosition(p0[0], p0[1], p0[2]);
  if (yaw) out.multiply(Ry.makeRotationY(-yaw));
  if (scale !== 1) out.multiply(Sc.makeScale(scale, scale, scale));
  return out;
}

class Quads { // plain coloured or textured quads, no sharing
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; }
  quad(a, b, c, d, col, uv) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    for (const q of [a, b, c, a, c, d]) { this.p.push(...q); this.n.push(...n); if (col) this.c.push(col.r, col.g, col.b); }
    if (uv) for (const i of [0, 1, 2, 0, 2, 3]) this.uv.push(...uv[i]);
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

const chevrons = (bg, fg, n = 3) => texture(canvas(128, 128, g => {
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); }
  g.fillStyle = fg; for (let i = 0; i < n; i++) { const y = i * 128 / n; g.beginPath(); g.moveTo(8, y + 34); g.lineTo(64, y + 4); g.lineTo(120, y + 34); g.lineTo(120, y + 34 + 60 / n); g.lineTo(64, y + 4 + 60 / n); g.lineTo(8, y + 34 + 60 / n); g.fill(); }
}));

export function buildWorld(track, env) {
  const T = THEMES[track.def.theme || track.id], scene = new THREE.Scene(), group = scene, junk = [];
  const keep = x => (junk.push(x), x);
  scene.environment = env; scene.environmentIntensity = T.env;
  scene.fog = new THREE.Fog(T.fog[0], T.fog[1], T.fog[2]); scene.background = new THREE.Color(T.fog[0]);
  const hemi = new THREE.HemisphereLight(...T.hemi), sun = new THREE.DirectionalLight(...T.sun); scene.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 190 }); sun.shadow.camera.updateProjectionMatrix();
  const sunDir = new THREE.Vector3(-0.42, 1, 0.34).normalize();

  // floor and walls
  const floorTex = keep(texture(canvas(512, 512, T.floor), [760 / T.floorSize, 760 / T.floorSize]));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(380, 48), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  const wallTex = keep(texture(canvas(2048, 512, T.wall))); wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.x = -1;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(370, 370, 250, 48, 1, true), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide, fog: false }));
  wall.position.y = 122; group.add(wall);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(372, 40), new THREE.MeshBasicMaterial({ color: T.cap ? T.cap : new THREE.Color(T.fog[0]).multiplyScalar(0.92), fog: false }));
  cap.rotation.x = Math.PI / 2; cap.position.y = 246; group.add(cap);

  // the plastic road
  const { n, pos, right: R, up: U, width: W, shoulder: S } = track, R0 = T.road;
  const paintRoad = lines => canvas(256, 256, g => {
    g.fillStyle = lines ? '#000' : R0.base; g.fillRect(0, 0, 256, 256);
    if (!lines) { g.fillStyle = R0.edge; g.fillRect(0, 0, 30, 256); g.fillRect(226, 0, 30, 256); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(56, 0, 60, 256); g.fillRect(140, 0, 60, 256); g.fillStyle = 'rgba(0,0,0,.09)'; for (let y = 0; y < 256; y += 32) { g.fillRect(0, y, 30, 12); g.fillRect(226, y, 30, 12); } }
    g.fillStyle = R0.line; g.fillRect(28, 0, 6, 256); g.fillRect(222, 0, 6, 256); g.fillStyle = R0.dash; g.fillRect(124, 0, 8, 120);
  });
  const roadTex = keep(texture(paintRoad(false))); roadTex.wrapT = THREE.RepeatWrapping; roadTex.anisotropy = 8;
  const roadMat = keep(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.38 }));
  if (R0.glow) { const e = keep(texture(paintRoad(true))); e.wrapT = THREE.RepeatWrapping; roadMat.emissive.set('#fff'); roadMat.emissiveMap = e; roadMat.emissiveIntensity = R0.glow; }
  const us = [0, 0.12, 0.88, 1], vp = [], vn = [], vu = [], ix = [], reps = Math.round(track.length / 16);
  const pt = (i, d, h) => { i = mod(i, n); return [0, 1, 2].map(k => pos[i][k] + R[i][k] * d + U[i][k] * h); };
  for (let i = 0; i <= n; i++) {
    const j = i % n, w = W[j], e = w + S[j];
    [-e, -w, w, e].forEach((d, q) => { vp.push(...pt(j, d, 0)); vn.push(...U[j]); vu.push(us[q], i / n * reps); });
    if (i < n) for (let q = 0; q < 3; q++) { const a = i * 4 + q; ix.push(a, a + 1, a + 5, a, a + 5, a + 4); }
  }
  const roadGeo = new THREE.BufferGeometry(); roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(vn, 3)); roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2)); roadGeo.setIndex(ix);
  const road = new THREE.Mesh(roadGeo, roadMat); road.receiveShadow = true; group.add(road);

  // raised lips in two colours, plus the underside
  const lipCol = T.lips.map(c => new THREE.Color(c.replace('*', ''))), under = new THREE.Color(T.under), lips = new Quads(), belly = new Quads();
  for (let i = 0; i < n; i++) {
    const c = lipCol[Math.floor(i / 3) % 2], a = W[i] + S[i], j = mod(i + 1, n), b = W[j] + S[j];
    for (const s of [1, -1]) {
      const q = (o, h) => s > 0 ? [pt(i, a + o, h), pt(j, b + o, h)] : [pt(j, -(b + o), h), pt(i, -(a + o), h)];
      const [a0, b0] = q(0, 0), [a1, b1] = q(0.12, 0.72), [a2, b2] = q(0.55, 0.72), [a3, b3] = q(0.6, -0.5);
      lips.quad(a0, a1, b1, b0, c); lips.quad(a1, a2, b2, b1, c); lips.quad(a2, a3, b3, b2, c);
    }
    belly.quad(pt(i, a + 0.6, -0.5), pt(i, -a - 0.6, -0.5), pt(j, -b - 0.6, -0.5), pt(j, b + 0.6, -0.5), under);
  }
  const lipM = new THREE.Mesh(lips.geo(), keep(T.lips[0][0] === '*' ? glowMat() : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide }))); lipM.castShadow = true; group.add(lipM);
  const bellyM = new THREE.Mesh(belly.geo(), keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }))); bellyM.castShadow = true; group.add(bellyM);

  const instanced = (geo, mat, mats, { shadow = true, colors } = {}) => {
    const m = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = shadow; m.receiveShadow = false;
    if (colors) colors.forEach((c, i) => m.setColorAt(i, new THREE.Color(c)));
    m.computeBoundingSphere(); group.add(m); return m;
  };

  // legs, corner arrows, fairy lights
  const legs = [], legCol = [];
  for (let i = 0; i < n; i += 12) if (!track.loop[i] && pos[i][1] > 1.6) for (const s of [-1, 1]) {
    const q = pt(i, s * W[i] * 0.7, -0.5), h = q[1]; if (h < 0.8) continue;
    legs.push(new THREE.Matrix4().makeScale(1, h, 1).setPosition(q[0], h / 2, q[2])); legCol.push(T.pillar[(i / 12) % T.pillar.length]);
  }
  if (legs.length) instanced(cyl(0.9, 1.15, 1, 14), keep(new THREE.MeshStandardMaterial({ roughness: 0.5 })), legs, { colors: legCol });
  const arrows = [[], []];
  for (let i = 0; i < n; i += 7) {
    const k = track.kappa[i]; if (Math.abs(k) < 1 / 44 || track.loop[i]) continue;
    const m = new THREE.Matrix4(); roadMatrix(track, i * track.step, -Math.sign(k) * (W[i] + S[i] + 1.4), 1.9, Math.sign(k) * 0.35, m); arrows[k > 0 ? 0 : 1].push(m);
  }
  const arrowTex = flip => texture(canvas(128, 128, g => { g.fillStyle = '#1d1d24'; g.beginPath(); g.roundRect(2, 2, 124, 124, 20); g.fill(); g.fillStyle = '#ffd52e'; if (flip) { g.translate(128, 0); g.scale(-1, 1); } for (const x of [16, 60]) { g.beginPath(); [[x, 22], [x + 24, 22], [x + 54, 64], [x + 24, 106], [x, 106], [x + 30, 64]].forEach(q => g.lineTo(...q)); g.fill(); } }));
  arrows.forEach((list, q) => { if (list.length) instanced(new THREE.PlaneGeometry(2.7, 2.7), keep(new THREE.MeshBasicMaterial({ map: keep(arrowTex(q === 1)), transparent: true, side: THREE.DoubleSide, toneMapped: false })), list, { shadow: false }); });
  if (T.bulbs) {
    const mats = [], cols = [];
    for (let i = 0; i < n; i += 3) for (const s of [-1, 1]) { const m = new THREE.Matrix4(); m.setPosition(...pt(i, s * (W[i] + S[i] + 0.36), 0.98)); mats.push(m); cols.push(T.bulbs[(i / 3 + (s > 0 ? 2 : 0)) % 4]); }
    instanced(new THREE.SphereGeometry(0.3, 8, 6), keep(new THREE.MeshBasicMaterial({ toneMapped: false })), mats, { shadow: false, colors: cols });
  }

  // start line and banner
  const sq = new Quads(), wh = new THREE.Color('#fffdf4'), bk = new THREE.Color('#1d1d24'), w0 = W[0];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 12; b++) { const c = (a + b) % 2 ? wh : bk, d0 = -w0 + b * w0 / 6, d1 = d0 + w0 / 6, q = (s, d) => worldAt(track, s, d, 0.04, f0, [0, 0, 0]); sq.quad(q(a * 1.2, d0), q(a * 1.2, d1), q(a * 1.2 + 1.2, d1), q(a * 1.2 + 1.2, d0), c); }
  const line = new THREE.Mesh(sq.geo(), keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }))); line.receiveShadow = true; group.add(line);
  const gate = new Kit(), span = w0 + S[0] + 1.6;
  for (const s of [-1, 1]) { gate.add(cyl(0.75, 0.75, 11, 8), s < 0 ? '#ffc91f' : '#1f9d49', [s * span, 4.6, 0]); gate.add(new THREE.ConeGeometry(0.75, 1.7, 8), '#efc997', [s * span, 10.95, 0]); gate.add(new THREE.ConeGeometry(0.28, 0.65, 8), '#26262b', [s * span, 11.5, 0]); }
  const gateGeo = bake(gate).solid, gm = new THREE.Mesh(gateGeo, keep(vcMat())); gm.matrixAutoUpdate = false; roadMatrix(track, 1.8, 0, 0, 0, gm.matrix); gm.castShadow = true; group.add(gm);
  const bannerTex = keep(texture(canvas(1024, 192, (g, w, h) => { g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,55,20,.16)'; for (let x = 0; x < w; x += 9) g.fillRect(x, 0, 3, h); for (let x = 0; x < w; x += 32) for (const y of [0, 16, h - 32, h - 16]) { g.fillStyle = (x / 32 + y / 16) % 2 ? '#1d1d24' : '#fffdf4'; g.fillRect(x, y, 32, 16); } g.fillStyle = '#2b1d14'; g.font = '84px "Bowlby One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SHOEBOX RACERS', w / 2, h / 2 + 6); })));
  const banner = new THREE.Mesh(new THREE.BoxGeometry(span * 2, 2.9, 0.25), [0, 0, 0, 0, 1, 1].map(q => q ? new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.8 }) : new THREE.MeshStandardMaterial({ color: '#a87a44' })));
  banner.matrixAutoUpdate = false; roadMatrix(track, 1.8, 0, 8.3, 0, banner.matrix); banner.castShadow = true; group.add(banner);

  // boost pads and ramps bend with the road
  const patch = (s0, len, d, w, height, uvLen = 1, lift = 0.05) => { const q = new Quads(), rows = Math.ceil(len / 1.5); for (let i = 0; i < rows; i++) { const a = i / rows, b = (i + 1) / rows, v = (t, x) => worldAt(track, s0 + t * len, d + x * w / 2, lift + t * height, f0, [0, 0, 0]); q.quad(v(a, -1), v(a, 1), v(b, 1), v(b, -1), null, [[0, a * uvLen], [1, a * uvLen], [1, b * uvLen], [0, b * uvLen]]); } return q; };
  const padTex = keep(chevrons('#0d2f6e', '#5cf2ff', 2)); padTex.wrapT = THREE.RepeatWrapping;
  const padMat = keep(new THREE.MeshBasicMaterial({ map: padTex, toneMapped: false }));
  for (const p of track.pads) group.add(new THREE.Mesh(patch(p.s, p.len, p.d, p.w, 0, 2).geo(), padMat));
  const rampTex = keep(chevrons('#fff0c8', '#e3262e', 2)), rampMat = keep(new THREE.MeshStandardMaterial({ map: rampTex, roughness: 0.5, side: THREE.DoubleSide })), woodMat = MAT.wood;
  for (const r of track.ramps) {
    const m = new THREE.Mesh(patch(r.s, r.len, r.d, r.w, r.h, 1).geo(), rampMat); m.castShadow = m.receiveShadow = true; group.add(m);
    const q = new Quads(), v = (t, x, h) => worldAt(track, r.s + t * r.len, r.d + x * r.w / 2, h, f0, [0, 0, 0]);
    q.quad(v(1, 1, 0), v(1, -1, 0), v(1, -1, r.h), v(1, 1, r.h)); for (const x of [-1, 1]) q.quad(v(0, x, 0), v(1, x, 0), v(1, x, r.h), v(0, x, 0.02));
    const sideMat = keep(woodMat.clone()); sideMat.side = THREE.DoubleSide; const b = new THREE.Mesh(q.geo(), sideMat); b.castShadow = true; group.add(b);
  }
  const blob = keep(texture(canvas(256, 256, g => { const r = rng(5); g.fillStyle = T.sticky; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, q = 92 + Math.sin(a * 3) * 14 + Math.sin(a * 7 + 1) * 9; g.lineTo(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); } g.fill(); for (let i = 0; i < 7; i++) { const a = r() * 7; g.beginPath(); g.arc(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112, 5 + r() * 8, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(94, 88, 30, 13, -0.6, 0, 7); g.fill(); })));
  const stickyMat = keep(new THREE.MeshStandardMaterial({ map: blob, transparent: true, roughness: 0.12, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); if (T.glowSticky) { stickyMat.emissive.set('#fff'); stickyMat.emissiveMap = blob; stickyMat.emissiveIntensity = 0.7; }
  for (const p of track.sticky) group.add(new THREE.Mesh(patch(p.s - 1, p.len + 2, p.d, p.w + 1.6, 0, 1, 0.06).geo(), stickyMat));

  // ice stretches across the whole road and bends with it; springs are little trampolines
  if (track.ice.length) {
    const iceTex = keep(texture(canvas(256, 256, g => {
      g.fillStyle = T.ice || '#c9f3ff'; g.globalAlpha = 0.8; g.beginPath(); g.roundRect(6, 4, 244, 248, 26); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineCap = 'round';
      for (const [x, y, l, w] of [[40, 90, 60, 7], [70, 110, 36, 5], [150, 190, 70, 7], [180, 206, 40, 5], [170, 60, 50, 6], [60, 200, 34, 5]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.8, y - l * 0.6); g.stroke(); }
    }))), iceMat = keep(new THREE.MeshStandardMaterial({ map: iceTex, transparent: true, roughness: 0.04, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    for (const p of track.ice) { const m = new THREE.Mesh(patch(p.s, p.len, 0, W[Math.floor(p.s / track.step) % n] * 2, 0, 2, 0.04).geo(), iceMat); m.receiveShadow = true; group.add(m); }
  }
  const springs = track.bounces.map(b => {
    const k = new Kit(); k.add(new THREE.TorusGeometry(2.2, 0.34, 8, 28), '#e3262e', [0, 0.5, 0], [Math.PI / 2, 0, 0]); k.add(cyl(2.1, 2.1, 0.12, 28), '#1767d8', [0, 0.5, 0]); k.add(cyl(1.4, 1.4, 0.14, 24), '#ffd02e', [0, 0.52, 0]); k.add(cyl(0.7, 0.7, 0.16, 20), '#e3262e', [0, 0.54, 0]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.add(cyl(0.16, 0.16, 0.5, 6), '#d9dfe6', [Math.cos(a) * 2.1, 0.25, Math.sin(a) * 2.1]); }
    const m = new THREE.Mesh(bake(k).solid, keep(vcMat())); m.matrixAutoUpdate = false; m.castShadow = true; group.add(m); return { m, b };
  });

  // scatter the clutter, keeping well clear of the road
  const r = rng(track.def.seed * 77 + 5), taken = [];
  const clear = (x, z, rad) => { for (let i = 0; i < n; i += 3) { const a = x - pos[i][0], b = z - pos[i][2], q = W[i] + S[i] + rad + (track.loop[i] ? 6 : 2.5); if (a * a + b * b < q * q) return false; } return taken.every(([a, b, q]) => (a - x) ** 2 + (b - z) ** 2 > (q + rad) ** 2); };
  const addProp = (kit, mats) => { const g = bake(kit); if (g.solid) instanced(g.solid, propMat, mats); if (g.glow) instanced(g.glow, propGlow, mats, { shadow: false }); };
  const propMat = keep(vcMat()), propGlow = keep(glowMat());
  { const [name, x, z, s, yaw] = T.hero; addProp(PROPS[name](), [new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z)]); taken.push([x, z, 24]); }
  for (const [name, count, rad, [s0, s1], args] of T.props) {
    const mats = [];
    for (let tries = 0; mats.length < count && tries < count * 14; tries++) {
      const far = r() < 0.25, a = r() * Math.PI * 2, q = far ? 185 + r() * 70 : 0, x = far ? Math.cos(a) * q : (r() - 0.5) * 350, z = far ? Math.sin(a) * q : (r() - 0.5) * 310, s = (s0 + r() * (s1 - s0)) * (far ? 1.6 : 1);
      if (!clear(x, z, rad * s)) continue;
      taken.push([x, z, rad * s * 0.8]); mats.push(new THREE.Matrix4().makeRotationY(r() * 6.28).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z));
    }
    if (!mats.length) continue;
    if (name === 'letters') { const L = letterBlock(); instanced(L.geo, keep(L.mat), mats); keep(L.mat.map); } else addProp(PROPS[name](...(args || [])), mats);
  }

  // pick-ups and hazards
  const boxTex = keep(texture(canvas(128, 128, g => { g.fillStyle = '#d8a767'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c08c4c'; g.fillRect(0, 0, 128, 34); g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(64, 78, 38, 0, 7); g.fill(); g.fillStyle = '#e3262e'; g.font = '60px "Bowlby One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 82); })));
  const boxes = track.boxes.length ? instanced(box(1.9, 1.7, 1.9), keep(new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.65, emissive: '#fff', emissiveMap: boxTex, emissiveIntensity: 0.22 })), track.boxes.map(() => new THREE.Matrix4())) : null;
  const coinGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.2, 20); coinGeo.rotateX(Math.PI / 2);
  const coinMat = keep(new THREE.MeshStandardMaterial({ color: '#ffc52e', metalness: 0.75, roughness: 0.25, emissive: '#ff9d00', emissiveIntensity: 0.35 }));
  const coins = instanced(coinGeo, coinMat, track.coins.map(() => new THREE.Matrix4()));
  const marbles = instanced(new THREE.SphereGeometry(0.62, 16, 12), keep(new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0.1 })), Array.from({ length: 48 }, () => new THREE.Matrix4()), { colors: Array.from({ length: 48 }, (_, i) => ['#3ad0ff', '#ff5fa2', '#7dff6a', '#ffd52e'][i % 4]) });
  for (const m of [boxes, coins, marbles]) if (m) m.frustumCulled = false;
  const sk = new Kit(); sk.add(new THREE.SphereGeometry(0.85, 16, 12), '#fbfaf5', [0, 0.85, 0], [0, 0, 0], [1.15, 1, 1]); sk.add(new THREE.TorusGeometry(0.62, 0.2, 8, 18), '#e3262e', [0.35, 0.95, 0], [0, 1.2, 0]); sk.add(new THREE.TorusGeometry(0.72, 0.16, 8, 18), '#1767d8', [-0.1, 0.9, 0], [0, 1.4, 0]);
  const sockGeo = bake(sk).solid, socks = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(sockGeo, propMat); m.castShadow = true; m.visible = false; m.matrixAutoUpdate = false; group.add(m); return m; });
  const mvGeo = bake(MOVERS[T.mover]()), movers = track.movers.map(() => { const g = new THREE.Group(); if (mvGeo.solid) { const m = new THREE.Mesh(mvGeo.solid, propMat); m.castShadow = true; g.add(m); } if (mvGeo.glow) g.add(new THREE.Mesh(mvGeo.glow, propGlow)); g.matrixAutoUpdate = false; group.add(g); return g; });

  const Z = new THREE.Matrix4().makeScale(0, 0, 0), roll = new THREE.Matrix4();
  return {
    scene, sun, theme: T,
    update(race, t, focus) {
      padTex.offset.y = -(t * 1.6) % 1;
      if (boxes) { race.boxes.forEach((b, i) => { if (b.t > 0 || !race.withItems) boxes.setMatrixAt(i, Z); else boxes.setMatrixAt(i, roadMatrix(track, b.s, b.d, 1.55 + Math.sin(t * 3 + i) * 0.16, t * 1.4 + i, Mx, 1)); }); boxes.instanceMatrix.needsUpdate = true; }
      race.coins.forEach((c, i) => coins.setMatrixAt(i, c.t > 0 ? Z : roadMatrix(track, c.s, c.d, (c.h || 0.95) + Math.sin(t * 4 + i * 0.5) * 0.08, t * 3 + i * 0.4, Mx, 1))); coins.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 48; i++) { const m = race.marbles[i]; marbles.setMatrixAt(i, m ? roadMatrix(track, m.s, m.d, 0.62, 0, Mx, 1) : Z); } marbles.instanceMatrix.needsUpdate = true;
      socks.forEach((m, i) => { const k = race.socks[i]; m.visible = !!k; if (k) { roadMatrix(track, k.s, k.d, rampHeight(track, k.s, k.d), 0, m.matrix); m.matrix.multiply(roll.makeTranslation(0, 0.85, 0)).multiply(Ry.makeRotationX(-t * 22)).multiply(roll.makeTranslation(0, -0.85, 0)); } });
      track.movers.forEach((m, i) => { const d = moverD(race, m), v = Math.cos(Math.max(0, race.clock) * m.rate * 2 + m.phase); roadMatrix(track, m.s, d, 0, v > 0 ? 0 : Math.PI, movers[i].matrix); if (T.rolls) { movers[i].matrix.multiply(roll.makeTranslation(0, T.rolls, 0)).multiply(Ry.makeRotationZ((v > 0 ? -1 : 1) * d / T.rolls)).multiply(roll.makeTranslation(0, -T.rolls, 0)); } else movers[i].matrix.multiply(roll.makeTranslation(0, Math.abs(Math.sin(t * 9)) * 0.18 + (['ufo', 'ghost', 'plane'].includes(T.mover) ? 0.3 : 0), 0)); });
      for (const { m, b } of springs) roadMatrix(track, b.s, b.d, 0, 0, m.matrix, 1 + Math.sin(t * 6 + b.d) * 0.03);
      // slide the shadow box along with the player, in whole steps so edges do not shimmer
      const q = 1.5, x = Math.round(focus.x / q) * q, y = Math.round(focus.y / q) * q, z = Math.round(focus.z / q) * q;
      sun.target.position.set(x, y, z); sun.position.set(x + sunDir.x * 95, y + sunDir.y * 95, z + sunDir.z * 95);
    },
    dispose() { sun.dispose(); scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); } }); for (const x of junk) x.dispose?.(); for (const m of banner.material) m.dispose(); floor.material.dispose(); wall.material.dispose(); sun.shadow.map?.dispose(); },
  };
}
