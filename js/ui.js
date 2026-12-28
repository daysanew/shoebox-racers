// Every menu screen. Each function draws one screen into #ui; `app` does the real work.
import { TRACKS, SPEEDS, CUPS, BACK, trackDef } from './tracks.js';
import { PARTS, part } from './parts.js';
import { owns, give, trackOpen, roomsToGo, medalFor, cupOpen, prizePool, prizesWaiting, newDriver, facts, MAX_DRIVERS } from './store.js';
import { startCup } from './cups.js';
import { STICKERS } from './stickers.js';
import { THEMES } from './themes.js';
import { UI, ART } from './icons.js';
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
const sticker = (s, got = true) => h('i.sticker' + (got ? '' : '.todo'), { style: `--c:${s.c}`, svg: ART[s.art] });
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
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

// prizes won but not opened yet
const prizeButton = (app, where, back) => prizesWaiting(app.driver) > 0 && h(`button.gift.${where}`, { 'aria-label': `Open a prize (${prizesWaiting(app.driver)} waiting)`, onclick: tap(() => prizes(app, back)) }, h('i.shoebox', { style: '--c:#e3262e' }, h('i'), h('span', {}, String(prizesWaiting(app.driver)))));

export function title(app) {
  const d = app.driver, again = () => title(app);
  app.wear(d.car);
  show(h('div.screen.title', {},
    h('div.bar', {}, gamesLink('wide'), h('button.chip', { onclick: tap(() => drivers(app)) }, h('i.dot', { style: `background:${part('paint', d.car.paint).c}` }), h('span', {}, d.name)), h('div.gap'), prizeButton(app, 'wide', again), coins(d.coins), fullButton(app, again), h('button.round', { svg: UI.gear, 'aria-label': 'Settings', onclick: tap(() => settings(app, again)) })),
    h('h1.logo', {}, 'Shoebox', h('em', {}, 'Racers')),
    stage(app),
    h('div.menu', {}, gamesLink('slim'), prizeButton(app, 'slim', again), h('button.btn.go', { onclick: tap(() => rooms(app, 'race')) }, 'Race!'),
      h('button.btn.red', { onclick: tap(() => cups(app)) }, 'Cups'), h('button.btn', { onclick: tap(() => rooms(app, 'trial')) }, 'Time Trial'),
      h('button.btn.green', { onclick: tap(() => garage(app)) }, 'Garage'), h('button.btn.purple', { onclick: tap(() => stickers(app)) }, 'Stickers'))));
}

function trackPic(track, back) {
  const P = track.pos, xs = P.map(p => p[0]), zs = P.map(p => p[2]), x0 = Math.min(...xs) - 16, z0 = Math.min(...zs) - 16, w = Math.max(...xs) + 16 - x0, hh = Math.max(...zs) + 16 - z0, T = THEMES[track.id];
  const path = 'M' + P.filter((_, i) => i % 2 === 0).map(p => `${p[0].toFixed(0)} ${p[2].toFixed(0)}`).join('L') + 'Z', lip = T.lips[0].replace('*', ''), a = P[0], b = P[4], turn = Math.atan2(b[2] - a[2], b[0] - a[0]) * 180 / Math.PI + (back ? 180 : 0);
  return `<svg viewBox="${x0} ${z0} ${w} ${hh}" aria-hidden="true"><g fill="none" stroke-linejoin="round"><path d="${path}" stroke="rgba(0,0,0,.25)" stroke-width="21" transform="translate(0 5)"/><path d="${path}" stroke="${lip}" stroke-width="20"/><path d="${path}" stroke="${T.road.base}" stroke-width="14"/><path d="${path}" stroke="${T.road.line}" stroke-width="1.500" stroke-dasharray="7 7"/><path d="M-9 -13L15 0L-9 13Z" fill="${back ? '#ffc91f' : '#fff'}" stroke="#2b1d14" stroke-width="4" transform="translate(${a[0]} ${a[2]}) rotate(${turn})"/></g></svg>`;
}
const PIC_BG = { playroom: '#5aa6a0', kitchen: '#f6d9cf', garden: '#69b544', sandbox: '#efcf90', tree: '#8a5330', night: '#2a2358', bath: '#bfe4ea', snow: '#e4eff8', desk: '#fff3cf', attic: '#59413a', work: '#a9aeb3', space: '#4a4470' };

// A row of cards to swipe through; whichever is in the middle is picked.
function carousel(onPick) {
  let cards = [], pick = 0, quiet = 0; const row = h('div.rooms');
  const mark = i => { pick = i; cards.forEach((c, j) => c.classList.toggle('on', j === i)); onPick(i); };
  const go = (i, smooth) => { mark(i); cards[i].scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', inline: 'center', block: 'nearest' }); };
  row.addEventListener('scroll', () => { clearTimeout(quiet); quiet = setTimeout(() => { const mid = row.getBoundingClientRect().left + row.clientWidth / 2; let b = 0, bd = 1e9; cards.forEach((c, i) => { const r = c.getBoundingClientRect(), q = Math.abs(r.left + r.width / 2 - mid); if (q < bd) { bd = q; b = i; } }); if (b !== pick) mark(b); }, 90); }, { passive: true });
  return { row, go, fill(list) { cards = list; list.forEach((c, i) => c.addEventListener('click', () => { if (i !== pick) { sfx.tap(); go(i, true); } })); row.replaceChildren(...list); } };
}
function speedPick(d, pressed, choose) { return SPEEDS.map(s => h('button', { 'aria-pressed': String(pressed === s.id), onclick: tap(() => choose(s.id)) }, s.name)); }
function helperSwitch(app, key) {
  const d = app.driver, b = h('button.switch', { role: 'switch', onclick: tap(() => { d.helper[key()] = !d.helper[key()]; app.save(); b.sync(); }) }, h('span', {}, 'Steering helper', h('small', {}, 'Keeps the car on the road')));
  b.sync = () => b.setAttribute('aria-checked', String(!!d.helper[key()])); return b;
}
const places = best => SPEEDS.filter(s => best?.[s.id]).map(s => h('span.mark' + (best[s.id] === 1 ? '.first' : ''), {}, `${s.name} ${best[s.id]}${suffix(best[s.id])}`));

export function rooms(app, mode) {
  const d = app.driver, race = mode === 'race'; app.stage = null;
  let base = trackOpen(d, d.track) && d.track >= BACK ? BACK : 0, pick = 0;
  const whyShut = i => { if (i >= BACK) return `Win ${TRACKS[i - BACK].name} to race it backwards`; const n = roomsToGo(d, i); return trackOpen(d, i - 1) ? `Finish in the top 3 at ${TRACKS[i - 1].name} to open this room` : `Finish in the top 3 in ${n} more room${n === 1 ? '' : 's'} to open this one`; };
  const card = i => {
    const t = trackDef(i), tr = d.trials[t.id], marks = race ? places(d.best[t.id]) : [medal(tr ? medalFor(t, tr.time) : 0), h('span.mark', {}, tr ? 'Best ' + clockText(tr.time) : 'No time yet')];
    return h('button.room', {}, h('div.pic', { style: `background:${PIC_BG[t.theme]}`, svg: trackPic(app.track(i % BACK), t.back) }), h('h3', {}, t.short), h('p', {}, t.back ? `The other way round! ${t.laps} laps.` : `${t.blurb} ${t.laps} laps.`), h('div.marks', {}, marks.length ? marks : h('span.mark', {}, 'Not raced yet')), !trackOpen(d, i) && h('div.lock', {}, whyShut(i)));
  };
  const go = h('button.btn.go', { onclick: () => { if (!trackOpen(d, pick)) return sfx.nope(); sfx.go(); app.start({ trackIndex: pick, mode, speed: d.speed }); } }, 'Go!');
  const wheel = carousel(n => { pick = base + n; go.disabled = !trackOpen(d, pick); if (!go.disabled) { d.track = pick; app.save(); } });
  const speeds = h('div.pick', { role: 'group', 'aria-label': 'Speed' }), helper = helperSwitch(app, () => race ? d.speed : 'trial');
  const flip = h('button.chip.flip', { onclick: tap(() => { const n = pick - base; base = base ? 0 : BACK; draw(n); }) }, h('i', { svg: UI.flip }), h('span', {}, 'Backwards'));
  const paint = () => { speeds.replaceChildren(...speedPick(d, d.speed, id => { d.speed = id; app.save(); paint(); })); helper.sync(); };
  const draw = n => { flip.setAttribute('aria-pressed', String(base > 0)); wheel.fill(TRACKS.map((_, i) => card(base + i))); wheel.go(n); };
  show(h('div.screen', {}, bar(race ? 'Rooms' : 'Time Trial', () => title(app), flip), wheel.row, h('div.foot', {}, race && speeds, helper, go)));
  paint(); draw(trackOpen(d, d.track) ? d.track - base : 0);
}

// ---------- cups ----------
const trophy = c => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#2b1d14" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M26 20H10c0 20 6 30 20 31M74 20h16c0 20-6 30-20 31" fill="none" stroke-width="7"/><path d="M24 10h52v24c0 20-11 32-26 32S24 54 24 34z" fill="${c}"/><path d="M34 18v17c0 9 3 15 7 19" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="6"/><path d="M50 66v11" stroke-width="9"/><path d="M30 77h40v13H30z" fill="#a87a44"/></g></svg>`;
const PLACE_C = ['#ffc52e', '#d3dce4', '#d58a4a'];

export function cups(app) {
  const d = app.driver; app.stage = null; let pick = Math.max(0, CUPS.findIndex(c => c.id === d.cup?.id));
  const card = c => {
    const on = d.cup?.id === c.id && d.cup, won = d.cups[c.id];
    return h('button.room.cupcard', {}, h('div.pic', { style: `background:${c.c}` }, h('div.trophy', { svg: trophy(Object.values(won || {}).includes(1) ? PLACE_C[0] : '#efe3cb') }), h('div.minis', {}, c.rooms.map(i => h('span', { style: `background:${PIC_BG[trackDef(i).theme]}`, svg: trackPic(app.track(i % BACK), i >= BACK) })))),
      h('h3', {}, c.name), h('p', {}, list(c.rooms.map(i => trackDef(i).short)) + '.'), h('div.marks', {}, on ? h('span.mark.first', {}, `Race ${on.at + 1} of ${c.rooms.length} is next. You have ${on.points['*']} points`) : won ? places(won) : h('span.mark', {}, 'Not won yet')),
      !cupOpen(d, c) && h('div.lock', {}, c.last ? 'Win the other four cups to open this one' : `Open ${list(c.rooms.filter(i => !trackOpen(d, i)).map(i => trackDef(i).short))} to race this cup`));
  };
  const begin = () => { sfx.go(); if (d.cup?.id !== CUPS[pick].id) startCup(d, CUPS[pick].id, d.speed); app.save(); app.start({ mode: 'race', cup: true }); };
  const go = h('button.btn.go', { onclick: () => {
    if (!cupOpen(d, CUPS[pick])) return sfx.nope();
    if (!d.cup || d.cup.id === CUPS[pick].id) return begin();
    sfx.tap(); const old = CUPS.find(c => c.id === d.cup.id);
    show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, `Stop the ${old.name}?`), h('p', {}, `You are part way through it. Starting the ${CUPS[pick].name} puts those points back in the box.`), h('button.btn.go', { style: 'font-size:22px', onclick: begin }, `Start the ${CUPS[pick].name}`), h('button.btn.plain', { onclick: goBack(() => cups(app)) }, 'Go back'))));
  } }), over = h('button.btn.plain', { onclick: tap(() => { d.cup = null; app.save(); cups(app); }) }, 'Start over');
  const speeds = h('div.pick', { role: 'group', 'aria-label': 'Speed' }), helper = helperSwitch(app, () => d.cup?.id === CUPS[pick].id ? d.cup.speed : d.speed);
  const paint = () => {
    const on = d.cup?.id === CUPS[pick].id; go.textContent = on ? 'Carry on!' : 'Go!'; go.disabled = !cupOpen(d, CUPS[pick]); over.hidden = !on; speeds.hidden = on;
    speeds.replaceChildren(...speedPick(d, d.speed, id => { d.speed = id; app.save(); paint(); })); helper.sync();
  };
  const wheel = carousel(i => { pick = i; paint(); });
  show(h('div.screen', {}, bar('Cups', () => title(app), coins(d.coins)), wheel.row, h('div.foot', {}, speeds, over, helper, go)));
  wheel.fill(CUPS.map(card)); wheel.go(pick);
}

function cupTable(app, r) {
  const s = r.standings, c = CUPS.find(x => x.id === s.id), again = q => cupTable(app, { ...r, ...q }), prize = s.over && s.place === 1 && !r.cupClaimed && prizesWaiting(app.driver) > 0;
  if (s.over && s.place === 1 && !r.heard) { sfx.cup(); r = { ...r, heard: true }; }
  show(h('div.screen.dim', {}, h('div.sheet', {},
    s.over && s.place <= 3 && h('div.trophy.big', { svg: trophy(PLACE_C[s.place - 1]) }),
    h('h2', {}, !s.over ? c.name : s.place === 1 ? `You won the ${c.name}!` : s.place <= 3 ? `${['', 'Second', 'Third'][s.place - 1]} in the ${c.name}!` : `${s.place}${suffix(s.place)} in the ${c.name}`),
    !s.over && h('p', {}, `Race ${s.raced} of ${s.of} done. ${s.place === 1 ? 'You are in front!' : `You need ${s.table[0].points - s.table[s.place - 1].points || 1} points to catch ${s.table[0].name}.`}`),
    h('ol.order', {}, s.table.map((x, i) => h('li' + (x.isPlayer ? '.me' : ''), {}, h('b', {}, String(i + 1)), h('i.dot', { style: `background:${part('paint', x.paint).c}` }), h('span', {}, x.name), h('time', {}, `+${x.won}`), h('b.pts', {}, String(x.points))))),
    s.over && h('div.earned', {}, h('i.coin'), `+${s.pay}`),
    !s.over ? [h('button.btn.go', { onclick: tap(() => app.start({ mode: 'race', cup: true })) }, 'Next race'), h('button.btn.plain', { onclick: tap(() => app.home('cups')) }, 'Finish it later')]
      : prize ? h('button.btn.go', { onclick: tap(() => prizes(app, () => again({ cupClaimed: true, heard: true }))) }, 'Open your prize!')
        : h('div.row', {}, h('button.btn', { onclick: tap(() => app.home('cups')) }, 'Cups'), h('button.btn.green', { onclick: tap(() => app.home('garage')) }, 'Garage')))));
}

// ---------- stickers ----------
export function stickers(app) {
  const d = app.driver, f = facts(d); app.stage = null;
  const row = s => {
    const got = d.stickers.includes(s.id), have = s.goal > 1 && Math.min(s.goal, s.count ? d.stats[s.count] || 0 : s.have(f));
    return h('li' + (got ? '.got' : ''), {}, sticker(s, got), h('div', {}, h('h3', {}, s.name), h('p', {}, s.how), !got && s.goal > 1 && h('div.meter', { style: `--n:${have / s.goal}` }, `${have} of ${s.goal}`)), !got && h('span.worth', {}, h('i.coin'), String(s.pay)));
  };
  const sorted = [...STICKERS].sort((a, b) => d.stickers.includes(b.id) - d.stickers.includes(a.id));
  show(h('div.screen', {}, bar('Stickers', () => title(app), h('div.chip', {}, `${d.stickers.length} of ${STICKERS.length}`)), h('ul.book', {}, sorted.map(row))));
}
function newStickers(app, won, done) {
  sfx.sticker();
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, won.length > 1 ? `${won.length} new stickers!` : 'New sticker!'), h('ul.newones', {}, won.map(s => h('li', {}, sticker(s), h('div', {}, h('h3', {}, s.name), h('p', {}, s.how)), h('span.worth', {}, h('i.coin'), `+${s.pay}`)))), h('button.btn.go', { onclick: tap(done) }, 'Stick them in!'))));
}

// ---------- garage ----------
const TABS = ['body', 'paint', 'pattern', 'trim', 'number', 'wheels', 'topper', 'back', 'trail', 'horn'];
const TAB_NAME = { body: 'Body', paint: 'Paint', trim: 'Trim', pattern: 'Pattern', number: 'Number', wheels: 'Wheels', topper: 'Roof', back: 'Back', trail: 'Trail', horn: 'Horn' };
const TRAIL_PIC = { smoke: ['#fff', '#dfe6ee', '●'], stars: ['#ffc02e', '#ffe14d', '★'], bubbles: ['#7fd4f5', '#b7a0f0', '○'], hearts: ['#ff4b7d', '#ff8ab0', '♥'], confetti: ['#3ad0ff', '#ff4b6b', '■'], fire: ['#ff5a1e', '#ffb02e', '▲'], rainbow: ['#ff4b6b', '#7a35c9', '◗'], snow: ['#ffffff', '#bfe6ff', '✻'], notes: ['#ff5fa2', '#3ad0ff', '♫'], slime: ['#5dff3b', '#37d61f', '●'], bolts: ['#fff35a', '#7fe9ff', 'ϟ'], coins: ['#ffc52e', '#ffe07a', '◉'] };

function pictureOf(app, slot, p, cfg, done) {
  if (slot === 'paint' || slot === 'trim') { const c = part('paint', p.id), bg = p.id === 'rainbow' ? 'linear-gradient(90deg,#ff4b4b,#ffd02e,#4bd964,#3ab0ff,#b06aff)' : c.galaxy ? 'radial-gradient(circle at 25% 30%,#ff4fc8cc,transparent 45%),radial-gradient(circle at 75% 65%,#3a7dffcc,transparent 50%),radial-gradient(circle at 60% 25%,#fff 0 2px,transparent 3px),radial-gradient(circle at 30% 75%,#fff 0 2px,transparent 3px),#1b1147' : c.metal ? `linear-gradient(160deg,#fff,${c.c} 45%,#8a7a5a 60%,${c.c})` : c.c; return h('div.sw', { style: `background:${bg}` }); }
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

// What is still to be opened comes first, one big button at a time; then the way onwards.
function pending(app, r, again) {
  if (!r.claimed && r.place === 1 && prizesWaiting(app.driver)) return h('button.btn.go', { onclick: tap(() => prizes(app, () => again({ claimed: true }))) }, 'Open your prize!');
  if (r.stickers.length) return h('button.btn.go', { onclick: tap(() => newStickers(app, r.stickers, () => again({ stickers: [] }))) }, r.stickers.length > 1 ? 'New stickers!' : 'New sticker!');
  if (r.goals.length) return h('button.btn.go', { onclick: tap(() => unlocked(app, r.goals, () => again({ goals: [] }))) }, 'Special part!');
  return null;
}

export function results(app, r) {
  app.stage = null; const d = app.driver, next = r.trackIndex + 1, canNext = TRACKS[next % BACK] && trackOpen(d, next);
  show(h('div.screen.dim', {}, h('div.sheet', {},
    h('h2', {}, ['You won!', 'Second place!', 'Third place!'][r.place - 1] || `You came ${r.place}${suffix(r.place)}`),
    h('ol.order', {}, r.table.map(x => h('li' + (x.isPlayer ? '.me' : ''), {}, h('b', {}, String(x.place)), h('i.dot', { style: `background:${part('paint', x.car.config.paint).c}` }), h('span', {}, x.name), h('time', {}, clockText(x.time))))),
    h('div.earned', {}, h('i.coin'), `+${r.pay}`),
    r.opened.length > 0 && h('p', {}, h('b', {}, `New room${r.opened.length > 1 ? 's' : ''} open: ${list(r.opened)}!`)),
    r.backwards && h('p', {}, h('b', {}, 'Now you can race this room backwards!')),
    r.place > 3 && h('p.fine', {}, r.speed === 'easy' ? 'Aim for boxes and arrows on the road. They make you faster!' : 'Hold DRIFT through the bends and let go for a boost.'),
    pending(app, r, q => results(app, { ...r, ...q })) || (r.standings ? h('button.btn.go', { onclick: tap(() => cupTable(app, r)) }, r.standings.over ? 'Who won the cup?' : 'Cup points')
      : [h('div.row', {}, h('button.btn', { onclick: tap(() => app.start(r)) }, 'Race again'), canNext ? h('button.btn.go', { style: 'font-size:20px;padding:15px 12px 17px', onclick: tap(() => { d.track = next; app.start({ ...r, trackIndex: next }); }) }, 'Next room') : null), h('div.row', {}, h('button.btn.green', { onclick: tap(() => app.home('garage')) }, 'Garage'), h('button.btn.plain', { onclick: tap(() => app.home('rooms')) }, 'Rooms'))]))));
}

function prizes(app, done) {
  const d = app.driver, pool = prizePool(d).sort(() => Math.random() - 0.5).slice(0, 3); app.stage = null; sfx.shake();
  const open = i => { const w = pool[i % pool.length]; give(d, w.slot, w.part); d.prizes = Math.max(0, d.prizes - 1); app.save(); reveal(app, w, 'You got', done); };
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Pick a shoebox!'), h('p', {}, 'There is a new car part inside.'), h('div.boxes', { style: 'padding:22px 0' }, ['#e3262e', '#1767d8', '#1f9d49'].map((c, i) => h('button.shoebox', { style: `--c:${c}`, 'aria-label': 'Box ' + (i + 1), onclick: () => open(i) }, h('i'), h('span', {}, '?')))), h('button.btn.plain', { onclick: goBack(done) }, 'Open it later'))));
}
function reveal(app, w, lead, done) {
  const d = app.driver; sfx.prize(); if (w.slot === 'horn') setTimeout(() => horns[w.part.id]?.(), 700);
  const kind = { body: 'a new car', paint: 'new paint', pattern: 'a new pattern', wheels: 'new wheels', topper: 'something for the roof', back: 'something for the back', trail: 'a new boost trail', horn: 'a new horn' }[w.slot];
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('p', {}, `${lead} ${kind}:`), partFace(app, w.slot, w.part, d.car), h('h2', {}, w.part.name), h('button.btn.go', { onclick: () => { d.car[w.slot] = w.part.id; app.save(); sfx.fit(); done(); } }, 'Put it on!'), h('button.btn.plain', { onclick: goBack(done) }, 'Keep it for later'))));
}
function unlocked(app, list, done) { const [w, ...rest] = list; reveal(app, w, `${w.part.how}: done! You earned`, () => rest.length ? unlocked(app, rest, done) : done()); return true; }

export function trialResults(app, r) {
  app.stage = null; const t = trackDef(r.trackIndex), m = medalFor(t, r.time);
  const link = () => share(app, r), beat = r.ghost && r.time < r.ghost.time;
  show(h('div.screen.dim', {}, h('div.sheet', {},
    h('h2', {}, r.rival ? (beat ? `You beat ${r.ghost.name}!` : `${r.ghost.name} is still faster`) : r.record ? 'New best time!' : m ? MEDALS[m] + ' medal!' : 'Finished!'),
    h('div.bigtime', {}, clockText(r.time)),
    r.ghost ? h('p', {}, `${r.rival ? r.ghost.name : 'Best'}: ${clockText(r.ghost.time)} (${beat ? '−' : '+'}${Math.abs(r.time - r.ghost.time).toFixed(2)})`) : h('p', {}, t.name),
    h('div.goals', {}, t.medals.map((g, i) => h('div' + (r.time <= g ? '.got' : ''), {}, medal(i + 1), clockText(g)))),
    r.pay > 0 && h('div.earned', {}, h('i.coin'), `+${r.pay}`),
    pending(app, r, q => trialResults(app, { ...r, ...q })) || [
      h('button.btn.go', { style: 'font-size:22px', onclick: tap(link) }, r.rival && beat ? 'Send it back!' : 'Challenge someone'),
      h('div.row', {}, h('button.btn', { onclick: tap(() => app.start(r)) }, 'Try again'), h('button.btn.plain', { onclick: tap(() => app.home('trial')) }, 'Rooms'))],
    h('p.fine', {}, 'Challenge someone makes a link. Whoever opens it races your ghost.'))));
}

async function share(app, r) {
  const t = trackDef(r.trackIndex), url = `${location.origin}${location.pathname}#g=${encodeGhost({ trackIndex: r.trackIndex, time: r.time, name: app.driver.name, config: app.driver.car, frames: r.frames })}`, text = `Can you beat ${clockText(r.time)} on ${t.name}?`;
  if (navigator.share) { try { await navigator.share({ title: 'Shoebox Racers', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const box = h('input.link', { value: url, readOnly: true, 'aria-label': 'Challenge link', onfocus: e => e.target.select() }), note = h('p', {}, 'Copy this link and send it.');
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Challenge link'), note, box, h('button.btn', { onclick: async () => { try { await navigator.clipboard.writeText(url); note.textContent = 'Copied! Paste it into a message.'; sfx.buy(); } catch { box.focus(); box.select(); note.textContent = 'Press and hold the link to copy it.'; } } }, 'Copy link'), h('button.btn.plain', { onclick: goBack(() => trialResults(app, r)) }, 'Back'))));
}

export function challenge(app, g) {
  app.stage = null; const t = trackDef(g.trackIndex); app.wear(g.config);
  show(h('div.screen', {}, bar('You are challenged!', () => title(app)), stage(app), h('div.sheet', { style: 'margin:0 auto;flex:none' }, h('h2', {}, `Beat ${g.name}`), h('div.bigtime', {}, clockText(g.time)), h('p', {}, `${t.name}, ${t.laps} laps. Their ghost car races beside you.`), h('button.btn.go', { onclick: () => { sfx.go(); app.start({ trackIndex: g.trackIndex, mode: 'trial', speed: 'medium', ghost: g, rival: true }); } }, 'Race!'))));
}

// ---------- drivers, settings, pause ----------
export function drivers(app) {
  const S = app.data; app.stage = null;
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, "Who's driving?"), h('p.fine', {}, 'Each driver has their own garage, coins, stickers and cups.'),
    h('div.people', {}, S.drivers.map((d, i) => h('div.person' + (i === S.current ? '.on' : ''), {}, h('i.dot', { style: `background:${part('paint', d.car.paint).c};width:30px;height:30px` }), h('input', { value: d.name, maxLength: 12, 'aria-label': `Name of driver ${i + 1}`, enterKeyHint: 'done', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') e.target.blur(); }, onchange: e => { d.name = e.target.value.trim().slice(0, 12) || 'Driver ' + (i + 1); e.target.value = d.name; app.save(); } }), h('button.btn.green', { onclick: tap(() => { S.current = i; app.save(); title(app); }) }, 'Drive')))),
    S.drivers.length < MAX_DRIVERS && h('button.btn', { onclick: tap(() => { S.drivers.push(newDriver(S.drivers.length)); app.save(); drivers(app); }) }, 'Add a driver'), h('button.btn.plain', { onclick: goBack(() => title(app)) }, 'Done'))));
}

const toggles = app => { const S = app.data.settings, make = (key, label, small, on = () => S[key], set = () => { S[key] = !S[key]; }) => { const b = h('button.switch', { role: 'switch', 'aria-checked': String(!!on()), onclick: () => { set(); app.save(); app.applySettings(); b.setAttribute('aria-checked', String(!!on())); sfx.tap(); } }, h('span', {}, label, small && h('small', {}, small))); return b; };
  return h('div.toggles', {}, fullSwitch(app), make('sound', 'Sounds'), make('music', 'Music'), make('steer', 'Slide to steer', 'Slide your thumb instead of pressing arrows', () => S.steer === 'slide', () => { S.steer = S.steer === 'slide' ? 'buttons' : 'slide'; })); };

export function settings(app, back) {
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Settings'), toggles(app), h('p.fine', {}, 'Tip: “Add to Home Screen” in your browser’s menu gives the game its own icon. It works with no internet too. Everything is saved on this phone only.'), h('button.btn.go', { style: 'font-size:22px', onclick: goBack(back) }, 'Done'))));
}
export function paused(app) {
  show(h('div.screen.dim', {}, h('div.sheet', {}, h('h2', {}, 'Paused'), h('button.btn.go', { onclick: tap(() => app.resume()) }, 'Keep racing'), h('div.row', {}, h('button.btn', { onclick: tap(() => app.start(app.last)) }, 'Start again'), h('button.btn.plain', { onclick: tap(() => app.home(app.last.cup ? 'cups' : app.last.mode === 'trial' ? 'trial' : 'rooms')) }, 'Quit')), toggles(app))));
}
