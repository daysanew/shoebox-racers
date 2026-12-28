// Puts numbers on how the car feels: node test/handling.js
// A "thumb" is a pretend player with on/off arrows who sees everything a fifth of a second late.
import { buildTrack, at, clamp, flagAt } from '../js/track.js';
import { TRACKS } from '../js/tracks.js';
import { createRace, step, DT } from '../js/sim.js';

const straight = buildTrack({ id: 'lab', seed: 1, width: 9, pts: [[-400, 0, 0], [0, 0, 0], [400, 0, 0], [520, 0, 120], [400, 0, 240], [0, 0, 240], [-400, 0, 240], [-520, 0, 120]], features: { ramps: 0, boxes: 0, pads: 0, sticky: 0, movers: 0, coins: 0 } });
const solo = (track, vmax, help) => { const r = createRace({ track, mode: 'trial', speed: 'medium', vmax, laps: 2, drivers: [{ name: 'x', isPlayer: true, help }] }); r.clock = -DT; r.player.v = vmax; r.player.s = 60; r.player.d = 0; return r; };
const run = (race, t, input) => { for (let i = 0; i < Math.round(t / DT); i++) step(race, typeof input === 'function' ? input(race) : input); race.events.length = 0; };
const none = { steer: 0, drift: false }, right = { steer: 1, drift: false };

export function feel(vmax, help) {
  const out = {};
  { const r = solo(straight, vmax, help); let t = 0; while (r.player.d < 1 && t < 3) { run(r, DT, right); t += DT; } out.respond = t; }
  { const r = solo(straight, vmax, help); run(r, 0.15, right); run(r, 1.2, none); out.tapMove = r.player.d; }
  { const r = solo(straight, vmax, help); run(r, 0.35, right); const d = r.player.d; run(r, 1, none); out.coast = r.player.d - d; out.leftover = r.player.phi; }
  return out;
}

// laps with late, on/off thumbs; how often does the car end up where the player did not want it?
export function thumbLap(track, vmax, help, { delay = 0.2, drift = true } = {}) {
  const r = createRace({ track, mode: 'trial', speed: 'medium', vmax, laps: 1, drivers: [{ name: 'x', isPlayer: true, help }] }), q = [], c = r.player; let off = 0, walls = 0, flips = 0, last = 0, t = 0, held = 0;
  while (!c.finished && t < 200) {
    const v = Math.max(c.v, 8), k = [0.15, 0.4, 0.65].reduce((a, x) => a + at(track, track.kappa, c.s + v * x), 0) / 3, w = at(track, track.width, c.s);
    const want = clamp(k * 30, -0.45, 0.45) * w, need = (want - c.d) * 0.03 - c.phi + k * v * 0.25;
    let s = Math.abs(need) > 0.28 ? Math.sign(need) : 0;
    const bend = Math.abs(k) * v > 1.25 && !flagAt(track, track.loop, c.s);
    held = bend ? 0.25 : held - DT; q.push({ steer: s, drift: drift && held > 0 && (bend || !!c.drift) });
    const inp = q.length > delay / DT ? q.shift() : none;
    if (inp.steer && inp.steer === -last) flips++; if (inp.steer) last = inp.steer;
    step(r, inp); t += DT; if (c.off) off += DT; for (const e of r.events) if (e.type === 'wall') walls++; r.events.length = 0;
  }
  return { time: c.finishTime, off, walls, flips };
}

if (process.argv[1]?.endsWith('handling.js')) {
  const f = x => x.toFixed(2).padStart(6);
  console.log('                respond(s)  tap moves  coasts on  still angled');
  for (const vmax of [36, 43, 50]) for (const help of [0, 0.85]) { const o = feel(vmax, help); console.log(`speed ${vmax} help ${help}`.padEnd(18), f(o.respond), '   ', f(o.tapMove), '   ', f(o.coast), '    ', f(o.leftover)); }
  for (const [vmax, help] of [[36, 0.85], [36, 0], [43, 0], [50, 0]]) {
    const rs = TRACKS.map(d => thumbLap(buildTrack(d), vmax, help)), sum = k => rs.reduce((a, r) => a + r[k], 0) / rs.length;
    console.log(`thumbs at ${vmax}, help ${help}`.padEnd(26), `lap ${f(sum('time'))}s  off road ${f(sum('off'))}s  walls ${f(sum('walls'))}  corrections ${f(sum('flips'))}`);
  }
}
