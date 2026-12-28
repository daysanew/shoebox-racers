// Pretend players, used to check the difficulty levels are pitched where we want them.
import { buildTrack, rng, clamp, at } from '../js/track.js';
import { TRACKS, SPEEDS, BACK, trackDef, TRIAL_VMAX } from '../js/tracks.js';
import { createRace, step, autopilot, results, DT } from '../js/sim.js';

// every room both ways round; index with the same numbers the game uses
export const ALL = [...TRACKS.keys()].flatMap(i => [i, i + BACK]).sort((a, b) => a - b);
export const built = Object.fromEntries(ALL.map(i => [i, buildTrack(trackDef(i))]));

const PLAYERS = {
  // never touches the arrows
  idle: { help: 0.85, make: () => () => ({ steer: 0, drift: false, item: false }) },
  // young child: full-lock taps, half a second late, no drifting, uses items at once
  kid: {
    help: 0.85, make: r => {
      let hold = 0, steer = 0;
      return (race, c) => {
        hold -= DT;
        if (hold <= 0) {
          hold = 0.25 + r() * 0.45;
          const w = at(race.track, race.track.width, c.s);
          steer = c.d > w * 0.35 ? -1 : c.d < -w * 0.35 ? 1 : r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0;
        }
        return { steer, drift: false, item: !!c.item };
      };
    },
  },
  // decent player, no helper: sees things a bit late, on/off arrows, some drifting
  teen: {
    help: 0, make: r => {
      const q = []; let last = { steer: 0, drift: false };
      return (race, c) => {
        const skill = c.skill; c.skill = 0.6;
        const a = autopilot(race, c); c.skill = skill;
        q.push(a); if (q.length > 7) last = q.shift();
        const s = last.steer;
        return { steer: Math.abs(s) < 0.22 ? 0 : clamp(s * 1.4, -1, 1), drift: last.drift, item: !!c.item && r() < 0.01 };
      };
    },
  },
  expert: { help: 0, make: () => (race, c) => autopilot(race, c) },
};

export function play(trackIndex, speed, who, seed, mode = 'race') {
  const P = PLAYERS[who], track = built[trackIndex], sp = SPEEDS.find(x => x.id === speed);
  const me = { name: 'me', isPlayer: true, help: P.help, skill: who === 'expert' ? 1 : 0.6 };
  const drivers = mode === 'trial' ? [me] : sp.skills.map((skill, i) => ({ name: 'r' + i, skill, help: 0.45 })).toSpliced(4, 0, me);
  const race = createRace({ track, mode, speed, vmax: mode === 'trial' ? TRIAL_VMAX : sp.vmax, laps: trackDef(trackIndex).laps, drivers, seed });
  const fn = P.make(rng(seed + 99)), stats = {};
  let t = 0;
  while (!race.player.finished && t < 400) {
    step(race, fn(race, race.player)); t += DT;
    for (const e of race.events) if (e.car === race.player) stats[e.type] = (stats[e.type] || 0) + 1;
    race.events.length = 0;
    const c = race.player;
    if (![c.s, c.d, c.v, c.h, c.phi].every(Number.isFinite)) throw new Error('car went non-finite');
  }
  const res = results(race);
  return { race, place: race.player.rank, time: race.player.finishTime, stats, last: res.at(-1).time, first: res[0].time };
}

if (process.argv[1]?.endsWith('bots.js')) {
  // node test/bots.js [races each]   one row per room: place (wins) seconds
  const N = +process.argv[2] || 12, avg = a => a.reduce((x, y) => x + y, 0) / a.length, kinds = [['easy', 'idle'], ['easy', 'kid'], ['medium', 'kid'], ['medium', 'teen'], ['medium', 'expert'], ['hard', 'teen'], ['hard', 'expert']];
  console.log('room'.padEnd(15), kinds.map(k => k.join(' ').padEnd(17)).join(''), 'trial kid / teen / expert');
  for (const i of ALL) {
    const cells = kinds.map(([speed, who]) => { const rs = Array.from({ length: N }, (_, s) => play(i, speed, who, s * 7 + 1)); return `${avg(rs.map(r => r.place)).toFixed(1)} ${String(Math.round(100 * rs.filter(r => r.place === 1).length / N)).padStart(3)}% ${avg(rs.map(r => r.time)).toFixed(0)}s`.padEnd(17); });
    console.log(built[i].id.padEnd(15), cells.join(''), ['kid', 'teen', 'expert'].map(w => play(i, 'medium', w, 5, 'trial').time.toFixed(1)).join(' / '));
  }
}
