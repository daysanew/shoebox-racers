import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS } from '../js/tracks.js';
import { PARTS, SLOTS, STARTER, RIVALS, cleanCar } from '../js/parts.js';
import { Recorder, encodeGhost, decodeGhost, ghostDelta, ghostAt } from '../js/ghost.js';
import * as store from '../js/store.js';
import { play, built } from './bots.js';

test('every track closes, stays smooth and never pinches', () => {
  for (const t of built) {
    assert.ok(t.length > 600 && t.length < 1600, `${t.id} length ${t.length}`);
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
  assert.ok(kidWins / kidRaces > 0.35, `kid won ${kidWins}/${kidRaces}`);
  const teen = TRACKS.map((_, i) => play(i, 'hard', 'teen', 4).place);
  assert.ok(teen.reduce((a, b) => a + b) / teen.length > 3, 'an average driver should not walk Hard');
});

test('medal times are ordered and the best bot can reach gold', () => {
  TRACKS.forEach((t, i) => {
    assert.deepEqual([...t.medals].sort((a, b) => b - a), t.medals);
    assert.ok(play(i, 'medium', 'expert', 5, 'trial').time <= t.medals[2], t.id);
  });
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
  assert.deepEqual(store.claimGoals(d).map(w => w.part.id).sort(), ['chrome', 'rainbow', 'rocket']);
  assert.equal(store.claimGoals(d).length, 0);
});

test('later rooms open with a top-three finish', () => {
  const d = store.newDriver(0);
  assert.ok(store.trackOpen(d, 0) && store.trackOpen(d, 1) && !store.trackOpen(d, 2));
  d.best.kitchen = { easy: 4 }; assert.ok(!store.trackOpen(d, 2));
  d.best.kitchen = { easy: 3 }; assert.ok(store.trackOpen(d, 2));
});

test('rival cars use real parts', () => { for (const r of RIVALS) assert.deepEqual(cleanCar(r.config), { ...r.config }); });
