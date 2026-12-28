// Time-trial ghosts, packed small enough to fit inside a link you can text.
// The whole ghost sits after the # in the address, so it never reaches a server.
import { PARTS, SLOTS, cleanCar } from './parts.js';
import { trackDef } from './tracks.js';

export const GHOST_DT = 0.25;
const VERSION = 1, toByte = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.round(x)));

export class Recorder {
  constructor() { this.next = 0; this.f = []; }
  tick(time, c) {
    while (time >= this.next) { this.f.push([c.s, c.d, c.phi + c.slip, c.h]); this.next += GHOST_DT; }
  }
}

export function encodeGhost({ trackIndex, time, name, config, frames }) {
  const car = cleanCar(config), nm = new TextEncoder().encode((name || '').slice(0, 12)).slice(0, 40), n = Math.min(frames.length, 1200);
  const head = [VERSION, trackIndex, ...[16, 8, 0].map(s => (Math.round(time * 1000) >> s) & 255),
    ...SLOTS.map(s => PARTS[s].findIndex(p => p.id === car[s])), car.num < 0 ? 255 : car.num, nm.length, ...nm, n >> 8, n & 255];
  const out = new Uint8Array(head.length + n * 4);
  out.set(head);
  let s = -10, o = head.length;
  for (let i = 0; i < n; i++) {
    const [fs, d, yaw, h] = frames[i], ds = toByte((fs - s) * 10, 0, 255);
    s += ds / 10; // carry the rounding error forward so it never builds up
    out[o++] = ds; out[o++] = toByte(d * 10, -127, 127) + 128; out[o++] = toByte(yaw * 70, -127, 127) + 128; out[o++] = toByte(h * 40, 0, 255);
  }
  let bin = '';
  for (const b of out) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Invisible and text-direction characters have no business in a shared name.
const printable = s => [...s].filter(ch => { const c = ch.codePointAt(0); return c > 31 && !(c >= 127 && c < 160) && !(c >= 0x200b && c <= 0x200f) && !(c >= 0x202a && c <= 0x202e) && !(c >= 0x2066 && c <= 0x2069); }).join('');

// Links come from outside, so anything odd returns null instead of throwing.
export function decodeGhost(text) {
  try {
    if (typeof text !== 'string' || text.length > 8000 || !/^[\w-]+$/.test(text)) return null;
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/')), b = Uint8Array.from(bin, c => c.charCodeAt(0));
    let o = 0;
    if (b[o++] !== VERSION) return null;
    const trackIndex = b[o++], time = ((b[o++] << 16) | (b[o++] << 8) | b[o++]) / 1000;
    if (!trackDef(trackIndex) || !(time >= 5 && time <= 600)) return null;
    const cfg = {};
    for (const s of SLOTS) cfg[s] = PARTS[s][b[o++]]?.id;
    cfg.num = b[o++]; if (cfg.num > 99) cfg.num = -1;
    const nl = b[o++]; if (nl > 40) return null;
    const name = printable(new TextDecoder().decode(b.slice(o, o + nl))).trim().slice(0, 12) || 'Someone';
    o += nl;
    const n = (b[o++] << 8) | b[o++];
    if (!(n >= 4) || b.length !== o + n * 4) return null;
    const frames = [];
    let s = -10;
    for (let i = 0; i < n; i++) { s += b[o++] / 10; frames.push([s, (b[o++] - 128) / 10, (b[o++] - 128) / 70, b[o++] / 40]); }
    return { trackIndex, time, name, config: cleanCar(cfg), frames };
  } catch { return null; }
}

export function ghostAt(g, time) {
  const x = Math.max(0, time) / GHOST_DT, last = g.frames.length - 1, i = Math.min(Math.floor(x), last), j = Math.min(i + 1, last), k = Math.min(1, x - i);
  return g.frames[i].map((v, q) => v + (g.frames[j][q] - v) * k);
}

// Seconds ahead (+) or behind (-) the ghost at the player's current spot.
export function ghostDelta(g, time, s) {
  const f = g.frames;
  let lo = 0, hi = f.length - 1;
  if (s >= f[hi][0]) return g.time - time;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (f[m][0] <= s) lo = m; else hi = m; }
  return (lo + (s - f[lo][0]) / (f[hi][0] - f[lo][0] || 1)) * GHOST_DT - time;
}
