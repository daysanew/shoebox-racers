// Saved progress. Stays on this phone; there is no account and no server.
import { PARTS, SLOTS, STARTER, cleanCar, isFree } from './parts.js';
import { TRACKS } from './tracks.js';

const KEY = 'shoebox-racers-1';
const COLOURS = ['red', 'blue', 'green', 'purple'];
export const MAX_DRIVERS = 4;

export function newDriver(i = 0) {
  return {
    name: 'Driver ' + (i + 1), coins: 0, owned: [], car: { ...STARTER, paint: COLOURS[i % 4], num: [7, 23, 5, 11][i % 4] },
    best: {}, trials: {}, wins: 0, races: 0, helper: { easy: true, medium: false, hard: false, trial: false }, speed: 'easy', track: 0,
  };
}
const fresh = () => ({ v: 1, current: 0, drivers: [newDriver(0)], settings: { sound: true, music: true, steer: 'buttons', full: false } });

export function repair(raw) {
  const base = fresh();
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.drivers) || !raw.drivers.length) return base;
  const drivers = raw.drivers.slice(0, MAX_DRIVERS).map((d, i) => {
    const n = { ...newDriver(i), ...d };
    n.car = cleanCar(n.car);
    n.name = String(n.name || 'Driver ' + (i + 1)).slice(0, 12);
    for (const k of ['coins', 'wins', 'races']) n[k] = Math.max(0, Math.floor(Number(n[k]) || 0));
    if (!Array.isArray(n.owned)) n.owned = [];
    for (const k of ['best', 'trials']) if (!n[k] || typeof n[k] !== 'object') n[k] = {};
    if (!n.helper || typeof n.helper !== 'object') n.helper = newDriver(i).helper;
    n.track = TRACKS[n.track] ? n.track : 0;
    return n;
  });
  return { v: 1, current: drivers[raw.current] ? raw.current : 0, drivers, settings: { ...base.settings, ...raw.settings } };
}

export function load() { try { return repair(JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } }
export function save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } }

const wonAll = (d, speeds) => TRACKS.every(t => speeds.some(s => d.best[t.id]?.[s] === 1));
// 0 none, 1 bronze, 2 silver, 3 gold, 4 platinum
export const medalFor = (track, time) => track.medals.filter(t => time <= t).length;
export const GOALS = {
  hardAll: d => wonAll(d, ['hard']),
  hardOne: d => TRACKS.some(t => d.best[t.id]?.hard === 1),
  winAll: d => wonAll(d, ['easy', 'medium', 'hard']),
  gold3: d => TRACKS.filter(t => d.trials[t.id] && medalFor(t, d.trials[t.id].time) >= 3).length >= 3,
  wins10: d => d.wins >= 10,
};

export const owns = (d, slot, p) => isFree(p) || d.owned.includes(slot + ':' + p.id);
export function give(d, slot, p) { const k = slot + ':' + p.id; if (!d.owned.includes(k)) d.owned.push(k); }

// Hands over any goal parts just earned and returns them for the celebration screen.
export function claimGoals(d) {
  const won = [];
  for (const slot of SLOTS) for (const p of PARTS[slot]) if (p.goal && !owns(d, slot, p) && GOALS[p.goal](d)) { give(d, slot, p); won.push({ slot, part: p }); }
  return won;
}
export function prizePool(d) {
  const pool = [];
  for (const slot of SLOTS) for (const p of PARTS[slot]) if (p.cost && !owns(d, slot, p)) pool.push({ slot, part: p });
  return pool;
}
export const trackOpen = (d, i) => i < 2 || Object.values(d.best[TRACKS[i - 1].id] || {}).some(p => p <= 3);
export const payFor = (place, pay, coins) => Math.round(([50, 35, 25, 15, 12, 10][place - 1] || 10) * pay) + coins;
