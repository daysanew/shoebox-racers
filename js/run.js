// One race on screen: cars, camera, sparks, heads-up display.
import { THREE } from './kit.js';
import { buildWorld, roadMatrix } from './world.js';
import { buildCar } from './cars.js';
import { Particles, PARTY } from './fx.js';
import { createRace, step, DT, DRIFT_LEVELS } from './sim.js';
import { at, frameAt, makeFrame, worldAt, flagAt, clamp, smooth, rampHeight } from './track.js';
import { RIVALS, part } from './parts.js';
import { SPEEDS, TRIAL_VMAX } from './tracks.js';
import { Recorder, ghostAt, ghostDelta } from './ghost.js';
import { sfx, horns, engineOn, engineSet, engineOff } from './audio.js';
import { ICONS } from './icons.js';

const $ = id => document.getElementById(id);
export const suffix = n => ['th', 'st', 'nd', 'rd'][n] || 'th';
export const clockText = t => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 9.995 ? '0' : ''}${s.toFixed(2)}`; };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const V = () => new THREE.Vector3();
const KEYS = ['s', 'd', 'h', 'phi', 'slip'];
const LEVEL = ['#8fdcff', '#ffd02e', '#ff7a1e', '#ff5fe0'];

export class Run {
  constructor({ env, track, trackIndex, mode, speed, driver, help, ghost, rivals, controls, onFinish }) {
    Object.assign(this, { track, trackIndex, mode, speed, driver, ghost, controls, onFinish });
    const sp = SPEEDS.find(s => s.id === speed) || SPEEDS[0], me = { name: driver.name, config: driver.car, isPlayer: true, help: help ? 0.85 : 0, skill: 0.6 };
    const skills = shuffle(sp.skills), drivers = mode === 'race' ? shuffle(rivals ? RIVALS.filter(r => rivals.includes(r.name)) : RIVALS).slice(0, 5).map((r, i) => ({ ...r, skill: skills[i], help: 0.45 })) : [];
    drivers.splice(mode === 'race' ? 4 : 0, 0, me);
    this.race = createRace({ track, mode, speed, vmax: mode === 'race' ? sp.vmax : TRIAL_VMAX, laps: track.def.laps, drivers, seed: Math.floor(Math.random() * 1e9) });
    this.rec = mode === 'trial' ? new Recorder() : null;
    this.world = buildWorld(track, env); this.scene = this.world.scene; this.fx = new Particles(); this.scene.add(this.fx.mesh);

    const bg = document.createElement('canvas'); bg.width = bg.height = 64; { const g = bg.getContext('2d'), k = g.createRadialGradient(32, 32, 4, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.55)'); k.addColorStop(0.6, 'rgba(0,0,0,.32)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }
    const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bg), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), blobGeo = new THREE.PlaneGeometry(3.1, 5); blobGeo.rotateX(-Math.PI / 2);
    const domeGeo = new THREE.SphereGeometry(2.5, 24, 16), domeMat = new THREE.MeshStandardMaterial({ color: '#bfeeff', transparent: true, opacity: 0.34, roughness: 0.02, metalness: 0.1, depthWrite: false, envMapIntensity: 2 });
    this.views = this.race.cars.map(c => {
      const model = buildCar(c.config); model.root.matrixAutoUpdate = false; this.scene.add(model.root);
      const blob = new THREE.Mesh(blobGeo, blobMat), dome = new THREE.Mesh(domeGeo, domeMat); blob.matrixAutoUpdate = dome.matrixAutoUpdate = false; dome.visible = false; dome.renderOrder = 4; this.scene.add(blob, dome);
      return { c, model, blob, dome, prev: KEYS.map(k => c[k]), now: { s: c.s, d: c.d, h: 0, phi: 0, slip: 0 }, lean: 0, twirl: 0, size: 1, m: model.root.matrix };
    });
    this.extra = [blobMat.map, blobMat, blobGeo, domeGeo, domeMat];
    if (ghost) {
      const g = this.ghostView = buildCar(ghost.config, { shadow: false }); g.root.matrixAutoUpdate = false; this.ghostMats = new Map();
      g.root.traverse(o => { if (!o.isMesh) return; if (!this.ghostMats.has(o.material)) { const m = o.material.clone(); m.transparent = true; m.opacity = 0.38; this.ghostMats.set(o.material, m); } o.material = this.ghostMats.get(o.material); });
      this.scene.add(g.root);
    }
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.3, 900); this.acc = 0; this.t = 0; this.fov = 0; this.camD = this.race.player.d; this.camYaw = 0; this.shake = 0; this.done = 0; this.frame = 0; this.place = 0; this.horn = 0;
    this.stats = {}; this.facts = { walls: 0, items: 0, last: 0 }; // for the sticker book
    this.f = makeFrame(); this.f2 = makeFrame(); this.up = new THREE.Vector3(0, 1, 0); this.p = [0, 0, 0]; this.look = [0, 0, 0]; this.tmp = V();
    this.setupHud(); engineOn();
  }

  setupHud() {
    const hud = $('hud'); hud.hidden = false; hud.classList.toggle('trial', this.mode === 'trial');
    $('itemIcon').innerHTML = ''; $('kItem').classList.remove('full'); $('shout').className = ''; $('clock').textContent = ''; $('delta').textContent = ''; this.old = {};
    // little map
    const P = this.track.pos, xs = P.map(p => p[0]), zs = P.map(p => p[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), k = 184 / Math.max(x1 - x0, z1 - z0);
    this.toMap = p => [110 + (p[0] - (x0 + x1) / 2) * k, 110 + (p[2] - (z0 + z1) / 2) * k];
    const path = this.mapPath = new Path2D(); P.forEach((p, i) => { const q = this.toMap(p); i ? path.lineTo(...q) : path.moveTo(...q); }); path.closePath();
    const n = this.driver.races, tips = [`${this.controls.style === 'slide' ? 'Slide your thumb' : 'Hold the arrows'} to steer. The car drives itself!`, 'Grab a box, then tap the square button to use what you get.', 'Hold DRIFT while you turn, then let go for a boost!', 'Press DRIFT just before GO for a flying start.', 'Press DRIFT in the air to do a trick and get a boost.', 'Tuck in close behind a car and it will tow you along.'], room = [this.track.ice.length && 'Ice is slippery, but drifts charge faster on it.', this.track.bounces.length && 'Hit a spring to fly over trouble.', this.track.def.gravity && 'Low gravity! Steer early, you will be up there a while.'].filter(Boolean)[0];
    $('tip').textContent = this.mode === 'trial' ? (this.ghost ? `Beat ${this.ghost.name}: ${clockText(this.ghost.time)}` : `${this.race.laps} laps, no items. Drift in every bend!`) : n >= 3 && room && !this.driver.best[this.track.id] ? room : tips[n < 6 ? n : 2 + n % 4];
  }
  shout(text) { const e = $('shout'); e.textContent = text; e.className = ''; void e.offsetWidth; e.className = 'show'; }
  set(id, v) { if (this.old[id] !== v) { this.old[id] = v; $(id).textContent = v; return true; } return false; }

  count(k) { this.stats[k] = (this.stats[k] || 0) + 1; }
  hornNow() { if (this.horn > 0) return; this.horn = 0.5; (horns[this.driver.car.horn] || horns.beep)(); this.race.player.squash = 0.4; }

  update(dt) {
    this.t += dt; this.horn -= dt; this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= DT) {
      this.acc -= DT;
      for (const v of this.views) KEYS.forEach((k, i) => { v.prev[i] = v.c[k]; });
      step(this.race, this.controls.read());
      if (this.rec && this.race.phase === 'go' && !this.race.player.finished) this.rec.tick(this.race.time, this.race.player);
      this.events();
    }
    const k = this.acc / DT; for (const v of this.views) KEYS.forEach((q, i) => { v.now[q] = v.prev[i] + (v.c[q] - v.prev[i]) * k; });
    this.drawCars(dt); this.weather(dt); this.camera(dt); this.fx.update(dt); this.hud();
    const c = this.race.player; this.world.update(this.race, this.t, this.tmp.set(...worldAt(this.track, c.s + 14, 0, 0, this.f, this.p)));
    engineSet(clamp(c.v / this.race.vmax, 0, 1.6), c.drift ? 1 + c.drift.level : 0, c.boostT > 0 || c.rocketT > 0, c.air);
    if (this.done > 0) { this.done -= dt; if (this.done <= 0) this.onFinish(this); }
  }

  events() {
    const me = this.race.player;
    for (const e of this.race.events) {
      const mine = e.car === me, v = e.car && this.views[e.car.i], at3 = v ? this.tmp.setFromMatrixPosition(v.m) : null;
      const near = e.car && Math.abs(e.car.s - me.s) < 45;
      switch (e.type) {
        case 'count': this.shout(e.n); sfx.count(); break;
        case 'go': this.shout('GO!'); sfx.go(); $('tip').textContent = ''; break;
        case 'spin': if (mine) { sfx.spin(); this.shake = 0.5; navigator.vibrate?.(90); } v.twirl = 0; if (near) this.fx.burst(at3, 12, { shape: 'star', color: '#ffe14d', size: 1 }); break;
        case 'thwack': if (e.by === me) this.count('socks'); break;
        case 'tiny': if (e.by === me) this.count('shrunk'); if (near) { sfx.tiny(); this.fx.burst(at3, 12, { shape: 'spark', color: '#7dff6a', size: 1, g: 2 }); } if (mine) this.shout('TINY!'); break;
        case 'pop': if (mine) this.count('pops'); if (near) { sfx.pop(); this.fx.burst(at3, 14, { shape: 'bubble', color: '#bff2ff', size: 0.8, g: 2 }); } break;
        case 'coin': if (mine) { this.count('coins'); sfx.coin(); this.fx.burst(at3, 4, { shape: 'spark', color: '#ffe48a', size: 0.9 }); } break;
        case 'box': if (near) this.fx.party(at3, 16); if (mine) { sfx.box(); this.count('boxes'); } break;
        case 'item': if (mine) { sfx.item(); $('itemIcon').innerHTML = ICONS[e.item]; $('kItem').classList.add('full'); } break;
        case 'use': if (mine) { this.facts.items++; if (e.item === 'rocket') this.count('rockets'); $('itemIcon').innerHTML = ''; $('kItem').classList.remove('full'); } if (near) ({ turbo: sfx.boost, bubble: sfx.bubble, marbles: sfx.marbles, sock: sfx.sock, rocket: sfx.rocket, magnet: sfx.magnet, shrink: sfx.shrink })[e.item](); if (mine && e.item === 'rocket') this.shout('ROCKET!'); break;
        case 'lap': if (mine) { if (e.lap === this.race.laps) { this.facts.last = this.race.cars.filter(c => c !== me && c.s > me.s).length + 1; this.shout('LAST LAP!'); sfx.final(); } else { this.shout('LAP ' + e.lap); sfx.lap(); } } break;
        case 'finish': if (mine) { const p = e.place; this.shout(this.mode === 'race' ? (p === 1 ? 'YOU WIN!' : `${p}${suffix(p)}!`) : 'FINISH!'); (p === 1 || this.mode === 'trial' ? sfx.win : sfx.done)(); this.fx.party(at3, 60); this.done = 2.6; this.controls.start(false); this.time = me.finishTime; if (this.rec) this.rec.f.push([me.s, me.d, me.phi, me.h]); } break;
        default: if (!mine) { if (e.type === 'bump' && e.other === me) { sfx.bump(); this.shake = Math.max(this.shake, 0.16); } break; }
          if (e.type === 'pad' || e.type === 'driftboost' || e.type === 'rocketstart' || e.type === 'draft') sfx.boost();
          if (e.type === 'rocketstart') { this.shout('FLYING START!'); this.count('flying'); } if (e.type === 'draft') this.count('drafts'); if (e.type === 'bounce') { sfx.bounce(); this.count('bounces'); }
          if (e.type === 'charge') { sfx.charge(e.level); if (e.level === 3) this.count('drift3'); } if (e.type === 'bump') sfx.bump();
          if (e.type === 'wall') { this.facts.walls++; sfx.wall(e.force); this.shake = Math.max(this.shake, Math.min(0.4, e.force * 0.02)); this.fx.burst(at3, 7, { shape: 'spark', color: '#ffe9a0', size: 0.9 }); navigator.vibrate?.(25); }
          if (e.type === 'jump') sfx.jump(); if (e.type === 'trick') { this.count('tricks'); sfx.trick(); this.fx.burst(at3, 10, { shape: 'star', colors: PARTY, size: 1, g: 4 }); }
          if (e.type === 'land') { sfx.land(); this.fx.burst(at3, 8, { color: '#ffffff', size: 1, grow: 1.4, g: 0, up: 2, alpha: 0.6 }); if (e.trick) sfx.boost(); } if (e.type === 'splat') { sfx.splat(); this.fx.burst(at3, 14, { shape: 'disc', color: this.world.theme.sticky, size: 0.7 }); }
      }
    }
    for (const e of this.race.events) if (e.type === 'trick') this.views[e.car.i].twirl = 0.001;
    this.race.events.length = 0;
  }

  // snow, fireflies or drifting bubbles around the camera
  weather(dt) {
    const F = this.world.theme.fall; if (!F || Math.random() > F.rate * dt) return;
    const c = this.cam.position, u = this.vel ||= V(); this.cam.getWorldDirection(u); const far = 12 + Math.random() * 40, w = (Math.random() - 0.5) * 60;
    this.fx.add({ x: c.x + u.x * far - u.z * w, y: c.y + (F.vy < 0 ? 12 + Math.random() * 8 : Math.random() * 10 - 6), z: c.z + u.z * far + u.x * w, vx: Math.random() * 3 - 1.5, vy: F.vy, vz: Math.random() * 3 - 1.5, drag: 0, life: 3.2, shape: F.shape, color: F.colors[Math.floor(Math.random() * F.colors.length)], size: F.size * (0.6 + Math.random() * 0.8), spin: 0.5 });
  }

  drawCars(dt) {
    const tr = this.track, chance = n => Math.random() < n * dt, P = this.tmp, vel = this.vel ||= V();
    for (const v of this.views) {
      const { c, now, model } = v; if (v.twirl > 0) { v.twirl += dt; if (v.twirl > 0.55) v.twirl = 0; } // a trick always finishes its turn, even after a short hop
      const trick = smooth(v.twirl / 0.55) * Math.PI * 2; v.size += ((c.tinyT > 0 ? 0.5 : 1) - v.size) * Math.min(1, dt * 9);
      roadMatrix(tr, now.s, now.d, now.h, now.phi + now.slip + c.spinA + trick, v.m, v.size); model.root.matrixWorldNeedsUpdate = true;
      const boosting = c.boostT > 0 || c.rocketT > 0; v.lean += ((c.drift ? -c.drift.dir * 0.1 : -c.steer * 0.07) - v.lean) * Math.min(1, dt * 8);
      model.animate(this.t, dt, { v: c.v, steer: c.drift ? -c.drift.dir * 0.6 : c.steer, lean: v.lean, squash: c.squash, boosting });
      roadMatrix(tr, now.s, now.d, rampHeight(tr, now.s, now.d) + 0.05, now.phi + now.slip, v.blob.matrix, v.size); v.blob.matrixWorldNeedsUpdate = true;
      v.dome.visible = c.shieldT > 0 && (c.shieldT > 1.5 || Math.sin(this.t * 20) > 0); if (v.dome.visible) { roadMatrix(tr, now.s, now.d, now.h + 1.1, this.t, v.dome.matrix); v.dome.matrixWorldNeedsUpdate = true; }
      if (Math.abs(c.s - this.race.player.s) > 90) continue;
      const spot = (x, y, z) => P.set(x, y, z).applyMatrix4(v.m); vel.set(0, 0, -c.v).transformDirection(v.m).multiplyScalar(c.v);
      if (boosting && chance(48)) { this.fx.trail(c.config.trail, spot(0, 0.7, 2.1), vel, this.t); if (model.jets) for (const j of model.jets) { spot(...j); this.fx.add({ x: P.x, y: P.y, z: P.z, vx: vel.x * 0.5, vy: vel.y * 0.5, vz: vel.z * 0.5, shape: 'flame', color: '#ff9a2e', size: 1, grow: -0.8, life: 0.2 }); } }
      if (c.rocketT > 0 && chance(60)) { spot(0, 0.8, 2.2); this.fx.add({ x: P.x, y: P.y, z: P.z, vx: vel.x * 0.3, vy: 1, vz: vel.z * 0.3, shape: 'flame', color: ['#ff5a1e', '#ffc92e', '#fff0a0'][Math.floor(Math.random() * 3)], size: 2.2, grow: -1.4, life: 0.4 }); }
      if (c.magnetT > 0 && chance(26)) { spot((Math.random() - 0.5) * 5, 0.4 + Math.random() * 2, -3 - Math.random() * 4); this.fx.add({ x: P.x, y: P.y, z: P.z, vx: vel.x * 0.7, vy: 0.5, vz: vel.z * 0.7, shape: 'spark', color: Math.random() < 0.5 ? '#ff4b5c' : '#ffffff', size: 0.8, grow: -0.6, life: 0.35 }); }
      if (c.drift && !c.air) for (const s of [-1, 1]) if (chance(42)) { spot(s * 0.95, 0.15, 1.3); const lv = c.drift.level; this.fx.add({ x: P.x, y: P.y, z: P.z, vx: vel.x * 0.4 + (Math.random() - 0.5) * 6, vy: 2 + Math.random() * 3, vz: vel.z * 0.4 + (Math.random() - 0.5) * 6, shape: lv ? 'spark' : 'puff', color: LEVEL[lv], size: lv ? 0.45 + lv * 0.14 : 0.8, life: 0.35, g: lv ? 9 : 0, alpha: lv ? 1 : 0.5 }); }
      if (c.off && c.v > 10 && chance(24)) { spot((Math.random() - 0.5) * 1.6, 0.2, 1.4); this.fx.add({ x: P.x, y: P.y, z: P.z, vy: 2, vx: vel.x * 0.2, vz: vel.z * 0.2, color: '#efe3cf', size: 0.7, grow: 1.2, life: 0.5, alpha: 0.6 }); }
    }
    if (this.ghostView) { const g = ghostAt(this.ghost, this.race.time), show = this.race.phase === 'go' && this.race.time < this.ghost.time + 0.6; this.ghostView.root.visible = show; if (show) { roadMatrix(tr, g[0], g[1], g[3], g[2], this.ghostView.root.matrix); this.ghostView.root.matrixWorldNeedsUpdate = true; this.ghostView.animate(this.t, dt, { v: 30 }); } }
  }

  camera(dt) {
    const v = this.views[this.race.player.i], { now, c } = v, tr = this.track, aspect = this.cam.aspect, tall = aspect < 1, intro = this.race.phase === 'grid' ? smooth(clamp(-(this.race.clock + 0.9) / 2.7, 0, 1)) : 0;
    const ease = (r) => 1 - Math.exp(-dt * r), loop = flagAt(tr, tr.loop, now.s) || flagAt(tr, tr.loop, now.s - 8);
    this.camYaw += (clamp(now.phi + now.slip * 0.25, -0.7, 0.7) - this.camYaw) * ease(5); this.camD += (now.d - this.camD) * ease(9);
    const dist = (tall ? 11.4 : 8.2) + (this.fov * 0.05), high = loop ? (tall ? 4 : 3.2) : tall ? 6.2 : 4.1, turn = this.camYaw * 0.8 + intro * 2.6 + (this.done > 0 ? (2.6 - this.done) * 0.9 : 0);
    // sit behind the car measured along the road, so the camera follows it round loops and never dips through the plastic
    const back = Math.cos(turn) * dist, sideways = -Math.sin(turn) * dist;
    worldAt(tr, now.s - back, clamp(this.camD * 0.94 + sideways, -30, 30), high - intro * 1.4 + now.h * 0.55, this.f, this.p);
    const goal = this.want ||= V(); goal.set(...this.f.u); frameAt(tr, now.s, this.f2); goal.x = (goal.x + this.f2.u[0]) / 2; goal.y = (goal.y + this.f2.u[1]) / 2; goal.z = (goal.z + this.f2.u[2]) / 2;
    if (!loop) { goal.x *= 0.55; goal.z *= 0.55; } goal.normalize(); this.up.lerp(goal, ease(loop ? 14 : 7)).normalize();
    const lead = intro > 0.05 || this.done > 0 ? 0 : tall ? 7.5 : 5; worldAt(tr, now.s + lead * Math.cos(this.camYaw), now.d * 0.96 + lead * Math.sin(this.camYaw) * 0.8, 1.5 + now.h * 0.8, this.f2, this.look);
    this.shake = Math.max(0, this.shake - dt); const q = this.shake * 0.9; this.cam.position.set(this.p[0] + (Math.random() - 0.5) * q, this.p[1] + (Math.random() - 0.5) * q, this.p[2] + (Math.random() - 0.5) * q);
    this.cam.up.copy(this.up); this.cam.lookAt(...this.look);
    this.fov += ((c.rocketT > 0 ? 17 : c.boostT > 0 ? 11 : 0) - this.fov) * ease(5); this.cam.fov = (tall ? 70 : aspect > 1.9 ? 54 : 60) + this.fov; this.cam.updateProjectionMatrix();
  }

  hud() {
    const c = this.race.player, r = this.race, trial = this.mode === 'trial';
    if (!trial && this.set('place', String(c.rank))) { $('placeSuffix').textContent = suffix(c.rank); const e = $('place').parentElement; if (c.rank < this.place) { e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); } this.place = c.rank; }
    this.set('lap', `Lap ${Math.min(c.lap, r.laps)}/${r.laps}`); this.set('coins', String(c.coins)); if (trial && this.frame % 3 === 0) this.set('clock', clockText(c.finished ? c.finishTime : r.time));
    if (this.ghost && r.phase === 'go' && this.frame % 12 === 0) { const d = c.finished ? this.ghost.time - c.finishTime : ghostDelta(this.ghost, r.time, c.s); this.set('delta', `${d >= 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}`); $('delta').className = d >= 0 ? 'ahead' : 'behind'; }
    const ring = $('kDrift').lastElementChild, lv = c.drift ? c.drift.level : 0, a = lv ? DRIFT_LEVELS[lv - 1] : 0, b = DRIFT_LEVELS[lv] ?? a + 1, fill = c.drift ? Math.round(lv === 3 ? 100 : (c.drift.t - a) / (b - a) * 100) : 0;
    if (this.old.fill !== fill) { this.old.fill = fill; ring.firstElementChild.style.strokeDasharray = `${fill} 100`; } if (this.old.lv !== lv) { this.old.lv = lv; ring.setAttribute('class', 'ring l' + lv); }
    if (this.frame++ % 2 === 0) {
      const g = this.mapCtx ||= $('map').getContext('2d'); g.clearRect(0, 0, 220, 220); g.lineJoin = 'round'; g.strokeStyle = 'rgba(43,29,20,.75)'; g.lineWidth = 17; g.stroke(this.mapPath); g.strokeStyle = '#fff6e4'; g.lineWidth = 9; g.stroke(this.mapPath);
      const dot = (s, col, rad) => { const p = this.toMap(frameAt(this.track, s, this.f).p); g.fillStyle = '#2b1d14'; g.beginPath(); g.arc(p[0], p[1], rad + 3, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], rad, 0, 7); g.fill(); };
      if (this.ghost) dot(ghostAt(this.ghost, r.time)[0], '#cfd8e2', 7); for (const v of this.views) if (v.c !== c) dot(v.c.s, part('paint', v.c.config.paint).c, 7); dot(c.s, '#ff6a13', 11);
    }
  }
  draw(renderer) { this.fx.mat.uniforms.scale.value = renderer.domElement.height / (2 * Math.tan(this.cam.fov * Math.PI / 360)); renderer.render(this.scene, this.cam); }
  dispose() { engineOff(); $('hud').hidden = true; for (const v of this.views) v.model.dispose(); this.ghostView?.dispose(); this.ghostMats?.forEach(m => m.dispose()); this.world.dispose(); this.fx.geo.dispose(); this.fx.mat.uniforms.map.value.dispose(); this.fx.mat.dispose(); for (const x of this.extra) x.dispose(); }
}
