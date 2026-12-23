import { found, loop, moving, stage } from '../lib.js';

// Each click shatters the dust and it settles into somewhere real.
const PLACES = [['404', null], ['Gradian', 'gradian'], ['Kiln', 'kiln'], ['ARGUS', 'argus'], ['Vortex', 'vortex'], ['VoiceGuard', 'voiceguard'], ['Shooter', 'shooter'], ['Dashboard', 'dashboard']];
const button = document.querySelector('#dust'), go = document.querySelector('#go'), where = document.querySelector('#where');
let place = 0, dots = [];
var s = stage(button.querySelector('canvas'), () => shape());
const pointer = { x: -999, y: -999 };
function shape() {
  if (!s) return;
  const w = Math.round(s.w), h = Math.round(s.h), pad = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  const word = PLACES[place][0];
  pad.font = '700 200px "Instrument Sans Variable", Georgia, serif';
  const size = Math.min(h * 0.72, (200 * w * 0.86) / pad.measureText(word).width);
  pad.font = `700 ${size}px "Instrument Sans Variable", Georgia, serif`;
  pad.textAlign = 'center';
  pad.textBaseline = 'middle';
  pad.fillText(word, w / 2, h * 0.52);
  const data = pad.getImageData(0, 0, w, h).data, spots = [], step = w < 600 ? 3 : 4;
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (data[(y * w + x) * 4 + 3] > 120) spots.push([x, y]);
  const n = Math.min(spots.length, w < 600 ? 3500 : 8000);
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  dots = Array.from({ length: n }, (_, i) => {
    const d = dots[i] ?? { x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0 };
    return Object.assign(d, { tx: spots[i][0], ty: spots[i][1] });
  });
  if (!moving()) for (const d of dots) { d.x = d.tx; d.y = d.ty; }
}
const redraw = loop(button, (t, dt) => {
  if (!dots.length) shape();
  const { ctx, w, h } = s, k = dt * 60;
  ctx.clearRect(0, 0, w, h);
  for (const d of dots) {
    if (k) {
      const dx = d.x - pointer.x, dy = d.y - pointer.y, dist = Math.hypot(dx, dy) || 1;
      if (dist < 90) { const f = ((90 - dist) / 90) * 2.6 * k; d.vx += (dx / dist) * f; d.vy += (dy / dist) * f; }
      d.vx = (d.vx + (d.tx - d.x) * 0.011 * k) * 0.88 ** k;
      d.vy = (d.vy + (d.ty - d.y) * 0.011 * k) * 0.88 ** k;
      d.x += d.vx * k;
      d.y += d.vy * k;
    }
    const shine = 0.5 + 0.5 * Math.sin(d.x * 0.02 + d.y * 0.013 - t * 1.6), speed = Math.min(1, (Math.abs(d.vx) + Math.abs(d.vy)) / 8);
    const v = Math.round(145 + 110 * Math.max(shine ** 3, speed));
    ctx.fillStyle = `rgb(${v - 8}, ${v}, ${Math.min(255, v + 10)})`;
    ctx.fillRect(d.x, d.y, 1.9, 1.9);
  }
});
document.fonts.load('700 100px "Instrument Sans Variable"').then(() => { shape(); redraw(); });
button.addEventListener('pointermove', (e) => { const r = button.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; });
button.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; });
button.addEventListener('click', () => {
  place = (place % (PLACES.length - 1)) + 1;
  for (const d of dots) { const a = Math.random() * 6.3, f = 8 + Math.random() * 26; d.vx += Math.cos(a) * f; d.vy += Math.sin(a) * f; }
  shape();
  const [name, page] = PLACES[place];
  go.href = `/Website/${page}.html`;
  go.textContent = `Go to ${name}`;
  where.textContent = `The dust settled on ${name}.`;
  found('404', 'You turned a dead end into a door.');
  redraw();
});
const path = location.pathname.replace(/^\/Website\//, '');
if (path && path !== '404.html') document.querySelector('#path').textContent = `There is nothing at “${decodeURIComponent(path).slice(0, 60)}”.`;
