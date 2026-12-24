// Paints the courtyard's paving and wall stone: a height map first, then colour and normals from it.
// Run: node tools/stone.mjs   Needs ffmpeg. Writes public/media/lobby/*.webp, all of them tileable.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const S = 1024, dir = fileURLToPath(new URL('../public/media/lobby/', import.meta.url));
mkdirSync(dir, { recursive: true });
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 974711) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const mod = (a, n) => ((a % n) + n) % n, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const noise = (x, y, n, s) => { const u = x * n, v = y * n, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (p, q) => hash(mod(p, n), mod(q, n), s); return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b); };
const fbm = (x, y, n, s, o = 5) => { let v = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { v += noise(x, y, n << i, s + i) * a; t += a; a *= 0.5; } return v / t; };

/** Paving: irregular slabs. Returns the stone's id, the distance to its edge, and its tilt. */
function slabs(x, y, n, s) {
  const wx = x + (fbm(x, y, 6, s + 40, 3) - 0.5) * 0.035, wy = y + (fbm(x, y, 6, s + 50, 3) - 0.5) * 0.035, gx = wx * n, gy = wy * n, i = Math.floor(gx), j = Math.floor(gy);
  let best = [], a = 9;
  const pts = []; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const c = mod(i + p, n), d = mod(j + q, n), px = i + p + 0.5 + (hash(c, d, s) - 0.5) * 0.82, py = j + q + 0.5 + (hash(c, d, s + 1) - 0.5) * 0.82, dd = Math.hypot(px - gx, (py - gy)); pts.push([px, py, dd, d * n + c]); if (dd < a) { a = dd; best = pts[pts.length - 1]; } }
  let edge = 9; for (const p of pts) { if (p === best) continue; const mx = (p[0] + best[0]) / 2, my = (p[1] + best[1]) / 2, dx = p[0] - best[0], dy = p[1] - best[1], l = Math.hypot(dx, dy); edge = Math.min(edge, ((mx - gx) * dx + (my - gy) * dy) / l); }
  return { id: best[3], edge: edge / n, tx: gx - best[0], ty: gy - best[1] };
}
/** Wall: courses of blocks with uneven lengths. */
function blocks(x, y, rows, s) {
  const wx = x + (fbm(x, y, 8, s + 40, 3) - 0.5) * 0.012, wy = y + (fbm(x, y, 8, s + 50, 3) - 0.5) * 0.012, r = Math.floor(wy * rows), row = mod(r, rows), n = 4 + Math.floor(hash(row, 3, s) * 2), u = wx * n + hash(row, 7, s), k = Math.floor(u);
  const cut = (i) => i + (hash(mod(i, n), row, s + 9) - 0.5) * 0.5; let i = k; if (u < cut(k)) i--; else if (u > cut(k + 1)) i++;
  const l = (u - cut(i)) / n, e = (cut(i + 1) - u) / n, f = wy * rows - r;
  return { id: row * 16 + mod(i, n), edge: Math.min(l, e, f / rows, (1 - f) / rows), tx: l - e, ty: f - 0.5 };
}
function paint(name, cells, look) {
  const H = new Float32Array(S * S), rgb = Buffer.alloc(S * S * 3), nrm = Buffer.alloc(S * S * 3);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, c = cells(u, v), tone = hash(c.id, 1, 77), a = fbm(u, v, 8, 11), b = fbm(u, v, 32, 21, 4), grit = hash(x, y, 5);
    const face = step(0, look.round, c.edge - look.gap - (b - 0.5) * 0.006), chip = step(0.62, 0.74, fbm(u, v, 14, 31, 4)) * 0.35 * step(0.03, 0.0, c.edge - look.gap);
    const pit = step(0.68, 0.78, fbm(u, v, 48, 61, 3));
    H[y * S + x] = face * (0.72 + (tone - 0.5) * 0.18 + c.tx * (hash(c.id, 2, 7) - 0.5) * look.tilt + c.ty * (hash(c.id, 3, 7) - 0.5) * look.tilt) - chip * 0.5 + (a - 0.5) * 0.2 + (b - 0.5) * 0.16 - pit * 0.05 + (grit - 0.5) * 0.012;
    const moss = clamp(step(0.5, 0.72, fbm(u, v, 5, 91)) * look.moss * (1.25 - face * 0.85) + (1 - face) * 0.55 * step(0.35, 0.6, fbm(u, v, 12, 95)));
    const light = (0.72 + tone * 0.34) * (0.74 + a * 0.5) * (0.8 + b * 0.4) * (0.44 + face * 0.56) * (1 - pit * 0.22) * (0.96 + grit * 0.08), warm = hash(c.id, 4, 7);
    const base = [mix(look.a[0], look.b[0], warm), mix(look.a[1], look.b[1], warm), mix(look.a[2], look.b[2], warm)], green = [70 + b * 40, 84 + b * 44, 38 + b * 20];
    for (let k = 0; k < 3; k++) rgb[(y * S + x) * 3 + k] = clamp(mix(base[k] * light, green[k] * (0.6 + face * 0.4), moss), 0, 255);
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const h = (p, q) => H[mod(q, S) * S + mod(p, S)], dx = (h(x + 1, y) - h(x - 1, y)) * look.deep, dy = (h(x, y + 1) - h(x, y - 1)) * look.deep, l = Math.hypot(dx, dy, 1), o = (y * S + x) * 3;
    nrm[o] = 127.5 - (dx / l) * 127.5; nrm[o + 1] = 127.5 + (dy / l) * 127.5; nrm[o + 2] = 127.5 + 127.5 / l;
  }
  for (const [data, file, q] of [[rgb, name, 74], [nrm, `${name}-n`, 78]]) { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${S}x${S}`, '-i', '-', '-c:v', 'libwebp', '-quality', q, `${dir}${file}.webp`], { input: data }); if (r.status) throw new Error(String(r.stderr)); }
}
paint('paving', (x, y) => slabs(x, y, 7, 3), { gap: 0.0022, round: 0.007, tilt: 0.12, moss: 0.5, deep: 5, a: [176, 166, 146], b: [150, 150, 144] });
paint('wall', (x, y) => blocks(x, y, 7, 8), { gap: 0.0012, round: 0.007, tilt: 0.1, moss: 0.55, deep: 5, a: [168, 157, 136], b: [138, 137, 128] });
