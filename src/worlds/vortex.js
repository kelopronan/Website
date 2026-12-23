import { found, loop, stage, typed } from '../lib.js';

const state = { night: 0, gust: 0 };
const field = document.querySelector('.field');
let redraw = () => {};
import('./grass.js').then(({ growGrass }) => {
  redraw = growGrass(field, state);
  field.classList.add('grown');
}).catch(() => { /* no WebGL: the painted hill stays */ });

// Clouds, painted once into a small canvas and drifted with CSS.
const clouds = document.querySelector('.sky > canvas');
{
  const W = (clouds.width = 480), H = (clouds.height = 200), ctx = clouds.getContext('2d'), image = ctx.createImageData(W, H);
  let seed = 1337;
  const lattice = Float32Array.from({ length: 65536 }, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const at = (x, y) => lattice[(y & 255) * 256 + (x & 255)];
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (y - j) ** 2 * (3 - 2 * (y - j));
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * u, b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
    return a + (b - a) * v;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = 0, a = 0.5, px = x / 70, py = y / 26;
    for (let o = 0; o < 6; o++) { n += a * noise(px, py); px *= 2.03; py *= 2.03; a *= 0.5; }
    const d = Math.max(0, Math.min(1, (n * (0.55 + 0.45 * Math.sin((y / H) * Math.PI)) - 0.38) / 0.3)), i = (y * W + x) * 4;
    image.data.set([238 + 17 * d, 238 + 17 * d, 255, d ** 1.4 * 200], i);
  }
  ctx.putImageData(image, 0, 0);
}

// Hold anywhere on the field to blow on it.
addEventListener('pointerdown', (e) => { if (!e.target.closest('a, button, summary, section, .foot')) state.gust = 1.1; });
for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, () => { state.gust = 0; });

// Secret: the sun is a switch.
const sun = document.querySelector('#sun');
const flies = stage(document.querySelector('#flies'));
const swarm = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: Math.random(), k: i * 1.7, s: 0.3 + Math.random() * 0.5 }));
const drawFlies = loop(document.querySelector('#flies'), (t) => {
  const { ctx, w, h } = flies;
  ctx.clearRect(0, 0, w, h);
  if (!state.night) return;
  for (const f of swarm) {
    const x = (f.x + Math.sin(t * f.s * 0.4 + f.k) * 0.05) * w, y = (f.y + Math.cos(t * f.s * 0.6 + f.k) * 0.07) * h, glow = Math.max(0, Math.sin(t * 1.3 + f.k)) ** 2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 13);
    g.addColorStop(0, `rgba(240, 255, 150, ${0.95 * glow})`);
    g.addColorStop(0.25, `rgba(214, 245, 90, ${0.4 * glow})`);
    g.addColorStop(1, 'rgba(214, 245, 90, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 13, y - 13, 26, 26);
  }
});
let redrawCloud = () => {};
import('./cloud.js').then(({ growCloud }) => { redrawCloud = growCloud(document.querySelector('.top nav'), state, sun); });
const toggle = () => {
  state.night = state.night ? 0 : 1;
  document.body.classList.toggle('night', !!state.night);
  sun.setAttribute('aria-label', state.night ? 'The moon' : 'The sun');
  if (state.night) found('vortex', 'Goodnight. The fireflies come out after dark.');
  redraw();
  redrawCloud();
  drawFlies();
};
sun.addEventListener('click', toggle);
typed('night', () => !state.night && toggle());
