// Little modelling kit: throw shapes in, get one merged mesh per material out.
import * as THREE from '../vendor/three.module.min.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();

// Smooth shading across gentle bends, hard edges across sharp ones.
export function crease(geo, deg = 38) {
  if (geo.index) geo = geo.toNonIndexed();
  const p = geo.attributes.position, n = p.count, limit = Math.cos(deg * Math.PI / 180);
  const face = [], at = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const nn = b.sub(a).cross(c.sub(a)).clone(); // length carries the area, so big faces count for more
    face.push(nn);
    for (let k = 0; k < 3; k++) { const q = key(i + k); if (!at.has(q)) at.set(q, []); at.get(q).push(i / 3); }
  }
  const unit = face.map(f => f.clone().normalize()), out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const me = unit[Math.floor(i / 3)], sum = new THREE.Vector3();
    for (const f of at.get(key(i))) if (unit[f].dot(me) > limit) sum.add(face[f]);
    if (sum.lengthSq() < 1e-12) sum.copy(me);
    sum.normalize(); out[i * 3] = sum.x; out[i * 3 + 1] = sum.y; out[i * 3 + 2] = sum.z;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return geo;
}

// Closed outline with rounded corners. Points are [x, y] or [x, y, radius].
export function outline(pts, round = 0.12) {
  const s = new THREE.Shape(), n = pts.length;
  const v = i => new THREE.Vector2(pts[(i + n) % n][0], pts[(i + n) % n][1]);
  for (let i = 0; i < n; i++) {
    const p = v(i), a = v(i - 1).sub(p), b = v(i + 1).sub(p), r = Math.min(pts[i][2] ?? round, a.length() * 0.48, b.length() * 0.48);
    const from = p.clone().add(a.setLength(r)), to = p.clone().add(b.setLength(r));
    if (i === 0) s.moveTo(from.x, from.y); else s.lineTo(from.x, from.y);
    s.quadraticCurveTo(p.x, p.y, to.x, to.y);
  }
  s.closePath();
  return s;
}

// Side view [z, y] (front of the car is negative z) pushed out to a given width.
export function side(pts, width, { round = 0.12, bevel = 0.1, curve = 4 } = {}) {
  const shape = pts instanceof THREE.Shape ? pts : outline(pts, round), depth = Math.max(0.01, width - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: curve });
  g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2);
  return crease(g);
}

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const ball = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b);
export const cyl = (r1, r2, h, n = 18) => new THREE.CylinderGeometry(r1, r2, h, n);
export const cone = (r, h, n = 18) => new THREE.ConeGeometry(r, h, n);
export const torus = (r, t, a = 10, b = 22) => new THREE.TorusGeometry(r, t, a, b);
export const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
export function slab(w, h, d, r = 0.12) { // rounded box
  const g = new THREE.ExtrudeGeometry(outline([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r), { depth: d - r, bevelEnabled: true, bevelThickness: r / 2, bevelSize: r / 2, bevelOffset: -r / 2, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -(d - r) / 2);
  return crease(g);
}
export function tube(pts, r, seg = 24, sides = 8, taper) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, seg, r, sides, false);
  if (taper) {
    const p = g.attributes.position, c = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, c); const k = taper(i / seg);
      for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); }
    }
    g.computeVertexNormals();
  }
  return g;
}
export function flat(pts, thick = 0.08, round = 0.1) { // thin plate drawn in x,y
  const g = new THREE.ExtrudeGeometry(outline(pts, round), { depth: thick, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -thick / 2);
  return crease(g, 30);
}

export class Kit {
  constructor() { this.bins = new Map(); }
  add(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const sc = Array.isArray(s) ? s : [s, s, s];
    M.compose(V.set(...p), Q.setFromEuler(E.set(...r)), S.set(...sc));
    g.applyMatrix4(M);
    if (sc[0] * sc[1] * sc[2] < 0) { // mirrored: put the triangles the right way round again
      for (const name of ['position', 'normal', 'uv']) {
        const a = g.attributes[name]; if (!a) continue; const z = a.itemSize, d = a.array;
        for (let i = 0; i < a.count; i += 3) for (let k = 0; k < z; k++) { const t = d[(i + 1) * z + k]; d[(i + 1) * z + k] = d[(i + 2) * z + k]; d[(i + 2) * z + k] = t; }
      }
    }
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat).push(g);
    return this;
  }
  both(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = 1) { // left and right pair
    const sc = Array.isArray(s) ? s : [s, s, s];
    this.add(geo, mat, p, r, sc);
    return this.add(geo, mat, [-p[0], p[1], p[2]], [r[0], -r[1], -r[2]], [-sc[0], sc[1], sc[2]]);
  }
  merged() {
    return [...this.bins].map(([mat, list]) => {
      const total = list.reduce((n, g) => n + g.attributes.position.count, 0), geo = new THREE.BufferGeometry();
      for (const [name, z] of [['position', 3], ['normal', 3], ['uv', 2]]) {
        const out = new Float32Array(total * z); let o = 0;
        for (const g of list) { const a = g.attributes[name]; if (a) out.set(a.array, o); o += g.attributes.position.count * z; }
        geo.setAttribute(name, new THREE.BufferAttribute(out, z));
      }
      for (const g of list) g.dispose();
      return [mat, geo];
    });
  }
  build(shadow = true) {
    const group = new THREE.Group();
    for (const [mat, geo] of this.merged()) {
      if (mat.userData.planar) planarUV(geo);
      const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = false; group.add(m);
    }
    return group;
  }
}

// Paint is projected on: the lower half of the picture onto the sides, the upper half from above.
function planarUV(geo) {
  const p = geo.attributes.position, uv = geo.attributes.uv, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), top = Math.abs(n.y) > 0.62;
    for (let k = 0; k < 3; k++) {
      const j = i + k, u = Math.min(0.995, Math.max(0.005, (p.getZ(j) + 2) / 4));
      const v = top ? 0.5 + 0.5 * Math.min(0.99, Math.max(0.01, (p.getX(j) + 1.25) / 2.5)) : Math.min(0.495, Math.max(0.005, p.getY(j) / 4));
      uv.setXY(j, u, v);
    }
  }
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
export function texture(c, repeat) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export { THREE };
