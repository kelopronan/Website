import { clamp, found, loop, moving, onMotion, scrub, stage } from '../lib.js';

const $ = (q) => document.querySelector(q);
addEventListener('scroll', () => document.body.style.setProperty('--heat', clamp(scrollY / (document.documentElement.scrollHeight - innerHeight)).toFixed(4)), { passive: true });

// Colours for both languages.
const paint = (line, react) => {
  const rule = react
    ? /('[^']*'|`[^`]*`|"[^"]*")|(\b(?:const|return|React|FC)\b|<\/?[A-Za-z]*|\/?>)|(\b\d[\d.]*\b)|(\b[a-zA-Z]+(?=[:(=]))|([{}()[\],;])/g
    : /("[^"]*"?)|(^\s*(?:scene|row|text|count)\b)|(@[\d.-]+|\b\d*\.?\d+s?\b(?![\w\]]))|([\w-]+-\[[^\]]*\])|(\b(?:in|each|up|pop|fade|down|as|state|letter|word)\b)/g;
  const kinds = react ? ['c2', 'c1', 'c3', 'c4', 'c5'] : ['c2', 'c1', 'c3', 'c4', 'c5'], out = [];
  let last = 0;
  for (const m of line.matchAll(rule)) {
    out.push(line.slice(last, m.index), Object.assign(document.createElement('span'), { className: kinds[m.slice(1).findIndex(Boolean)], textContent: m[0] }));
    last = m.index + m[0].length;
  }
  return [...out, line.slice(last)];
};
for (const pre of document.querySelectorAll('.versus pre')) {
  const react = !!pre.closest('.react');
  const rows = pre.textContent.trimEnd().split('\n').map((text) => { const row = document.createElement('span'); row.className = 'row'; row.style.setProperty('--in', text.match(/^\s*/)[0].length); row.append(...paint(text.trimStart(), react)); return row; });
  pre.replaceChildren(...rows);
  const show = () => { const top = pre.getBoundingClientRect().top, vh = innerHeight; for (const row of rows) row.style.setProperty('--k', moving() ? clamp((vh * 0.96 - top - row.offsetTop + pre.offsetTop) / (vh * 0.22)).toFixed(3) : 1); };
  addEventListener('scroll', show, { passive: true });
  onMotion(show);
  show();
}

// Bars grow as they scroll in.
for (const row of document.querySelectorAll('.duel > div')) scrub(row, (p) => row.style.setProperty('--p', p.toFixed(3)));

// One player for both films: they run together and a handle wipes between them.
const player = $('.player'), [kiln, remotion] = player.querySelectorAll('video'), play = $('#play'), seek = $('#seek'), timeText = $('#clock'), wipe = player.querySelector('.wipe'), grip = player.querySelector('.grip');
const LENGTH = 28, stamp = (t) => `0:${String(Math.floor(t)).padStart(2, '0')}`;
const cut = (v) => { v = clamp(v); player.style.setProperty('--cut', v); wipe.value = v * 100; };
const toggle = () => { if (kiln.paused) { remotion.currentTime = kiln.currentTime; Promise.all([kiln.play(), remotion.play()]).catch(() => {}); } else { kiln.pause(); remotion.pause(); } };
const icon = () => { play.innerHTML = kiln.paused ? '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>'; play.setAttribute('aria-label', kiln.paused ? 'Play' : 'Pause'); };
kiln.muted = remotion.muted = true;
kiln.addEventListener('play', icon);
kiln.addEventListener('pause', icon);
kiln.addEventListener('ended', () => remotion.pause());
kiln.addEventListener('timeupdate', () => {
  const total = kiln.duration || LENGTH;
  seek.value = (kiln.currentTime / total) * 1000;
  seek.style.setProperty('--at', kiln.currentTime / total);
  timeText.textContent = `${stamp(kiln.currentTime)} / ${stamp(total)}`;
  if (!kiln.paused && Math.abs(kiln.currentTime - remotion.currentTime) > 0.12) remotion.currentTime = kiln.currentTime;
});
seek.addEventListener('input', () => { const t = (seek.value / 1000) * (kiln.duration || LENGTH); kiln.currentTime = remotion.currentTime = t; seek.style.setProperty('--at', seek.value / 1000); });
play.addEventListener('click', toggle);
player.querySelector('.screens').addEventListener('click', (e) => { if (!e.target.closest('.grip')) toggle(); });
wipe.addEventListener('input', () => cut(wipe.value / 100));
grip.addEventListener('pointerdown', (e) => { grip.setPointerCapture(e.pointerId); e.preventDefault(); });
grip.addEventListener('pointermove', (e) => { if (grip.hasPointerCapture(e.pointerId)) { const r = player.querySelector('.screens').getBoundingClientRect(); cut((e.clientX - r.left) / r.width); } });
icon();
cut(0.5);

// A tiny reader for a few G-Lang words, written for this page. Kiln itself does far more.
const input = document.querySelector('.furnace textarea'), ink = document.querySelector('.pen pre');
const canvas = document.querySelector('.furnace canvas');
const error = document.querySelector('#furnace-error');
const SAMPLES = [
  input.value,
  'scene 3s bg-[#1d3b2f]\n  text "Paid in" in up @.2 each .035 letter\n  count 30 2 "#" text-[150px] in up @.4 1.4s\n  text "days" in up @.5 each .035 letter',
  'scene 3.4s bg-[#f3e9dc]\n  text "Slow" text-[90px] text-[#c4532a] in fade @.2 each .12 letter\n  text "then quick" text-[54px] text-[#2a1712] in pop @1.2 each .03 letter',
];
let film = null;
function parse(source) {
  const scene = { length: 3, bg: '#1b0f0b', items: [] };
  source.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const fail = (why) => { throw new Error(`Line ${i + 1}: ${why}`); };
    if (line.startsWith('scene')) {
      scene.length = Math.min(20, Math.max(0.5, Number(line.match(/^scene\s+([\d.]+)s/)?.[1] ?? fail('write the length, like scene 3s'))));
      scene.bg = line.match(/\sbg-\[(#[\da-f]{3,8})\]/i)?.[1] ?? scene.bg;
      return;
    }
    const text = line.match(/^text\s+"([^"]*)"/), num = line.match(/^count\s+(-?[\d.]+)\s+(-?[\d.]+)\s+"([^"]*)"/);
    if (!text && !num) fail('start with scene, text "..." or count 0 100 "#"');
    const each = line.match(/\seach\s+([\d.]+)\s+(letter|word)/);
    scene.items.push({
      text: text?.[1], num: num && { from: +num[1], to: +num[2], mask: num[3] },
      size: Math.min(400, +(line.match(/\stext-\[(\d+)px\]/)?.[1] ?? 72)), color: line.match(/\stext-\[(#[\da-f]{3,8})\]/i)?.[1] ?? '#fff1e6',
      move: line.match(/\sin\s+(up|down|fade|pop)/)?.[1] ?? 'fade', at: +(line.match(/\s@([\d.]+)/)?.[1] ?? 0),
      gap: +(each?.[1] ?? 0), by: each?.[2] ?? 'word', time: +(line.match(/\s([\d.]+)s(\s|$)/)?.[1] ?? 0.8),
    });
  });
  if (!scene.items.length) throw new Error('Add a text line to see something.');
  return scene;
}
const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 4;
const s = stage(canvas, () => redraw?.());
let clock = 0;
var redraw = loop(canvas, (_, dt) => {
  if (!film) return;
  const { ctx, w, h } = s;
  clock = moving() ? (clock + dt) % (film.length + 0.6) : film.length;
  ctx.fillStyle = film.bg;
  ctx.fillRect(0, 0, w, h);
  const total = film.items.reduce((sum, it) => sum + it.size * 1.15, 0);
  let widest = 1;
  for (const it of film.items) { ctx.font = `700 ${it.size}px "Inter Variable", Arial`; widest = Math.max(widest, ctx.measureText(it.text ?? String(it.num.from)).width); }
  const scale = Math.min(1, (h * 0.6) / total, (w * 0.68) / widest);
  let y = (h - total * scale) / 2;
  for (const it of film.items) {
    const size = it.size * scale, line = size * 1.15;
    ctx.font = `700 ${size}px "Inter Variable", Arial`;
    ctx.fillStyle = it.color;
    ctx.textBaseline = 'middle';
    const value = it.num ? it.num.mask.replace('#', Math.round(it.num.from + (it.num.to - it.num.from) * ease((clock - it.at) / it.time))) : it.text;
    const bits = it.gap ? (it.by === 'letter' ? [...value] : value.split(/(?<=\s)/)) : [value];
    let x = (w - ctx.measureText(value).width) / 2;
    bits.forEach((bit, i) => {
      const p = ease((clock - it.at - i * it.gap) / 0.55), width = ctx.measureText(bit).width;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(x + width / 2, y + line / 2 + (it.move === 'up' ? 1 : it.move === 'down' ? -1 : 0) * (1 - p) * size * 0.6);
      if (it.move === 'pop') ctx.scale(0.4 + 0.6 * p, 0.4 + 0.6 * p);
      ctx.textAlign = 'center';
      ctx.fillText(bit, 0, 0);
      ctx.restore();
      x += width;
    });
    y += line;
  }
});
const run = () => {
  ink.replaceChildren(...input.value.split('\n').flatMap((l) => [...paint(l, false), '\n']));
  try { film = parse(input.value); error.textContent = ''; clock = 0; redraw(); } catch (e) { error.textContent = e.message; }
  if (/"\s*(fire|burn)\b/i.test(input.value)) ignite();
};
input.addEventListener('input', run);
let sample = 0;
document.querySelector('#next-film').addEventListener('click', () => { input.value = SAMPLES[++sample % SAMPLES.length]; run(); });
document.querySelector('#replay').addEventListener('click', () => { clock = 0; redraw(); });
run();
document.fonts?.ready.then(redraw);

// Secret: write the word fire and the kiln lights up.
function ignite() {
  if (document.querySelector('#embers')) return;
  document.body.classList.add('hot');
  found('kiln', 'The kiln is lit. This is fine.');
  if (!moving()) return;
  const el = Object.assign(document.createElement('canvas'), { id: 'embers' });
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  const e = stage(el);
  const bits = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random() + 1, v: 0.12 + Math.random() * 0.3, r: 0.8 + Math.random() * 2.4, k: Math.random() * 9 }));
  onMotion(() => { if (!moving()) el.remove(); });
  loop(el, (t, dt) => {
    e.ctx.clearRect(0, 0, e.w, e.h);
    e.ctx.globalCompositeOperation = 'lighter';
    for (const b of bits) {
      b.y -= b.v * dt;
      if (b.y < -0.05) b.y = 1.05;
      const life = Math.max(0, Math.min(1, b.y));
      e.ctx.fillStyle = `hsla(${14 + 26 * life}, 100%, ${50 + 20 * life}%, ${life * 0.85})`;
      e.ctx.beginPath();
      e.ctx.arc(b.x * e.w + Math.sin(t * 1.4 + b.k) * 18, b.y * e.h, b.r, 0, 7);
      e.ctx.fill();
    }
  });
}
