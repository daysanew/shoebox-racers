// Every menu screen. Each function draws one screen into #ui; `app` does the real work.
import { TRACKS, SPEEDS } from './tracks.js';
import { PARTS, part } from './parts.js';
import { owns, give, trackOpen, medalFor, prizePool, newDriver, MAX_DRIVERS } from './store.js';
import { THEMES } from './themes.js';
import { UI } from './icons.js';
import { sfx, horns } from './audio.js';
import { clockText, suffix } from './run.js';
import { paintMat } from './paint.js';
import { encodeGhost } from './ghost.js';
import { isFull, canFull, installed, setFull } from './full.js';

const root = document.getElementById('ui');
const MEDALS = ['', 'Bronze', 'Silver', 'Gold', 'Platinum'];

// h('button.btn.go', {onclick}, 'text', child...) - text is always set as text, never as HTML
export function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  if (tag === 'button') e.type = 'button';
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'svg') e.innerHTML = v; else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'role') e[k] = v; else e.setAttribute(k, v);
  }
  for (const c of kids.flat(9)) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}
const show = (...nodes) => { root.replaceChildren(...nodes); return nodes[0]; };
export const clear = () => root.replaceChildren();
const tap = fn => e => { sfx.tap(); fn(e); }, goBack = fn => () => { sfx.back(); fn(); };
const coins = n => h('div.chip', { title: 'Coins' }, h('i.coin'), h('span', {}, String(n)));
const bar = (title, back, ...right) => h('div.bar', {}, back && h('button.round', { svg: UI.back, 'aria-label': 'Back', onclick: goBack(back) }), h('h2', {}, title), right);
const medal = m => h(`span.medal.m${m}`, { title: m ? MEDALS[m] + ' medal' : 'No medal yet' }, m ? '★' : '–');

// ---------- full screen ----------
const flipFull = app => { const on = !isFull(); app.data.settings.full = on; app.save(); setFull(on); };
export function syncFull(on) {
  for (const e of root.querySelectorAll('[data-full]')) if (e.dataset.full === 'switch') e.setAttribute('aria-checked', String(on)); else { e.innerHTML = on ? UI.small : UI.full; e.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); }
}
const fullButton = (app, back) => !installed && h('button.round', { 'data-full': 'icon', svg: isFull() ? UI.small : UI.full, 'aria-label': isFull() ? 'Leave full screen' : 'Full screen', onclick: tap(() => canFull ? flipFull(app) : homeScreen(back)) });
const fullSwitch = app => canFull && !installed && h('button.switch', { 'data-full': 'switch', role: 'switch', 'aria-checked': String(isFull()), onclick: tap(() => flipFull(app)) }, h('span', {}, 'Full screen'));

function homeScreen(back) {
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Play full screen'), h('p', {}, 'This phone only does full screen from the home screen. It takes a minute, once:'),
    h('ol.steps', {}, h('li', {}, h('span', {}, 'Tap your browser’s Share button '), h('i', { svg: UI.share }), h('span', {}, '. It may be behind a ••• button.')), h('li', {}, 'Choose “Add to Home Screen”.'), h('li', {}, 'Open the game from its new icon.')),
    h('p.fine', {}, 'The new icon may start with an empty garage, so do this before winning lots of parts.'), h('button.btn.go', { style: 'font-size:22px', onclick: goBack(back) }, 'Got it'))));
}

function stage(app) {
  let last = null;
  const e = h('div.stage', { onpointerdown: ev => { last = ev.clientX; e.setPointerCapture?.(ev.pointerId); }, onpointermove: ev => { if (last !== null) { app.room.drag(ev.clientX - last); last = ev.clientX; } }, onpointerup: () => { last = null; }, onpointercancel: () => { last = null; } });
  app.stage = e; return e;
}

// back to the page with all the games. In the top bar on wide screens, above the Race button on slim ones, so the driver's name keeps its room
const gamesLink = where => h(`a.round.games.${where}`, { href: '../', svg: UI.games, 'aria-label': 'All games' });

export function title(app) {
  const d = app.driver;
  app.wear(d.car);
  show(h('div.screen.title', {},
    h('div.bar', {}, gamesLink('wide'), h('button.chip', { onclick: tap(() => drivers(app)) }, h('i.dot', { style: `background:${part('paint', d.car.paint).c}` }), h('span', {}, d.name)), h('div.gap'), coins(d.coins), fullButton(app, () => title(app)), h('button.round', { svg: UI.gear, 'aria-label': 'Settings', onclick: tap(() => settings(app, () => title(app))) })),
    h('h1.logo', {}, 'Shoebox', h('em', {}, 'Racers')),
    stage(app),
    h('div.menu', {}, gamesLink('slim'), h('button.btn.go', { onclick: tap(() => rooms(app, 'race')) }, 'Race!'), h('button.btn.green', { onclick: tap(() => garage(app)) }, 'Garage'), h('button.btn', { onclick: tap(() => rooms(app, 'trial')) }, 'Time Trial'))));
}

function trackPic(track) {
  const P = track.pos, xs = P.map(p => p[0]), zs = P.map(p => p[2]), x0 = Math.min(...xs) - 16, z0 = Math.min(...zs) - 16, w = Math.max(...xs) + 16 - x0, hh = Math.max(...zs) + 16 - z0, T = THEMES[track.id];
  const path = 'M' + P.filter((_, i) => i % 2 === 0).map(p => `${p[0].toFixed(0)} ${p[2].toFixed(0)}`).join('L') + 'Z', lip = T.lips[0].replace('*', ''), n = track.right[0], a = P[0];
  return `<svg viewBox="${x0} ${z0} ${w} ${hh}" aria-hidden="true"><g fill="none" stroke-linejoin="round"><path d="${path}" stroke="rgba(0,0,0,.25)" stroke-width="21" transform="translate(0 5)"/><path d="${path}" stroke="${lip}" stroke-width="20"/><path d="${path}" stroke="${T.road.base}" stroke-width="14"/><path d="${path}" stroke="${T.road.line}" stroke-width="1.500" stroke-dasharray="7 7"/><path d="M${a[0] - n[0] * 9} ${a[2] - n[2] * 9}L${a[0] + n[0] * 9} ${a[2] + n[2] * 9}" stroke="#fff" stroke-width="6"/></g></svg>`;
}
const PIC_BG = { playroom: '#5aa6a0', kitchen: '#f6d9cf', garden: '#69b544', sandbox: '#efcf90', tree: '#8a5330', night: '#2a2358' };

export function rooms(app, mode) {
  const d = app.driver; app.stage = null; let pick = trackOpen(d, d.track) ? d.track : 0;
  const cards = TRACKS.map((t, i) => {
    const open = trackOpen(d, i), best = d.best[t.id] || {}, tr = d.trials[t.id];
    const marks = mode === 'race' ? SPEEDS.filter(s => best[s.id]).map(s => h('span.mark' + (best[s.id] === 1 ? '.first' : ''), {}, `${s.name} ${best[s.id]}${suffix(best[s.id])}`)) : [medal(tr ? medalFor(t, tr.time) : 0), h('span.mark', {}, tr ? 'Best ' + clockText(tr.time) : 'No time yet')];
    return h('button.room', { onclick: () => { if (i !== pick) { sfx.tap(); choose(i, true); } } },
      h('div.pic', { style: `background:${PIC_BG[t.id]}`, svg: trackPic(app.track(i)) }), h('h3', {}, t.name), h('p', {}, `${t.blurb} ${t.laps} laps.`), h('div.marks', {}, marks.length ? marks : h('span.mark', {}, 'Not raced yet')),
      !open && h('div.lock', {}, `Finish in the top 3 at ${TRACKS[i - 1].name} to open this room`));
  });
  const list = h('div.rooms', {}, cards), go = h('button.btn.go', { onclick: () => { if (!trackOpen(d, pick)) return sfx.nope(); sfx.go(); app.start({ trackIndex: pick, mode, speed: d.speed }); } }, 'Go!');
  const speeds = h('div.pick', { role: 'group', 'aria-label': 'Speed' }), helper = h('button.switch', { role: 'switch', onclick: tap(() => { const k = mode === 'trial' ? 'trial' : d.speed; d.helper[k] = !d.helper[k]; app.save(); paint(); }) }, h('span', {}, 'Steering helper', h('small', {}, 'Keeps the car on the road')));
  const paint = () => {
    speeds.replaceChildren(...SPEEDS.map(s => h('button', { 'aria-pressed': String(d.speed === s.id), onclick: tap(() => { d.speed = s.id; app.save(); paint(); }) }, s.name)));
    helper.setAttribute('aria-checked', String(!!d.helper[mode === 'trial' ? 'trial' : d.speed]));
  };
  const choose = (i, scroll) => { pick = i; cards.forEach((c, j) => c.classList.toggle('on', j === i)); go.disabled = !trackOpen(d, i); if (trackOpen(d, i)) { d.track = i; app.save(); } if (scroll) cards[i].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); };
  let quiet = 0; list.addEventListener('scroll', () => { clearTimeout(quiet); quiet = setTimeout(() => { const mid = list.getBoundingClientRect().left + list.clientWidth / 2; let b = 0, bd = 1e9; cards.forEach((c, i) => { const r = c.getBoundingClientRect(), q = Math.abs(r.left + r.width / 2 - mid); if (q < bd) { bd = q; b = i; } }); if (b !== pick) choose(b); }, 90); }, { passive: true });
  show(h('div.screen', {}, bar(mode === 'race' ? 'Pick a room' : 'Time Trial', () => title(app), coins(d.coins)), list, h('div.foot', {}, mode === 'race' && speeds, helper, go)));
  paint(); choose(pick); cards[pick].scrollIntoView({ inline: 'center', block: 'nearest' });
}

// ---------- garage ----------
const TABS = ['body', 'paint', 'pattern', 'trim', 'number', 'wheels', 'topper', 'back', 'trail', 'horn'];
const TAB_NAME = { body: 'Body', paint: 'Paint', trim: 'Trim', pattern: 'Pattern', number: 'Number', wheels: 'Wheels', topper: 'Roof', back: 'Back', trail: 'Trail', horn: 'Horn' };
const TRAIL_PIC = { smoke: ['#fff', '#dfe6ee', '●'], stars: ['#ffc02e', '#ffe14d', '★'], bubbles: ['#7fd4f5', '#b7a0f0', '○'], hearts: ['#ff4b7d', '#ff8ab0', '♥'], confetti: ['#3ad0ff', '#ff4b6b', '■'], fire: ['#ff5a1e', '#ffb02e', '▲'], rainbow: ['#ff4b6b', '#7a35c9', '◗'] };

function pictureOf(app, slot, p, cfg, done) {
  if (slot === 'paint' || slot === 'trim') { const c = part('paint', p.id), bg = p.id === 'rainbow' ? 'linear-gradient(90deg,#ff4b4b,#ffd02e,#4bd964,#3ab0ff,#b06aff)' : c.metal ? `linear-gradient(160deg,#fff,${c.c} 45%,#8a7a5a 60%,${c.c})` : c.c; return h('div.sw', { style: `background:${bg}` }); }
  if (slot === 'pattern') { const c = h('canvas', { width: 128, height: 116 }), src = paintMat({ ...cfg, pattern: p.id }).map.image; c.getContext('2d').drawImage(src, 40, 0, 282, 256, 0, 0, 128, 116); return c; }
  if (slot === 'horn') return h('div.sw', { svg: UI.horn, style: 'box-shadow:none;width:52px;height:52px' });
  if (slot === 'trail') { const [a, b, s] = TRAIL_PIC[p.id]; return h('div.sw', { style: 'background:#5b4636;display:flex;align-items:center;justify-content:center;gap:2px;font-size:24px;line-height:1' }, h('span', { style: `color:${a};font-size:15px` }, s), h('span', { style: `color:${b};font-size:22px` }, s), h('span', { style: `color:${a};font-size:30px` }, s)); }
  if (p.id === 'none') return h('div.sw', { style: 'background:repeating-linear-gradient(45deg,#e4d2ab 0 7px,#f4e6c8 7px 14px);box-shadow:none' });
  const img = h('img', { alt: '' }); app.photo(slot, p.id, cfg, url => { img.src = url; done?.(url); }); return img;
}

export function garage(app, startTab = 'body') {
  const d = app.driver; let tab = startTab, trying = null; // trying = {slot, part} on the car but not owned
  const tabs = h('div.tabs', { role: 'group', 'aria-label': 'Part of the car' }), parts = h('div.parts'), buy = h('div.buy'), purse = coins(d.coins), box = h('div.side', {}, tabs, parts, buy);
  const wear = pop => app.wear(trying ? { ...d.car, [trying.slot]: trying.part.id } : d.car, pop);
  const drawBuy = () => {
    purse.lastChild.textContent = String(d.coins);
    if (!trying) { buy.replaceChildren(h('p', {}, tab === 'number' ? 'What number is your car?' : 'Tap a part to try it on.')); return; }
    const { slot, part: p } = trying;
    if (p.goal) buy.replaceChildren(h('p', {}, `${p.name}: ${p.how}.`));
    else buy.replaceChildren(h('p', {}, d.coins >= p.cost ? `Keep the ${p.name}?` : `${p.name}: ${p.cost - d.coins} more coins to go. Winning a race might get it for free!`), h('button.btn.yellow', { disabled: d.coins < p.cost, onclick: () => { if (d.coins < p.cost) return sfx.nope(); d.coins -= p.cost; give(d, slot, p); d.car[slot] = p.id; trying = null; app.save(); sfx.buy(); wear(true); draw(); } }, h('i.coin'), String(p.cost)));
  };
  const drawParts = () => {
    if (tab === 'number') {
      let typed = '';
      const put = n => { d.car.num = n; app.save(); wear(); };
      parts.replaceChildren(); parts.style.display = 'none'; pad.style.display = ''; pad.replaceChildren(...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => h('button.btn.plain', { onclick: () => { sfx.fit(); typed = typed.length >= 2 ? String(n) : typed + n; put(Number(typed)); } }, String(n))), h('button.btn.plain.wide', { onclick: tap(() => { typed = ''; put(-1); }) }, 'No number')); return;
    }
    parts.style.display = ''; pad.style.display = 'none';
    parts.replaceChildren(...PARTS[tab].map(p => {
      const mine = owns(d, tab, p), on = trying?.slot === tab ? trying.part === p : d.car[tab] === p.id;
      return h('button.part' + (on ? '.on' : '') + (mine ? '' : '.locked'), { 'aria-label': p.name + (mine ? '' : p.goal ? `, locked. ${p.how}` : `, ${p.cost} coins`), onclick: () => {
        if (mine) { d.car[tab] = p.id; trying = null; app.save(); } else trying = { slot: tab, part: p };
        if (tab === 'horn') horns[p.id](); else sfx.fit();
        wear(true); if (tab === 'trail') app.room.showTrail(); const y = parts.scrollTop; drawParts(); parts.scrollTop = y; drawBuy();
      } }, pictureOf(app, tab, p, d.car), h('span', {}, p.name), !mine && (p.goal ? h('span.tag.win', {}, '★') : h('span.tag', {}, h('i.coin'), String(p.cost))));
    }));
  };
  const pad = h('div.numpad', { style: 'display:none' }); parts.after(pad);
  const draw = () => {
    tabs.replaceChildren(...TABS.map(t => h('button', { 'aria-pressed': String(t === tab), onclick: tap(() => { tab = t; trying = null; wear(); const x = tabs.scrollLeft; draw(); tabs.scrollLeft = x; tabs.querySelector('[aria-pressed=true]').scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); parts.scrollTop = 0; }) }, TAB_NAME[t])));
    drawParts(); drawBuy();
  };
  show(h('div.screen.garage', {}, bar('Garage', () => title(app), purse), stage(app), box)); draw(); wear();
}

// ---------- after a race ----------
const partFace = (app, slot, p, cfg) => { const e = pictureOf(app, slot, p, { ...cfg, [slot]: p.id }); e.classList.add('won'); return e; };

export function results(app, r) {
  app.stage = null; const d = app.driver, prize = r.place === 1 && prizePool(d).length > 0, next = r.trackIndex + 1;
  const canNext = TRACKS[next] && trackOpen(d, next);
  const after = () => r.goals.length ? unlocked(app, r.goals, () => results(app, { ...r, goals: [], claimed: true })) : null;
  show(h('div.screen.dim', {}, h('div.sheet', {},
    h('h2', {}, ['You won!', 'Second place!', 'Third place!'][r.place - 1] || `You came ${r.place}${suffix(r.place)}`),
    h('ol.order', {}, r.table.map(x => h('li' + (x.isPlayer ? '.me' : ''), {}, h('b', {}, String(x.place)), h('i.dot', { style: `background:${part('paint', x.car.config.paint).c}` }), h('span', {}, x.name), h('time', {}, clockText(x.time))))),
    h('div.earned', {}, h('i.coin'), `+${r.pay}`),
    r.opened && h('p', {}, h('b', {}, `New room open: ${r.opened}!`)),
    r.place > 3 && h('p.fine', {}, d.speed === 'easy' ? 'Aim for boxes and arrows on the road. They make you faster!' : 'Hold DRIFT through the bends and let go for a boost.'),
    prize && !r.claimed ? h('button.btn.go', { onclick: tap(() => prizes(app, () => after() || results(app, { ...r, claimed: true }))) }, 'Open your prize!')
      : r.goals.length ? h('button.btn.go', { onclick: tap(after) }, 'Special part!')
        : [h('div.row', {}, h('button.btn', { onclick: tap(() => app.start(r)) }, 'Race again'), canNext ? h('button.btn.go', { style: 'font-size:20px;padding:15px 12px 17px', onclick: tap(() => { d.track = next; app.start({ ...r, trackIndex: next }); }) }, 'Next room') : null), h('div.row', {}, h('button.btn.green', { onclick: tap(() => app.home('garage')) }, 'Garage'), h('button.btn.plain', { onclick: tap(() => app.home('rooms')) }, 'Rooms'))])));
}

function prizes(app, done) {
  const d = app.driver, pool = prizePool(d).sort(() => Math.random() - 0.5).slice(0, 3); sfx.shake();
  const open = i => { const w = pool[i % pool.length]; give(d, w.slot, w.part); app.save(); reveal(app, w, 'You got', done); };
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Pick a shoebox!'), h('p', {}, 'There is a new car part inside.'), h('div.boxes', { style: 'padding:22px 0' }, ['#e3262e', '#1767d8', '#1f9d49'].map((c, i) => h('button.shoebox', { style: `--c:${c}`, 'aria-label': 'Box ' + (i + 1), onclick: () => open(i) }, h('i'), h('span', {}, '?')))))));
}
function reveal(app, w, lead, done) {
  const d = app.driver; sfx.prize(); if (w.slot === 'horn') setTimeout(() => horns[w.part.id]?.(), 700);
  const kind = { body: 'a new car', paint: 'new paint', pattern: 'a new pattern', wheels: 'new wheels', topper: 'something for the roof', back: 'something for the back', trail: 'a new boost trail', horn: 'a new horn' }[w.slot];
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('p', {}, `${lead} ${kind}:`), partFace(app, w.slot, w.part, d.car), h('h2', {}, w.part.name), h('button.btn.go', { onclick: () => { d.car[w.slot] = w.part.id; app.save(); sfx.fit(); done(); } }, 'Put it on!'), h('button.btn.plain', { onclick: goBack(done) }, 'Keep it for later'))));
}
function unlocked(app, list, done) { const [w, ...rest] = list; reveal(app, w, `${w.part.how}: done! You earned`, () => rest.length ? unlocked(app, rest, done) : done()); return true; }

export function trialResults(app, r) {
  app.stage = null; const t = TRACKS[r.trackIndex], m = medalFor(t, r.time), d = app.driver;
  const link = () => share(app, r), beat = r.ghost && r.time < r.ghost.time;
  show(h('div.screen.dim', {}, h('div.sheet', {},
    h('h2', {}, r.rival ? (beat ? `You beat ${r.ghost.name}!` : `${r.ghost.name} is still faster`) : r.record ? 'New best time!' : m ? MEDALS[m] + ' medal!' : 'Finished!'),
    h('div.bigtime', {}, clockText(r.time)),
    r.ghost ? h('p', {}, `${r.rival ? r.ghost.name : 'Best'}: ${clockText(r.ghost.time)} (${beat ? '−' : '+'}${Math.abs(r.time - r.ghost.time).toFixed(2)})`) : h('p', {}, t.name),
    h('div.goals', {}, t.medals.map((g, i) => h('div' + (r.time <= g ? '.got' : ''), {}, medal(i + 1), clockText(g)))),
    r.pay > 0 && h('div.earned', {}, h('i.coin'), `+${r.pay}`),
    r.goals.length ? h('button.btn.go', { onclick: tap(() => unlocked(app, r.goals, () => trialResults(app, { ...r, goals: [] }))) }, 'Special part!') : [
      h('button.btn.go', { style: 'font-size:22px', onclick: tap(link) }, r.rival && beat ? 'Send it back!' : 'Challenge someone'),
      h('div.row', {}, h('button.btn', { onclick: tap(() => app.start(r)) }, 'Try again'), h('button.btn.plain', { onclick: tap(() => app.home('trial')) }, 'Rooms'))],
    h('p.fine', {}, 'Challenge someone makes a link. Whoever opens it races your ghost.'))));
}

async function share(app, r) {
  const t = TRACKS[r.trackIndex], url = `${location.origin}${location.pathname}#g=${encodeGhost({ trackIndex: r.trackIndex, time: r.time, name: app.driver.name, config: app.driver.car, frames: r.frames })}`, text = `Can you beat ${clockText(r.time)} on ${t.name}?`;
  if (navigator.share) { try { await navigator.share({ title: 'Shoebox Racers', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const box = h('input.link', { value: url, readOnly: true, 'aria-label': 'Challenge link', onfocus: e => e.target.select() }), note = h('p', {}, 'Copy this link and send it.');
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Challenge link'), note, box, h('button.btn', { onclick: async () => { try { await navigator.clipboard.writeText(url); note.textContent = 'Copied! Paste it into a message.'; sfx.buy(); } catch { box.focus(); box.select(); note.textContent = 'Press and hold the link to copy it.'; } } }, 'Copy link'), h('button.btn.plain', { onclick: goBack(() => trialResults(app, r)) }, 'Back'))));
}

export function challenge(app, g) {
  app.stage = null; const t = TRACKS[g.trackIndex]; app.wear(g.config);
  show(h('div.screen', {}, bar('You are challenged!', () => title(app)), stage(app), h('div.sheet', { style: 'margin:0 auto;flex:none' }, h('h2', {}, `Beat ${g.name}`), h('div.bigtime', {}, clockText(g.time)), h('p', {}, `${t.name}, ${t.laps} laps. Their ghost car races beside you.`), h('button.btn.go', { onclick: () => { sfx.go(); app.start({ trackIndex: g.trackIndex, mode: 'trial', speed: 'medium', ghost: g, rival: true }); } }, 'Race!'))));
}

// ---------- drivers, settings, pause ----------
export function drivers(app) {
  const S = app.data; app.stage = null;
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, "Who's driving?"), h('p.fine', {}, 'Each driver has their own garage, coins and medals.'),
    h('div.people', {}, S.drivers.map((d, i) => h('div.person' + (i === S.current ? '.on' : ''), {}, h('i.dot', { style: `background:${part('paint', d.car.paint).c};width:30px;height:30px` }), h('input', { value: d.name, maxLength: 12, 'aria-label': `Name of driver ${i + 1}`, enterKeyHint: 'done', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') e.target.blur(); }, onchange: e => { d.name = e.target.value.trim().slice(0, 12) || 'Driver ' + (i + 1); e.target.value = d.name; app.save(); } }), h('button.btn.green', { onclick: tap(() => { S.current = i; app.save(); title(app); }) }, 'Drive')))),
    S.drivers.length < MAX_DRIVERS && h('button.btn', { onclick: tap(() => { S.drivers.push(newDriver(S.drivers.length)); app.save(); drivers(app); }) }, 'Add a driver'), h('button.btn.plain', { onclick: goBack(() => title(app)) }, 'Done'))));
}

const toggles = app => { const S = app.data.settings, make = (key, label, small, on = () => S[key], set = () => { S[key] = !S[key]; }) => { const b = h('button.switch', { role: 'switch', 'aria-checked': String(!!on()), onclick: () => { set(); app.save(); app.applySettings(); b.setAttribute('aria-checked', String(!!on())); sfx.tap(); } }, h('span', {}, label, small && h('small', {}, small))); return b; };
  return h('div.toggles', {}, fullSwitch(app), make('sound', 'Sounds'), make('music', 'Music'), make('steer', 'Slide to steer', 'Slide your thumb instead of pressing arrows', () => S.steer === 'slide', () => { S.steer = S.steer === 'slide' ? 'buttons' : 'slide'; })); };

export function settings(app, back) {
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Settings'), toggles(app), h('p.fine', {}, 'Tip: “Add to Home Screen” in your browser’s menu gives the game its own icon. It works with no internet too. Everything is saved on this phone only.'), h('button.btn.go', { style: 'font-size:22px', onclick: goBack(back) }, 'Done'))));
}
export function paused(app) {
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Paused'), h('button.btn.go', { onclick: tap(() => app.resume()) }, 'Keep racing'), h('div.row', {}, h('button.btn', { onclick: tap(() => app.start(app.last)) }, 'Start again'), h('button.btn.plain', { onclick: tap(() => app.home(app.last.mode === 'trial' ? 'trial' : 'rooms')) }, 'Quit')), toggles(app))));
}
