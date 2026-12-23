// The header on the shooter page: map contours, and blue pixels that gather behind the tab you point at.
import { loop, moving, say } from '../lib.js';
import { TABS, next } from './insults.js';

const $ = (q) => document.querySelector(q);

const contours = $('.contours');
function drawContours() {
  const w = contours.width = contours.clientWidth, h = contours.height = contours.clientHeight, ctx = contours.getContext('2d'), image = ctx.createImageData(w, h);
  const field = (x, y) => Math.sin(x * 0.011 + Math.sin(y * 0.031) * 1.4) + Math.sin(y * 0.047 - x * 0.006 + 1.7) * 0.8 + Math.sin((x + y * 1.6) * 0.017 + Math.sin(x * 0.009) * 2) * 0.7;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = field(x, y) * 3.2, slope = Math.hypot(field(x + 1, y) - field(x, y), field(x, y + 1) - field(x, y)) * 3.2, d = Math.abs(v - Math.round(v)) / Math.max(slope, 0.004);
    const side = Math.abs(x / w - 0.5) * 2; // fades out behind the tabs
    image.data.set([255, 226, 180, Math.max(0, 1 - d) * 62 * Math.min(1, side * 1.5)], (y * w + x) * 4);
  }
  ctx.putImageData(image, 0, 0);
}
new ResizeObserver(drawContours).observe(contours);

const nav = $('.cs nav'), bits = $('.bits'), ctx = bits.getContext('2d'), now = nav.querySelector('.now'), CELL = 8;
let cells = [], cols = 0, rows = 0, aim = now, centre = 0, wide = 60, tick = 0;
const fit = () => {
  bits.width = bits.clientWidth; bits.height = bits.clientHeight;
  cols = Math.ceil(bits.width / CELL); rows = Math.ceil(bits.height / CELL);
  cells = Array.from({ length: cols * rows }, () => ({ a: 0, to: 0, hue: Math.random() }));
  centre = 0;
};
fit();
new ResizeObserver(() => { fit(); redraw?.(); }).observe(bits);
nav.addEventListener('pointerover', (e) => { aim = e.target.closest('a') ?? now; });
nav.addEventListener('pointerleave', () => { aim = now; });
nav.addEventListener('focusin', (e) => { aim = e.target; });
nav.addEventListener('focusout', () => { aim = now; });
const redraw = loop(bits, (t, dt) => {
  const b = bits.getBoundingClientRect(), a = aim.getBoundingClientRect(), x = a.left + a.width / 2 - b.left, f = dt && centre ? 1 - 0.0006 ** dt : 1;
  centre += (x - centre) * f;
  wide += (a.width / 2 - wide) * f;
  tick -= dt;
  const deal = tick <= 0;
  if (deal) tick = 0.11;
  ctx.clearRect(0, 0, bits.width, bits.height);
  cells.forEach((c, i) => {
    const cx = (i % cols) * CELL + CELL / 2 - centre, near = Math.max(0, 1 - Math.max(0, Math.abs(cx) - wide * 0.55) / (wide * 1.25));
    if (deal && (Math.random() < 0.16 || !dt || !c.seen)) { c.to = Math.random() < near * 0.72 ? near * (0.25 + Math.random() * 0.75) : 0; c.seen = 1; }
    const target = Math.min(c.to, near);
    c.a += (target - c.a) * (dt ? 1 - 0.0008 ** dt : 1);
    if (c.a < 0.02) return;
    ctx.fillStyle = c.hue < 0.6 ? `rgba(44, 122, 168, ${c.a * 0.85})` : c.hue < 0.9 ? `rgba(84, 176, 224, ${c.a * 0.75})` : `rgba(170, 224, 250, ${c.a * 0.7})`;
    ctx.fillRect((i % cols) * CELL, Math.floor(i / cols) * CELL, CELL - 1, CELL - 1);
  });
});

// Point at anything up here and it has an opinion about you.
const mock = $('.mock');
let shown = null, timer;
const insult = (key, el) => {
  clearTimeout(timer);
  mock.textContent = next(TABS[key]);
  mock.dataset.on = '';
  shown = el;
  if (moving()) mock.animate([{ opacity: 0, translate: '0 -.5rem' }, { opacity: 1, translate: '0 0' }], { duration: 160, easing: 'ease-out' });
};
const hush = (ms) => { clearTimeout(timer); timer = setTimeout(() => { delete mock.dataset.on; shown = null; }, ms); };
const bar = $('.cs'), sound = $('#fx-sound'), icon = $('#nav-sound');
const keyOf = (el) => (el === icon ? (sound.checked ? 'unmute' : 'mute') : el.dataset.say);
const mouth = (e) => { const el = e.target.closest?.('[data-say]'); if (!el || el === shown) return; insult(keyOf(el), el); };
bar.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') mouth(e); });
bar.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) mouth(e); });
bar.addEventListener('pointerleave', () => hush(900));
bar.addEventListener('focusout', () => hush(1500));

// The icons do what they do in the game.
const match = () => icon.setAttribute('aria-pressed', sound.checked);
icon.addEventListener('click', () => { sound.checked = !sound.checked; match(); insult(sound.checked ? 'unmute' : 'mute', icon); hush(3500); });
sound.addEventListener('change', match);
match();
$('#nav-tune').addEventListener('click', (e) => { const tune = $('.tune'); $('.view').scrollIntoView({ block: 'center', behavior: moving() ? 'smooth' : 'instant' }); tune.classList.remove('look'); void tune.offsetWidth; tune.classList.add('look'); $('#sens').focus({ preventScroll: true }); insult('tune', e.currentTarget); hush(3500); });
for (const id of ['ranked', 'friends']) $(`#${id}`).addEventListener('click', () => say(next(TABS[id])));
