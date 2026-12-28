// Cups: a few rooms in a row against the same five rivals, with points for every race.
// The cup being raced is saved with the driver, so it can be put down and picked up later.
import { CUPS, CUP_POINTS, SPEEDS } from './tracks.js';
import { RIVALS } from './parts.js';

const PAY = [150, 90, 50];
export const cupById = id => CUPS.find(c => c.id === id);
export const cupRoom = cup => cupById(cup.id).rooms[cup.at];

export function startCup(d, id, speed, rand = Math.random) {
  const rivals = RIVALS.map(r => [rand(), r.name]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(r => r[1]);
  d.cup = { id, speed, at: 0, rivals, points: Object.fromEntries(['*', ...rivals].map(n => [n, 0])) };
  return d.cup;
}

// Adds one race to the table. `order` is the finishing order from sim.results().
// Level on points? Whoever finished ahead in the latest race goes first.
export function scoreCup(d, order) {
  const cup = d.cup, def = cupById(cup.id);
  const table = order.map((x, i) => { const key = x.isPlayer ? '*' : x.name, won = CUP_POINTS[i] || 0; cup.points[key] = (cup.points[key] || 0) + won; return { name: x.name, isPlayer: x.isPlayer, paint: x.car.config.paint, points: cup.points[key], won, i }; });
  table.sort((a, b) => b.points - a.points || a.i - b.i);
  cup.at++;
  const out = { id: cup.id, name: def.name, speed: cup.speed, raced: cup.at, of: def.rooms.length, table, place: table.findIndex(x => x.isPlayer) + 1, over: cup.at >= def.rooms.length, pay: 0 };
  if (out.over) {
    const best = d.cups[cup.id] ||= {};
    best[cup.speed] = Math.min(best[cup.speed] || 9, out.place);
    out.pay = Math.round((PAY[out.place - 1] || 25) * SPEEDS.find(s => s.id === cup.speed).pay); d.coins += out.pay;
    if (out.place === 1) d.prizes++;
    d.cup = null;
  }
  return out;
}
