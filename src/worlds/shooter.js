import { found, onMotion, scrub, setMotion, moving } from '../lib.js';
import './csbar.js';
import { DEAD, EMPTY, FIRST, HEAD, MISS, QUIT, RANKS, RECORD, next } from './insults.js';

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const range = $('.range'), view = $('.view'), menu = $('.menu'), title = $('#menu-title'), report = $('#report'), feed = $('.feed'), cross = $('.cross'), time = $('#time'), kills = $('#kills'), ammo = $('#ammo'), best = $('#best'), sens = $('#sens');
let game, mode = 'bots', drag = false;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private mode */ } return null; };
const showBest = () => { const b = store(`aim-${mode}`); best.textContent = b ? `Your best: ${b}` : next(FIRST); };

// The bots type in chat. They have a lot to say.
const talk = $('.talk');
let misses = 0, lastTalk = 0;
const someone = () => (mode === 'orbs' ? 'A circle' : next(CROWD));
const CROWD = ['Null', 'Memory Leak', 'Friday Deploy', 'undefined', 'Race Condition', 'Legacy Code'];
const chat = (who, text) => {
  if (performance.now() - lastTalk < 1300) return;
  lastTalk = performance.now();
  const row = document.createElement('li');
  row.append(Object.assign(document.createElement('b'), { textContent: who }), ` ${text}`);
  talk.append(row);
  while (talk.children.length > 3) talk.firstChild.remove();
  setTimeout(() => row.remove(), 4500);
};

const on = {
  sound: () => $('#fx-sound').checked,
  juice: () => $('#fx-juice').checked && moving(),
  ammo: (n) => { if (n < +ammo.textContent) misses++; ammo.textContent = n; if (misses >= 6) { misses = 0; chat(someone(), next(MISS)); } else if (!n) chat(someone(), next(EMPTY)); },
  time: (t) => { const s = Math.ceil(t); if (time.textContent !== `0:${String(s).padStart(2, '0')}`) { time.textContent = `0:${String(s).padStart(2, '0')}`; time.classList.toggle('low', s <= 10); } },
  hit: (dead, head) => { misses = 0; cross.classList.remove('hit', 'dead', 'head'); void cross.offsetWidth; cross.classList.add(dead ? 'dead' : 'hit'); if (head) cross.classList.add('head'); },
  kill: (name, head, n) => {
    kills.textContent = n;
    if (!name) return;
    if (head || Math.random() < 0.3) chat(name, next(head ? HEAD : DEAD));
    const row = document.createElement('li');
    row.append('You', Object.assign(document.createElement('b'), { textContent: head ? 'headshot' : 'fixed' }), name);
    feed.append(row);
    while (feed.children.length > 4) feed.firstChild.remove();
    setTimeout(() => row.remove(), 3500);
  },
  duck: () => found('shooter', 'You shot the rubber duck. It has heard worse in debugging.'),
  end: (s) => {
    release();
    const [, rank, line] = RANKS.findLast((r) => s.kills >= r[0]), old = +(store(`aim-${mode}`) || 0);
    if (s.kills > old) store(`aim-${mode}`, s.kills);
    title.textContent = rank;
    const cell = (v, k) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('b'), { textContent: v }), k); return d; };
    report.replaceChildren(cell(s.kills, mode === 'bots' ? 'bugs fixed' : 'hits'), cell(`${Math.round(s.acc * 100)}%`, 'accuracy'), ...(mode === 'bots' ? [cell(s.heads, 'headshots')] : []), cell(s.avg ? `${Math.round(s.avg * 1000)} ms` : '-', 'to hit'));
    $('#menu-line').textContent = s.kills > old && old ? `${line} ${next(RECORD)}` : line;
    openMenu(true);
  },
};
// While a round is on, nothing may scroll the page.
let held = false, holdAt = 0;
const hold = (yes) => { held = yes; holdAt = scrollY; document.documentElement.classList.toggle('playing', yes); dispatchEvent(new CustomEvent('holdscroll', { detail: yes })); };
const block = (e) => { if (!held) return; if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); };
for (const type of ['wheel', 'touchmove']) addEventListener(type, block, { capture: true, passive: false });
addEventListener('mousedown', (e) => { if (held && e.button === 1) e.preventDefault(); }, { capture: true });
const SCROLLERS = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End']);
addEventListener('keydown', (e) => { if (held && SCROLLERS.has(e.key)) e.preventDefault(); }, { capture: true });
addEventListener('scroll', () => { if (held && Math.abs(scrollY - holdAt) > 1) scrollTo({ top: holdAt, behavior: 'instant' }); });
const openMenu = (after) => { hold(false); range.classList.remove('live'); menu.hidden = false; report.hidden = !after; showBest(); $('#play').textContent = after ? 'Again' : 'Play'; $('#play').focus({ preventScroll: true }); };
const release = () => { if (document.pointerLockElement) document.exitPointerLock(); };
const quit = () => { if (!game?.playing) return; game.stop(); [title.textContent, $('#menu-line').textContent] = next(QUIT); openMenu(false); };

async function play() {
  if (!moving()) setMotion(true); // a still aim trainer is a photograph
  game ??= await loading;
  if (!game) return;
  feed.replaceChildren(); talk.replaceChildren(); misses = 0; kills.textContent = 0; menu.hidden = true; range.classList.add('live');
  view.scrollIntoView({ block: 'center', behavior: 'instant' });
  hold(true);
  drag = matchMedia('(pointer: coarse)').matches;
  if (!drag) { try { await view.requestPointerLock({ unadjustedMovement: true }); } catch { try { await view.requestPointerLock(); } catch { drag = true; } } }
  range.classList.toggle('drag', drag);
  game.start(mode);
}
const loading = new Promise((done) => new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); import('./range.js').then(({ buildRange }) => { game = buildRange(view.querySelector('canvas'), on); game.sens(+sens.value); window.__range = game; view.classList.add('ready'); done(game); }).catch(() => { title.textContent = 'No WebGL here'; $('#menu-line').textContent = 'Your browser cannot draw the map. Blame the map.'; done(null); }); }, { rootMargin: '300px' }).observe(range));
$('#play').addEventListener('click', play);
$$('[data-mode]').forEach((b) => b.addEventListener('click', () => { if (held) return; mode = b.dataset.mode; $$('[data-mode]').forEach((o) => o.setAttribute('aria-pressed', o.dataset.mode === mode)); showBest(); }));
sens.value = store('sens') || 1.6;
const setSens = () => { $('#sens-out').textContent = (+sens.value).toFixed(2); store('sens', sens.value); game?.sens(+sens.value); };
sens.addEventListener('input', setSens);
setSens();
showBest();

document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !drag) quit(); });
addEventListener('mousemove', (e) => { if (game?.playing && !drag && document.pointerLockElement) game.look(e.movementX, e.movementY); });
addEventListener('mousedown', (e) => { if (game?.playing && !drag && !e.button) game.fire(true); });
addEventListener('mouseup', () => { if (!drag) game?.fire(false); });
const KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR']);
addEventListener('keydown', (e) => { if (!game?.playing) return; if (e.code === 'Escape') quit(); if (KEYS.has(e.code) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (!e.repeat) game.key(e.code, true); } else if (e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', (e) => game?.key(e.code, false));
addEventListener('blur', quit);
// Touch, or a browser that refuses to lock the mouse: drag to look, button to shoot.
let last = null;
view.addEventListener('pointerdown', (e) => { if (game?.playing && drag && !e.target.closest('button')) { last = { id: e.pointerId, x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); } });
view.addEventListener('pointermove', (e) => { if (last?.id === e.pointerId) { game.look((e.clientX - last.x) * 4.5, (e.clientY - last.y) * 4.5); last.x = e.clientX; last.y = e.clientY; } });
for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, (e) => { if (last?.id === e.pointerId) last = null; });
const trigger = $('#fire');
trigger.addEventListener('pointerdown', (e) => { e.preventDefault(); game?.fire(true); });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) trigger.addEventListener(t, () => game?.fire(false));
$('#leave').addEventListener('click', quit);
onMotion(() => { if (!moving()) quit(); });

// The radio: number keys open the answers.
const radio = $$('.radio details');
addEventListener('keydown', (e) => { if (game?.playing || e.target.closest?.('input') || e.ctrlKey || e.metaKey || e.altKey) return; const d = radio[+e.key - 1], r = $('.radio').getBoundingClientRect(); if (d && r.top < innerHeight && r.bottom > 0) d.open = !d.open; });
scrub($('.radio'), (p) => $('.radio').style.setProperty('--p', p.toFixed(3)));
