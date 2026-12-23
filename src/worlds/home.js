import { allFound, found, loop, mix, moving, scrub, stage } from '../lib.js';
import { SHAPES } from '../shapes.js';

if (allFound()) document.body.classList.add('gold');
const metal = document.querySelector('.metal');

// The bio lights up word by word as you scroll.
const bio = document.querySelector('.bio'), line = bio.querySelector('p');
for (const node of [...line.childNodes]) {
  if (node.nodeType !== 3) continue;
  node.replaceWith(...node.textContent.split(/(\s+)/).filter(Boolean).map((w) => (w.trim() ? Object.assign(document.createElement('i'), { textContent: w }) : w)));
}
const words = [...line.children];
scrub(bio, (p) => {
  const at = p * 1.25 * (words.length + 6);
  words.forEach((w, i) => { const k = Math.min(1, Math.max(0, (at - i) / 6)); w.style.setProperty('--k', k.toFixed(3)); w.classList.toggle('lit', k === 1); });
}, 'pin');

// One cloud of dust, seven projects.
const show = document.querySelector('.show'), items = [...show.querySelectorAll('li')], canvas = show.querySelector('canvas');
const N = innerWidth < 760 ? 2600 : 5200, names = items.map((li) => li.dataset.shape);
const targets = Object.fromEntries(names.map((n) => [n, Array.from({ length: N }, SHAPES[n])]));
const dots = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 4, z: (Math.random() - 0.5) * 4, c: [120, 130, 140], d: 0.03 + Math.random() * 0.09 }));
let now = 0, burst = 0, angle = 0, tilt = { x: 0, y: 0 };
const s = stage(canvas, () => redraw?.());
const pick = (i) => {
  if (i === now && items[i].classList.contains('on')) return;
  now = i;
  burst = 1;
  items.forEach((li, k) => li.classList.toggle('on', k === i));
  if (!moving()) redraw();
};
var redraw = loop(canvas, (t, dt) => {
  const { ctx, w, h } = s, goal = targets[names[now]], k = dt * 60, phone = w < 760;
  burst *= 0.92 ** k;
  angle += dt * 0.35;
  const cx = phone ? w / 2 : w * 0.69, cy = phone ? h * 0.27 : h * 0.5, size = phone ? Math.min(w * 0.33, h * 0.19) : Math.min(w * 0.21, h * 0.34);
  const spin = Math.sin(angle) * 0.75 + tilt.x * 0.6, cos = Math.cos(spin), sin = Math.sin(spin), lean = 0.14 + tilt.y * 0.35, cl = Math.cos(lean), sl = Math.sin(lean);
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < N; i++) {
    const d = dots[i], g = goal[i], f = k ? 1 - (1 - d.d) ** k : 1;
    const wind = names[now] === 'vortex' ? Math.sin(t * 1.7 + g[0] * 2) * 0.09 * (0.8 - g[1]) : names[now] === 'kiln' ? Math.sin(t * 5 + g[1] * 6) * 0.05 * (0.85 - g[1]) : 0;
    const pulse = names[now] === 'voiceguard' ? 0.7 + 0.3 * Math.sin(t * 4 + g[0] * 7) : 1;
    d.x += (g[0] + wind - d.x) * f + (Math.random() - 0.5) * burst * 0.16;
    d.y += (g[1] * pulse - d.y) * f + (Math.random() - 0.5) * burst * 0.16;
    d.z += (g[2] - d.z) * f;
    for (let c = 0; c < 3; c++) d.c[c] = mix(d.c[c], g[3][c], f);
    const x = d.x * cos - d.z * sin, z = d.x * sin + d.z * cos, y = d.y * cl - z * sl, q = 2.9 / (2.9 - (d.y * sl + z * cl));
    ctx.globalAlpha = Math.min(1, 0.28 + (z + 1) * 0.38);
    ctx.fillStyle = `rgb(${d.c[0] | 0},${d.c[1] | 0},${d.c[2] | 0})`;
    const r = (phone ? 1.4 : 1.9) * q;
    ctx.fillRect(cx + x * size * q, cy + y * size * q, r, r);
  }
  ctx.globalAlpha = 1;
});
let held = -1;
scrub(show, (p) => {
  const i = Math.min(items.length - 1, Math.floor(p * items.length));
  if (i !== held) { held = i; pick(i); }
}, 'pin');
scrub(show, (p) => { if (show.getBoundingClientRect().top < innerHeight) metal.style.setProperty('--dim', 0.8 + 0.14 * p); });
scrub(bio, (p) => { if (show.getBoundingClientRect().top > innerHeight) metal.style.setProperty('--dim', 0.25 + Math.min(1, p * 3) * 0.55); }, 'pin');
items.forEach((li, i) => { li.addEventListener('pointerenter', () => pick(i)); li.addEventListener('focusin', () => pick(i)); });
addEventListener('pointermove', (e) => { tilt = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; }, { passive: true });
document.querySelector('#work').addEventListener('focus', () => pick(0));

// Secret: double-click the metal and the headline turns liquid.
const title = document.querySelector('h1'), push = document.querySelector('#melt-map'), noise = document.querySelector('#melt-noise');
let start = 0;
const melt = (time) => {
  const t = (time - start) / 2600;
  if (t >= 1) { title.style.filter = ''; return; }
  push.setAttribute('scale', (Math.sin(t * Math.PI) * 70).toFixed(1));
  noise.setAttribute('baseFrequency', `${(0.006 + t * 0.006).toFixed(4)} ${(0.016 + t * 0.01).toFixed(4)}`);
  requestAnimationFrame(melt);
};
addEventListener('dblclick', (e) => {
  if (!e.target.closest('.intro, .metal, .bio, body') || e.target.closest('a, button, .foot')) return;
  getSelection()?.removeAllRanges();
  found('home', 'You touched the metal. My name melted. Rude.');
  if (!moving()) return;
  title.style.filter = 'url(#melt)';
  start = performance.now();
  requestAnimationFrame(melt);
});
