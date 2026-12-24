// Sculpts the four operators in the shooter lobby from distance fields, and writes public/media/operators/.
// Run: node tools/operators.mjs   Each part (cloth, vest, mask...) is its own surface, so the edges stay sharp.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const { sin, cos, abs, max, min, hypot, sqrt, floor, PI, exp } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);

// Noise
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w), m = (p, q, t) => p + (q - p) * t; return m(m(m(hash(i, j, k), hash(i + 1, j, k), a), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b), m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c); };
const ridge = (x, y, z) => 1 - abs(noise(x, y, z) * 2 - 1);

// Shapes
const cap = (a, b, ra, rb = ra) => { const ba = sub(b, a), l2 = dot(ba, ba); return (p) => { const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2], t = clamp((x * ba[0] + y * ba[1] + z * ba[2]) / l2); return hypot(x - ba[0] * t, y - ba[1] * t, z - ba[2] * t) - ra - (rb - ra) * t; }; };
const ell = (c, r) => (p) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = hypot(x, y, z), k1 = hypot(x / r[0], y / r[1], z / r[2]); return k1 < 1e-6 ? -min(...r) : (k0 * (k0 - 1)) / k1; };
const basis = (rx = 0, ry = 0, rz = 0) => { const [a, b, c, d, e, f] = [cos(rx), sin(rx), cos(ry), sin(ry), cos(rz), sin(rz)]; return [[c * e + d * b * f, a * f, -d * e + c * b * f], [-c * f + d * b * e, a * e, d * f + c * b * e], [d * a, -b, c * a]]; };
const boxIn = (c, h, r, m) => (p) => { const q = sub(p, c), x = abs(dot(q, m[0])) - h[0] + r, y = abs(dot(q, m[1])) - h[1] + r, z = abs(dot(q, m[2])) - h[2] + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; };
const box = (c, h, r, ...rot) => boxIn(c, h, r, basis(...rot));
const tube = (c, axis, r, half, round = 0.004, inner = 0) => { const n = unit(axis); return (p) => { const q = sub(p, c), t = dot(q, n), d = sqrt(max(0, dot(q, q) - t * t)); let a = d - r + round; if (inner) a = max(a, inner - d + round); const b = abs(t) - half + round; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - round; }; };
const all = (list) => (p) => { let d = 9; for (const f of list) { const v = f(p); if (v < d) d = v; } return d; };
const blend = (list, k) => (p) => { let d = 9; for (const f of list) d = smin(d, f(p), k); return d; };

/** A hand closed around a bar: centre c, bar direction g, thickness r. `from` points from the bar to the palm. */
function grip(c, g, r, from, flip = 1) {
  g = unit(g); const u = unit(sub(from, add([0, 0, 0], g, dot(from, g)))), v = cross(g, u), parts = [];
  const at = (s, ang, rr) => add(add(add(c, g, s), u, cos(ang) * rr), v, sin(ang) * rr);
  for (let i = 0; i < 4; i++) { const s = (i - 1.5) * 0.0215, R = r + 0.011, w = [0.0112, 0.0118, 0.0115, 0.0102][i]; let last = at(s, 0.35 * flip, R + 0.006); for (const a of [1.15, 2.0, 2.85, 3.5]) { const now = at(s, a * flip, R + (a > 3 ? -0.002 : 0)); parts.push(cap(last, now, w * 1.05, w)); last = now; } }
  parts.push(cap(at(0.03, -0.2 * flip, r + 0.018), at(0.045, -1.4 * flip, r + 0.013), 0.017, 0.0125), cap(at(0.045, -1.4 * flip, r + 0.013), at(0.052, -2.3 * flip, r + 0.012), 0.0125, 0.0105));
  const palm = boxIn(at(0, 0.1 * flip, r + 0.017), [0.02, 0.04, 0.044], 0.016, [u, v, g]);
  return blend([palm, ...parts], 0.008);
}
/** An open or loosely curled hand from the wrist along direction d, palm facing n. */
function hand(wrist, d, n, curl = 0.5, spread = 0.05) {
  d = unit(d); n = unit(sub(n, add([0, 0, 0], d, dot(n, d)))); const s = cross(d, n), parts = [], mid = add(wrist, d, 0.05);
  for (let i = 0; i < 4; i++) { const o = (i - 1.5), root = add(add(wrist, d, 0.09), s, o * 0.02); let dir = unit(add(d, s, o * spread)), last = root; for (const l of [0.036, 0.026, 0.021]) { dir = unit(add(dir, n, curl)); const now = add(last, dir, l); parts.push(cap(last, now, 0.0108, 0.0098)); last = now; } }
  const root = add(add(wrist, d, 0.04), s, -0.032); const t1 = add(add(root, d, 0.03), s, -0.022), t2 = add(add(t1, d, 0.026), n, 0.012); parts.push(cap(root, t1, 0.0145, 0.0125), cap(t1, t2, 0.0125, 0.011));
  return blend([boxIn(mid, [0.017, 0.046, 0.042], 0.015, [n, d, s]), ...parts], 0.009);
}

/** Builds the parts of one operator from its joints. */
function operator(o) {
  const J = o.joints, L = 1, body = [], parts = {};
  const { pelvis, chest, neck, head } = J, up = unit(sub(chest, pelvis));
  const T = basis(o.lean ?? 0, o.twist ?? 0, 0);
  // Torso and limbs, as one skin of cloth
  const torso = blend([boxIn(add(chest, up, 0.0), [0.168, 0.17, 0.098], 0.085, T), boxIn(lerp(pelvis, chest, 0.42), [0.142, 0.13, 0.092], 0.08, T), boxIn(pelvis, [0.15, 0.09, 0.098], 0.075, basis(0, (o.twist ?? 0) * 0.3)), cap(add(chest, [0, 0.12, -0.015]), neck, 0.085, 0.062), ell(add(chest, [0.09, 0.05, 0.045]), [0.09, 0.08, 0.06]), ell(add(chest, [-0.09, 0.05, 0.045]), [0.09, 0.08, 0.06])], 0.07);
  const limb = [], joints = [];
  for (const s of ['R', 'L']) {
    const [sh, el, wr] = J['arm' + s], [hip, kn, an] = J['leg' + s];
    const bare = o.bare?.includes(s);
    limb.push(cap(sh, lerp(sh, el, 0.2), 0.071, 0.066), cap(lerp(sh, el, 0.1), el, 0.062, 0.05));
    if (!bare) limb.push(cap(el, lerp(el, wr, 0.4), 0.051, 0.052), cap(lerp(el, wr, 0.4), lerp(el, wr, 0.9), 0.05, 0.038), tube(lerp(el, wr, 0.9), sub(wr, el), 0.046, 0.016, 0.01));
    else limb.push(tube(lerp(sh, el, 0.93), sub(el, sh), 0.059, 0.028, 0.012));
    limb.push(cap(hip, lerp(hip, kn, 0.5), 0.098, 0.086), cap(lerp(hip, kn, 0.45), kn, 0.086, 0.069), cap(kn, lerp(kn, an, 0.4), 0.068, 0.072), cap(lerp(kn, an, 0.4), lerp(kn, an, 0.72), 0.072, 0.066), ell(lerp(kn, an, 0.7), [0.077, 0.046, 0.079]));
    joints.push([el, 0.13, 0.011], [kn, 0.15, 0.012], [lerp(kn, an, 0.72), 0.11, 0.014], [hip, 0.13, 0.007]);
  }
  joints.push([lerp(pelvis, chest, 0.35), 0.17, 0.011]);
  const smooth = (p) => { let d = torso(p); for (const f of limb) d = smin(d, f(p), 0.045); return d; };
  const cloth = (p) => {
    let d = smooth(p);
    if (d > 0.05) return d;
    let amp = 0.0022; for (const [c, r, a] of joints) amp += a * 0.62 * exp(-((hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / r) ** 2));
    const w = noise(p[0] * 7 + 3, p[1] * 7, p[2] * 7 + o.seed) - 0.5, lean = p[0] * 11 + p[2] * 7, f = ridge(p[0] * 9 + o.seed, p[1] * 25 + w * 3.4 + lean, p[2] * 9), g = ridge(p[0] * 17 + o.seed * 3, p[1] * 47 + w * 5 - lean * 1.6, p[2] * 17);
    return d - amp * (f ** 5 * 1.5 - 0.3) - amp * 0.45 * (g ** 4 - 0.25) - 0.0016 * (noise(p[0] * 38, p[1] * 38, p[2] * 38) - 0.5);
  };
  parts.cloth = { f: cloth, cell: 0.0068, tris: o.tris * 0.36 };

  // Plate carrier, pouches, belt, pads: shells of the body, so they hug it
  const local = (p) => { const q = sub(p, chest); return [dot(q, T[0]), dot(q, T[1]), dot(q, T[2])]; };
  const inChest = (c, h, r, rx = 0, rz = 0) => { const R = basis(rx, 0, rz); return (p) => { const q = sub(local(p), c), x = abs(dot(q, R[0])) - h[0] + r, y = abs(dot(q, R[1])) - h[1] + r, z = abs(dot(q, R[2])) - h[2] + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; }; };
  const vest = (p) => {
    const q = local(p), t = torso(p); if (t > 0.13) return t - 0.05;
    const web = 0.0022 * step(0.2, 0.75, sin(q[1] * 2 * PI / 0.036));
    const plate = smax(smax(t - 0.036 - web, abs(q[0]) - 0.132, 0.02), smax(q[1] - 0.155 + abs(q[0]) * 0.28, -q[1] - 0.185, 0.02), 0.02);
    const side = smax(t - 0.024 - web, max(q[1] + 0.015, -q[1] - 0.17), 0.014);
    const strap = smax(t - 0.026, max(abs(abs(q[0]) - 0.1) - 0.03, 0.08 - q[1], -(q[1] - 0.0) - 1), 0.012);
    return min(smin(plate, side, 0.012), strap);
  };
  const gear = [vest];
  for (const x of o.pouches ?? [-0.082, 0, 0.082]) gear.push(inChest([x, -0.115, 0.158], [0.036, 0.062, 0.024], 0.009, -0.03), inChest([x, -0.07, 0.164], [0.038, 0.022, 0.024], 0.007, -0.03), inChest([x, -0.093, 0.19], [0.01, 0.016, 0.004], 0.003));
  gear.push(inChest([0.045, 0.045, 0.152], [0.052, 0.036, 0.018], 0.008), inChest([-0.088, 0.035, 0.143], [0.026, 0.05, 0.02], 0.008), inChest([0.128, 0.075, 0.105], [0.024, 0.055, 0.018], 0.007, 0, -0.1), inChest([0, 0.0, -0.165], [0.115, 0.14, 0.045], 0.03));
  gear.push((p) => inChest([0.138, 0.18, 0.1], [0.004, 0.075, 0.004], 0.003, 0, -0.1)(p));
  const belt = (p) => { const t = smooth(p), y = p[1] - pelvis[1] - 0.045; return smax(t - 0.019, abs(y) - 0.024, 0.008); };
  gear.push(belt, box(add(pelvis, [0, 0.045, 0.128]), [0.034, 0.026, 0.013], 0.006), box(add(pelvis, [0.15, 0.0, 0.03]), [0.03, 0.065, 0.045], 0.012, 0, 0.3), box(add(pelvis, [-0.09, 0.02, 0.115]), [0.034, 0.045, 0.026], 0.01, 0, -0.35), box(add(pelvis, [0.1, 0.0, -0.11]), [0.06, 0.07, 0.04], 0.018));
  for (const s of ['R', 'L']) {
    const [hip, kn, an] = J['leg' + s], down = unit(sub(kn, hip)), out = s === 'R' ? -1 : 1, fwd = unit(o.toe?.[s] ?? [out * 0.35, 0, 1]);
    // knee pad: a hard cap with two straps
    const c = add(kn, fwd, 0.058), side = unit(cross([0, 1, 0], fwd)), shin = unit(sub(kn, an)), F = unit(cross(side, shin));
    const pad = (p) => { const q = sub(p, c), x = dot(q, side), y = dot(q, shin), z = dot(q, F); const e = hypot(x / 0.074, y / 0.094, z / 0.052); let d = (e - 1) * 0.052; d = smax(d, -(z + 0.018), 0.01); return d - 0.004 * step(0.3, 0.8, cos(y * 85)) * step(0.055, 0.03, abs(x)); };
    if (o.pads !== false) gear.push(pad, ...[0.05, -0.06].map((y) => (p) => smax(smooth(p) - 0.0125, abs(dot(sub(p, add(kn, shin, y)), shin)) - 0.012, 0.004)));
    if (s === 'R') { const h = add(add(lerp(hip, kn, 0.38), [-0.115, 0, 0.012], 1), down, 0); const B = basis(0, -0.1, 0.06); gear.push(boxIn(h, [0.024, 0.085, 0.045], 0.012, B), boxIn(add(h, [0, 0.105, -0.012]), [0.015, 0.05, 0.024], 0.008, basis(-0.25, -0.1, 0.06)), ...[0.05, -0.045].map((y) => (p) => smax(smooth(p) - 0.013, abs(p[1] - h[1] - y) - 0.013, 0.004))); }
    if (s === 'L') gear.push(...[0.0].map((y) => (p) => smax(smooth(p) - 0.013, max(abs(p[1] - lerp(hip, kn, 0.42)[1] - y) - 0.016, 0), 0.004)));
  }
  parts.gear = { f: all(gear), cell: 0.005, tris: o.tris * 0.34 };

  // Gloves and boots
  const dark = [];
  for (const s of ['R', 'L']) {
    const [, el, wr] = J['arm' + s], H = o.hands[s], palm = H.grip ? add(H.c, H.from, H.r + 0.02) : wr;
    dark.push(H.grip ? blend([grip(H.c, H.g, H.r, H.from, H.flip), cap(wr, palm, 0.031, 0.027)], 0.02) : blend([hand(wr, H.d, H.n, H.curl, H.spread), cap(add(wr, unit(sub(wr, el)), -0.03), add(wr, H.d, 0.03), 0.031, 0.026)], 0.015), tube(add(wr, unit(sub(wr, el)), -0.02), sub(wr, el), 0.041, 0.02, 0.01));
    const [, , an] = J['leg' + s], out = s === 'R' ? -1 : 1, f = unit(o.toe?.[s] ?? [out * 0.35, 0, 1]), side = cross([0, 1, 0], f);
    const at = (x, y, z) => [an[0] + f[0] * z + side[0] * x, y + (o.lift?.[s] ?? 0), an[2] + f[2] * z + side[2] * x];
    const upper = blend([cap(at(0, 0.065, -0.035), at(0, 0.06, 0.09), 0.047, 0.045), cap(at(0, 0.058, 0.08), at(0, 0.05, 0.15), 0.046, 0.039), cap(at(0, 0.09, -0.01), at(0, 0.23, -0.02), 0.05, 0.056), cap(at(0, 0.12, 0.02), at(0, 0.075, 0.09), 0.045, 0.036)], 0.03);
    const laces = (p) => { const q = sub(p, at(0, 0, 0)), z = dot(q, f), x = dot(q, side); return abs(x) < 0.028 && z > 0 ? 0.0035 * step(0.2, 0.9, sin((q[1] - z * 0.8) * 330)) : 0; };
    const boot = (p) => smax(upper(p) - laces(p), 0.022 + (o.lift?.[s] ?? 0) - p[1], 0.006);
    const sole = (p) => { const q = sub(p, at(0, 0, 0)), z = dot(q, f), x = dot(q, side), y = p[1] - (o.lift?.[s] ?? 0); const w = 0.044 + 0.008 * step(0, 0.1, z), dz = max(abs(z - 0.055) - 0.13 + w * 0.7, 0); const r = hypot(x, dz) - w - 0.003 * step(0, 0.6, sin(z * 260)) * step(0.03, 0.02, y); return smax(r, abs(y - 0.018) - 0.018, 0.005); };
    dark.push(boot, sole);
  }
  parts.dark = { f: all(dark), cell: 0.0046, tris: o.tris * 0.2 };

  // Head
  const N = basis(o.nod ?? 0, o.look ?? 0, o.tilt ?? 0), H = (x, y, z) => [head[0] + N[0][0] * x + N[1][0] * y + N[2][0] * z, head[1] + N[0][1] * x + N[1][1] * y + N[2][1] * z, head[2] + N[0][2] * x + N[1][2] * y + N[2][2] * z];
  const into = (p) => { const q = sub(p, head); return [dot(q, N[0]), dot(q, N[1]), dot(q, N[2])]; }, dir = (x, y, z) => sub(H(x, y, z), head), HB = (c, h, r, rot = [0, 0, 0]) => { const f = box(c, h, r, ...rot); return (p) => f(into(p)); };
  const skull = blend([ell([0, 0.03, -0.012], [0.079, 0.088, 0.098]), ell([0, -0.035, 0.022], [0.06, 0.075, 0.07])], 0.05);
  const cowl = cap(add(neck, [0, -0.05, -0.01]), add(head, [0, -0.05, -0.02]), 0.082, 0.068);
  const cover = (thick, open) => (p) => { const q = into(p), s = skull(q); if (s > 0.09) return min(s - 0.02, cowl(p)); const f = ridge(q[0] * 20 + o.seed, q[1] * 34, q[2] * 20), hood = smin(s - thick, cowl(p) - 0.004, 0.035) - 0.0035 * f * f * step(0.06, -0.09, q[1]) - 0.0015 * f; return open ? smax(hood, -open(q), 0.01) : hood; };
  if (o.face === 'gasmask') {
    parts.hood = { f: cover(0.014, ell([0, -0.012, 0.115], [0.074, 0.096, 0.088])), cell: 0.0046, tris: o.tris * 0.07, head: 1 };
    const rubber = (p) => { const q = into(p), s = skull(q); let d = smax(s - 0.0105, 0.018 - q[2], 0.01); d = smin(d, ell([0, -0.052, 0.082], [0.042, 0.038, 0.036])(q), 0.03); d = smin(d, box([0, 0.008, 0.098], [0.01, 0.045, 0.012], 0.008)(q), 0.02); return d - 0.0018 * step(0.4, 0.9, sin(q[1] * 210)) * step(0.02, 0.045, abs(q[0])) * step(-0.015, -0.03, q[1]); };
    const rims = [], lenses = [];
    for (const s of [-1, 1]) { const c = H(s * 0.0345, 0.019, 0.0905), n = dir(s * 0.36, 0.02, 1); rims.push(tube(c, n, 0.0325, 0.0125, 0.004, 0.0245)); lenses.push(tube(add(c, unit(n), -0.002), n, 0.026, 0.006, 0.004)); }
    const fc = H(-0.05, -0.062, 0.112), fn = dir(-0.72, -0.28, 0.72), can = add(fc, unit(fn), 0.026);
    const metal = all([...rims, tube(can, fn, 0.041, 0.021, 0.004), (p) => { const q = sub(p, can), t = dot(q, unit(fn)); return tube(can, fn, 0.043, 0.004, 0.002)(p) + 0 * t; }, tube(add(can, unit(fn), 0.022), fn, 0.03, 0.004, 0.002), tube(fc, fn, 0.027, 0.02, 0.003), tube(H(0, -0.058, 0.118), dir(0, -0.2, 1), 0.026, 0.012, 0.004), tube(H(0, -0.061, 0.131), dir(0, -0.2, 1), 0.017, 0.004, 0.002), ...[-1, 1].map((s) => tube(H(s * 0.074, -0.03, 0.035), dir(s, 0, 0.35), 0.013, 0.008, 0.003))]);
    parts.rubber = { f: rubber, cell: 0.0036, tris: o.tris * 0.07, head: 1 };
    parts.metal = { f: metal, cell: 0.0024, tris: o.tris * 0.1, head: 1 };
    parts.lens = { f: all(lenses), cell: 0.0026, tris: 900, head: 1 };
  } else {
    const slot = (q) => box([0, 0.012, 0.1], [0.062, 0.021, 0.06], 0.02)(q);
    parts.hood = { f: cover(0.0075, slot), cell: 0.0046, tris: o.tris * 0.08, head: 1 };
    parts.skin = { f: (p) => { const q = into(p); let d = smax(skull(q), abs(q[1] - 0.012) - 0.04, 0.01); d = smin(d, box([0, -0.002, 0.092], [0.009, 0.026, 0.012], 0.008, 0.25)(q), 0.014); d = smin(d, box([0, 0.032, 0.083], [0.05, 0.007, 0.012], 0.006)(q), 0.014); for (const a of o.arms ?? []) d = min(d, a(p)); return d; }, cell: 0.005, tris: o.tris * 0.08, head: 0.5 };
    if (o.face === 'shades') { const list = [-1, 1].map((s) => HB([s * 0.031, 0.012, 0.0935], [0.027, 0.0175, 0.005], 0.006, [0.08, s * 0.28, 0])); parts.lens = { f: all(list), cell: 0.0028, tris: 800, head: 1 }; parts.metal = { f: all([HB([0, 0.018, 0.099], [0.011, 0.0035, 0.004], 0.002), ...[-1, 1].map((s) => HB([s * 0.077, 0.018, 0.04], [0.003, 0.005, 0.055], 0.002, [0, -s * 0.28, 0]))]), cell: 0.0024, tris: 500, head: 1 }; }
    else parts.lens = { f: all([-1, 1].map((s) => (p) => ell([s * 0.031, 0.012, 0.0765], [0.0135, 0.007, 0.009])(into(p)))), cell: 0.0026, tris: 400, head: 1 };
  }
  if (o.cap) { const crown = (p) => { const q = into(p), s = skull(q); return smax(s - 0.017, 0.045 - q[1] - q[2] * 0.1, 0.006); }, peak = (p) => { const q = into(p), z = q[2] - 0.085, y = q[1] - 0.05 + z * 0.25 + q[0] * q[0] * 3; return smax(hypot(q[0], max(z, 0) * 0.95) - 0.075, max(abs(y) - 0.0045, -z - 0.03), 0.004); }; parts.cap = { f: (p) => smin(crown(p), peak(p), 0.006), cell: 0.004, tris: o.tris * 0.06, head: 1 }; }
  const fs = Object.values(parts).map((x) => x.f);
  return { parts, whole: (p) => { let d = 9; for (const f of fs) d = min(d, f(p)); return d; }, neck, head, L };
}

/** Surface nets over the thin band where the field changes sign. */
function mesh(f, cell, lo, hi) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 2), B = 8, reach = cell * B * 0.9 + 0.03, val = new Map(), key = (i, j, k) => (i * n[1] + j) * n[2] + k;
  const at = (i, j, k) => { const id = key(i, j, k); let v = val.get(id); if (v === undefined) { v = f([lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell]); val.set(id, v); } return v; };
  const pos = [], idx = [], cellV = new Map(), cells = [];
  for (let a = 0; a < n[0]; a += B) for (let b = 0; b < n[1]; b += B) for (let c = 0; c < n[2]; c += B) {
    if (abs(f([lo[0] + (a + B / 2) * cell, lo[1] + (b + B / 2) * cell, lo[2] + (c + B / 2) * cell])) > reach) continue;
    for (let i = a; i < min(a + B, n[0]); i++) for (let j = b; j < min(b + B, n[1]); j++) for (let k = c; k < min(c + B, n[2]); k++) {
      let s = 0, x = 0, y = 0, z = 0, m = 0; const v = [];
      for (let q = 0; q < 8; q++) { v[q] = at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)); if (v[q] < 0) s++; }
      if (!s || s === 8) continue;
      for (const [p, q, ax] of EDGE) if (v[p] < 0 !== v[q] < 0) { const t = v[p] / (v[p] - v[q]); x += (p & 1) + (ax === 0 ? t : 0); y += ((p >> 1) & 1) + (ax === 1 ? t : 0); z += (p >> 2) + (ax === 2 ? t : 0); m++; }
      cellV.set(key(i, j, k), pos.length / 3); cells.push([i, j, k]); pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell);
    }
  }
  const quad = (a, b, c, d, flip) => { if ([a, b, c, d].includes(undefined)) return; if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (const [i, j, k] of cells) {
    const o = at(i, j, k) < 0, me = cellV.get(key(i, j, k)), g = (x, y, z) => cellV.get(key(x, y, z));
    if (at(i + 1, j, k) < 0 !== o) quad(me, g(i, j - 1, k), g(i, j - 1, k - 1), g(i, j, k - 1), o);
    if (at(i, j + 1, k) < 0 !== o) quad(me, g(i, j, k - 1), g(i - 1, j, k - 1), g(i - 1, j, k), o);
    if (at(i, j, k + 1) < 0 !== o) quad(me, g(i - 1, j, k), g(i - 1, j - 1, k), g(i, j - 1, k), o);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}
const EDGE = [[0, 1, 0], [2, 3, 0], [4, 5, 0], [6, 7, 0], [0, 2, 1], [1, 3, 1], [4, 6, 1], [5, 7, 1], [0, 4, 2], [1, 5, 2], [2, 6, 2], [3, 7, 2]];
const normalAt = (f, p, e = 0.0012) => unit([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]);

async function bake(name, o) {
  const op = o.op ?? operator(o), out = [];
  const wrists = o.span ?? [...o.joints.armR, ...o.joints.armL, ...o.joints.legR, ...o.joints.legL, o.joints.head];
  const lo = [0, 1, 2].map((i) => min(...wrists.map((p) => p[i])) - 0.22), hi = [0, 1, 2].map((i) => max(...wrists.map((p) => p[i])) + 0.22);
  if (!o.op) lo[1] = -0.03;
  for (const [part, { f, cell, tris, head = 0 }] of Object.entries(op.parts)) {
    const { pos, idx } = mesh(f, cell, lo, hi), n = pos.length / 3, others = Object.entries(op.parts).filter(([k]) => k !== part).map(([, v]) => v.f), hidden = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; for (const g of others) if (g(p) < -0.009) { hidden[i] = 1; break; } }
    const keep = []; for (let i = 0; i < idx.length; i += 3) if (!(hidden[idx[i]] && hidden[idx[i + 1]] && hidden[idx[i + 2]])) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    const [less] = MeshoptSimplifier.simplify(new Uint32Array(keep), pos, 3, min(keep.length, floor(tris) * 3), 0.02, []);
    const map = new Map(), P = [], N = [], A = [], W = [], I = new Uint32Array(less.length);
    less.forEach((v, i) => {
      if (!map.has(v)) {
        const p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], nn = normalAt(f, p);
        let occ = 0; for (const [d, w] of [[0.012, 0.9], [0.03, 0.8], [0.06, 0.6], [0.11, 0.4]]) occ += (w * max(0, d - op.whole(add(p, nn, d)))) / d;
        map.set(v, P.length / 3); P.push(...p); N.push(...nn); A.push(clamp(1 - occ * 0.5, 0.06)); W.push(head === 1 ? step(op.neck[1] - 0.02, op.head[1] - 0.07, p[1]) : head ? step(op.neck[1] - 0.02, op.head[1] - 0.07, p[1]) : 0);
      }
      I[i] = map.get(v);
    });
    out.push({ part, P, N, A, W, I });
    console.log(name, part, 'triangles', keep.length / 3, '->', less.length / 3);
  }
  return { name, head: op.neck, guns: o.guns, parts: out };
}

// Poses. x is to the viewer's right, z is toward the viewer, metres, feet on y = 0.
const n = (a, b) => unit(sub(b, a));
const gripA = [-0.115, 1.235, 0.262], foreA = [0.19, 1.365, 0.315], aim = n(gripA, foreA);
/** A point on a rifle: x along the barrel, y up from the grip. */
const on = (g, x, y) => { const f = unit(g.aim), u = unit(sub(g.up, add([0, 0, 0], f, dot(g.up, f)))); return add(add(g.at, f, x), u, y); };
const slope = (g) => n(on(g, -0.034, -0.096), on(g, 0, 0));
const GUN = {
  lead: { at: gripA, aim, up: [-0.12, 1, 0.12] },
  shades: { at: [-0.19, 0.99, 0.19], aim: unit([0.82, 0.33, 0.22]), up: [-0.36, 1, 0.12] },
  bored: { at: [-0.215, 0.975, 0.175], aim: unit([-0.12, -1, 0.3]), up: [0.15, 0.3, 1] },
};
const POSES = {
  lead: { seed: 1.7, tris: 62000, face: 'gasmask', twist: 0.12, look: 0.1, nod: 0.03, joints: { pelvis: [0, 1.0, 0], chest: [0.005, 1.335, 0.0], neck: [0.005, 1.55, 0], head: [0.012, 1.69, 0.02], armR: [[-0.195, 1.465, -0.03], [-0.345, 1.215, 0.03], [-0.165, 1.232, 0.205]], armL: [[0.2, 1.465, 0.01], [0.345, 1.225, 0.1], [0.23, 1.318, 0.268]], legR: [[-0.098, 0.95, 0], [-0.165, 0.525, 0.045], [-0.2, 0.1, 0]], legL: [[0.098, 0.95, 0], [0.155, 0.53, 0.06], [0.185, 0.1, 0.035]] }, toe: { R: [-0.5, 0, 1], L: [0.3, 0, 1] },
    hands: { R: { grip: 1, c: on(GUN.lead, -0.016, -0.045), g: slope(GUN.lead), r: 0.02, from: [-0.9, 0, -0.5], flip: 1 }, L: { grip: 1, c: on(GUN.lead, 0.315, 0.06), g: aim, r: 0.026, from: [0.3, -1, -0.35], flip: -1 } }, guns: [GUN.lead] },
  waver: { seed: 5.2, tris: 30000, face: 'gasmask', twist: -0.15, look: -0.1, tilt: -0.08, pouches: [-0.05, 0.05], joints: { pelvis: [0, 0.99, 0], chest: [0.01, 1.325, 0], neck: [0.012, 1.54, 0], head: [0.005, 1.68, 0.02], armR: [[-0.195, 1.46, 0], [-0.44, 1.35, 0.06], [-0.56, 1.585, 0.12]], armL: [[0.2, 1.455, 0], [0.31, 1.19, -0.05], [0.265, 0.965, 0.09]], legR: [[-0.098, 0.95, 0], [-0.14, 0.525, 0.03], [-0.15, 0.1, -0.02]], legL: [[0.098, 0.95, 0], [0.2, 0.53, 0.05], [0.25, 0.1, 0.01]] }, toe: { R: [-0.25, 0, 1], L: [0.55, 0, 1] },
    hands: { R: { d: [-0.15, 1, 0.05], n: [0.1, 0, 1], curl: 0.06, spread: 0.12 }, L: { d: [-0.12, -1, 0.3], n: [-1, 0, 0], curl: 0.45, spread: 0.03 } }, guns: [] },
  shades: { seed: 9.1, tris: 30000, face: 'shades', twist: 0.2, look: 0.15, bare: 'RL', cap: true, joints: { pelvis: [0, 1.0, 0], chest: [0, 1.335, 0], neck: [0, 1.55, 0], head: [0, 1.69, 0.02], armR: [[-0.195, 1.465, 0], [-0.285, 1.19, -0.03], [-0.235, 0.985, 0.13]], armL: [[0.2, 1.465, 0], [0.32, 1.2, 0.03], [0.17, 1.12, 0.235]], legR: [[-0.098, 0.95, 0], [-0.13, 0.525, 0.04], [-0.14, 0.1, 0.0]], legL: [[0.098, 0.95, 0], [0.175, 0.53, 0.02], [0.215, 0.1, -0.04]] }, toe: { R: [-0.3, 0, 1], L: [0.5, 0, 1] },
    hands: { R: { grip: 1, c: on(GUN.shades, -0.016, -0.045), g: slope(GUN.shades), r: 0.02, from: [-1, 0.2, -0.3], flip: 1 }, L: { grip: 1, c: on(GUN.shades, 0.315, 0.06), g: GUN.shades.aim, r: 0.026, from: [0.35, 0.3, -0.7], flip: -1 } }, guns: [] },
  bored: { seed: 13.4, tris: 30000, face: 'balaclava', twist: -0.22, look: -0.2, bare: 'R', joints: { pelvis: [0, 0.985, 0], chest: [-0.005, 1.32, -0.005], neck: [-0.005, 1.535, 0.005], head: [-0.012, 1.675, 0.03], armR: [[-0.195, 1.45, 0], [-0.3, 1.18, -0.02], [-0.235, 0.985, 0.13]], armL: [[0.19, 1.45, 0], [0.37, 1.225, -0.07], [0.2, 1.05, 0.05]], legR: [[-0.098, 0.94, 0], [-0.17, 0.52, 0.03], [-0.21, 0.1, -0.02]], legL: [[0.098, 0.94, 0], [0.12, 0.525, 0.07], [0.125, 0.1, 0.03]] }, toe: { R: [-0.5, 0, 1], L: [0.2, 0, 1] },
    hands: { R: { grip: 1, c: on(GUN.bored, -0.016, -0.045), g: slope(GUN.bored), r: 0.02, from: [-1, 0.2, 0], flip: 1 }, L: { d: [-0.75, -0.45, 0.35], n: [-0.3, -0.2, -1], curl: 0.3, spread: 0.04 } }, guns: [] },
};
POSES.shades.guns.push(GUN.shades); POSES.bored.guns.push(GUN.bored);
// Forearms with rolled-up sleeves
for (const o of [POSES.shades, POSES.bored]) o.arms = [...o.bare].map((s) => { const [, el, wr] = o.joints['arm' + s], a = cap(el, lerp(el, wr, 0.35), 0.043, 0.045), b = cap(lerp(el, wr, 0.35), wr, 0.045, 0.028); return (p) => smin(a(p), b(p), 0.02); });

/** What you see when you play: two sleeves and two gloves, in the rifle's own space (x forward, y up, z right). */
function arms() {
  const wR = [-0.1, -0.095, 0.062], eR = [-0.36, -0.27, 0.15], wL = [0.215, -0.045, -0.062], eL = [-0.1, -0.3, -0.21], cR = [-0.016, -0.045, 0], cL = [0.3, 0.06, 0];
  const glove = (wr, el, c, g, r, from, flip) => { const u = unit(sub(from, add([0, 0, 0], unit(g), dot(from, unit(g))))); return blend([grip(c, g, r, from, flip), cap(wr, add(c, u, r + 0.02), 0.031, 0.027), tube(add(wr, unit(sub(el, wr)), 0.02), sub(wr, el), 0.041, 0.022, 0.01)], 0.014); };
  const sleeve = (wr, el) => { const a = lerp(wr, el, 0.12), f = blend([cap(a, lerp(wr, el, 0.6), 0.043, 0.056), cap(lerp(wr, el, 0.5), el, 0.055, 0.062), tube(a, sub(wr, el), 0.047, 0.014, 0.008)], 0.02), d = unit(sub(el, wr)); return (p) => { const v = f(p); if (v > 0.03) return v; const t = dot(p, d); return v - 0.005 * (ridge(p[0] * 9, t * 30 + noise(p[0] * 9, p[1] * 9, p[2] * 9) * 3, p[2] * 14) ** 4 * 1.4 - 0.3) - 0.002 * (noise(p[0] * 40, p[1] * 40, p[2] * 40) - 0.5); }; };
  const parts = { dark: { f: all([glove(wR, eR, cR, [0.3, 1, 0], 0.02, [-0.85, 0, 0.55], 1), glove(wL, eL, cL, [1, 0, 0], 0.026, [0, -1, -0.35], -1)]), cell: 0.0034, tris: 12000 }, cloth: { f: all([sleeve(wR, eR), sleeve(wL, eL)]), cell: 0.0048, tris: 8000 } };
  return { parts, whole: (p) => min(parts.dark.f(p), parts.cloth.f(p)), neck: [0, 9, 0], head: [0, 9.2, 0] };
}
POSES.arms = { op: arms(), span: [[-0.45, -0.35, -0.3], [0.45, 0.2, 0.25]], guns: [] };

await MeshoptSimplifier.ready;
const dir = new URL('../public/media/operators/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const [name, o] of Object.entries(POSES)) {
  if (process.argv[2] && process.argv[2] !== name) continue;
  const done = await bake(name, o), chunks = [];
  let size = 0;
  const put = (bytes) => { chunks.push(bytes); size += bytes.length; return size - bytes.length; };
  // Everything becomes differences between neighbours, with high and low bytes apart: that is what gzip likes.
  const planes = (list, parts, bytes) => { const out = Buffer.alloc(list.length * bytes), rows = list.length / parts; for (let c = 0; c < parts; c++) { let last = 0; for (let r = 0; r < rows; r++) { const v = list[r * parts + c], d = v - last, z = (d << 1) ^ (d >> 31); last = v; for (let b = 0; b < bytes; b++) out[(c * bytes + b) * rows + r] = (z >>> (b * 8)) & 255; } } return put(out); };
  const parts = done.parts.map(({ part, P, N, A, W, I }) => {
    const lo = [9, 9, 9], hi = [-9, -9, -9]; P.forEach((v, i) => { lo[i % 3] = min(lo[i % 3], v); hi[i % 3] = max(hi[i % 3], v); });
    const span = max(...hi.map((v, i) => v - lo[i])), steps = Math.ceil(span / 0.0001); // a tenth of a millimetre
    return { part, count: P.length / 3, index: I.length, lo, span, steps, p: planes(P.map((v, i) => Math.round(((v - lo[i % 3]) / span) * steps)), 3, 2), n: planes(N.map((v) => Math.round(v * 63)), 3, 1), a: planes(A.flatMap((v, i) => [Math.round(v * 63), Math.round(W[i] * 31)]), 2, 1), i: planes([...I], 1, 3) };
  });
  const json = Buffer.from(JSON.stringify({ neck: done.head, guns: done.guns, parts })), start = Buffer.alloc(4); start.writeUInt32LE(json.length);
  const file = gzipSync(Buffer.concat([start, json, ...chunks]), { level: 9 });
  writeFileSync(new URL(`${name}.bin`, dir), file);
  console.log(name, Math.round(file.length / 1024), 'KB');
}
