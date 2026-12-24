// The lobby's buttons, the match queue, and the round itself.
import { found, onMotion, say, setMotion, moving } from '../lib.js';
import { goTo } from './csbar.js';
import { BANTER, DEAD, DECLINE, EMPTY, FIRST, FRIENDS, HEAD, JUNK, KIT, LATE, LEAVE, MISS, QUIT, RANKS, RECORD, REPLIES, REPLY, SQUAD, TABS, next } from './insults.js';
import { SKINS, TIERS } from './rifle.js';

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const el = (tag, text, props) => Object.assign(document.createElement(tag), text === undefined ? {} : { textContent: text }, props);
const range = $('.range'), view = $('.view'), menu = $('.menu'), title = $('#menu-title'), report = $('#report'), feed = $('.feed'), cross = $('.cross'), time = $('#time'), kills = $('#kills'), ammo = $('#ammo'), best = $('#best'), sens = $('#sens');
let game, lobby, mode = 'bots', drag = false, tab = 'home';
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private mode */ } return null; };
const rankOf = (n) => RANKS.findLast((r) => n >= r[0]);
const showBest = () => { const b = store(`aim-${mode}`), top = Math.max(+(store('aim-bots') || 0), +(store('aim-orbs') || 0)); best.textContent = b ? `Your best: ${b}` : next(FIRST); const t = $('.tag.lead small'); if (t) t.textContent = top ? rankOf(top)[1] : 'Unranked'; };
let worn = SKINS[store('skin')] ? store('skin') : 'gradian';

// Sound, made here and only after a click
let audio;
const beep = (freq, to, length, gain, type = 'triangle', wait = 0) => {
  if (!$('#fx-sound').checked) return;
  audio ??= new AudioContext(); audio.resume();
  const o = new OscillatorNode(audio, { type, frequency: freq }), g = new GainNode(audio, { gain: 0 }), t = audio.currentTime + wait;
  g.gain.setValueAtTime(gain, t); o.frequency.exponentialRampToValueAtTime(to, t + length); g.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length);
};
const tick = () => beep(1500, 900, 0.035, 0.05, 'square');

// Lobby chat
const lines = $('#lines');
const post = (who, text, kind = '') => { const li = el('li', undefined, { className: kind }); if (who) li.append(el('b', `${who}:`)); li.append(text); lines.append(li); while (lines.children.length > 4) lines.firstChild.remove(); };
post('', 'You joined the lobby. Morale dropped.', 'sys');
setTimeout(() => post(...next(BANTER)), 2600);
setInterval(() => { if (!document.hidden && tab === 'home' && range.hidden && !$('dialog[open]')) post(...next(BANTER)); }, 11000);
const bots = Object.values(SQUAD).slice(1).map(([name]) => name);
$('#say').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('#line').value.trim();
  if (!text) return;
  $('#line').value = '';
  post('You', text, 'me');
  const answer = next(REPLIES.find(([test]) => test.test(text))?.[1] ?? REPLY);
  setTimeout(() => { post(bots[Math.floor(Math.random() * bots.length)], answer); beep(700, 900, 0.05, 0.05); }, 650);
});

// Party and friends
const face = (name, status, colour, onClick) => { const b = el('button', undefined, { type: 'button', className: 'face' }); b.style.setProperty('--c', colour); b.append(el('i', name.split(' ').map((w) => w[0]).join('').slice(0, 2), { ariaHidden: 'true', style: 'font-style:normal' })); const s = el('span'); s.append(el('b', name), status); b.append(s); b.addEventListener('click', onClick); return b; };
for (const [name, status, colour, answers] of FRIENDS) { const li = el('li'); li.append(face(name, status, colour, () => { tick(); post('', `You invited ${name}.`, 'sys'); setTimeout(() => post(name, next(answers)), 800); })); $('#friends-list').append(li); }
const tags = {}, faces = {};
let bubble, bubbleTimer;
const speak = (who) => { const [name, said] = SQUAD[who], text = next(said); beep(who === 'lead' ? 300 : 520, 240, 0.07, 0.06); if (matchMedia('(max-width: 860px)').matches || who !== 'lead') post(name, text); bubble?.remove(); bubble = el('p', text, { className: 'bubble' }); bubble.dataset.who = who; $('#tags').append(bubble); move(who); clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { bubble?.remove(); bubble = null; }, 3400); };
const spots = {};
const move = (who) => { const s = spots[who]; if (s && bubble?.dataset.who === who) bubble.style.transform = `translate(${s[0]}px, ${s[2]}px) translate(-50%, -100%)`; };
for (const [who, [name]] of Object.entries(SQUAD)) {
  const t = el('button', undefined, { type: 'button', className: `tag ${who}` }); t.append(el('b', name), el('small', who === 'lead' ? 'Unranked' : 'Bug')); t.addEventListener('click', () => { lobby?.nod(who); speak(who); }); $('#tags').append(t); tags[who] = t;
  const li = el('li'); faces[who] = face(name, who === 'lead' ? 'Party leader. Nobody voted.' : 'In your lobby', '#30363a', () => { lobby?.nod(who); if (tab === 'home') speak(who); else post(name, next(SQUAD[who][1])); }); li.append(faces[who]); $('#squad').append(li);
}

// Tabs. The address keeps the tab, so Back works.
const PANELS = ['inventory', 'loadout', 'play', 'store', 'news'], VIEW = { home: 'home', loadout: 'loadout', play: 'play' };
const inspect = $('#inspect');
const open = (name) => {
  closeInspect(false);
  tab = PANELS.includes(name) ? name : 'home';
  document.body.dataset.tab = tab;
  for (const p of $$('[data-panel]')) p.classList.toggle('open', p.id === tab);
  $('.icons a').classList.toggle('on', tab === 'home');
  goTo(tab); lobby?.look(VIEW[tab] ?? 'side');
  if (tab === 'play') loadGame();
};
const fromHash = () => open(location.hash.slice(1));
addEventListener('hashchange', fromHash);
// Stop the browser from scrolling a panel into view: nothing here scrolls.
addEventListener('scroll', () => { if (scrollY) scrollTo(0, 0); });
for (const a of $$('.cs [data-tab]')) a.addEventListener('click', (e) => { e.preventDefault(); tick(); const h = a.getAttribute('href'), same = a.dataset.tab === tab; const to = same && tab !== 'home' ? '#lobby-home' : h; history.pushState(null, '', to); open(to.slice(1)); });
addEventListener('popstate', fromHash);

// Inventory
const ids = Object.keys(SKINS), thumbs = {}, wearOf = { 'Factory New': 3, 'Minimal Wear': 11, 'Field-Tested': 24, 'Well-Worn': 41, 'Battle-Scarred': 88, 'Not Finished': 99 };
let seen = null, from = null;
const equip = (id, quiet) => {
  worn = id; store('skin', id); lobby?.equip(id); game?.equip(id);
  $('#skin-gun').textContent = SKINS[id].gun; $('#skin-name').textContent = SKINS[id].name;
  for (const b of $$('.item')) b.classList.toggle('worn', b.dataset.id === id);
  if (!quiet) { beep(420, 640, 0.07, 0.09); beep(900, 700, 0.05, 0.06, 'square', 0.08); }
};
const showInspect = (id) => {
  const s = SKINS[id]; seen = id; from = document.activeElement;
  inspect.style.setProperty('--tier', TIERS[s.tier]);
  $('#i-tier').textContent = { covert: 'Covert', classified: 'Classified', restricted: 'Restricted', milspec: 'Mil-Spec', consumer: 'Consumer grade' }[s.tier];
  $('#i-name').textContent = s.gun; $('#i-kind').textContent = `${s.name}. ${s.kind}`; $('#i-line').textContent = s.line; $('#i-wear').textContent = s.wear;
  $('.wear i').style.setProperty('--w', `${wearOf[s.wear] ?? 2}%`);
  $('#i-open').hidden = !s.href; if (s.href) $('#i-open').href = s.href;
  $('#i-equip').textContent = worn === id ? 'Equipped' : 'Equip';
  for (const p of $$('[data-panel]')) p.classList.remove('open');
  inspect.hidden = false; document.body.classList.add('inspecting'); lobby?.inspect(id); $('#i-close').focus({ preventScroll: true }); tick();
};
function closeInspect(back = true) { if (inspect.hidden) return; inspect.hidden = true; document.body.classList.remove('inspecting'); if (back) { $(`#${tab}`)?.classList.add('open'); lobby?.look(VIEW[tab] ?? 'side'); const back = from; setTimeout(() => back?.focus?.({ preventScroll: true }), 60); } }
$('#i-close').addEventListener('click', () => closeInspect());
$('#i-equip').addEventListener('click', () => { equip(seen); $('#i-equip').textContent = 'Equipped'; });
for (const id of ids) { const s = SKINS[id], li = el('li'), b = el('button', undefined, { type: 'button', className: 'item' }); b.dataset.id = id; b.style.setProperty('--tier', TIERS[s.tier]); b.append(el('canvas', undefined, { width: 460, height: 230 }), el('b', s.gun), el('span', `${s.name}, ${s.wear}`)); b.addEventListener('click', () => showInspect(id)); li.append(b); $('#items').append(li); }

// Loadout
const cycle = (d) => equip(ids[(ids.indexOf(worn) + d + ids.length) % ids.length]);
$('#prev').addEventListener('click', () => cycle(-1)); $('#next-skin').addEventListener('click', () => cycle(1));
for (const [slot, list] of KIT) { const box = el('div'), row = el('div'); box.append(el('h3', slot), row); for (const [name, text] of list) { const b = el('button', name, { type: 'button', ariaPressed: 'false' }); b.addEventListener('click', () => { for (const o of $$('.slots button')) o.ariaPressed = o === b; $('#slot-line').textContent = text; tick(); }); row.append(b); } $('#slots').append(box); }
$('.slots button').ariaPressed = 'true'; $('#slot-line').textContent = KIT[0][1][0][1];

// The case. The odds are printed right here, which is more than most cases do.
const prize = () => (Math.random() < 0.45 ? { skin: ids[Math.floor(Math.random() * ids.length)] } : { junk: JUNK[Math.floor(Math.random() * JUNK.length)] });
const tile = (p) => { const d = el('div', p.junk?.[0], { className: 'prize' }); d.style.setProperty('--tier', TIERS[p.junk ? p.junk[2] : SKINS[p.skin].tier]); if (p.skin) { const c = el('canvas', undefined, { width: 460, height: 230 }); if (thumbs[p.skin]) c.getContext('2d').drawImage(thumbs[p.skin], 0, 0); else d.textContent = SKINS[p.skin].gun; d.append(c); } return d; };
const strip = $('#strip'), openCase = $('#open-case');
let won = null;
const fill = (n, at) => { const row = Array.from({ length: n }, prize); strip.replaceChildren(...row.map(tile)); return row[at]; };
openCase.addEventListener('click', async () => {
  openCase.disabled = true; $('#wear-drop').hidden = true; $('#drop').textContent = 'Rolling. This is the exciting part. It gets worse.';
  const got = fill(46, 40), t = strip.children[40], end = t.offsetLeft + t.offsetWidth / 2 - $('.reel').clientWidth / 2 + (Math.random() - 0.5) * t.offsetWidth * 0.7, ms = moving() ? 4600 : 1, start = performance.now();
  strip.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-end}px)` }], { duration: ms, easing: 'cubic-bezier(.08,.6,.12,1)', fill: 'forwards' });
  let last = -1; const step = t.offsetWidth + 8;
  const listen = () => { const x = -new DOMMatrix(getComputedStyle(strip).transform).m41, n = Math.floor((x + $('.reel').clientWidth / 2) / step); if (n !== last) { last = n; beep(1100, 800, 0.025, 0.05, 'square'); } if (performance.now() - start < ms) requestAnimationFrame(listen); };
  if (ms > 1) requestAnimationFrame(listen);
  await new Promise((r) => setTimeout(r, ms + 150));
  won = got; openCase.disabled = false; openCase.textContent = 'Open another';
  $('#drop').textContent = got.junk ? got.junk[1] : `${SKINS[got.skin].gun}, "${SKINS[got.skin].name}". You already owned it. Still counts.`;
  $('#wear-drop').hidden = !got.skin; beep(got.skin ? 660 : 220, got.skin ? 990 : 130, 0.25, 0.14); post('', got.junk ? `You opened a case and found: ${got.junk[0]}.` : `You opened a case and found: ${SKINS[got.skin].gun}.`, 'sys');
});
$('#wear-drop').addEventListener('click', () => { equip(won.skin); $('#wear-drop').hidden = true; });

// Little jokes that look like features
for (const id of ['ranked', 'friends']) $(`#${id}`).addEventListener('click', () => { beep(200, 140, 0.12, 0.08, 'square'); say(next(TABS[id])); });
$('#map-real').addEventListener('click', () => { beep(200, 140, 0.12, 0.08, 'square'); say(next(TABS.real)); });
$('#nav-tune').addEventListener('click', () => { tick(); $('#settings').showModal(); });
$('#nav-quit').addEventListener('click', () => { tick(); $('#quit-line').textContent = next(LEAVE); $('#quit').showModal(); });
for (const d of ['#settings', '#quit']) $(d).addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

// Go, search, accept
const clock = $('#clock'), ready = $('#ready'), accept = $('#accept'), fuse = $('.fuse');
let queue = 0, since = 0, foundIt = 0, burn, answered;
const stopQueue = () => { clearInterval(queue); clearTimeout(foundIt); queue = 0; clock.hidden = true; document.body.classList.remove('searching'); $('#go').textContent = 'Go'; };
$('#go').addEventListener('click', () => {
  if (queue) { stopQueue(); post('', 'You stopped searching. The other team thanks you.', 'sys'); return; }
  tick(); loadGame(); since = performance.now(); document.body.classList.add('searching'); $('#go').textContent = 'Cancel search';
  const show = () => { clock.hidden = false; const s = Math.floor((performance.now() - since) / 1000); clock.textContent = `0:${String(s).padStart(2, '0')}`; };
  show(); queue = setInterval(show, 250); post('', `You started matchmaking: ${mode === 'bots' ? 'Bots' : 'Flicks'}, aim_devansh.`, 'sys');
  foundIt = setTimeout(async () => { await loading; if (!queue) return; stopQueue(); if (game) matchReady(); }, 1500 + Math.random() * 900);
});
function matchReady() {
  answered = false; accept.disabled = false; $('#ready-line').textContent = ''; for (const li of $$('#ticks li')) li.classList.remove('in');
  ready.showModal(); accept.focus();
  beep(520, 520, 0.16, 0.16, 'triangle'); beep(780, 780, 0.16, 0.16, 'triangle', 0.17); beep(1040, 1040, 0.4, 0.16, 'triangle', 0.34);
  burn = fuse.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 10000 });
  burn.onfinish = () => { if (!answered) { answered = true; ready.close(); say(next(LATE)); } };
}
accept.addEventListener('click', () => {
  if (answered) return;
  answered = true; accept.disabled = true; burn.cancel(); beep(660, 1320, 0.2, 0.16);
  const boxes = $$('#ticks li'); boxes[0].classList.add('in'); $('#ready-line').textContent = 'Waiting for players who are better than you. So, all of them.';
  boxes.slice(1).forEach((li, i) => setTimeout(() => { li.classList.add('in'); beep(700 + i * 90, 760 + i * 90, 0.06, 0.08); }, 220 * (i + 1)));
  const lock = grab(); // the mouse can only be locked right after a click
  setTimeout(() => { ready.close(); play(lock); }, 1000);
});
$('#decline').addEventListener('click', () => ready.close());
ready.addEventListener('close', () => { if (!answered) { answered = true; burn.cancel(); say(next(DECLINE)); } });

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
  skin: () => worn,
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
    const [, rank, line] = rankOf(s.kills), old = +(store(`aim-${mode}`) || 0);
    if (s.kills > old) store(`aim-${mode}`, s.kills);
    title.textContent = rank;
    const cell = (v, k) => { const d = document.createElement('div'); d.append(Object.assign(document.createElement('b'), { textContent: v }), k); return d; };
    report.replaceChildren(cell(s.kills, mode === 'bots' ? 'bugs fixed' : 'hits'), cell(`${Math.round(s.acc * 100)}%`, 'accuracy'), ...(mode === 'bots' ? [cell(s.heads, 'headshots')] : []), cell(s.avg ? `${Math.round(s.avg * 1000)} ms` : '-', 'to hit'));
    $('#menu-line').textContent = s.kills > old && old ? `${line} ${next(RECORD)}` : line;
    openMenu(true);
  },
};
// One round
const openMenu = (after) => { range.classList.remove('live'); menu.hidden = false; report.hidden = !after; showBest(); $('#again').focus({ preventScroll: true }); };
const release = () => { if (document.pointerLockElement) document.exitPointerLock(); };
const quit = () => { if (!game?.playing) return; game.stop(); release(); [title.textContent, $('#menu-line').textContent] = next(QUIT); openMenu(false); };
const leaveGame = () => { range.hidden = true; $('#lobby').hidden = false; document.body.classList.remove('playing'); open(tab); post(bots[0], 'he is back. everyone act busy'); $('#go').focus({ preventScroll: true }); };
/** Asks for the mouse. Returns whether we have to fall back to dragging. */
async function grab() {
  if (matchMedia('(pointer: coarse)').matches) return true;
  range.hidden = false; range.style.opacity = 0;
  try { await view.requestPointerLock({ unadjustedMovement: true }); } catch { try { await view.requestPointerLock(); } catch { return true; } }
  return false;
}
async function play(lock) {
  if (!moving()) setMotion(true); // a still aim trainer is a photograph
  if (!game) return;
  $('#lobby').hidden = true; range.hidden = false; range.style.opacity = ''; document.body.classList.add('playing');
  feed.replaceChildren(); talk.replaceChildren(); misses = 0; kills.textContent = 0; menu.hidden = true; range.classList.add('live');
  drag = await lock;
  range.classList.toggle('drag', drag);
  view.classList.add('ready');
  game.start(mode);
}
let loading;
/** Fetches the map the first time someone opens Play. */
function loadGame() {
  return (loading ??= import('./range.js').then(({ buildRange }) => buildRange(view.querySelector('canvas'), on)).then((g) => { game = g; g.sens(+sens.value); g.equip(worn); window.__range = g; }).catch((e) => { console.warn(e); say('Your browser cannot draw the map. Blame the map.'); }));
}
$('#again').addEventListener('click', () => play(grab()));
$('#back').addEventListener('click', leaveGame);
$$('[data-mode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; tick(); $$('[data-mode]').forEach((o) => o.setAttribute('aria-pressed', o.dataset.mode === mode)); showBest(); }));
sens.value = store('sens') || 1.6;
const setSens = () => { $('#sens-out').textContent = (+sens.value).toFixed(2); store('sens', sens.value); game?.sens(+sens.value); };
sens.addEventListener('input', setSens);
setSens();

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

// Keys: 1 to 5 open an answer, Escape steps back.
const answers = $$('.notes details');
addEventListener('keydown', (e) => {
  if (!range.hidden || $('dialog[open]') || e.target.closest?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { if (!inspect.hidden) closeInspect(); else if (tab !== 'home') { history.pushState(null, '', '#lobby-home'); open('home'); } return; }
  const d = answers[+e.key - 1];
  if (d) { if (tab !== 'news') { history.pushState(null, '', '#news'); open('news'); d.open = true; } else d.open = !d.open; }
});

// Raise the curtain
const canvas = $('#lobby');
showBest(); equip(worn, true); fromHash();
import('./lobby.js').then(({ buildLobby }) => buildLobby(canvas, {
  skin: () => worn,
  pick: (who) => speak(who),
  tag: (who, x, y, top) => { spots[who] = [x, y, top]; tags[who].style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, 0)`; move(who); },
})).then(async (l) => {
  lobby = l; window.__lobby = l; l.look(VIEW[tab] ?? 'side');
  document.documentElement.classList.add('up');
  // Portraits and item pictures come after the curtain, one per frame, so nothing waits for them.
  const frame = () => new Promise(requestAnimationFrame);
  for (const who of Object.keys(SQUAD)) { await frame(); const c = l.portrait(who); tags[who].prepend(c); const small = el('canvas', undefined, { width: c.width, height: c.height }); small.getContext('2d').drawImage(c, 0, 0); faces[who].querySelector('i').replaceWith(small); }
  for (const id of ids) { await frame(); thumbs[id] = l.thumb(id); $(`.item[data-id=${id}] canvas`).getContext('2d').drawImage(thumbs[id], 0, 0); }
  fill(12, 0);
}).catch((e) => { console.warn(e); fill(12, 0); document.documentElement.classList.add('up'); post('', 'No WebGL here. Imagine four cool soldiers.', 'sys'); });
