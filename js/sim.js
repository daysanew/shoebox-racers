// The race itself: driving, drifting, items, rivals, laps. No graphics and no
// sound in here - it only pushes to race.events, which the rest of the game reads.
import { at, flagAt, gap, rampAt, rampHeight, clamp, rng } from './track.js';

export const DT = 1 / 60;
export const COUNTDOWN = 3.9;
export const ITEMS = ['turbo', 'bubble', 'marbles', 'sock', 'rocket', 'magnet', 'shrink'];
export const DRIFT_LEVELS = [0.65, 1.45, 2.5];
const DRIFT_BOOST = [0.65, 1.15, 1.8];
const TURN = 2.05;
const GRIP = 6; // how firmly the car straightens up once the thumb lifts

export function createRace({ track, mode = 'race', speed = 'easy', vmax = 36, laps = 3, drivers, seed = 1 }) {
  const r = rng(seed);
  const race = {
    track, mode, speed, vmax, laps, rand: r, clock: -COUNTDOWN, time: 0, phase: 'grid',
    cars: [], marbles: [], socks: [], events: [], crossed: [], mercy: 6, finishers: 0,
    boxes: track.boxes.map(b => ({ ...b, t: 0 })), coins: track.coins.map(c => ({ ...c, t: 0 })),
    withItems: mode === 'race',
  };
  drivers.forEach((d, i) => {
    race.cars.push({
      i, name: d.name, config: d.config, isPlayer: !!d.isPlayer, help: d.help || 0, skill: d.skill ?? 0.5,
      s: -5 - i * 4.2, d: (i % 2 ? 1 : -1) * track.W * 0.42, phi: 0, v: 0, h: 0, vh: 0, air: false, ground: 0,
      steer: 0, drift: null, driftHeld: false, brakeT: 0, slip: 0, trick: false, idleT: 0,
      boostT: 0, boostK: 1, spinT: 0, spinLen: 1, spinA: 0, magnetT: 0, tinyT: 0, pressT: 9, wantT: 0, invulnT: 0, shieldT: 0, rocketT: 0, draftT: 0,
      item: null, rollT: 0, holdT: 0, coins: 0, lap: 1, rank: i + 1, finished: false, finishTime: 0,
      lane: (r() * 2 - 1) * 0.45, laneT: 0, alert: true, pace: 1, revT: 0, squash: 0, padT: 0,
    });
  });
  race.player = race.cars.find(c => c.isPlayer) || race.cars[0];
  return race;
}

const emit = (race, type, car, extra) => race.events.push({ type, car, ...extra });

export function boost(c, time, k) { c.boostT = Math.max(c.boostT, time); c.boostK = Math.max(c.boostT > 0 ? c.boostK : 1, k); }

function hit(race, c) {
  if (c.rocketT > 0 || c.invulnT > 0 || c.finished) return false;
  if (c.shieldT > 0) { c.shieldT = 0; c.invulnT = 0.8; emit(race, 'pop', c); return false; }
  c.spinT = c.spinLen = c.help > 0.5 ? 0.8 : 1.1;
  c.invulnT = c.spinT + 1.6;
  c.drift = null; c.boostT = 0; c.v *= 0.5;
  c.coins = Math.max(0, c.coins - (c.help > 0.5 ? 1 : 3));
  emit(race, 'spin', c);
  return true;
}

function pickItem(race, c) {
  const n = race.cars.length, r = n > 1 ? (c.rank - 1) / (n - 1) : 0;
  const w = { turbo: 3 + r * 3, bubble: 2.2, marbles: 3 * (1 - r) + 0.4, sock: r > 0 ? 3 : 0, rocket: r >= 0.75 ? 2.4 : 0, magnet: r > 0 ? 1.8 : 0, shrink: r >= 0.4 ? 1.7 : 0 };
  let total = 0, x;
  for (const k of ITEMS) total += w[k];
  x = race.rand() * total;
  for (const k of ITEMS) { x -= w[k]; if (x <= 0) return k; }
  return 'turbo';
}

export function useItem(race, c) {
  const k = c.item;
  if (c.finished) return;
  if (!k) { if (c.rollT > 0.12) c.rollT = 0.12; return; } // an impatient tap stops the wheel early
  if (c.spinT > 0) { c.wantT = c.spinT + 0.1; return; } // remembered until the car stops spinning
  c.wantT = 0;
  c.item = null;
  if (k === 'turbo') boost(c, 1.5, 1.42);
  if (k === 'bubble') c.shieldT = 8;
  if (k === 'rocket') { c.rocketT = 3.6; c.tinyT = 0; c.drift = null; }
  if (k === 'magnet') c.magnetT = 6;
  if (k === 'shrink') for (const o of race.cars) {
    if (o === c || o.finished || o.s < c.s || o.rocketT > 0 || o.invulnT > 0 || (o.isPlayer && race.speed === 'easy')) continue;
    if (o.shieldT > 0) { o.shieldT = 0; o.invulnT = 0.8; emit(race, 'pop', o); continue; }
    o.tinyT = 4; emit(race, 'tiny', o, { by: c });
  }
  if (k === 'marbles') for (const o of [-1.9, 0, 1.9]) race.marbles.push({ s: c.s - 4.5, d: c.d + o, t: 30, owner: c, arm: 0.5 });
  if (k === 'sock') {
    let target = null;
    for (const o of race.cars) if (o !== c && !o.finished && o.s > c.s && (!target || o.s < target.s)) target = o;
    race.socks.push({ s: c.s + 3, d: c.d, v: Math.max(c.v, race.vmax) * 1.55, t: 4.5, owner: c, target });
  }
  emit(race, 'use', c, { item: k });
}

const meanK = (tr, a, b) => { let t = 0; for (let i = 0; i < 5; i++) t += at(tr, tr.kappa, a + (b - a) * i / 4); return t / 5; };

// Computer driving. Rivals use the very same car as the player; they only choose inputs.
export function autopilot(race, c, dt = DT) {
  const tr = race.track, ctl = { steer: 0, drift: false, item: false };
  if (race.phase === 'grid') { ctl.drift = race.clock > -0.55 + (1 - c.skill) * 0.5; return ctl; }
  const v = Math.max(c.v, 8), w = at(tr, tr.width, c.s), k = at(tr, tr.kappa, c.s);
  c.laneT -= dt;
  if (c.laneT <= 0) { c.laneT = 1.5 + race.rand() * 3; c.lane = (race.rand() * 2 - 1) * 0.55 * (1.1 - c.skill * 0.6); c.alert = race.rand() < 0.45 + c.skill * 0.55; }

  const kA = meanK(tr, c.s + v * 0.15, c.s + v * 0.75);
  let want = clamp(kA * 42, -1, 1) * w * 0.62 * (0.35 + 0.65 * c.skill) + c.lane * w * (1 - Math.min(1, Math.abs(kA) * 30));
  const ahead = s => { const g = gap(tr, c.s, s); return g > 0 && g < 42 ? g : 0; };
  if (race.withItems && !c.item && c.rollT <= 0) {
    let bd = 1e9;
    for (const b of race.boxes) if (b.t <= 0 && ahead(b.s) && Math.abs(b.d - c.d) < bd) { bd = Math.abs(b.d - c.d); want = b.d; }
  }
  if (c.skill > 0.35) for (const p of tr.pads) if (!p.loop && ahead(p.s) && Math.abs(p.d - c.d) < 7) want = p.d;
  if (c.alert) {
    const dodge = (d, r) => { if (Math.abs(want - d) < r) want = d > 0 ? d - r : d + r; };
    for (const m of race.marbles) if (ahead(m.s)) dodge(m.d, 2.6);
    for (const p of tr.sticky) if (ahead(p.s) || Math.abs(gap(tr, c.s, p.s + p.len / 2)) < 8) dodge(p.d, p.w / 2 + 1.4);
    for (const m of tr.movers) if (ahead(m.s)) dodge(moverD(race, m, gap(tr, c.s, m.s) / v), 3.2);
  }
  want = clamp(want, -w + 1, w - 1);
  const wantPhi = clamp((want - c.d) * 0.07, -0.42, 0.42);
  const yaw = k * v * Math.cos(c.phi) / Math.max(0.4, 1 - k * c.d) + (wantPhi - c.phi) * 4.5 + (c.drift ? 0 : c.phi * GRIP * grip(tr, c) * (1 - Math.abs(c.steer)));
  if (c.drift) {
    ctl.drift = Math.abs(meanK(tr, c.s, c.s + v * 0.4)) * v > 0.5 && Math.sign(k || c.drift.dir) === c.drift.dir;
    ctl.steer = clamp((yaw * c.drift.dir - 1.35) / 1.2, -1, 1) * c.drift.dir;
  } else {
    ctl.steer = clamp(yaw / TURN, -1, 1);
    const kd = meanK(tr, c.s + v * 0.1, c.s + v * 0.95);
    if (Math.abs(kd) * v > 1.05 + (1 - c.skill) * 0.9 && Math.sign(kd) === Math.sign(k) && Math.abs(k) * v > 0.7 && c.v > race.vmax * 0.6 && !flagAt(tr, tr.loop, c.s)) {
      ctl.drift = true; ctl.steer = Math.sign(kd);
    }
  }
  if (c.air && c.skill > 0.6) ctl.drift = true;

  if (c.item) {
    c.holdT -= dt;
    if (c.holdT <= 0) {
      let go = false;
      if (c.item === 'turbo' || c.item === 'rocket') go = Math.abs(kA) < 0.02;
      else if (c.item === 'bubble' || c.item === 'magnet') go = true;
      else if (c.item === 'shrink') go = c.rank > 1 && (race.player.s < c.s || race.mercy <= 0);
      else if (c.item === 'marbles') go = race.cars.some(o => o !== c && c.s - o.s > 4 && c.s - o.s < 26 && (!o.isPlayer || race.mercy <= 0));
      else {
        let t = null;
        for (const o of race.cars) if (o !== c && !o.finished && o.s > c.s && (!t || o.s < t.s)) t = o;
        go = t && t.s - c.s < 80 && (!t.isPlayer || race.mercy <= 0);
      }
      if (go) {
        ctl.item = true;
        if (c.item === 'sock' || c.item === 'marbles' || c.item === 'shrink') race.mercy = { easy: 22, medium: 9, hard: 3 }[race.speed] ?? 9;
      }
    }
  }
  return ctl;
}

const iceAt = (tr, s) => tr.ice.some(p => { const g = gap(tr, p.s, s); return g > 0 && g < p.len; });
const grip = (tr, c) => c.air ? 0.4 : iceAt(tr, c.s) ? 0.22 : 1;
export const moverD = (race, m, lead = 0) => m.amp * Math.sin((Math.max(0, race.clock) + lead) * m.rate * 2 + m.phase);

function updateCar(race, c, ctl, dt) {
  const tr = race.track, vmax = race.vmax;
  for (const t of ['boostT', 'spinT', 'invulnT', 'shieldT', 'rocketT', 'padT', 'magnetT', 'tinyT', 'wantT']) if (c[t] > 0) c[t] = Math.max(0, c[t] - dt);
  if (c.boostT <= 0) c.boostK = 1;
  c.squash *= Math.exp(-dt * 9);
  if (c.rollT > 0) {
    c.rollT -= dt;
    if (c.rollT <= 0) { c.item = pickItem(race, c); c.holdT = 0.6 + race.rand() * (3.5 - c.skill * 2); emit(race, 'item', c, { item: c.item }); }
  }
  const rocket = c.rocketT > 0, spinning = c.spinT > 0;
  if (rocket) ctl = { steer: ctl.steer * 0.5, drift: false };
  // two whole turns, slowing down, so the car always ends up facing the way it is going
  if (spinning) { const q = c.spinT / c.spinLen; ctl = { steer: 0, drift: false }; c.spinA = (1 - q * q) * Math.PI * 4; } else c.spinA = 0;
  if (c.wantT > 0 && !spinning && c.item) useItem(race, c);

  const w = at(tr, tr.width, c.s), sh = at(tr, tr.shoulder, c.s), k = at(tr, tr.kappa, c.s);
  const inLoop = flagAt(tr, tr.loop, c.s) || flagAt(tr, tr.loop, c.s + 14);
  const help = Math.max(c.help, rocket ? 1 : 0, inLoop ? 0.8 : 0, spinning ? 0.9 : 0, 0.12);
  const G = grip(tr, c), icy = G < 0.3;
  c.idleT = ctl.steer || ctl.drift ? Math.max(0, c.idleT - dt * 12) : c.idleT + dt;
  // letting go or turning the other way answers faster than winding on lock
  c.steer += (ctl.steer - c.steer) * (1 - Math.exp(-dt * (icy ? 7 : Math.abs(ctl.steer) < Math.abs(c.steer) || ctl.steer * c.steer < 0 ? 24 : 13)));

  // drifting: hold to slide, release for a boost that grows with time held
  const pressed = ctl.drift && !c.driftHeld;
  c.pressT = pressed ? 0 : c.pressT + dt;
  let braking = false;
  if (c.air) {
    if (pressed && !c.trick) { c.trick = true; emit(race, 'trick', c); }
  } else if (ctl.drift && !c.drift && !spinning) {
    if (Math.abs(ctl.steer) > 0.3 && c.v > vmax * 0.45) {
      c.drift = { dir: Math.sign(ctl.steer), t: 0, level: 0 };
      c.squash = -0.5; c.phi += c.drift.dir * 0.05; emit(race, 'hop', c);
    } else { c.brakeT += dt; braking = c.brakeT > 0.25 && c.help <= 0.5; }
  }
  if (!ctl.drift) {
    c.brakeT = 0;
    if (c.drift) {
      if (c.drift.level > 0) { boost(c, DRIFT_BOOST[c.drift.level - 1], 1.24 + c.drift.level * 0.03); emit(race, 'driftboost', c, { level: c.drift.level }); }
      c.drift = null;
    }
  }
  c.driftHeld = ctl.drift;

  let yaw;
  if (c.drift) {
    const inward = c.steer * c.drift.dir;
    yaw = c.drift.dir * (1.35 + 1.2 * inward);
    c.drift.t += dt * (0.75 + 0.45 * Math.max(0, inward)) * (icy ? 1.5 : 1);
    const lv = DRIFT_LEVELS.filter(x => c.drift.t >= x).length;
    if (lv > c.drift.level) { c.drift.level = lv; emit(race, 'charge', c, { level: lv }); }
    if (c.v < vmax * 0.35) c.drift = null;
  } else yaw = c.steer * TURN * (1 - help * 0.25) * clamp(c.v / 12, 0, 1) * (c.steer * c.phi < 0 ? 1.5 : 1);
  if (c.air) yaw *= 0.45;

  // heading is measured against the road, so the road's own bend turns us the other way
  const along = c.v * Math.cos(c.phi) / Math.max(0.4, 1 - k * c.d);
  const assist = c.drift ? help * 0.35 : help;
  const settle = c.drift ? 0 : GRIP * G * (1 - Math.abs(c.steer));
  c.phi += (yaw - k * along * (1 - assist) - c.phi * (0.3 + assist * 2.2 + settle)) * dt;
  const over = Math.abs(c.d) - w * 0.72;
  if (help > 0.4 && over > 0) c.phi -= Math.sign(c.d) * Math.min(1, over / 3) * help * 2.4 * dt;
  c.phi = clamp(c.phi, -1.1, 1.1);
  c.s += along * dt;
  c.d += (c.v * Math.sin(c.phi) - (c.drift ? c.drift.dir * c.v * 0.09 : 0)) * dt;
  c.slip += ((c.drift ? c.drift.dir * (0.42 + 0.16 * c.steer * c.drift.dir) : c.steer * 0.13) - c.slip) * (1 - Math.exp(-dt * 9));

  const lim = w + sh - 1.05;
  if (Math.abs(c.d) > lim) {
    const side = Math.sign(c.d), into = Math.sin(c.phi) * side, soft = c.help > 0.5 ? 0.4 : 1;
    c.d = side * lim;
    if (into > 0) {
      if (into * c.v > 7) { emit(race, 'wall', c, { side, force: into * c.v }); c.squash = 0.35; if (into > 0.35) c.drift = null; }
      c.v *= 1 - Math.min(0.45, into * into * 1.5 + into * 0.08) * soft;
      c.phi = into > 0.35 ? c.phi * -0.12 : 0; // glance off big hits, slide along small ones
    }
    if (!rocket) c.v = Math.max(vmax * 0.35, c.v - 12 * soft * dt);
  }

  // how fast do we want to go right now?
  const off = Math.abs(c.d) > w && !c.air, fast = c.boostT > 0 || rocket;
  const chase = c.magnetT > 0 && race.cars.some(o => o !== c && !o.finished && o.s > c.s + 3 && o.s < c.s + 70);
  let target = vmax * c.pace * (1 + Math.min(c.coins, 10) * 0.004);
  const stuck = !c.air && tr.sticky.some(p => { const g = gap(tr, p.s, c.s); return g > 0 && g < p.len && Math.abs(c.d - p.d) < p.w / 2; });
  if (rocket) target *= 1.5;
  else if (c.boostT > 0) target *= c.boostK;
  else {
    if (off) target *= c.help > 0.5 ? 0.86 : 0.68;
    if (stuck) { target *= c.help > 0.5 ? 0.7 : 0.5; if (!c.wasStuck) emit(race, 'splat', c); }
    if (braking) target *= 0.42;
    if (!c.drift) target *= 1 - Math.abs(c.steer) * 0.05 * (1 - help);
  }
  if (chase && !fast) target *= 1.13;
  if (c.tinyT > 0) target *= 0.8;
  c.wasStuck = stuck; c.off = off;
  if (spinning) target *= 0.2;
  if (!inLoop) target *= 1 - at(tr, tr.slope, c.s) * 0.35;
  if (c.finished) target *= 0.6;
  if (c.v < target) c.v = Math.min(target, c.v + ((target - c.v) * (fast ? 4.5 : 1.15) + 4) * dt);
  else c.v += (target - c.v) * (1 - Math.exp(-dt * (spinning ? 2.6 : braking || stuck ? 3.4 : 1.5)));

  // up and down: ramps launch, everything else hugs the plastic
  let g = rampHeight(tr, c.s, c.d);
  if (g > (c.air ? c.h : c.ground) + 0.7) { // met the side of a ramp, not the bottom of it: slide along
    const r = rampAt(tr, c.s, c.d), side = Math.sign(c.d - r.d) || 1;
    c.d = r.d + side * (r.w / 2 + 0.01); if (c.phi * side < 0) c.phi = 0; g = 0;
  }
  const launch = up => {
    c.air = true; c.vh = up; emit(race, 'jump', c);
    // young drivers get their trick for free; pressing a moment early counts too
    c.trick = (c.help > 0.5 && c.isPlayer) || (c.pressT < 0.22 && !c.drift); if (c.trick) emit(race, 'trick', c);
  };
  const gravity = tr.def.gravity || 30;
  if (!c.air) {
    const b = tr.bounces.find(p => Math.abs(gap(tr, p.s, c.s)) < p.r && Math.abs(c.d - p.d) < p.r);
    if (b) { c.h = c.ground = 0; c.squash = 0.8; emit(race, 'bounce', c); launch(gravity * 0.42); }
    else if (g < c.ground - 0.4) { c.h = c.ground; launch(c.v * 0.235); }
    else { c.h = g; c.ground = g; }
  }
  if (c.air) {
    c.vh -= gravity * dt; c.h += c.vh * dt;
    if (c.h <= g) {
      c.h = g; c.ground = g; c.air = false; c.squash = 0.6; emit(race, 'land', c, { trick: c.trick });
      if (c.trick) { boost(c, 0.8, 1.28); c.trick = false; }
    }
  }

  for (const p of tr.pads) {
    const x = gap(tr, p.s, c.s);
    if (x > 0 && x < p.len && Math.abs(c.d - p.d) < p.w / 2 + 0.5 && !c.air) {
      if (c.padT <= 0) emit(race, 'pad', c);
      c.padT = 0.5; boost(c, p.loop ? 2.2 : 1.05, 1.34);
    }
  }
  for (const q of race.coins) {
    const pull = c.magnetT > 0;
    if (q.t <= 0 && Math.abs(c.d - q.d) < (pull ? 9 : 1.9) && Math.abs(gap(tr, c.s, q.s)) < (pull ? 7 : 1.8) && (pull || Math.abs(c.h + 0.8 - (q.h || 0.8)) < 2.3)) {
      q.t = 7; c.coins++; emit(race, 'coin', c, { at: q });
    }
  }
  if (race.withItems) for (const b of race.boxes) {
    if (b.t <= 0 && Math.abs(c.d - b.d) < 2 && Math.abs(gap(tr, c.s, b.s)) < 1.9 && c.h < 3) {
      b.t = 2.2; emit(race, 'box', c, { at: b });
      if (!c.item && c.rollT <= 0) c.rollT = 0.9;
    }
  }
  if (!c.air || c.h < 1.6) for (const m of tr.movers) {
    if (Math.abs(gap(tr, c.s, m.s)) < 1.9 && Math.abs(c.d - moverD(race, m)) < 2) hit(race, c);
  }

  // tucked in behind someone? get towed
  let tow = false;
  for (const o of race.cars) if (o !== c && o.s - c.s > 3.5 && o.s - c.s < 17 && Math.abs(o.d - c.d) < 1.5) tow = true;
  c.draftT = tow && !c.air && c.boostT <= 0 && c.v > vmax * 0.7 ? c.draftT + dt : 0;
  if (c.draftT > 1.1) { c.draftT = 0; boost(c, 0.75, 1.22); emit(race, 'draft', c); }

  const lap = Math.floor(c.s / tr.length) + 1;
  if (lap > c.lap && !c.finished) {
    c.lap = lap;
    if (lap > race.laps) {
      // cars cross between two ticks, so work out exactly when
      c.finished = true; c.finishTime = race.time - Math.min(dt, (c.s - race.laps * tr.length) / Math.max(1, along)); c.drift = null; race.crossed.push(c);
    } else emit(race, 'lap', c, { lap });
  }
}

function collide(race) {
  const cs = race.cars;
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const a = cs[i], b = cs[j], ds = b.s - a.s, dd = b.d - a.d;
    if (Math.abs(ds) > 3.3 || Math.abs(dd) > 2 || Math.abs(a.h - b.h) > 1.6) continue;
    if (a.rocketT > 0 && b.rocketT <= 0) { hit(race, b); continue; }
    if (b.rocketT > 0 && a.rocketT <= 0) { hit(race, a); continue; }
    const side = Math.sign(dd) || (race.rand() < 0.5 ? -1 : 1), push = (2 - Math.abs(dd)) / 2;
    if (Math.abs(ds) < 2.6) {
      a.d -= side * push * 0.5; b.d += side * push * 0.5;
      a.phi -= side * 0.05; b.phi += side * 0.05;
    } else {
      const front = ds > 0 ? b : a, back = ds > 0 ? a : b, dv = back.v - front.v;
      if (dv > 0) { front.v += dv * 0.35; back.v -= dv * 0.3; }
      a.d -= side * push * 0.12; b.d += side * push * 0.12;
    }
    if (!(race.bumpT > race.clock)) { race.bumpT = race.clock + 0.35; emit(race, 'bump', a, { other: b }); }
  }
}

function paceRivals(race) {
  const p = race.player;
  for (const c of race.cars) {
    if (c.isPlayer || race.mode !== 'race') { continue; }
    const lead = c.s - p.s;
    // Easy rivals wait for somebody who is trying, however badly, but not for hands off the phone
    if (race.speed === 'easy') c.pace = (lead > 4 ? clamp(0.87 - lead / 260, 0.67, 0.87) : clamp(0.89 - lead / 800, 0.89, 0.98)) + clamp((p.idleT - 3) / 40, 0, 0.12);
    else if (race.speed === 'medium') c.pace = 0.9 + c.skill * 0.08 + clamp(-lead / 900, -0.07, 0.05);
    else c.pace = 0.93 + c.skill * 0.035 + clamp(-lead / 1300, -0.025, 0.035);
    c.pace *= race.track.def.kind || 1;
    if (p.finished) c.pace = Math.max(c.pace, 0.95);
  }
}

export function rankCars(race) {
  const order = [...race.cars].sort((a, b) => (a.finished && b.finished) ? a.place - b.place : a.finished ? -1 : b.finished ? 1 : b.s - a.s);
  order.forEach((c, i) => { c.rank = i + 1; });
  return order;
}

export function step(race, input, dt = DT) {
  const before = race.clock;
  race.clock += dt;
  if (race.mercy > 0) race.mercy -= dt;
  if (race.phase === 'grid') {
    for (const n of [3, 2, 1]) if (before < -n && race.clock >= -n) emit(race, 'count', null, { n });
    for (const c of race.cars) {
      const ctl = c.isPlayer && input ? input : autopilot(race, c, dt);
      // press just before GO for a rocket start; hold from too early and it fizzles
      c.revT = ctl.drift ? c.revT + dt : 0;
    }
    if (race.clock < 0) return;
    race.phase = 'go'; emit(race, 'go', null);
    for (const c of race.cars) {
      if (c.revT > 0 && c.revT < 1.05) { boost(c, 1.1, 1.3); c.v = race.vmax * 0.55; emit(race, 'rocketstart', c); }
      c.driftHeld = c.revT > 0; c.brakeT = -0.6;
    }
  }
  race.time = race.clock;
  paceRivals(race);
  for (const c of race.cars) {
    const ctl = c.isPlayer && input && !c.finished ? input : autopilot(race, c, dt);
    if (ctl.item) useItem(race, c);
    updateCar(race, c, ctl, dt);
  }
  for (const c of race.crossed.sort((a, b) => a.finishTime - b.finishTime)) { c.place = ++race.finishers; emit(race, 'finish', c, { place: c.place }); }
  race.crossed.length = 0;
  if (race.cars.length > 1) collide(race);
  for (const b of race.boxes) if (b.t > 0) b.t -= dt;
  for (const q of race.coins) if (q.t > 0) q.t -= dt;

  const tr = race.track;
  race.marbles = race.marbles.filter(m => {
    m.t -= dt; m.arm -= dt;
    for (const c of race.cars) {
      if ((m.arm > 0 && c === m.owner) || c.h > 1.2) continue;
      if (Math.abs(gap(tr, c.s, m.s)) < 1.7 && Math.abs(c.d - m.d) < 1.5) { hit(race, c); return false; }
    }
    return m.t > 0;
  });
  race.socks = race.socks.filter(p => {
    const old = p.s; p.t -= dt; p.s += p.v * dt;
    if (p.target) p.d += clamp(p.target.d - p.d, -14 * dt, 14 * dt);
    for (const c of race.cars) {
      if (c === p.owner || c.finished) continue;
      if (c.s >= old - 1 && c.s <= p.s + 1.5 && Math.abs(c.d - p.d) < 1.8) { hit(race, c); emit(race, 'thwack', c, { by: p.owner }); return false; }
    }
    return p.t > 0;
  });
  rankCars(race);
}

// Finishing order once the player is home; anyone still driving gets a fair estimate.
export function results(race) {
  const end = race.laps * race.track.length;
  return rankCars(race).map(c => ({
    car: c, name: c.name, isPlayer: c.isPlayer, place: c.rank, coins: c.coins,
    time: c.finished ? c.finishTime : race.time + (end - c.s) / (race.vmax * 0.97),
  }));
}
