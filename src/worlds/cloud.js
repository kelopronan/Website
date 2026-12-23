// The cloud behind the menu on the Vortex page: a real volume, ray-marched and lit by the page's own sun.
import { loop } from '../lib.js';

const N = 48;
/** Tiling puffy noise: distance to scattered points, at three sizes. */
function bake() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = new Uint8Array(N ** 3);
  const sizes = [[4, 0.62], [8, 0.26], [16, 0.12]].map(([c, a]) => ({ c, a, pts: Float32Array.from({ length: c ** 3 * 3 }, rnd) }));
  for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) {
    let v = 0;
    for (const { c, a, pts } of sizes) {
      const px = (x / N) * c, py = (y / N) * c, pz = (z / N) * c, ix = px | 0, iy = py | 0, iz = pz | 0;
      let best = 9;
      for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const q = (((iz + k + c) % c) * c * c + ((iy + j + c) % c) * c + ((ix + i + c) % c)) * 3;
        const dx = ix + i + pts[q] - px, dy = iy + j + pts[q + 1] - py, dz = iz + k + pts[q + 2] - pz;
        best = Math.min(best, dx * dx + dy * dy + dz * dz);
      }
      v += a * (1 - Math.min(1, Math.sqrt(best)));
    }
    out[o] = v * 255;
  }
  return out;
}

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler3D;
uniform sampler3D noise; uniform vec2 size, mid; uniform float unit, len, wind, night, t, gust; uniform vec3 sun; out vec4 o;
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float ball(vec3 p, vec3 c, float r) { return length((p - c) * vec3(1., 1., .9)) - r; }
float density(vec3 p) {
  p.x -= gust * (p.y + .4) * .35;
  vec3 q = p; q.x -= clamp(q.x, -len, len);
  float d = length(q * vec3(1., 1.06, .8)) - .95;
  float b = sin(t * .23) * .06;
  d = smin(d, ball(p, vec3(-len * .74, .3 + b, .1), .98), .5);
  d = smin(d, ball(p, vec3(-len * .36, .78 - b, -.1), 1.16), .5);
  d = smin(d, ball(p, vec3(len * .02, .5 + b, .25), 1.05), .5);
  d = smin(d, ball(p, vec3(len * .4, .7 + b, -.05), 1.1), .5);
  d = smin(d, ball(p, vec3(len * .8, .22 - b, .1), .92), .5);
  d = max(d, -p.y - 1.05);
  if (d > .75) return 0.;
  vec3 w = p * .17 + vec3(wind, t * .006, t * .004);
  float n = texture(noise, w).r * .68 + texture(noise, w * 2.9 + .37).r * .32;
  return smoothstep(0., .62, (n - .47) * 2.2 - d * 1.2 + .13);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - mid) / unit;
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec3 ro = vec3(uv, -2.1), rd = normalize(vec3(uv * vec2(.008, .05), 1.));
  const float STEP = .135; float trans = 1.; vec3 col = vec3(0.);
  float c = dot(rd, sun), hg = mix(.65, 1.7, pow(max(c, 0.), 3.));
  vec3 light = mix(vec3(1.36, 1.27, 1.12), vec3(1.02, 1.07, 1.2), night), high = mix(vec3(.86, .95, 1.08), vec3(.5, .56, .7), night), low = mix(vec3(.72, .85, 1.04), vec3(.42, .48, .64), night);
  for (int i = 0; i < 31; i++) {
    vec3 p = ro + rd * (float(i) + grain) * STEP;
    float d = density(p);
    if (d < .01) continue;
    float shade = 0.;
    for (int j = 1; j < 6; j++) shade += density(p + sun * float(j) * float(j) * .075) * float(j) * .13;
    float direct = exp(-shade * 2.1) * .72 + exp(-shade * .5) * .28, edge = 1. - exp(-d * 5.);
    vec3 lit = light * direct * hg * mix(.7, 1., edge) * .78 + mix(low, high, smoothstep(-1., 1.5, p.y)) * .52;
    float a = 1. - exp(-d * STEP * 9.);
    col += trans * a * lit; trans *= 1. - a;
    if (trans < .015) break;
  }
  float alpha = 1. - trans;
  vec2 m = smoothstep(vec2(0.), vec2(unit * .5), min(gl_FragCoord.xy, size - gl_FragCoord.xy));
  alpha *= m.x * m.y; col *= m.x * m.y;
  col = min(col, vec3(alpha));
  o = vec4(col, alpha);
}`;

export function growCloud(nav, state, sunEl) {
  const canvas = document.createElement('canvas');
  canvas.className = 'cloud';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true });
  if (!gl) return () => {};
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, N, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, bake());
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const u = Object.fromEntries(['size', 'mid', 'unit', 'len', 'wind', 'night', 't', 'gust', 'sun'].map((n) => [n, gl.getUniformLocation(program, n)]));
  nav.prepend(canvas);
  nav.classList.add('real');
  let wind = 0, night = state.night, gust = 0;
  return loop(canvas, (t, dt) => {
    const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const c = canvas.getBoundingClientRect(), n = nav.getBoundingClientRect(), s = sunEl.getBoundingClientRect(), unit = n.height / 2;
    night += (state.night - night) * (dt ? 1 - 0.12 ** dt : 1);
    gust += ((state.gust ? 1 : 0) - gust) * (dt ? 1 - 0.05 ** dt : 1);
    wind -= dt * (0.012 + gust * 0.16);
    // The light comes from wherever the sun is on screen.
    const x = s.left + s.width / 2 - (n.left + n.width / 2), y = Math.max(160, n.top + unit - (s.top + s.height / 2) + 260), z = -170, l = Math.hypot(x * 0.55, y, z);
    gl.uniform2f(u.size, w, h);
    gl.uniform2f(u.mid, (n.left + n.width / 2 - c.left) * k, h - (n.top + unit - c.top) * k);
    gl.uniform1f(u.unit, unit * k);
    gl.uniform1f(u.len, n.width / n.height - 0.75);
    gl.uniform1f(u.wind, wind);
    gl.uniform1f(u.night, night);
    gl.uniform1f(u.t, t);
    gl.uniform1f(u.gust, gust);
    gl.uniform3f(u.sun, (x * 0.55) / l, y / l, z / l);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}
