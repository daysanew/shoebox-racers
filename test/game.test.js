import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, BACK, CUPS, trackDef } from '../js/tracks.js';
import { STICKERS } from '../js/stickers.js';
import { ART } from '../js/icons.js';
import { startCup, cupRoom, scoreCup } from '../js/cups.js';
import { thumbLap } from './handling.js';
import { PARTS, SLOTS, STARTER, RIVALS, cleanCar } from '../js/parts.js';
import { Recorder, encodeGhost, decodeGhost, ghostDelta, ghostAt } from '../js/ghost.js';
import * as store from '../js/store.js';
import { play, built, ALL } from './bots.js';

test('every track closes, stays smooth and never pinches', () => {
  for (const t of Object.values(built)) {
    assert.ok(t.length > 600 && t.length < 1680, `${t.id} length ${t.length}`);
    for (let i = 0; i < t.n; i++) {
      const a = t.pos[i], b = t.pos[(i + 1) % t.n];
      assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - t.step) < 0.25, `${t.id} gap at ${i}`);
      assert.ok(Math.abs(t.kappa[i]) * (t.width[i] + t.shoulder[i]) < 0.75, `${t.id} too tight at ${i}`);
    }
    assert.ok(t.boxes.length >= 8 && t.coins.length > 20 && t.pads.length >= 3);
  }
});

test('Easy is winnable by a child and Hard is not a pushover', () => {
  let kidWins = 0, kidRaces = 0;
  for (let i = 0; i < TRACKS.length; i++) for (let s = 0; s < 5; s++) { kidRaces++; if (play(i, 'easy', 'kid', s * 13 + 2).place === 1) kidWins++; }
  assert.ok(kidWins / kidRaces > 0.5, `kid won ${kidWins}/${kidRaces}`);
  const idle = TRACKS.map((_, i) => play(i, 'easy', 'idle', 3).place);
  assert.ok(idle.filter(p => p === 1).length <= 2, `a car nobody steers should not win: ${idle}`);
  const teen = TRACKS.map((_, i) => play(i, 'hard', 'teen', 4).place);
  assert.ok(teen.reduce((a, b) => a + b) / teen.length > 3, 'an average driver should not walk Hard');
});

test('medal times are ordered and the best bot can reach gold, both ways round', () => {
  for (const i of ALL) {
    const t = trackDef(i);
    assert.deepEqual([...t.medals].sort((a, b) => b - a), t.medals);
    assert.ok(play(i, 'medium', 'expert', 5, 'trial').time <= t.medals[2], t.id);
  }
});

test('the car goes where a late thumb points it', () => {
  for (const [vmax, help, walls] of [[36, 0.85, 2], [43, 0, 4], [50, 0, 5.5]]) {
    const laps = TRACKS.map((_, i) => thumbLap(built[i], vmax, help)), avg = laps.reduce((a, l) => a + l.walls, 0) / laps.length;
    assert.ok(avg < walls, `${avg.toFixed(1)} wall hits a lap at speed ${vmax}`);
  }
});

test('ghosts survive the trip through a link', () => {
  const f = Array.from({ length: 320 }, (_, i) => [-5 + i * 9.137, Math.sin(i) * 6, Math.sin(i / 3), i % 9 ? 0 : 2]);
  const text = encodeGhost({ trackIndex: 2, time: 74.321, name: 'Zoë', config: { ...STARTER, body: 'duck', num: 42 }, frames: f });
  assert.ok(text.length < 1900, `link is ${text.length} long`);
  const g = decodeGhost(text);
  assert.equal(g.name, 'Zoë'); assert.equal(g.time, 74.321); assert.equal(g.config.body, 'duck'); assert.equal(g.config.num, 42);
  f.forEach((a, i) => { assert.ok(Math.abs(a[0] - g.frames[i][0]) < 0.11); assert.ok(Math.abs(a[1] - g.frames[i][1]) < 0.06); });
  assert.ok(Math.abs(ghostDelta(g, 10, f[44][0]) - 1) < 0.05);
  assert.equal(ghostAt(g, 9999)[0], g.frames.at(-1)[0]);
  const r = new Recorder(); r.tick(1, { s: 1, d: 0, phi: 0, slip: 0, h: 0 }); assert.equal(r.f.length, 5);
});

test('broken or hostile links are ignored', () => {
  const ok = encodeGhost({ trackIndex: 0, time: 40, name: 'a', config: STARTER, frames: Array(20).fill([0, 0, 0, 0]) });
  for (const bad of ['', 'abc', '<script>', ok.slice(0, -5), ok + 'AAAA', 'A'.repeat(9000), null, undefined, 'CQ' + ok.slice(2)]) assert.equal(decodeGhost(bad), null);
  for (let i = 0; i < 400; i++) { const b = [...ok]; b[Math.floor(Math.random() * b.length)] = 'x'; const g = decodeGhost(b.join('')); if (g) assert.deepEqual(cleanCar(g.config), g.config); }
});

test('saves: damaged data is repaired, prizes and goals work', () => {
  for (const bad of [null, 5, {}, { drivers: [] }, { drivers: [{ car: { body: 'nope', num: 'x' }, coins: 'lots', owned: 3 }], current: 9 }]) {
    const s = store.repair(bad);
    assert.ok(s.drivers.length); assert.ok(s.drivers[s.current]); assert.equal(s.drivers[0].car.body, 'racer');
  }
  const d = store.newDriver(0);
  assert.ok(SLOTS.every(k => store.owns(d, k, PARTS[k].find(p => p.id === d.car[k]))), 'the starter car is owned');
  const n = store.prizePool(d).length;
  const x = store.prizePool(d)[0]; store.give(d, x.slot, x.part);
  assert.equal(store.prizePool(d).length, n - 1);
  assert.equal(store.claimGoals(d).length, 0);
  for (const t of TRACKS) d.best[t.id] = { hard: 1 };
  const won = store.claimGoals(d).map(w => w.part.id);
  for (const id of ['chrome', 'rainbow', 'rocket']) assert.ok(won.includes(id), id);
  assert.equal(store.claimGoals(d).length, 0);
});

test('a save from the first version keeps everything', () => {
  const old = { v: 1, current: 1, drivers: [{ name: 'A', coins: 5, owned: [], car: { ...STARTER }, best: {}, trials: {}, wins: 0, races: 0, helper: { easy: true, medium: false, hard: false, trial: false }, speed: 'easy', track: 0 }, { name: 'B', coins: 340, owned: ['body:duck', 'horn:boing'], car: { ...STARTER, body: 'duck' }, best: { playroom: { easy: 1, hard: 2 }, night: { medium: 3 } }, trials: { garden: { time: 51.2, ghost: 'abc' } }, wins: 4, races: 9, helper: { easy: false, medium: false, hard: false, trial: true }, speed: 'hard', track: 5 }], settings: { sound: false, music: true, steer: 'slide', full: true } };
  const s = store.repair(JSON.parse(JSON.stringify(old)));
  assert.equal(s.current, 1); assert.deepEqual(s.settings, old.settings);
  old.drivers.forEach((d, i) => { for (const k of Object.keys(d)) assert.deepEqual(s.drivers[i][k], d[k], k); });
  assert.deepEqual(store.repair(JSON.parse(JSON.stringify(s))), s, 'saving and loading changes nothing');
});

test('winning a room opens it backwards, and links know which way round', () => {
  const d = store.newDriver(0);
  assert.ok(!store.trackOpen(d, BACK)); d.best.playroom = { easy: 2 }; assert.ok(!store.trackOpen(d, BACK)); d.best.playroom = { easy: 1 }; assert.ok(store.trackOpen(d, BACK));
  const f = Array(20).fill([0, 0, 0, 0]);
  assert.equal(decodeGhost(encodeGhost({ trackIndex: BACK + 11, time: 60, name: 'a', config: STARTER, frames: f })).trackIndex, BACK + 11);
  assert.equal(decodeGhost(encodeGhost({ trackIndex: BACK + 12, time: 60, name: 'a', config: STARTER, frames: f })), null);
});

test('cups: points add up, a half-raced cup survives a restart, the winner is paid once', () => {
  const d = store.newDriver(0); startCup(d, 'toybox', 'easy');
  assert.equal(new Set(d.cup.rivals).size, 5);
  const names = ['*', ...d.cup.rivals], order = first => [...names].sort((a, b) => (b === first) - (a === first)).map(n => ({ name: n, isPlayer: n === '*', car: { config: { paint: 'red' } } }));
  assert.equal(trackDef(cupRoom(d.cup)).id, 'playroom');
  let r = scoreCup(d, order('*')); assert.ok(!r.over && r.place === 1 && r.table[0].points === 10);
  Object.assign(d, store.repair(JSON.parse(JSON.stringify({ drivers: [d] }))).drivers[0]); assert.equal(d.cup.at, 1); assert.equal(d.cup.points['*'], 10);
  r = scoreCup(d, order(d.cup.rivals[0])); assert.equal(trackDef(cupRoom(d.cup)).id, 'garden');
  const coins = d.coins, prizes = d.prizes; r = scoreCup(d, order('*'));
  assert.ok(r.over && r.place === 1 && r.pay > 0); assert.equal(d.coins, coins + r.pay); assert.equal(d.prizes, prizes + 1); assert.equal(d.cup, null); assert.ok(store.cupWon(d, CUPS[0]));
  for (const bad of [{ id: 'nope' }, { id: 'toybox', speed: 'easy', at: 3, rivals: d.cup, points: {} }, 7]) assert.equal(store.repair({ drivers: [{ cup: bad }] }).drivers[0].cup, null);
});

test('stickers: nothing is free, each is paid once, and all can be earned', () => {
  const d = store.newDriver(0), race = { place: 1, walls: 0, items: 0, last: 5, margin: 0.2, beat: true };
  assert.equal(store.claimStickers(d, {}).length, 0);
  d.races = 1; const c = d.coins, won = store.claimStickers(d, { place: 4, walls: 3, items: 1, last: 4, margin: 99 });
  assert.deepEqual(won.map(s => s.id), ['first']); assert.equal(d.coins, c + won[0].pay); assert.equal(store.claimStickers(d, {}).length, 0);
  d.wins = 30; for (const s of STICKERS) if (s.count) d.stats[s.count] = 999;
  for (const i of ALL) { d.best[trackDef(i).id] = { easy: 1 }; d.trials[trackDef(i).id] = { time: 20, ghost: null }; }
  for (const c of CUPS) d.cups[c.id] = { easy: 1 };
  for (const x of store.prizePool(d)) store.give(d, x.slot, x.part);
  store.claimStickers(d, race); assert.equal(d.stickers.length, STICKERS.length);
  assert.ok(store.claimGoals(d).some(w => w.part.goal === 'stickAll'));
  for (const s of STICKERS) assert.ok(ART[s.art], s.art);
});

test('later rooms open with a top-three finish', () => {
  const d = store.newDriver(0);
  assert.ok(store.trackOpen(d, 0) && store.trackOpen(d, 1) && !store.trackOpen(d, 2));
  d.best.kitchen = { easy: 4 }; assert.ok(!store.trackOpen(d, 2));
  d.best.kitchen = { easy: 3 }; assert.ok(store.trackOpen(d, 2));
  for (const t of TRACKS.slice(0, -1)) d.best[t.id] = { easy: 3 };
  assert.ok(TRACKS.every((_, i) => store.trackOpen(d, i)));
});

test('rival cars use real parts', () => { for (const r of RIVALS) assert.deepEqual(cleanCar(r.config), { ...r.config }); assert.ok(TRACKS.length === 12 && RIVALS.length >= 6); });
