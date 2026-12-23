// Gradian's moving backdrop: folds of blue light with a thin rainbow on each crease.
import { loop, onMotion } from '../lib.js';

const FRAG = `precision highp float; uniform vec2 r; uniform float t, y0;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float edge(float y, float k) { return sin(y * 1.9 + k * 2.1 + t * .11) * .34 + sin(y * 3.7 - k + t * .07) * .09 + y * .55; }
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * r) / r.y; p.y += y0 * .35;
  float wide = r.x / r.y; vec3 col = vec3(.035, .045, .105);
  for (int i = 0; i < 4; i++) {
    float k = float(i), x = p.x - edge(p.y, k) - (k - 1.5) * .3 * wide - sin(t * .06 + k * 1.7) * .08, bend = .004 + .013 * pow(.5 + .5 * sin(p.y * 2.3 + k * 2. + t * .13), 2.);
    vec3 d = vec3(x + bend, x, x - bend), lit = smoothstep(0., .006 + bend * .7, d) * exp(-max(d, 0.) * (2.1 + .7 * sin(k * 3.)));
    float glow = .55 + .45 * sin(p.y * 1.6 + k * 1.9 + t * .17);
    col = mix(col, vec3(.045, .07, .2), smoothstep(0., .02, x) * .55);
    col += lit * mix(vec3(.13, .22, .72), vec3(.42, .58, 1.), exp(-max(x, 0.) * 7.)) * (.35 + .75 * glow);
  }
  col = 1. - exp(-col * 1.25);
  gl_FragColor = vec4(col + (h(gl_FragCoord.xy + fract(t)) - .5) * .035, 1.);
}`;
export function growFolds(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: false });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = (n) => gl.getUniformLocation(program, n), r = at('r'), t = at('t'), y0 = at('y0');
  const redraw = loop(canvas, (time) => {
    const k = Math.min(devicePixelRatio || 1, 1.25), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(r, w, h); gl.uniform1f(t, time + 4); gl.uniform1f(y0, -scrollY / innerHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
  new ResizeObserver(redraw).observe(canvas);
  onMotion(redraw);
}
