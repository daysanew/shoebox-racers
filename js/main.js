// Glue: owns the renderer, the saved game and the frame loop.
import { TRACKS, SPEEDS } from './tracks.js';
import { buildTrack } from './track.js';
import { makeRenderer, makeEnvironment, Booth } from './gfx.js';
import { Showroom } from './showroom.js';
import { Controls } from './controls.js';
import { Run } from './run.js';
import { results as finalOrder } from './sim.js';
import { decodeGhost, encodeGhost } from './ghost.js';
import { setFull, onFull } from './full.js';
import { partModel } from './cars.js';
import * as store from './store.js';
import * as ui from './ui.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id), cover = $('cover'), view = $('view');
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

class App {
  constructor() {
    this.data = store.load(); this.tracks = []; this.run = null; this.held = false; this.stage = null; this.t = 0;
    this.renderer = makeRenderer(view); this.env = makeEnvironment(this.renderer); this.booth = new Booth(this.renderer, this.env); this.queue = [];
    this.room = new Showroom(this.env);
    this.controls = new Controls({ onHorn: () => this.run?.hornNow(), onPause: () => this.pause() });
    // picture quality steps down by itself on slower phones
    this.steps = [2, 1.6, 1.25, 1].map(x => Math.min(window.devicePixelRatio || 1, x)).filter((x, i, a) => a.indexOf(x) === i); this.q = 0; this.watch = { n: 0, sum: 0, before: 0, locked: false };
    this.resize(); window.addEventListener('resize', () => this.resize()); window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    for (const e of ['pointerup', 'touchend', 'keydown']) window.addEventListener(e, () => { audio.unlock(); audio.setAudio(this.data.settings); audio.kickMusic(); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); audio.hush(true); } else audio.hush(false); });
    document.addEventListener('gesturestart', e => e.preventDefault()); $('pauseBtn').addEventListener('click', () => this.pause());
    window.addEventListener('hashchange', () => { if (this.readLink()) this.home(); }); view.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
    this.applySettings(); this.last_t = performance.now(); requestAnimationFrame(t => this.loop(t));
  }
  get driver() { return this.data.drivers[this.data.current]; }
  save() { store.save(this.data); }
  track(i) { return this.tracks[i] ||= buildTrack(TRACKS[i]); }
  applySettings() { audio.setAudio(this.data.settings); this.controls.setStyle(this.data.settings.steer); }
  wear(cfg, pop) { this.room.setCar({ ...cfg }, pop); }

  // thumbnails are taken one per frame so opening the garage never stutters
  photo(slot, id, cfg, done) {
    const key = [slot, id, slot === 'body' ? [cfg.paint, cfg.trim, cfg.pattern, cfg.wheels] : slot === 'wheels' ? '' : [cfg.paint, cfg.trim, cfg.pattern]].join();
    if (this.booth.shots.has(key)) return done(this.booth.shots.get(key));
    this.queue.push(() => done(this.booth.shoot(key, () => partModel(slot, id, cfg), { dir: slot === 'wheels' ? [-1, 0.25, -0.45] : slot === 'back' ? [-0.7, 0.45, 1] : [-0.9, 0.5, -1] })));
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight; this.w = w; this.h = h;
    this.renderer.setPixelRatio(this.steps[this.q]); this.renderer.setSize(w, h, false); if (this.run) { this.run.cam.aspect = w / h; this.run.cam.updateProjectionMatrix(); }
  }
  tune(ms) {
    const W = this.watch; if (W.locked || ms > 200) return; W.sum += ms; if (++W.n < 100) return;
    const avg = W.sum / W.n; W.n = W.sum = 0;
    // if the last step down did not help, the phone is capping the frame rate: put the sharpness back
    if (W.before) { if (avg > W.before * 0.92) { this.q--; W.locked = true; this.resize(); return; } W.before = 0; }
    if (avg > 21) { if (this.q < this.steps.length - 1) { W.before = avg; this.q++; this.resize(); } else if (this.renderer.shadowMap.enabled && this.run) { this.run.world.sun.castShadow = false; W.locked = true; } }
  }
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); const ms = now - this.last_t; this.last_t = now; const dt = Math.min(0.1, Math.max(0, ms / 1000)); this.t += dt;
    if (this.queue.length) this.queue.shift()();
    if (this.run) { if (!this.held) { this.run.update(dt); this.tune(ms); } if (this.run) this.run.draw(this.renderer); return; }
    if (this.busy) return;
    const r = this.stage?.isConnected ? this.stage.getBoundingClientRect() : { left: 0, top: this.h * 0.1, width: this.w, height: this.h * 0.8 };
    this.room.render(this.renderer, dt, this.t, r, this.w, this.h);
  }

  async start({ trackIndex, mode, speed, ghost, rival }) {
    if (this.data.settings.full) setFull(true); // a page cannot start full screen by itself, so go back to it on the tap that starts a race
    ui.clear(); cover.firstElementChild.textContent = `Setting up ${TRACKS[trackIndex].name}…`; cover.classList.remove('off'); this.busy = true;
    await nextFrame(); await nextFrame(); this.run?.dispose(); this.run = null; this.queue.length = 0;
    const d = this.driver, mine = d.trials[TRACKS[trackIndex].id];
    if (mode === 'trial' && !rival) ghost = mine?.ghost ? decodeGhost(mine.ghost) : null; if (mode !== 'trial') ghost = null;
    this.last = { trackIndex, mode, speed, ghost, rival };
    const run = new Run({ env: this.env, track: this.track(trackIndex), trackIndex, mode, speed, driver: d, help: d.helper[mode === 'trial' ? 'trial' : speed], ghost, controls: this.controls, onFinish: r => this.finish(r) });
    run.cam.aspect = this.w / this.h; this.renderer.compile(run.scene, run.cam); this.run = run; this.held = false; this.busy = false; this.controls.start(true); Object.assign(this.watch, { n: -90, sum: 0, before: 0 });
    audio.music(TRACKS[trackIndex].id); await nextFrame(); cover.classList.add('off');
  }
  pause() { if (!this.run || this.held || this.run.done > 0) return; this.held = true; this.controls.start(false); audio.engineOff(); $('hud').hidden = true; ui.paused(this); }
  resume() { this.held = false; ui.clear(); $('hud').hidden = false; audio.engineOn(); this.controls.start(true); }

  finish(run) {
    const d = this.driver, t = TRACKS[run.trackIndex], out = { ...this.last, goals: [] };
    if (run.mode === 'race') {
      const table = finalOrder(run.race), me = table.find(x => x.isPlayer), sp = SPEEDS.find(s => s.id === run.speed), wasOpen = TRACKS.map((_, i) => store.trackOpen(d, i));
      const best = d.best[t.id] ||= {}; best[run.speed] = Math.min(best[run.speed] || 9, me.place); d.races++; if (me.place === 1) d.wins++;
      const pay = store.payFor(me.place, sp.pay, me.coins); d.coins += pay;
      Object.assign(out, { place: me.place, table, pay, opened: TRACKS.find((_, i) => !wasOpen[i] && store.trackOpen(d, i))?.name });
    } else {
      const time = run.time, old = d.trials[t.id], before = old ? store.medalFor(t, old.time) : 0, now = store.medalFor(t, time), record = !old || time < old.time;
      const pay = 10 + Math.round(run.race.player.coins / 2) + Math.max(0, now - before) * 40; d.coins += pay; d.races++;
      if (record) d.trials[t.id] = { time, ghost: encodeGhost({ trackIndex: run.trackIndex, time, name: d.name, config: d.car, frames: run.rec.f }) };
      Object.assign(out, { time, frames: run.rec.f, record, pay });
    }
    out.goals = store.claimGoals(d); this.save(); audio.engineOff(); audio.music('menu'); this.held = true; $('hud').hidden = true;
    (run.mode === 'race' ? ui.results : ui.trialResults)(this, out);
  }
  home(where) {
    this.run?.dispose(); this.run = null; this.held = false; this.controls.start(false); audio.music('menu'); this.wear(this.driver.car);
    const g = this.incoming; this.incoming = null;
    if (g) ui.challenge(this, g); else if (where === 'garage') ui.garage(this); else if (where === 'rooms') ui.rooms(this, 'race'); else if (where === 'trial') ui.rooms(this, 'trial'); else ui.title(this);
  }
  readLink() { // challenge links look like …/#g=<ghost>
    const m = /^#g=([\w-]+)$/.exec(location.hash); if (!m) return false;
    history.replaceState(null, '', location.pathname + location.search); this.incoming = decodeGhost(m[1], TRACKS.length); return !!this.incoming;
  }
}

async function boot() {
  // number stickers and signs are drawn with this font, so wait for it (but never for long)
  await Promise.race([Promise.all([document.fonts.load('40px "Bowlby One"'), document.fonts.load('16px "Atkinson"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  const app = new App(); onFull(ui.syncFull); app.readLink(); app.home(); if (location.hostname === '127.0.0.1') window.app = app;
  await nextFrame(); cover.classList.add('off');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot().catch(e => { console.error(e); cover.firstElementChild.textContent = 'This phone or browser cannot show 3D graphics, so the game can’t start.'; });
