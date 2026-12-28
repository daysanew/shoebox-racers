// Turns a list of control points into a drivable toy track.
// Everything that drives lives in "track space": s = distance along the track,
// d = sideways offset (right is positive), h = height above the road surface.
// That is what lets a car drive a loop-the-loop with the same rules as a straight.

export const STEP = 2; // spacing of the finished samples, in world units

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const mod = (a, n) => ((a % n) + n) % n;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t, out = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    out[i] = 0.5 * (2 * p1[i] + (p2[i] - p0[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * t3);
  }
  return out;
}

// Even spacing along a closed polyline. Each input is {p, ...}; `mix` blends the extras.
function resample(items, step, mix) {
  const n = items.length, cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + len(sub(items[(i + 1) % n].p, items[i].p)));
  const total = cum[n], count = Math.round(total / step), out = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const want = (k / count) * total;
    while (cum[j + 1] < want) j++;
    const t = (want - cum[j]) / (cum[j + 1] - cum[j] || 1);
    out.push(mix(items[j], items[(j + 1) % n], t));
  }
  return { out, total };
}

function blur(arr, radius, passes) {
  const n = arr.length;
  for (let p = 0; p < passes; p++) {
    arr = arr.map((_, i) => {
      let acc = [0, 0, 0];
      for (let k = -radius; k <= radius; k++) acc = add(acc, arr[mod(i + k, n)]);
      return mul(acc, 1 / (2 * radius + 1));
    });
  }
  return arr;
}

// Rounds off only the corners that are tighter than minR, leaving the rest alone.
function relax(pts, minR) {
  const n = pts.length, g = 6;
  for (let pass = 0; pass < 120; pass++) {
    const hot = new Uint8Array(n);
    let any = false;
    for (let i = 0; i < n; i++) {
      const a = sub(pts[i], pts[mod(i - g, n)]), b = sub(pts[(i + g) % n], pts[i]);
      const turn = Math.abs(Math.atan2(a[0] * b[2] - a[2] * b[0], a[0] * b[0] + a[2] * b[2]));
      if (turn / g > 1 / minR) { any = true; for (let k = -16; k <= 16; k++) hot[mod(i + k, n)] = 1; }
    }
    if (!any) break;
    const soft = blur(pts, 5, 1);
    pts = pts.map((p, i) => hot[i] ? soft[i] : p);
  }
  return resample(pts.map(p => ({ p })), 1, (a, b, t) => ({ p: lerp3(a.p, b.p, t) })).out.map(o => o.p);
}

export function buildTrack(def) {
  // 1. smooth closed curve through the control points; backwards rooms run the same loop the other way
  if (def.back) def = { ...def, pts: [def.pts[0], ...def.pts.slice(1).reverse()], loops: (def.loops || []).map(L => ({ ...L, at: 1 - L.at })) };
  const pts = def.pts, m = pts.length, dense = [];
  for (let i = 0; i < m; i++) {
    for (let k = 0; k < 40; k++) {
      dense.push({ p: catmull(pts[mod(i - 1, m)], pts[i], pts[(i + 1) % m], pts[(i + 2) % m], k / 40) });
    }
  }
  let base = resample(dense, 1, (a, b, t) => ({ p: lerp3(a.p, b.p, t) })).out.map(o => o.p);
  base = blur(base, 6, 3);
  base = relax(base, def.minR || 21);
  const bn = base.length;

  // 2. splice in loop-the-loops, sliding the road sideways so entry and exit miss each other
  const offset = new Float32Array(bn), loopAt = new Map();
  const flatRight = i => {
    const t = sub(base[mod(i + 1, bn)], base[mod(i - 1, bn)]);
    return norm([-t[2], 0, t[0]]);
  };
  for (const L of def.loops || []) {
    const i0 = Math.round(L.at * bn), shift = L.shift ?? 13, blend = 70;
    loopAt.set(i0, { ...L, shift });
    for (let k = 0; k < blend; k++) {
      offset[mod(i0 - k, bn)] += -(L.side || 1) * shift / 2 * smooth(1 - k / blend);
      offset[mod(i0 + 1 + k, bn)] += (L.side || 1) * shift / 2 * smooth(1 - k / blend);
    }
  }
  const raw = [];
  for (let i = 0; i < bn; i++) {
    const R = flatRight(i), p = add(base[i], mul(R, offset[i]));
    raw.push({ p, loop: 0, up: [0, 1, 0] });
    const L = loopAt.get(i);
    if (L) {
      const T = norm([R[2], 0, -R[0]]), r = L.r || 13, steps = 80, side = (L.side || 1);
      for (let k = 1; k < steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const q = add(add(add(p, mul(T, r * Math.sin(a))), [0, r * (1 - Math.cos(a)), 0]), mul(R, side * L.shift * smooth(k / steps)));
        raw.push({ p: q, loop: 1, up: sub(mul([0, 1, 0], Math.cos(a)), mul(T, Math.sin(a))) });
      }
    }
  }

  // 3. final even sampling
  const { out, total } = resample(raw, STEP, (a, b, t) => ({
    p: lerp3(a.p, b.p, t), loop: a.loop * (1 - t) + b.loop * t, up: norm(lerp3(a.up, b.up, t)),
  }));
  const n = out.length, step = total / n;
  const T = [], U = [], R = [];
  for (let i = 0; i < n; i++) {
    T.push(norm(sub(out[(i + 1) % n].p, out[mod(i - 1, n)].p)));
    R.push(norm(cross(T[i], out[i].up)));
    U.push(cross(R[i], T[i]));
  }
  const curveOf = () => {
    const k = new Float32Array(n);
    for (let i = 0; i < n; i++) k[i] = dot(sub(T[(i + 1) % n], T[mod(i - 1, n)]), R[i]) / (2 * step);
    return k;
  };
  const smoothArr = (a, rad) => a.map((_, i) => { let s = 0; for (let k = -rad; k <= rad; k++) s += a[mod(i + k, n)]; return s / (2 * rad + 1); });
  let kappa = smoothArr(curveOf(), 3);
  // lean the road into its corners by lifting the outside edge, never by sinking the inside one
  const bank = smoothArr(smoothArr(kappa.map((k, i) => out[i].loop > 0 ? 0 : clamp(k * 11, -0.32, 0.32)), 6), 6);
  for (let i = 0; i < n; i++) out[i].p = add(out[i].p, [0, Math.abs(Math.sin(bank[i])) * ((def.width || 7) + 3), 0]);
  for (let i = 0; i < n; i++) {
    T[i] = norm(sub(out[(i + 1) % n].p, out[mod(i - 1, n)].p));
    R[i] = norm(cross(T[i], out[i].up)); U[i] = cross(R[i], T[i]);
  }
  for (let i = 0; i < n; i++) {
    const b = bank[i], u = add(mul(U[i], Math.cos(b)), mul(R[i], Math.sin(b)));
    U[i] = u; R[i] = norm(cross(T[i], u));
  }
  kappa = smoothArr(curveOf(), 2);

  // 4. road width, pinched inside loops
  const loopFlag = out.map(o => o.loop > 0.01 ? 1 : 0);
  const near = smoothArr(Float32Array.from(loopFlag), 12);
  const W = def.width || 7, SH = def.shoulder ?? 2.2;
  const width = new Float32Array(n), shoulder = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = smooth(near[i] * 2);
    width[i] = W + (4.6 - W) * t;
    shoulder[i] = SH + (0.4 - SH) * t;
  }

  const track = {
    def, id: def.id, n, step, length: total, W, SH,
    pos: out.map(o => o.p), tan: T, up: U, right: R, kappa, width, shoulder,
    loop: loopFlag, slope: Float32Array.from(T, t => t[1]),
    pads: [], boxes: [], coins: [], ramps: [], sticky: [], movers: [], ice: [], bounces: [],
  };
  placeFeatures(track, def);
  return track;
}

// Sample a per-point array at distance s.
export function at(track, arr, s) {
  const f = mod(s, track.length) / track.step, i = Math.floor(f), t = f - i;
  const a = arr[i % track.n], b = arr[(i + 1) % track.n];
  return a + (b - a) * t;
}
export function flagAt(track, arr, s) { return arr[Math.floor(mod(s, track.length) / track.step) % track.n]; }

// Interpolated frame. Writes into `f` so the render loop makes no garbage.
export function makeFrame() { return { p: [0, 0, 0], t: [0, 0, 0], u: [0, 0, 0], r: [0, 0, 0] }; }
function mixInto(out, a, b, k) {
  out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k;
}
export function frameAt(track, s, f) {
  const x = mod(s, track.length) / track.step, i = Math.floor(x) % track.n, j = (i + 1) % track.n, k = x - Math.floor(x);
  mixInto(f.p, track.pos[i], track.pos[j], k);
  mixInto(f.t, track.tan[i], track.tan[j], k);
  mixInto(f.u, track.up[i], track.up[j], k);
  mixInto(f.r, track.right[i], track.right[j], k);
  return f;
}
export function worldAt(track, s, d, h, f, out) {
  frameAt(track, s, f);
  for (let i = 0; i < 3; i++) out[i] = f.p[i] + f.r[i] * d + f.u[i] * h;
  return out;
}

// signed shortest distance from a to b around the lap
export function gap(track, a, b) { const L = track.length; return mod(b - a + L / 2, L) - L / 2; }

export const rampAt = (track, s, d) => track.ramps.find(r => mod(s - r.s, track.length) <= r.len && Math.abs(d - r.d) <= r.w / 2);
export function rampHeight(track, s, d) {
  const r = rampAt(track, s, d);
  return r ? mod(s - r.s, track.length) / r.len * r.h : 0;
}

// Pads, boxes, coins and hazards are placed by looking at the shape of the road,
// so moving a control point never leaves a ramp stuck in a hairpin.
function placeFeatures(track, def) {
  const { length: L, n, step } = track, r = rng(def.seed || 1), f = def.features || {};
  const busy = [[0, 40], [L - 30, L]];
  const free = (a, b) => busy.every(([x, y]) => b < x || a > y);
  const bend = (a, b) => { let m = 0; for (let s = a; s <= b; s += step) m = Math.max(m, Math.abs(at(track, track.kappa, s))); return m; };
  const hasLoop = (a, b) => { for (let s = a; s <= b; s += step) if (flagAt(track, track.loop, s)) return true; return false; };

  // every loop gets a full-width launch pad so nobody stalls at the bottom
  for (let i = 0; i < n; i++) {
    if (track.loop[i] && !track.loop[mod(i - 1, n)]) {
      const s = i * step;
      let e = i; while (track.loop[e % n]) e++;
      track.pads.push({ s: mod(s - 16, L), d: 0, w: 8.4, len: 7, loop: true });
      busy.push([s - 34, e * step + 14]);
    }
  }
  // Find the straightest free stretch near each evenly spread target.
  const place = (count, span, phase, maxBend, fn) => {
    let made = 0;
    // one last go looks anywhere on the lap, so a room never quietly loses its only jump
    for (let k = 0; k <= count; k++) {
      const last = k === count; if (last && (made || !count)) break;
      const target = last ? L / 2 : ((k + phase) / count) * L, reach = last ? L / 2 : L / count / 2;
      let best = null, score = 1e9;
      for (let o = -reach; o < reach; o += 4) {
        const s = target + o;
        if (s < 0 || s + span > L || !free(s - 6, s + span + 6) || hasLoop(s - 6, s + span + 6)) continue;
        const q = bend(s, s + span) + Math.abs(o) * 0.00004;
        if (q < score) { score = q; best = s; }
      }
      if (best !== null && score < maxBend * (last ? 1.6 : 1)) { busy.push([best, best + span]); fn(best); made++; }
    }
  };
  place(f.ramps ?? 1, f.jump || 58, 0.62, f.jump ? 0.034 : 0.018, s => track.ramps.push({ s, d: 0, len: 9, h: 2.1, w: track.W * 1.25 }));
  place(f.boxes ?? 3, 10, 0.45, 0.022, s => {
    for (let k = 0; k < 4; k++) track.boxes.push({ s: s + 5, d: (k - 1.5) * track.W * 0.48, t: 0 });
  });
  place(f.pads ?? 3, 14, 0.8, 0.024, s => track.pads.push({ s: s + 4, d: (r() < 0.5 ? -1 : 1) * track.W * 0.42, w: 4.2, len: 7 }));
  place(f.movers ?? 0, 12, 0.3, 0.022, s => track.movers.push({ s: s + 6, amp: track.W * 0.8, rate: 0.7 + r() * 0.35, phase: r() * 6.28 }));
  place(f.bounces ?? 0, 46 * Math.min(1.5, 30 / (def.gravity || 30)), 0.9, 0.02, s => { for (const k of [-1, 1]) track.bounces.push({ s: s + 5, d: k * track.W * 0.46, r: 2.5 }); });
  place(f.ice ?? 0, 44, 0.05, 0.045, s => track.ice.push({ s: s + 3, len: 38 }));
  place(f.sticky ?? 2, 16, 0.15, 0.03, s => track.sticky.push({ s: s + 4, d: (r() < 0.5 ? -1 : 1) * track.W * 0.5, len: 9, w: 5.5 }));

  // coin trails hug the inside of each bend, quietly teaching the racing line
  let i = 24, made = 0;
  while (i < n - 14 && made < (f.coins ?? 7)) {
    const k = track.kappa[i], s = i * step;
    if (Math.abs(k) > 0.012 && !hasLoop(s - 14, s + 28)) {
      for (let c = 0; c < 5; c++) {
        const cs = s + c * 5;
        if (track.sticky.some(q => Math.abs(gap(track, cs, q.s + 4)) < 9) || track.ramps.some(q => Math.abs(gap(track, cs, q.s + 4)) < 10)) continue;
        track.coins.push({ s: cs, d: Math.sign(k) * track.W * 0.55, t: 0 });
      }
      made++; i += Math.round(L / (f.coins ?? 7) / step * 0.72);
    } else i++;
  }
  for (const x of track.ramps) for (let c = 0; c < 4; c++) track.coins.push({ s: x.s + x.len + 7 + c * 4.5, d: 0, t: 0, h: 2.6 - Math.abs(c - 1) * 0.3 });
}
