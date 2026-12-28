// Saved progress. Stays on this phone; there is no account and no server.
import { PARTS, SLOTS, STARTER, RIVALS, cleanCar, isFree } from './parts.js';
import { TRACKS, SPEEDS, CUPS, BACK, trackDef } from './tracks.js';
import { STICKERS } from './stickers.js';

const KEY = 'shoebox-racers-1';
const COLOURS = ['red', 'blue', 'green', 'purple'];
const ALL = SPEEDS.map(s => s.id);
export const MAX_DRIVERS = 4;

export function newDriver(i = 0) {
  return {
    name: 'Driver ' + (i + 1), coins: 0, owned: [], car: { ...STARTER, paint: COLOURS[i % 4], num: [7, 23, 5, 11][i % 4] },
    best: {}, trials: {}, wins: 0, races: 0, helper: { easy: true, medium: false, hard: false, trial: false }, speed: 'easy', track: 0,
    prizes: 0, stats: {}, stickers: [], cups: {}, cup: null,
  };
}
const fresh = () => ({ v: 1, current: 0, drivers: [newDriver(0)], settings: { sound: true, music: true, steer: 'buttons', full: false } });

const rooms = [...TRACKS.keys()], firstSix = rooms.slice(0, 6), backRooms = rooms.map(i => i + BACK);
const isMap = x => !!x && typeof x === 'object' && !Array.isArray(x);
const whole = x => Math.min(1e9, Math.max(0, Math.floor(Number(x) || 0)));

// { easy: 1, hard: 3 }: a finishing place per speed, with anything odd thrown away
function places(raw) {
  const out = {};
  if (isMap(raw)) for (const s of ALL) if (Number.isInteger(raw[s]) && raw[s] >= 1 && raw[s] <= 9) out[s] = raw[s];
  return out;
}
function cleanCup(c) {
  const cup = isMap(c) && CUPS.find(x => x.id === c.id);
  if (!cup || !ALL.includes(c.speed) || !Number.isInteger(c.at) || c.at < 0 || c.at >= cup.rooms.length || !isMap(c.points) || !Array.isArray(c.rivals)) return null;
  const rivals = [...new Set(c.rivals)].filter(n => RIVALS.some(r => r.name === n));
  if (rivals.length !== 5) return null;
  return { id: cup.id, speed: c.speed, at: c.at, rivals, points: Object.fromEntries(['*', ...rivals].map(n => [n, whole(c.points[n])])) };
}

function repairDriver(x, i) {
  const d = isMap(x) ? x : {}, out = newDriver(i);
  if (d.car) out.car = cleanCar(d.car);
  if (typeof d.name === 'string' && d.name.trim()) out.name = d.name.slice(0, 12);
  for (const k of ['coins', 'wins', 'races', 'prizes']) out[k] = whole(d[k]);
  if (Array.isArray(d.owned)) out.owned = [...new Set(d.owned.filter(o => typeof o === 'string'))];
  if (Array.isArray(d.stickers)) out.stickers = STICKERS.map(s => s.id).filter(id => d.stickers.includes(id));
  if (isMap(d.stats)) for (const s of STICKERS) if (s.count && whole(d.stats[s.count])) out.stats[s.count] = whole(d.stats[s.count]);
  for (const j of [...rooms, ...backRooms]) {
    const id = trackDef(j).id, p = places(d.best?.[id]), r = d.trials?.[id];
    if (Object.keys(p).length) out.best[id] = p;
    if (isMap(r) && r.time >= 5 && r.time <= 600) out.trials[id] = { time: Number(r.time), ghost: typeof r.ghost === 'string' ? r.ghost : null };
  }
  for (const c of CUPS) { const p = places(d.cups?.[c.id]); if (Object.keys(p).length) out.cups[c.id] = p; }
  if (isMap(d.helper)) for (const k of Object.keys(out.helper)) if (typeof d.helper[k] === 'boolean') out.helper[k] = d.helper[k];
  if (ALL.includes(d.speed)) out.speed = d.speed;
  if (Number.isInteger(d.track) && d.track >= 0 && trackDef(d.track)) out.track = d.track;
  out.cup = cleanCup(d.cup);
  return out;
}

export function repair(raw) {
  const base = fresh();
  if (!isMap(raw) || !Array.isArray(raw.drivers) || !raw.drivers.length) return base;
  const drivers = raw.drivers.slice(0, MAX_DRIVERS).map(repairDriver), settings = base.settings;
  if (isMap(raw.settings)) { for (const k of ['sound', 'music', 'full']) if (typeof raw.settings[k] === 'boolean') settings[k] = raw.settings[k]; if (raw.settings.steer === 'slide') settings.steer = 'slide'; }
  return { v: 1, current: Number.isInteger(raw.current) && drivers[raw.current] ? raw.current : 0, drivers, settings };
}

export function load() { try { return repair(JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } }
export function save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } }

// 0 none, 1 bronze, 2 silver, 3 gold, 4 platinum
export const medalFor = (track, time) => track.medals.filter(t => time <= t).length;
export const medalOf = (d, i) => { const t = trackDef(i), r = d.trials[t.id]; return r ? medalFor(t, r.time) : 0; };
export const wonRoom = (d, i, speeds = ALL) => speeds.some(s => d.best[trackDef(i).id]?.[s] === 1);
const placed = (d, i) => Object.values(d.best[trackDef(i).id] || {}).some(p => p <= 3);

// Forwards rooms open as you finish in the top three; a room opens backwards once you have won it.
export const roomsToGo = (d, i) => TRACKS[i].need - rooms.filter(j => placed(d, j)).length;
export const trackOpen = (d, i) => i >= BACK ? wonRoom(d, i - BACK) : i < 2 || placed(d, i - 1) || roomsToGo(d, i) <= 0;

export const cupWon = (d, c, speeds = ALL) => speeds.some(s => d.cups[c.id]?.[s] === 1);
export const cupOpen = (d, c) => c.last ? CUPS.every(x => x.last || cupWon(d, x)) : c.rooms.every(i => trackOpen(d, i));

const golds = d => [...rooms, ...backRooms].filter(i => medalOf(d, i) >= 3).length;
export const GOALS = {
  hardAll: d => firstSix.every(i => wonRoom(d, i, ['hard'])),
  hardOne: d => rooms.some(i => wonRoom(d, i, ['hard'])),
  winAll: d => firstSix.every(i => wonRoom(d, i)),
  gold3: d => golds(d) >= 3,
  gold8: d => golds(d) >= 8,
  wins10: d => d.wins >= 10,
  rooms12: d => rooms.every(i => wonRoom(d, i)),
  back6: d => backRooms.filter(i => wonRoom(d, i)).length >= 6,
  cupOne: d => CUPS.some(c => cupWon(d, c)),
  cupHard: d => CUPS.some(c => cupWon(d, c, ['hard'])),
  cupAll: d => CUPS.every(c => cupWon(d, c)),
  stick8: d => d.stickers.length >= 8,
  stick16: d => d.stickers.length >= 16,
  stickAll: d => d.stickers.length >= STICKERS.length,
};

export const owns = (d, slot, p) => isFree(p) || d.owned.includes(slot + ':' + p.id);
export function give(d, slot, p) { const k = slot + ':' + p.id; if (!d.owned.includes(k)) d.owned.push(k); }

// Hands over any goal parts just earned and returns them for the celebration screen.
export function claimGoals(d) {
  const won = [];
  for (const slot of SLOTS) for (const p of PARTS[slot]) if (p.goal && !owns(d, slot, p) && GOALS[p.goal](d)) { give(d, slot, p); won.push({ slot, part: p }); }
  return won;
}
// What stickers may ask about. `race` is the race just finished: { place, last, walls, items, margin, beat }
export const facts = (d, race = {}) => ({
  d, race, rooms, backRooms, won: i => wonRoom(d, i), raced: i => !!d.best[trackDef(i).id], medal: i => medalOf(d, i), cups: CUPS.filter(c => cupWon(d, c)).length,
  owned: SLOTS.reduce((n, slot) => n + PARTS[slot].filter(p => !isFree(p) && owns(d, slot, p)).length, 0),
});
export function claimStickers(d, race) {
  const f = facts(d, race), won = STICKERS.filter(s => !d.stickers.includes(s.id) && (s.count ? (d.stats[s.count] || 0) >= s.goal : s.test(f)));
  for (const s of won) { d.stickers.push(s.id); d.coins += s.pay; }
  return won;
}
export function prizePool(d) {
  const pool = [];
  for (const slot of SLOTS) for (const p of PARTS[slot]) if (p.cost && !owns(d, slot, p)) pool.push({ slot, part: p });
  return pool;
}
export const prizesWaiting = d => Math.min(d.prizes, prizePool(d).length);
export const payFor = (place, pay, coins) => Math.round(([50, 35, 25, 15, 12, 10][place - 1] || 10) * pay) + coins;
