// The rifle, and its skins: one for each project. Built from outlines, so a skin wraps the side like a real one.
import { BoxGeometry, CanvasTexture, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Shape, SRGBColorSpace, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const poly = (pts, depth, bevel = 0.003, holes = []) => {
  const s = new Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  for (const h of holes) { const q = new Shape(); h.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); s.holes.push(q); }
  return new ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -depth / 2 + bevel);
};
const box = (w, h, d, x, y, z = 0) => new BoxGeometry(w, h, d).translate(x, y, z);
const pipe = (r, l, x, y, z = 0, sides = 20) => new CylinderGeometry(r, r, l, sides).rotateZ(Math.PI / 2).translate(x, y, z);
const slot = (x, y, w, h) => [[x + h / 2, y], [x + w - h / 2, y], [x + w, y + h / 2], [x + w - h / 2, y + h], [x + h / 2, y + h], [x, y + h / 2]];
const wrap = (list) => {
  const g = mergeGeometries(list.map((q) => { const p = q.index ? q.toNonIndexed() : q; return p; })), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + 0.31) / 0.92; uv[i * 2 + 1] = (p.getY(i) + p.getZ(i) * 0.4 + 0.24) / 0.46; }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
};
let shapes;
/** Forward is +x, up is +y, and the origin is the top of the grip. */
function outline() {
  if (shapes) return shapes;
  const B = 0.066, painted = [
    poly([[-0.062, 0.02], [-0.045, 0.002], [0.05, 0.0], [0.058, -0.03], [0.128, -0.034], [0.134, 0.012], [0.165, 0.03], [0.165, 0.044], [-0.062, 0.044]], 0.036),
    poly([[-0.066, 0.044], [0.168, 0.044], [0.168, 0.088], [-0.05, 0.088], [-0.066, 0.08]], 0.04),
    poly([[0.17, 0.034], [0.42, 0.04], [0.428, 0.05], [0.428, 0.088], [0.17, 0.088]], 0.046, 0.007, [0.2, 0.255, 0.31, 0.365].map((x) => slot(x, 0.057, 0.042, 0.014))),
    poly([[-0.3, -0.05], [-0.288, -0.056], [-0.262, -0.052], [-0.2, 0.024], [-0.12, 0.034], [-0.115, 0.082], [-0.13, 0.088], [-0.292, 0.086], [-0.3, 0.078]], 0.036, 0.006, [[[-0.278, -0.018], [-0.225, 0.038], [-0.278, 0.042]]]),
  ];
  const mag = [], bow = (t) => [0.094 + t * t * 0.05, -0.03 - t * 0.155];
  { const L = [], R = []; for (let i = 0; i <= 8; i++) { const [x, y] = bow(i / 8), a = 0.13 + i * 0.055; L.push([x - 0.031 * Math.cos(a), y - 0.031 * Math.sin(a) * 0.6]); R.push([x + 0.031 * Math.cos(a), y + 0.031 * Math.sin(a) * 0.6]); } mag.push(poly([...L, ...R.reverse()], 0.024, 0.003)); }
  painted.push(...mag);
  const steel = [
    poly([[-0.022, 0.006], [0.02, 0.006], [0.012, -0.03], [-0.018, -0.1], [-0.05, -0.096], [-0.036, -0.04]], 0.03, 0.007),
    poly([[0.012, 0.004], [0.058, 0.004], [0.058, -0.032], [0.05, -0.037], [0.016, -0.034], [0.012, -0.028]], 0.012, 0.002, [[[0.017, 0.0], [0.053, 0.0], [0.053, -0.028], [0.047, -0.032], [0.02, -0.029]]]),
    poly([[0.031, 0.002], [0.037, 0.002], [0.036, -0.012], [0.041, -0.022], [0.036, -0.023], [0.03, -0.012]], 0.006, 0.001),
    pipe(0.0145, 0.1, -0.1, B), pipe(0.0085, 0.2, 0.5, B), pipe(0.0125, 0.055, 0.585, B), pipe(0.0142, 0.008, 0.556, B), pipe(0.0142, 0.006, 0.612, B),
    box(0.05, 0.02, 0.003, 0.075, 0.064, 0.0205), box(0.014, 0.008, 0.012, 0.028, 0.06, 0.024), box(0.022, 0.008, 0.014, -0.058, 0.086, 0),
    box(0.012, 0.05, 0.03, 0.12, -0.005), box(0.01, 0.1, 0.034, -0.302, 0.015), pipe(0.006, 0.02, -0.02, 0.022, 0.02), pipe(0.005, 0.044, 0.14, 0.028, 0),
    // Sight, front post and a small light
    box(0.075, 0.012, 0.026, 0.045, 0.101), poly([[0.012, 0.106], [0.078, 0.106], [0.078, 0.112], [0.07, 0.15], [0.03, 0.15], [0.012, 0.118]], 0.034, 0.004, [[[0.034, 0.112], [0.071, 0.112], [0.066, 0.144], [0.036, 0.144]]]),
    box(0.012, 0.035, 0.006, 0.405, 0.108), box(0.026, 0.008, 0.02, 0.405, 0.096), pipe(0.0115, 0.06, 0.375, 0.066, 0.034), box(0.03, 0.012, 0.012, 0.37, 0.066, 0.026),
    new TorusGeometry(0.009, 0.002, 6, 14).translate(-0.3, -0.035, 0),
  ];
  for (let x = -0.045; x < 0.42; x += 0.0125) steel.push(box(0.0072, 0.007, 0.021, x, 0.0905));
  for (let x = 0.185; x < 0.42; x += 0.0125) steel.push(box(0.0072, 0.006, 0.02, x, 0.036));
  for (let i = 1; i < 7; i++) { const [x, y] = bow(i / 7); steel.push(box(0.056, 0.003, 0.0262, x, y).rotateZ(0)); }
  shapes = { painted: wrap(painted), steel: wrap(steel), glass: wrap([box(0.002, 0.034, 0.026, 0.052, 0.129)]) };
  return shapes;
}
export function buildRifle(texture) {
  const g = new Group(), s = outline();
  const paint = new MeshStandardMaterial({ map: texture, roughness: 0.42, metalness: 0.25 }), dark = new MeshStandardMaterial({ color: '#25282c', roughness: 0.46, metalness: 0.55 }), glass = new MeshStandardMaterial({ color: '#ff8b2e', emissive: '#ff5a00', emissiveIntensity: 0.35, roughness: 0.1, transparent: true, opacity: 0.45 });
  for (const [geo, mat] of [[s.painted, paint], [s.steel, dark], [s.glass, glass]]) { const m = new Mesh(geo, mat); m.castShadow = geo !== s.glass; m.receiveShadow = true; g.add(m); }
  g.userData.paint = paint;
  return g;
}
export const place = (g, { at, aim, up }) => { const x = [...aim], d = up[0] * x[0] + up[1] * x[1] + up[2] * x[2], y = up.map((v, i) => v - x[i] * d), l = Math.hypot(...y); y.forEach((v, i) => (y[i] = v / l)); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; new Matrix4().set(x[0], y[0], z[0], at[0], x[1], y[1], z[1], at[1], x[2], y[2], z[2], at[2], 0, 0, 0, 1).decompose(g.position, g.quaternion, g.scale); return g; };

// Skins, painted at 1024 by 512
const TAU = Math.PI * 2;
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const fade = (g, stops, x0, y0, x1, y1) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); g.fillStyle = f; g.fillRect(0, 0, 1024, 512); };
const wear = (g, r, much) => { g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 700 * much; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '200,200,195' : '20,20,22'},${r() * 0.35})`; const l = r() ** 4 * 46 + 1; g.save(); g.translate(r() * 1024, r() * 512); g.rotate((r() - 0.5) * 0.7); g.fillRect(0, 0, l, 1 + r() * 1.6); g.restore(); } };
export const SKINS = {
  gradian: { gun: 'Gradian', name: 'Sky Fade', wear: 'Factory New', tier: 'covert', kind: 'Video studio', href: './gradian.html', line: 'About 32,000 lines of C++ in a browser tab. Handles better than you do.', much: 0.05,
    paint: (g) => { fade(g, ['#1c62c4', '#3f97ea', '#8cc6f5', '#ffc59a', '#ff8c5a', '#f2603f'], 40, 120, 900, 380); g.globalAlpha = 0.28; for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#fff' : '#1c5fb0'; g.beginPath(); g.moveTo(0, 512); for (let x = 0; x <= 1024; x += 8) g.lineTo(x, 120 + i * 58 + Math.sin(x * 0.007 + i * 1.3) * 46 + Math.sin(x * 0.017 + i) * 12); g.lineTo(1024, 512); g.fill(); } g.globalAlpha = 1; } },
  kiln: { gun: 'Kiln', name: 'Molten G-Lang', wear: 'Minimal Wear', tier: 'covert', kind: 'Film engine and language', href: './kiln.html', line: '103 lines against 602. Even my guns are shorter to write.', much: 0.2,
    paint: (g, r) => { fade(g, ['#120804', '#2a0f06', '#5a1c07', '#a83208'], 0, 0, 0, 512); g.lineCap = 'round'; for (let i = 0; i < 46; i++) { let x = r() * 1024, y = r() * 512; const pts = [[x, y]]; for (let k = 0; k < 9; k++) pts.push([x += (r() - 0.35) * 70, y += (r() - 0.5) * 60]); for (const [w, c] of [[13, '#ff4a0a30'], [6, '#ff6a14a0'], [2.2, '#ffd08a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, n) => (n ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); } } g.font = '700 21px monospace'; g.fillStyle = '#ffb877a0'; ['film "launch" 28s', 'scene card { rise }', 'camera push 1.2', 'light warm from left', 'text "Paid" pop'].forEach((t, i) => g.fillText(t, 60 + i * 178, 150 + ((i * 97) % 240))); } },
  argus: { gun: 'ARGUS', name: 'All-Seeing', wear: 'Factory New', tier: 'classified', kind: 'Desktop assistant', href: './argus.html', line: 'It watches you reload. It has notes. It graded its own condition.', much: 0.08,
    paint: (g, r) => { fade(g, ['#170b2e', '#3b1a78', '#7a3fe0', '#2a1158'], 0, 0, 1024, 512); for (let i = 0; i < 34; i++) { const x = (i % 9) * 122 + (Math.floor(i / 9) % 2) * 60, y = 60 + Math.floor(i / 9) * 122, s = 34 + r() * 16; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.7); g.fillStyle = '#f3ecff'; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.95, s, 0); g.quadraticCurveTo(0, s * 0.95, -s, 0); g.fill(); g.fillStyle = r() < 0.3 ? '#ff9f43' : '#8b5cf6'; g.beginPath(); g.arc(0, 0, s * 0.4, 0, TAU); g.fill(); g.fillStyle = '#0d0618'; g.beginPath(); g.arc(0, 0, s * 0.2, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-s * 0.13, -s * 0.15, s * 0.08, 0, TAU); g.fill(); g.restore(); } } },
  vortex: { gun: 'Vortex VFX', name: 'Touch Grass', wear: 'Field-Tested', tier: 'restricted', kind: "Motion designer's portfolio", href: './vortex.html', line: 'Field-Tested, in an actual field. Cannot be equipped indoors, apparently.', much: 0.25,
    paint: (g, r) => { fade(g, ['#3f9be0', '#8cc9f2', '#dff1fb'], 0, 0, 0, 330); g.fillStyle = '#ffffffe0'; for (let i = 0; i < 60; i++) { const c = Math.floor(i / 10); g.beginPath(); g.arc(90 + c * 175 + (r() - 0.5) * 110, 105 + (c % 2) * 46 + (r() - 0.5) * 24, 14 + r() * 22, 0, TAU); g.fill(); } for (let i = 0; i < 5200; i++) { const x = r() * 1024, y = 512 - r() * 235, h = 26 + r() * 44, b = (r() - 0.4) * 26; g.strokeStyle = `hsl(${86 + r() * 30} ${52 + r() * 20}% ${20 + r() * 32}%)`; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * 0.6, x + b, y - h); g.stroke(); } } },
  voiceguard: { gun: 'VoiceGuard', name: 'Paper Trail', wear: 'Well-Worn', tier: 'milspec', kind: 'Voice clone detector', href: './voiceguard.html', line: 'Tells fake voices from real ones. Your callouts scored "fake".', much: 0.5,
    paint: (g, r) => { fade(g, ['#efe6d0', '#e2d5b6'], 0, 0, 1024, 512); g.strokeStyle = '#b9a67c70'; g.lineWidth = 1; for (let i = 0; i < 1024; i += 20) { g.strokeRect(i, -2, 0, 520); g.strokeRect(-2, i, 1030, 0); } for (let k = 0; k < 6; k++) { g.strokeStyle = k % 2 ? '#1c1a17' : '#c22b22'; g.lineWidth = 3.4; g.beginPath(); for (let x = 0; x <= 1024; x += 2) { const a = (Math.sin(x * 0.011 + k * 2) * 0.5 + 0.5) ** 2 * 38; g.lineTo(x, 60 + k * 80 + Math.sin(x * (0.16 + k * 0.03)) * a + (r() - 0.5) * a * 0.6); } g.stroke(); } } },
  dashboard: { gun: 'Old Dashboard', name: 'First Project', wear: 'Battle-Scarred', tier: 'consumer', kind: 'Where it started', href: './dashboard.html', line: 'Worth nothing. Will never sell it.', much: 2.2,
    paint: (g, r) => { fade(g, ['#1d5f63', '#2f8a85'], 0, 0, 1024, 512); for (let i = 0; i < 90; i++) { g.fillStyle = ['#f4f1e6', '#f0b429', '#174a4e', '#5bbab0', '#e2583e'][Math.floor(r() * 5)]; const s = 32; g.fillRect(Math.floor(r() * 32) * s, Math.floor(r() * 16) * s, s * (1 + Math.floor(r() * 2)), s); } } },
  standard: { gun: 'Unity shooter', name: 'Work in Progress', wear: 'Not Finished', tier: 'milspec', kind: 'The game itself', href: '', line: "The game this lobby is waiting for. No date. The gun doesn't know either.", much: 0.3,
    paint: (g) => { g.fillStyle = '#e8892b'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#1a1b1d'; for (let x = -600; x < 1100; x += 92) { g.beginPath(); g.moveTo(x, 512); g.lineTo(x + 300, 0); g.lineTo(x + 346, 0); g.lineTo(x + 46, 512); g.fill(); } g.fillStyle = '#f5f0e2'; g.fillRect(560, 285, 210, 62); g.fillStyle = '#1a1b1d'; g.font = '800 50px "Barlow Condensed", sans-serif'; g.fillText('TODO: SKIN', 572, 334); } },
};
export const TIERS = { covert: '#eb4b4b', classified: '#d32ce6', restricted: '#8847ff', milspec: '#4b69ff', consumer: '#b0c3d9', special: '#ffc83d' };
const made = {};
export function skin(id) {
  if (made[id]) return made[id];
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), g = c.getContext('2d'), r = rnd(id.length * 7919 + id.charCodeAt(0)), s = SKINS[id];
  s.paint(g, r); wear(g, r, s.much);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return (made[id] = t);
}
