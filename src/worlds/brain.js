// The mind: two folded hemispheres, a cerebellum and a stem. Signals run along the folds.
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, PerspectiveCamera, Points, Raycaster, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, Vector4, WebGLRenderer } from 'three';
import { loop } from '../lib.js';

const FOLD = /* glsl */ `
  vec3 h3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453) * 2. - 1.; }
  float gn(vec3 p) {
    vec3 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
    #define G(a) dot(h3(i + a), f - a)
    return mix(mix(mix(G(vec3(0)), G(vec3(1,0,0)), u.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y), mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x), mix(G(vec3(0,1,1)), G(vec3(1)), u.x), u.y), u.z);
  }
  // Winding ridges, the way a cortex folds. Kind 1 is the finely striped cerebellum, 2 the stem.
  float fold(vec3 p, float kind) {
    if (kind > 1.5) return .55;
    if (kind > .5) return pow(abs(sin(p.y * 46. + gn(p * 5.) * 1.6)), .7);
    vec3 q = p + vec3(gn(p * 2.3), gn(p * 2.3 + 7.), gn(p * 2.3 + 13.)) * .34;
    float n = gn(q * 2.5 + 3.) + .3 * gn(q * 5.2);
    return pow(abs(sin(n * 13.)), .62);
  }`;
const VERT = /* glsl */ `
  uniform float uKind; varying vec3 vP, vN, vV;
  ${FOLD}
  void main() {
    float f = fold(position, uKind);
    vec3 p = position + normal * (f - .6) * (uKind > .5 ? .012 : .05);
    vP = position; vN = normalMatrix * normal;
    vec4 v = modelViewMatrix * vec4(p, 1.); vV = -v.xyz;
    gl_Position = projectionMatrix * v;
  }`;
const FRAG = /* glsl */ `
  uniform float uKind, uTime, uHeat; uniform vec3 uMood; uniform vec4 uHit[4];
  varying vec3 vP, vN, vV;
  ${FOLD}
  void main() {
    float f = fold(vP, uKind), e = .012;
    vec3 g = vec3(fold(vP + vec3(e, 0, 0), uKind), fold(vP + vec3(0, e, 0), uKind), fold(vP + vec3(0, 0, e), uKind)) - f;
    vec3 V = normalize(vV), N = normalize(normalize(vN) - (mat3(viewMatrix) * g) * .85);
    float key = max(dot(N, normalize(vec3(-.45, .8, .6))), 0.), back = max(dot(N, normalize(vec3(.8, .1, -.45))), 0.);
    float rim = pow(1. - max(dot(normalize(vN), V), 0.), 2.6), spec = pow(max(dot(reflect(-normalize(vec3(-.35, .7, .7)), N), V), 0.), 26.);
    vec3 flesh = mix(vec3(.13, .055, .05), vec3(.72, .5, .46), smoothstep(.12, .95, f));
    vec3 col = flesh * (.09 + key * .85) * mix(.35, 1., f) + uMood * back * .3 + spec * .22 + uMood * rim * .75;
    // Thoughts: slow waves in the grooves, and rings that spread from a touch.
    float groove = 1. - smoothstep(.0, .5, f);
    float wave = pow(.5 + .5 * sin(vP.z * 5. + vP.y * 3. - uTime * 1.5 + gn(vP * 2.) * 5.), 9.);
    float spark = pow(max(gn(vP * 7. + vec3(0, 0, uTime * .5)), 0.), 2.2) * 5.;
    float glow = groove * (wave * 1.25 + .1 + uHeat * .55) + groove * spark;
    for (int i = 0; i < 4; i++) { float d = distance(vP, uHit[i].xyz), a = uTime - uHit[i].w; glow += exp(-pow((d - a * .95) * 9., 2.)) * exp(-a * 1.25) * step(0., a) * (1.1 + groove * 2.); }
    col += uMood * glow * 1.15;
    gl_FragColor = vec4(pow(col, vec3(.8)), 1.);
  }`;

export function growBrain(canvas, state) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 20), brain = new Group();
  camera.position.set(0, 0.08, 5);
  scene.add(brain);
  const uTime = { value: 0 }, uHeat = { value: 0 }, uMood = { value: new Color('#7fb2ff') }, uHit = { value: Array.from({ length: 4 }, () => new Vector4(0, 0, 0, -99)) };
  const part = (kind, shape, detail = 120) => {
    const geo = new SphereGeometry(1, detail, Math.round(detail * 0.75)), pos = geo.attributes.position, v = new Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); shape(v); pos.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals();
    brain.add(new Mesh(geo, new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uKind: { value: kind }, uTime, uHeat, uMood, uHit } })));
  };
  for (const side of [-1, 1]) {
    part(0, (v) => { // hemisphere: flat where it meets its twin, flatter below, a little pointed in front
      const front = Math.max(0, v.z);
      v.set(v.x * 0.56 * (1 - 0.16 * front), v.y * 0.68, v.z * 0.98);
      if (v.y < -0.12) v.y = -0.12 + (v.y + 0.12) * 0.5;
      v.x += side * 0.42;
      if (v.x * side < 0.035) v.x = side * (0.035 + (v.x * side - 0.035) * 0.06);
    });
    part(0, (v) => v.set(v.x * 0.27 + side * 0.53, v.y * 0.23 - 0.36, v.z * 0.56 + 0.12), 72); // temporal lobe
    part(1, (v) => v.set(v.x * 0.37 + side * 0.27, v.y * 0.27 - 0.53, v.z * 0.34 - 0.58), 84);
  }
  part(2, (v) => v.set(v.x * 0.13, v.y * 0.46 - 0.74, v.z * 0.14 - 0.26 + v.y * 0.1), 40);
  // A thin halo of stray thoughts
  const n = 340, dust = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(1 - 2 * Math.random()), r = 1.25 + Math.random() * 0.45; dust.set([Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r * 0.75, Math.sin(b) * Math.sin(a) * r], i * 3); }
  const halo = new Points(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(dust, 3)), new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uMood, uTime }, vertexShader: 'uniform float uTime; varying float a; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 15. / -v.z; a = .25 + .75 * pow(.5 + .5 * sin(uTime + position.x * 30.), 4.); }', fragmentShader: 'uniform vec3 uMood; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uMood, a * smoothstep(.5, .1, d) * .8); }' }));
  scene.add(halo);

  let w = 0, h = 0, next = 0, clock = 0;
  const look = { x: 0, y: 0, tx: 0, ty: 0 }, ray = new Raycaster(), mood = new Color();
  const fit = () => { w = canvas.clientWidth || 1; h = canvas.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = Math.max(5, 4.9 / Math.min(1, w / h)); camera.updateProjectionMatrix(); };
  fit();
  addEventListener('pointermove', (e) => { look.tx = e.clientX / innerWidth - 0.5; look.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  const redraw = loop(canvas, (t, dt) => {
    clock = t;
    look.x += (look.tx - look.x) * (dt ? 0.05 : 1); look.y += (look.ty - look.y) * (dt ? 0.05 : 1);
    uTime.value = t;
    uHeat.value += (state.heat - uHeat.value) * (dt ? 0.08 : 1);
    uMood.value.lerp(mood.set(state.mood), dt ? 0.06 : 1);
    const shake = dt ? Math.max(0, state.heat - 0.4) * 0.035 : 0;
    brain.rotation.set(0.16 + look.y * 0.4 + (Math.random() - 0.5) * shake, -0.95 + Math.sin(t * 0.22) * 0.55 + look.x * 0.9 + (Math.random() - 0.5) * shake, 0);
    brain.scale.setScalar(1 + Math.sin(t * 1.3) * 0.008);
    halo.rotation.y = t * 0.06;
    renderer.render(scene, camera);
  });
  new ResizeObserver(() => { fit(); redraw(); }).observe(canvas);
  return (e) => { // a touch starts a ring where it lands
    const r = canvas.getBoundingClientRect(), at = e?.clientX ? new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2) : new Vector2();
    ray.setFromCamera(at, camera);
    const hit = ray.intersectObjects(brain.children)[0];
    const p = hit ? brain.worldToLocal(hit.point) : new Vector3(0.4, 0.4, 0.5);
    uHit.value[next++ % 4].set(p.x, p.y, p.z, clock);
    redraw();
    return !!hit;
  };
}
