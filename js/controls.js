// Thumbs (and a keyboard, for testing on a computer). Every finger on the glass is
// matched to the nearest control, so small hands do not have to hit a button dead on.
const $ = id => document.getElementById(id);
const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };

const SLIDE = 52; // how far a sliding thumb goes for full lock; past that the middle follows it, so turning back is instant

export class Controls {
  constructor({ onHorn, onPause }) {
    this.pad = $('pad'); this.fingers = new Map(); this.keys = new Set(); this.style = 'buttons'; this.itemTap = false; this.live = false; this.onHorn = onHorn;
    const down = e => { if (!this.live || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); this.press(e); };
    this.pad.addEventListener('pointerdown', down);
    this.pad.addEventListener('pointermove', e => { const f = this.fingers.get(e.pointerId); if (f) { f.x = e.clientX; f.y = e.clientY; f.x0 = Math.max(f.x - SLIDE, Math.min(f.x + SLIDE, f.x0)); this.paint(); } });
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, e => { if (this.fingers.delete(e.pointerId)) this.paint(); });
    for (const t of ['touchstart', 'touchmove']) this.pad.addEventListener(t, e => e.preventDefault(), { passive: false });
    document.addEventListener('contextmenu', e => { if (this.live) e.preventDefault(); });
    window.addEventListener('keydown', e => {
      if (!this.live) return; const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
      if (e.repeat) return; this.keys.add(k);
      if (k === 'enter' || k === 'x' || k === 'arrowup') this.itemTap = true; if (k === 'h') this.onHorn(); if (k === 'escape' || k === 'p') onPause(); this.paint();
    });
    window.addEventListener('keyup', e => { this.keys.delete(e.key.toLowerCase()); if (this.live) this.paint(); });
    window.addEventListener('blur', () => this.release());
  }
  setStyle(s) { this.style = s; $('steer').hidden = s === 'slide'; $('slide').hidden = s !== 'slide'; }
  start(live) { this.live = live; this.release(); }
  release() { this.fingers.clear(); this.keys.clear(); this.itemTap = false; this.paint(); }
  press(e) {
    const x = e.clientX, y = e.clientY, f = { x, y, x0: x, zone: 'steer' };
    const [ax, ay, ar] = centre($('kR')), onArrow = this.style !== 'slide' && x < ax + ar + 10 && y > ay - ar - 14; // on slim phones the arrow reaches past the middle
    if (x > innerWidth * 0.5 && !onArrow) {
      let best = 1e9;
      for (const [zone, id] of [['drift', 'kDrift'], ['item', 'kItem'], ['horn', 'kHorn']]) { const [a, b, r] = centre($(id)), d = Math.hypot(a - x, b - y) - r; if (d < best) { best = d; f.zone = zone; } }
      if (f.zone === 'item') this.itemTap = true; if (f.zone === 'horn') this.onHorn();
    }
    this.fingers.set(e.pointerId, f); this.paint();
  }
  steerOf(f) {
    if (this.style === 'slide') { const v = (f.x - f.x0) / SLIDE; return Math.abs(v) < 0.08 ? 0 : Math.max(-1, Math.min(1, v)); }
    const [a] = centre($('kL')), [b] = centre($('kR')); return f.x < (a + b) / 2 ? -1 : 1;
  }
  read() { // one simulation step's worth of input
    let steer = 0, drift = false;
    for (const f of this.fingers.values()) { if (f.zone === 'steer') steer = this.steerOf(f); if (f.zone === 'drift') drift = true; }
    const k = this.keys; if (k.has('arrowleft') || k.has('a')) steer = -1; if (k.has('arrowright') || k.has('d')) steer = k.has('arrowleft') || k.has('a') ? 0 : 1;
    if (k.has(' ') || k.has('shift') || k.has('arrowdown') || k.has('s')) drift = true;
    const item = this.itemTap; this.itemTap = false;
    return { steer, drift, item };
  }
  paint() {
    const tap = this.itemTap, s = this.read(); this.itemTap = tap;
    $('kL').classList.toggle('down', s.steer < -0.1); $('kR').classList.toggle('down', s.steer > 0.1); $('kDrift').classList.toggle('down', s.drift);
    $('puck').style.transform = `translateX(${s.steer * 48}px)`;
  }
}
