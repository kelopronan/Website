// Point clouds for the project showcase. Each maker returns [x, y, z, colour] in roughly -1..1.
const TAU = Math.PI * 2, R = Math.random;
const lerpHex = (stops, t) => {
  const f = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1), i = Math.floor(f), k = f - i, a = stops[i], b = stops[i + 1];
  return [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * k);
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ramp = (...hex) => { const s = hex.map(rgb); return (t) => lerpHex(s, t); };
const sky = ramp('#7cc4ff', '#dce8de', '#ffb58a', '#ef967f'), fire = ramp('#fff3c0', '#ffb02e', '#ff5a1c', '#7a1c08'), green = ramp('#2f5a1c', '#6aa838', '#c9ec7a'), paper = ramp('#b3261e', '#ff8d7a'), amber = ramp('#ff9d2e', '#ffffff'), mint = ramp('#0b8f66', '#8ff0cd');
const mind = ['#8b93ff', '#ffd166', '#4ade80', '#c084fc', '#ff7b7b', '#5cc8ff'].map(rgb);

function gradian() { // a film frame with a play button
  if (R() < 0.34) { let x, y; do { x = R(); y = R() * 2 - 1; } while (Math.abs(y) > 1 - x); return [x * 0.55 - 0.18, y * 0.36, (R() - 0.5) * 0.2, sky(x)]; }
  const t = R() * 4, s = Math.floor(t), k = (t - s) * 2 - 1, w = 1.15, h = 0.72, e = (R() - 0.5) * 0.06, p = s === 0 ? [k * w, h] : s === 1 ? [w, k * h] : s === 2 ? [k * w, -h] : [-w, k * h];
  return [p[0] + e, p[1] + e, (R() - 0.5) * 0.24, sky((p[0] + w) / (2 * w))];
}
function kiln() { // a flame
  const h = R() ** 1.3, a = R() * TAU, tongue = R() < 0.3, w = Math.sqrt(h) * (1 - h) ** 1.15 * (tongue ? 0.85 : 1.55), r = w * (0.5 + 0.5 * R()), lean = Math.sin(h * 4.6) * 0.2 * h + (tongue ? 0.34 * Math.sqrt(h) : 0);
  return [Math.cos(a) * r + lean, 0.85 - h * (tongue ? 1.15 : 1.85), Math.sin(a) * r, fire(h * 0.7 + (r / 0.7) * 0.35)];
}
function argus() { // a brain: points sit on the folds and leave the grooves dark
  for (;;) {
    const u = Math.acos(1 - 2 * R()), v = R() * TAU, side = R() < 0.5 ? -1 : 1;
    let x = Math.sin(u) * Math.cos(v) * 0.5, y = Math.cos(u) * 0.66, z = Math.sin(u) * Math.sin(v) * 0.98;
    const n = Math.sin(x * 5 + z * 3.1) + Math.sin(y * 6.3 - z * 4.2 + side) + Math.sin(z * 6.7 + x * 7 + y * 2.4);
    if (Math.abs(Math.sin(n * 2.6)) < 0.62) continue;
    if (y > 0.28) y = 0.28 + (y - 0.28) * 0.35;
    x += 0.4;
    if (x < 0.05) x = 0.05;
    if (R() < 0.1) { const a = R() * TAU, b = Math.acos(1 - 2 * R()); return [Math.sin(b) * Math.cos(a) * 0.36, 0.5 + Math.round(Math.cos(b) * 7) / 7 * 0.2, -0.68 + Math.sin(b) * Math.sin(a) * 0.24, mind[3]]; }
    return [x * side, y - 0.05, z, mind[Math.floor((z + 1) * 1.6 + (y + 1) * 1.4) % 6]];
  }
}
function vortex() { // blades of grass
  const b = Math.floor(R() * 64), g = (n) => Math.abs(Math.sin(b * n)) % 1, t = R(), x = (g(12.9) * 2 - 1) * 1.25, z = (g(78.2) * 2 - 1) * 0.5, h = 0.6 + g(3.7) * 1.05, lean = (g(5.1) - 0.32) * 0.95;
  return [x + lean * t * t + (R() - 0.5) * 0.05 * (1 - t), 0.8 - t * h * (1 - 0.18 * t), z, green(t)];
}
function voiceguard() { // a voice, as a ring of sound
  const x = R() * 2 - 1, env = (0.22 + 0.78 * Math.abs(Math.sin(x * 5.2 + 0.6))) * (1 - x * x * 0.55), a = R() * TAU, k = Math.round(x * 34) / 34;
  return [k * 1.3, Math.cos(a) * env * 0.72, Math.sin(a) * env * 0.42, paper(env)];
}
function shooter() { // a target with a crosshair
  const k = R(), a = R() * TAU;
  if (k < 0.3) { const s = Math.floor(R() * 4) * (TAU / 4), r = 0.36 + R() * 0.8; return [Math.cos(s) * r + (R() - 0.5) * 0.05, Math.sin(s) * r + (R() - 0.5) * 0.05, 0.25, amber(1)]; }
  if (k < 0.42) { const r = Math.sqrt(R()) * 0.13; return [Math.cos(a) * r, Math.sin(a) * r, 0.25, amber(0)]; }
  const ring = R() < 0.55 ? 0.86 : 0.5, r = ring + (R() - 0.5) * 0.09;
  return [Math.cos(a) * r, Math.sin(a) * r, 0, amber(ring === 0.86 ? 0 : 0.5)];
}
function dashboard() { // stacked database discs
  const a = R() * TAU, disc = Math.floor(R() * 3), top = R() < 0.45, r = top ? Math.sqrt(R()) * 0.82 : 0.82;
  return [Math.cos(a) * r, -0.66 + disc * 0.52 + (top ? 0 : R() * 0.36), Math.sin(a) * r, mint(top ? 0.8 : 0.15)];
}
export const SHAPES = { gradian, kiln, argus, vortex, voiceguard, shooter, dashboard };
