import { clamp, found, loop, mix, moving, scrub } from '../lib.js';

import { growFolds } from './folds.js';

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
growFolds($('.backdrop canvas'));
scrub($('.hero'), () => $('.hero').style.setProperty('--p', Math.min(1, scrollY / innerHeight).toFixed(3)), 'pin');

// Studio tour: one screen, six tools, wiped by the scroll.
const tour = $('.tour'), shots = $$('.tour img'), tabs = $$('.tabs button'), line = $('.tour h2');
let tool = 0;
scrub(tour, (p) => {
  const at = p * shots.length;
  shots.forEach((img, i) => img.style.setProperty('--k', i ? Math.min(1, Math.max(0, (at - i + 0.3) / 0.45)).toFixed(3) : 1));
  const i = Math.min(shots.length - 1, Math.max(0, Math.floor(at + 0.08)));
  if (i !== tool) { tool = i; tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); line.textContent = tabs[i].dataset.line; }
}, 'pin');
tabs.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: tour.offsetTop + ((i + 0.35) / shots.length) * (tour.offsetHeight - innerHeight), behavior: moving() ? 'smooth' : 'instant' })));

// The engine. Names follow the folders in packages/engine-cpp.
const NODES = {
  edit: ['Your edit', 'a drag, a cut, a regret', 60, 330, 230], video: ['Your video', 'stays on your device', 60, 130, 230],
  core: ['Core', 'clips, time, undo', 400, 330, 220], plan: ['Frame plan', "what's on screen at t?", 730, 330, 240], decode: ['WebCodecs', 'hardware decoding', 730, 90, 240],
  text: ['Text', 'letter shaping, sharp edges', 1100, 40, 270], captions: ['Captions', 'a state for every word', 1100, 150, 270], motion: ['Motion', 'shapes, icons, graphics', 1100, 260, 270], gradient: ['Gradients', 'flat and ray-marched 3D', 1100, 370, 270], colour: ['Colour and effects', 'grades, blurs, blends', 1100, 480, 270], track: ['Tracking', 'sticks things to things', 1100, 590, 270],
  audio: ['Audio', 'mixes, and keeps time', 730, 590, 240], comp: ['Compositor', 'stacks it all on the GPU', 1510, 300, 270],
  wasm: ['WebAssembly build', 'runs in your browser', 1900, 90, 270], native: ['Native build', 'runs on Windows', 1900, 210, 270], preview: ['Preview', 'what you see', 1900, 390, 270], export: ['Export', 'what you get', 1900, 510, 270],
  film: ['film.g', 'a few lines of G-Lang', 400, 830, 220, 1], stage: ['Stage', '3D: light, shadow, camera', 1100, 830, 270, 1], jsx: ['movie.jsx', 'React, if you insist', 400, 970, 220, 1], browser: ['Browser frames', 'real HTML and CSS', 1100, 970, 270, 1], mp4: ['film.mp4', 'fired and finished', 1900, 890, 270, 1],
};
const H = 82, WIRES = [['edit', 'core'], ['core', 'plan'], ['video', 'decode'], ['decode', 'comp'], ['plan', 'text'], ['plan', 'captions'], ['plan', 'motion'], ['plan', 'gradient'], ['plan', 'colour'], ['plan', 'track'], ['core', 'audio'], ['text', 'comp'], ['captions', 'comp'], ['motion', 'comp'], ['gradient', 'comp'], ['colour', 'comp'], ['track', 'comp'], ['comp', 'preview'], ['comp', 'export'], ['comp', 'wasm'], ['comp', 'native'], ['audio', 'export'], ['film', 'stage'], ['stage', 'mp4'], ['jsx', 'browser'], ['browser', 'mp4'], ['colour', 'stage'], ['audio', 'stage']];
const FACTS = {
  edit: 'Every change becomes a small command. That is why undo works, and why your worst idea is one keypress from never happening.', video: 'The file never needs to leave your computer for editing.', core: 'Holds the project and every edit. Time is counted in whole microseconds.', plan: 'Give it a moment and it lists every layer, effect and word that belongs there.', decode: "The browser's own hardware decoder. Writing one in C++ would be slower. I checked my ego at the door.",
  text: 'FreeType and HarfBuzz shape the letters. Distance fields keep them sharp at any size.', captions: 'Each word knows if it is waiting, being said, or already old news.', motion: 'Titles, shapes and icons, drawn by the same renderer as everything else.', gradient: 'One small program per style. This is where the 22 seconds went to die.', colour: 'Grades, blurs, blends and transitions, all as shaders.', track: 'Follows a flat surface through a shot, so a sticker stays stuck.',
  audio: 'Clips, fades and effects, mixed. Its clock is the one everyone obeys.', comp: 'OpenGL ES 3 natively, WebGL 2 in the browser. Same shaders, same picture.', wasm: 'The C++ is compiled to WebAssembly with Emscripten.', native: 'The same source, compiled for Windows. Used by the tests and the desktop app.', preview: 'The engine draws the frame you are looking at.', export: 'The engine draws every frame again, this time for keeps.',
  film: 'One line can be a whole scene.', stage: 'The Gradian Engine\'s 3D stage: solid letters, soft shadows, lens blur and one flying camera.', jsx: 'React, HTML, Tailwind. Remotion projects run too.', browser: 'Kiln draws each frame in a real browser, then moves to the next one.', mp4: 'Both roads end here.',
};
const STEPS = [
  { t: 'One engine. Everything goes through it.', p: 'About 32,000 lines of C++. Scroll to follow one frame through it.', on: Object.keys(NODES), box: [-20, -60, 2230, 1170] },
  { t: 'You drag a clip.', p: 'Core writes it down in whole microseconds. Decimals drift, and so do I, but only one of us ships.', on: ['edit', 'core'], box: [20, 180, 660, 400], d: '{ "clip": 1, "start": 0, "end": 4200000 }' },
  { t: 'It asks one question.', p: 'What is on screen right now? The plan answers for any moment, in any order.', on: ['core', 'plan'], box: [360, 180, 660, 400], d: 'planFrame(2400000)' },
  { t: 'Six specialists get to work.', p: 'Text, captions, motion, gradients, colour, tracking. Like the Avengers, but they finish on time.', on: ['plan', 'text', 'captions', 'motion', 'gradient', 'colour', 'track'], box: [690, -10, 760, 740] },
  { t: 'Your video joins in.', p: 'The browser decodes it with your graphics hardware and hands the engine a picture.', on: ['video', 'decode', 'comp'], box: [20, -40, 1820, 640] },
  { t: 'Everything gets stacked.', p: 'The compositor layers it all into one frame. No layer left behind.', on: ['text', 'captions', 'motion', 'gradient', 'colour', 'track', 'decode', 'comp'], box: [1060, -10, 780, 740] },
  { t: 'Sound keeps the time.', p: 'Eyes forgive a late frame. Ears file a complaint. So the audio clock leads.', on: ['core', 'audio', 'export'], box: [360, 280, 1860, 440] },
  { t: 'What you see is what you export.', p: 'The same C++ draws both, in the browser and on Windows. More honest than most profile pictures.', on: ['comp', 'preview', 'export', 'wasm', 'native'], box: [1470, 40, 740, 600] },
  { t: 'Then Kiln borrows the engine.', p: "G-Lang films use the engine's 3D stage, its colour and its sound. React films take the browser road. Both end as a file.", on: ['film', 'stage', 'jsx', 'browser', 'mp4', 'colour', 'audio'], box: [340, 560, 1880, 540] },
  { t: 'And that was one frame.', p: 'Now do it 60 times a second. Tap any part to see what it does.', on: Object.keys(NODES), box: [-20, -60, 2230, 1170] },
];
const engine = $('.engine'), svg = engine.querySelector('svg'), say = engine.querySelector('.say');
const NS = 'http://www.w3.org/2000/svg', make = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; };
svg.append(make('rect', { class: 'zone', x: 360, y: -10, width: 1450, height: 730, rx: 34 }), make('text', { class: 'zone-name', x: 384, y: 28 }, 'Gradian Engine, C++'), make('rect', { class: 'zone', x: 360, y: 770, width: 1450, height: 320, rx: 34 }), make('text', { class: 'zone-name', x: 384, y: 806 }, 'Kiln'));
const wires = WIRES.map(([a, b]) => {
  const [, , ax, ay, aw] = NODES[a], [, , bx, by, bw] = NODES[b], down = bx < ax + aw;
  const from = down ? [ax + aw / 2, ay + H] : [ax + aw, ay + H / 2], to = down ? [bx + bw / 2, by] : [bx, by + H / 2], m = (from[0] + to[0]) / 2, n = (from[1] + to[1]) / 2;
  const el = make('path', { class: `wire${NODES[b][5] ? ' kiln' : ''}`, d: down ? `M${from}C${from[0]} ${n} ${to[0]} ${n} ${to}` : `M${from}C${m} ${from[1]} ${m} ${to[1]} ${to}` });
  svg.append(el);
  return { a, b, el, len: el.getTotalLength(), hot: NODES[b][5] };
});
const beads = make('g', {});
svg.append(beads);
for (const w of wires) w.beads = [0, 0.5].map((o) => { const c = make('circle', { r: 5.5, fill: w.hot ? '#ffb27a' : '#d9f6ff' }); beads.append(c); return { c, o }; });
const nodes = Object.fromEntries(Object.entries(NODES).map(([id, [name, sub, x, y, w, hot]]) => {
  const g = make('g', { class: `node${hot ? ' kiln' : ''}`, tabindex: 0, role: 'button', 'aria-label': `${name}: ${FACTS[id]}` });
  g.append(make('rect', { class: 'box', x, y, width: w, height: H, rx: 22 }), make('text', { class: 'name', x: x + 20, y: y + 36 }, name), make('text', { class: 'sub', x: x + 20, y: y + 61 }, sub));
  const tell = () => write(name, FACTS[id], '');
  g.addEventListener('click', tell);
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tell(); } });
  svg.append(g);
  return [id, g];
}));
const write = (t, p, d) => { say.querySelector('h3').textContent = t; say.querySelector('p').textContent = p; say.querySelector('code').textContent = d || ''; };
let step = -1, part = 0, cam = [...STEPS[0].box], aim = STEPS[0].box;
const go = (i) => {
  if (i === step) return;
  step = i;
  const s = STEPS[i], on = new Set(s.on);
  aim = s.box;
  write(s.t, s.p, s.d);
  for (const id in nodes) nodes[id].classList.toggle('on', on.has(id));
  for (const w of wires) { w.on = on.has(w.a) && on.has(w.b); w.el.classList.toggle('on', w.on); }
};
const draw = loop(engine, (t, dt) => {
  // Leave room for the words: below on phones, left and below on wide screens.
  const vw = svg.clientWidth, vh = svg.clientHeight, phone = vw < 760, view = [vw, vh - (phone ? 300 : 250)], top = phone ? 90 : 95;
  let k = Math.max(aim[2] / (view[0] * 0.95), aim[3] / (view[1] * 0.98)), mid = aim[0] + aim[2] / 2;
  // On a phone the wide steps would be unreadable, so the camera pans along them as you scroll.
  if (phone && step && k > 1.75) { k = 1.75; const half = (vw * k) / 2; mid = mix(aim[0] + half, aim[0] + aim[2] - half, clamp(part * 1.3 - 0.15)); }
  const want = [mid - (vw * k) / 2, aim[1] + aim[3] / 2 - (top + (view[1] - top / 2) / 2) * k, vw * k, vh * k];
  const f = dt ? 1 - 0.04 ** (dt * 1.6) : 1;
  cam = cam.map((c, i) => mix(c, want[i], f));
  svg.setAttribute('viewBox', cam.map((c) => c.toFixed(1)).join(' '));
  for (const w of wires) for (const b of w.beads) {
    b.c.style.opacity = w.on ? 1 : 0;
    if (w.on) { const p = w.el.getPointAtLength(((t * 190 + b.o * w.len) % w.len)); b.c.setAttribute('cx', p.x); b.c.setAttribute('cy', p.y); }
  }
});
scrub(engine, (p) => { part = (p * STEPS.length) % 1; const i = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)); if (i !== step) { go(i); if (!moving()) draw(); } }, 'pin');
go(0);

// The old wait, in real time.
const race = $('.race'), button = $('#compile'), note = $('.race + p'), QUIPS = ['Nothing yet.', 'Still nothing. This is the authentic experience.', 'You could have made tea.', 'Your laptop fan has entered the chat.', 'People got married in less time. Not happily.', 'Nearly there. It said that ten seconds ago.', 'Any moment now.'];
let run = 0;
button.addEventListener('click', () => {
  const mine = ++run, start = performance.now(), [slow, fast] = race.children;
  const tick = (now) => {
    if (mine !== run) return;
    const t = (now - start) / 1000;
    for (const [el, len] of [[slow, 22], [fast, 0.3]]) { el.querySelector('i').style.setProperty('--v', Math.min(1, t / len)); el.querySelector('output').textContent = `${Math.min(len, t).toFixed(1)} s`; }
    note.textContent = t >= 22 ? 'There. Users used to get that before seeing a single gradient.' : QUIPS[Math.min(QUIPS.length - 1, Math.floor(t / 3.2))];
    if (t < 22) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

// Answers arrive word by word, each in a different caption style.
for (const item of $$('.caps details')) {
  const p = item.querySelector('p');
  p.replaceChildren(...p.textContent.trim().split(/\s+/).flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i); return [s, ' ']; }));
}

// Secret: Ctrl+Z works on the page. So do three quick taps on the title.
const undoable = () => $$('h1, .hero .joke, .tabs, .screen, .say, .race > div, .caps details, .gradian h2, #compile').filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
const undo = () => {
  const next = undoable().filter((el) => !el.classList.contains('undone')).pop();
  if (next) { next.classList.add('undone'); found('gradian', 'Undone. Keep going, or press Ctrl+Y to bring it back.'); }
};
const redo = () => $$('.undone').forEach((el, i) => setTimeout(() => el.classList.remove('undone'), i * 60));
addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const key = e.key.toLowerCase();
  if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); redo(); } else if (key === 'z') { e.preventDefault(); undo(); }
});
let taps = [];
$('h1').addEventListener('click', () => { taps = [...taps.filter((t) => Date.now() - t < 900), Date.now()]; if (taps.length >= 3) { taps = []; undo(); setTimeout(redo, 3500); } });
