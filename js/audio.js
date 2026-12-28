// All sound is made on the spot with the Web Audio API; there are no audio files.
let ctx = null, master, sfxBus, musicBus, noiseBuf, engine = null, song = null, timer = 0;
const on = { sound: true, music: true };

export function unlock() { // must be called from a tap
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = on.sound ? 0.9 : 0; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = on.music ? 0.3 : 0; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export function setAudio(s) {
  Object.assign(on, { sound: !!s.sound, music: !!s.music }); if (!ctx) return;
  sfxBus.gain.setTargetAtTime(on.sound ? 0.9 : 0, ctx.currentTime, 0.03); musicBus.gain.setTargetAtTime(on.music ? 0.3 : 0, ctx.currentTime, 0.05);
}
export function hush(quiet) { if (!ctx) return; if (quiet) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); }

function tone(f, len, { type = 'square', vol = 0.2, to, at = 0, attack = 0.005, bus = sfxBus, vib = 0, vibRate = 7, filter } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vibRate; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + len); }
  let end = o; if (filter) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = filter; o.connect(q); end = q; }
  end.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.02);
}
function noise(len, { vol = 0.25, f = 1200, to, q = 0.8, type = 'bandpass', at = 0, bus = sfxBus } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
}

let coinN = 0, coinT = 0;
export const sfx = {
  tap() { tone(520, 0.07, { type: 'triangle', vol: 0.25, to: 700 }); },
  back() { tone(420, 0.08, { type: 'triangle', vol: 0.22, to: 260 }); },
  nope() { tone(190, 0.12, { vol: 0.12 }); tone(150, 0.18, { vol: 0.12, at: 0.1 }); },
  fit() { noise(0.05, { f: 2600, vol: 0.3 }); tone(300, 0.09, { type: 'triangle', vol: 0.3, to: 600, at: 0.03 }); },
  buy() { [660, 880, 1320].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.25, at: i * 0.07 })); },
  count() { tone(392, 0.22, { vol: 0.16 }); }, go() { tone(784, 0.5, { vol: 0.18 }); tone(1175, 0.5, { vol: 0.1 }); },
  coin() { const now = performance.now(); coinN = now - coinT < 700 ? Math.min(coinN + 1, 8) : 0; coinT = now; const f = 880 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14][coinN] / 12); tone(f, 0.07, { type: 'triangle', vol: 0.25 }); tone(f * 1.5, 0.16, { type: 'triangle', vol: 0.22, at: 0.05 }); },
  box() { noise(0.12, { f: 900, to: 300, vol: 0.35 }); for (let i = 0; i < 6; i++) tone(500 + i * 90, 0.05, { type: 'triangle', vol: 0.1, at: 0.06 + i * 0.11 }); },
  item() { tone(740, 0.09, { type: 'triangle', vol: 0.24 }); tone(1110, 0.16, { type: 'triangle', vol: 0.24, at: 0.08 }); },
  boost() { noise(0.5, { f: 500, to: 3200, vol: 0.3 }); tone(160, 0.4, { type: 'sawtooth', vol: 0.1, to: 520, filter: 1800 }); },
  charge(l) { tone([520, 700, 930][l - 1], 0.13, { type: 'triangle', vol: 0.2, to: [620, 840, 1240][l - 1] }); },
  bubble() { tone(300, 0.22, { type: 'sine', vol: 0.3, to: 900 }); }, pop() { tone(900, 0.07, { type: 'sine', vol: 0.4, to: 200 }); noise(0.05, { f: 3000, vol: 0.2 }); },
  marbles() { for (let i = 0; i < 5; i++) tone(1500 + Math.random() * 1200, 0.05, { type: 'sine', vol: 0.18, at: i * 0.05 }); }, sock() { noise(0.25, { f: 700, to: 1800, vol: 0.3 }); },
  rocket() { noise(1.1, { f: 200, to: 2600, vol: 0.45 }); tone(110, 1, { type: 'sawtooth', vol: 0.14, to: 660, filter: 1500 }); },
  spin() { tone(900, 0.75, { type: 'triangle', vol: 0.25, to: 140, vib: 60, vibRate: 13 }); noise(0.2, { f: 500, vol: 0.3 }); },
  wall(f = 10) { noise(0.12, { f: 300, vol: Math.min(0.5, 0.15 + f * 0.02), type: 'lowpass' }); tone(90, 0.1, { type: 'sine', vol: 0.4, to: 50 }); },
  bump() { tone(170, 0.09, { type: 'triangle', vol: 0.3, to: 90 }); noise(0.05, { f: 800, vol: 0.2 }); },
  magnet() { for (let i = 0; i < 3; i++) tone(200, 0.16, { type: 'triangle', vol: 0.3, to: 420, at: i * 0.13, vib: 30, vibRate: 22 }); },
  shrink() { tone(1500, 0.5, { type: 'square', vol: 0.12, to: 220, vib: 80, vibRate: 24 }); tone(750, 0.5, { type: 'triangle', vol: 0.2, to: 110 }); }, tiny() { tone(500, 0.3, { type: 'sine', vol: 0.3, to: 1700 }); },
  cup() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, i === 6 ? 0.9 : 0.2, { type: 'triangle', vol: 0.3, at: i * 0.13 }); tone(f / 2, i === 6 ? 0.9 : 0.2, { type: 'sawtooth', vol: 0.1, at: i * 0.13, filter: 1600 }); }); },
  bounce() { tone(140, 0.45, { type: 'triangle', vol: 0.42, to: 620, vib: 50, vibRate: 15 }); }, sticker() { noise(0.06, { f: 1800, vol: 0.3 }); [659, 880, 1319].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.2, at: 0.05 + i * 0.07 })); },
  jump() { tone(280, 0.3, { type: 'sine', vol: 0.28, to: 760 }); }, land() { noise(0.1, { f: 240, vol: 0.4, type: 'lowpass' }); }, splat() { noise(0.25, { f: 500, to: 150, vol: 0.45, q: 2 }); },
  trick() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.09, { type: 'triangle', vol: 0.18, at: i * 0.05 })); },
  lap() { [659, 784, 988].forEach((f, i) => tone(f, 0.15, { vol: 0.1, at: i * 0.09 })); }, final() { [659, 784, 988, 1319, 988, 1319].forEach((f, i) => tone(f, 0.13, { vol: 0.11, at: i * 0.09 })); },
  win() { [[523, 0], [523, 0.12], [523, 0.24], [698, 0.36], [880, 0.6], [784, 0.78], [880, 0.9], [1047, 1.02]].forEach(([f, a]) => { tone(f, 0.24, { vol: 0.13, at: a }); tone(f / 2, 0.24, { type: 'triangle', vol: 0.18, at: a }); }); },
  done() { [523, 659, 784, 659, 784].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.2, at: i * 0.12 })); },
  prize() { for (let i = 0; i < 10; i++) tone(523 * 2 ** ([0, 4, 7, 12, 16, 19, 24, 28, 31, 36][i] / 12), 0.25, { type: 'triangle', vol: 0.13, at: i * 0.055 }); noise(0.4, { f: 5000, vol: 0.12, at: 0.3 }); },
  shake() { for (let i = 0; i < 4; i++) noise(0.06, { f: 700 + i * 200, vol: 0.25, at: i * 0.1 }); },
};

export const horns = {
  beep() { for (const a of [0, 0.17]) { tone(440, 0.12, { vol: 0.16, at: a }); tone(554, 0.12, { vol: 0.13, at: a }); } },
  honk() { tone(174, 0.6, { type: 'sawtooth', vol: 0.24, filter: 1400 }); tone(220, 0.6, { type: 'sawtooth', vol: 0.2, filter: 1400 }); tone(261, 0.6, { type: 'sawtooth', vol: 0.16, filter: 1400 }); },
  boing() { tone(150, 0.7, { type: 'triangle', vol: 0.4, to: 420, vib: 70, vibRate: 17 }); },
  quack() { for (const a of [0, 0.2]) { tone(520, 0.15, { type: 'sawtooth', vol: 0.26, to: 290, at: a, filter: 2000 }); tone(1040, 0.1, { vol: 0.06, to: 600, at: a }); } },
  moo() { tone(150, 1.1, { type: 'sawtooth', vol: 0.32, to: 108, vib: 5, vibRate: 6, filter: 700, attack: 0.15 }); tone(225, 1.1, { type: 'sawtooth', vol: 0.1, to: 160, filter: 900, attack: 0.15 }); },
  fart() { const l = 0.5 + Math.random() * 0.35; tone(95 + Math.random() * 30, l, { type: 'sawtooth', vol: 0.45, to: 52, vib: 26, vibRate: 31, filter: 520, attack: 0.02 }); noise(l, { f: 190, to: 90, vol: 0.4, q: 1.5 }); tone(130, 0.12, { type: 'square', vol: 0.16, to: 200, at: l, filter: 700 }); },
  fanfare() { [[523, 0, 0.1], [523, 0.11, 0.1], [523, 0.22, 0.1], [784, 0.33, 0.5]].forEach(([f, a, l]) => { tone(f, l, { type: 'sawtooth', vol: 0.14, at: a, filter: 3000 }); tone(f * 1.25, l, { type: 'sawtooth', vol: 0.1, at: a, filter: 3000 }); }); },
  meow() { tone(520, 0.55, { type: 'sawtooth', vol: 0.2, to: 780, vib: 14, vibRate: 9, filter: 2400, attack: 0.08 }); tone(780, 0.4, { type: 'sawtooth', vol: 0.18, to: 430, at: 0.42, filter: 1800, attack: 0.02 }); },
  train() { for (const [a, l] of [[0, 0.32], [0.42, 0.8]]) for (const f of [311, 370, 466]) tone(f, l, { type: 'sawtooth', vol: 0.13, at: a, filter: 1700, attack: 0.05 }); noise(1.1, { f: 2600, vol: 0.08 }); },
  alien() { for (let i = 0; i < 5; i++) tone(500 + (i % 2) * 500, 0.16, { type: 'sine', vol: 0.32, to: 1100 - (i % 3) * 300, at: i * 0.13, vib: 120, vibRate: 28 }); },
  sheep() { tone(330, 0.85, { type: 'sawtooth', vol: 0.24, to: 290, vib: 34, vibRate: 11, filter: 1500, attack: 0.04 }); tone(495, 0.8, { type: 'sawtooth', vol: 0.08, to: 440, vib: 40, vibRate: 11, filter: 1900 }); },
  ding() { tone(988, 0.6, { type: 'sine', vol: 0.34 }); tone(1976, 0.3, { type: 'sine', vol: 0.1 }); tone(784, 0.9, { type: 'sine', vol: 0.34, at: 0.34 }); tone(1568, 0.4, { type: 'sine', vol: 0.1, at: 0.34 }); },
  ghost() { tone(300, 1.4, { type: 'sine', vol: 0.36, to: 620, vib: 26, vibRate: 5, attack: 0.3 }); tone(604, 1.3, { type: 'triangle', vol: 0.1, to: 310, vib: 30, vibRate: 6, attack: 0.3 }); },
  roar() { tone(170, 1.1, { type: 'sawtooth', vol: 0.4, to: 62, vib: 24, vibRate: 23, filter: 900, attack: 0.08 }); noise(1.1, { f: 900, to: 220, vol: 0.45, q: 0.7 }); },
};

// little wind-up motor: pitch follows speed
export function engineOn() {
  if (!ctx || engine) return; const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
  a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g).connect(sfxBus);
  n.buffer = noiseBuf; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 1500; nf.Q.value = 1.4; ng.gain.value = 0; n.connect(nf).connect(ng).connect(sfxBus); a.start(); b.start(); n.start(); engine = { a, b, f, g, n, nf, ng };
}
export function engineSet(speed, drift, boost, air) {
  if (!engine) return; const t = ctx.currentTime, hz = 46 + speed * 92 + (boost ? 26 : 0) + (air ? 18 : 0);
  engine.a.frequency.setTargetAtTime(hz, t, 0.06); engine.b.frequency.setTargetAtTime(hz * 1.505, t, 0.06); engine.f.frequency.setTargetAtTime(320 + speed * 520 + (boost ? 700 : 0), t, 0.08);
  engine.g.gain.setTargetAtTime(0.045 + speed * 0.035, t, 0.08); engine.ng.gain.setTargetAtTime(drift ? 0.09 : 0, t, 0.05); engine.nf.frequency.setTargetAtTime(1300 + drift * 350, t, 0.1);
}
export function engineOff() { if (!engine) return; const e = engine, t = ctx.currentTime; engine = null; e.g.gain.setTargetAtTime(0, t, 0.08); e.ng.gain.setTargetAtTime(0, t, 0.05); for (const o of [e.a, e.b, e.n]) o.stop(t + 0.6); }

// Tiny tune machine: each room has its own scale, speed and pattern. Digits are scale steps, '.' is a rest.
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PEN = [0, 2, 4, 7, 9, 12, 14], DOR = [0, 2, 3, 5, 7, 9, 10];
const SONGS = {
  menu: { bpm: 104, key: 53, scale: MAJ, chords: [0, 3, 1, 4], lead: '4.2.4.6.|5...4...|3.1.3.5.|4.......', drums: 'k.h.s.h.', wave: 'triangle' },
  playroom: { bpm: 142, key: 55, scale: MAJ, chords: [0, 0, 3, 4], lead: '0.2.4.7.|7.4.2.4.|5.5.3.5.|4.6.8...', drums: 'k.hks.h.', wave: 'square' },
  kitchen: { bpm: 150, key: 57, scale: PEN, chords: [0, 3, 1, 4], lead: '4.4.24..|5.4.2...|3.3.13..|4.3.2.1.', drums: 'k.h.s.hh', wave: 'square' },
  garden: { bpm: 138, key: 50, scale: DOR, chords: [0, 3, 0, 6], lead: '0.234...|7.6.4...|0.234.2.|1...6...', drums: 'k..ks.h.', wave: 'triangle' },
  sandbox: { bpm: 152, key: 52, scale: PEN, chords: [0, 2, 3, 4], lead: '0..2..4.|5..4..2.|3..5..6.|4..2..1.', drums: 'k.hhs.hk', wave: 'square' },
  tree: { bpm: 156, key: 55, scale: MAJ, chords: [0, 5, 3, 4], lead: '7.7.7...|5.6.7.9.|8.7.5.3.|4.4.6.4.', drums: 'j.h.s.h.', wave: 'triangle' },
  night: { bpm: 160, key: 45, scale: MIN, chords: [0, 5, 2, 6], lead: '0.4.7.4.|5.9.7.5.|2.6.9.6.|8.6.4.1.', drums: 'k.hks.hh', wave: 'sawtooth' },
  bath: { bpm: 144, key: 53, scale: MAJ, chords: [0, 5, 1, 4], lead: '4.5.4.2.|5.7.5.3.|3.4.3.1.|4.3.2.1.', drums: 'k.h.s.hk', wave: 'triangle' },
  snow: { bpm: 148, key: 57, scale: MAJ, chords: [0, 4, 5, 3], lead: '2.4.7.9.|8.6.4...|9.7.5.4.|5.4.3...', drums: 'j.j.j.jj', wave: 'triangle' },
  desk: { bpm: 154, key: 55, scale: PEN, chords: [0, 1, 3, 2], lead: '0.0.2.4.|3.3.1...|5.5.4.2.|3.1.2...', drums: 'k.hks.hk', wave: 'square' },
  attic: { bpm: 136, key: 47, scale: MIN, chords: [0, 0, 5, 4], lead: '0.2.4.2.|7...6...|5.4.2.0.|1...4...', drums: 'k..hs..h', wave: 'square' },
  work: { bpm: 158, key: 48, scale: DOR, chords: [0, 0, 3, 4], lead: '0.0.3.4.|0.0.5.4.|3.3.6.5.|4.3.2.1.', drums: 'k.k.s.hs', wave: 'sawtooth' },
  space: { bpm: 164, key: 50, scale: DOR, chords: [0, 6, 3, 4], lead: '0...7...|6...4...|3.5.7.9.|8...6...', drums: 'k.h.k.hh', wave: 'square' },
};
let step16 = 0, nextT = 0, rate = 1;
export function music(name, faster = 1) {
  rate = faster; if (!ctx) { song = SONGS[name] || null; return; }
  const s = SONGS[name] || null; if (s === song && timer) return;
  song = s; clearInterval(timer); timer = 0; if (!song) return;
  step16 = 0; nextT = ctx.currentTime + 0.1; timer = setInterval(tick, 40);
}
export function kickMusic() { if (song && !timer && ctx) { const s = song; song = null; music(Object.keys(SONGS).find(k => SONGS[k] === s)); } }
function tick() {
  if (!song || !ctx || ctx.state !== 'running') return;
  if (nextT < ctx.currentTime - 0.3) nextT = ctx.currentTime + 0.05;
  while (nextT < ctx.currentTime + 0.14) {
    const s = song, len = 60 / s.bpm / 2 / rate, bar = Math.floor(step16 / 8) % 4, beat = step16 % 8, at = Math.max(0, nextT - ctx.currentTime), big = Math.floor(step16 / 32) % 4;
    const note = (d, oct) => 440 * 2 ** ((s.key + oct * 12 + s.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7) - 69) / 12), root = s.chords[bar];
    if (beat % 2 === 0) tone(note(root, beat % 4 ? -1 : -2), len * 1.5, { type: 'triangle', vol: 0.5, at, bus: musicBus });
    if (beat % 2) for (const k of [0, 2, 4]) tone(note(root + k, 0), len * 0.7, { type: 'triangle', vol: 0.09, at, bus: musicBus });
    const L = s.lead.split('|')[bar][beat]; if (L !== '.' && big !== 3) tone(note(+L, 1), len * 1.6, { type: s.wave, vol: s.wave === 'triangle' ? 0.24 : 0.1, at, bus: musicBus, filter: 2600 });
    const d = s.drums[beat];
    if (d === 'k') tone(130, 0.13, { type: 'sine', vol: 0.7, to: 45, at, bus: musicBus }); if (d === 's') noise(0.1, { f: 1900, vol: 0.32, at, bus: musicBus }); if (d === 'h') noise(0.03, { f: 7500, vol: 0.16, at, bus: musicBus, type: 'highpass' }); if (d === 'j') for (const q of [0, 0.05]) noise(0.05, { f: 6500, vol: 0.2, at: at + q, bus: musicBus, q: 6 });
    step16++; nextT += len;
  }
}
