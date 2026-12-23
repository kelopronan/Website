// The hillside from the Vortex VFX site, moved from React to plain three.js.
// Night and pointer gusts were added for this page.
import {
  Color, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh,
  PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer,
} from 'three';
import { loop } from '../lib.js';

const CAMERA = { x: 0, y: 2.2, z: 7, fov: 38 };

/** The hill: a near ridge that climbs from left to right, with a mound in it. */
function height(x, z) {
  const amp = -0.18 + 0.08 * x + 0.12 * Math.sin(x * 0.42 + 0.9) + 0.05 * Math.sin(x * 1.15 + 2.0);
  const ridge = Math.exp(-((z + 2.5) ** 2) / (2 * 5.5 * 5.5));
  const lumps = 0.05 * Math.sin(x * 1.7 + z * 1.3) + 0.035 * Math.sin(x * 3.1 - z * 2.2);
  // Behind the crest the ground falls away, so only sky shows past the hill.
  const beyond = Math.max(0, -(z + 2.5));
  return amp * ridge + lumps * ridge - 0.1 - beyond * beyond * 0.18;
}

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
`;

const GRASS_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uGust;
  uniform vec2 uWind;
  uniform vec2 uPointer;
  uniform float uPointerOn;
  uniform float uAspect;
  attribute vec3 aOffset;
  attribute vec4 aParams;
  varying float vY;
  varying float vRand;
  varying float vGust;
  varying float vClump;
  varying float vTuft;
  varying float vShade;
  varying float vFog;
  varying vec3 vNormal;
  ${NOISE}

  void main() {
    float y = position.y;
    float r = aParams.w;
    float r2 = fract(r * 7.13 + 0.31);
    vec2 wp = aOffset.xz;

    // Clumps: taller, lusher tufts next to shorter, thinner ones.
    float clump = noise(wp * 0.55 + 17.0);
    float tuft = noise(wp * 2.4 + 5.0);
    float h = aParams.x * (0.6 + 0.75 * clump) * (0.85 + 0.3 * tuft);
    float w = aParams.y;

    float c = cos(aParams.z);
    float s = sin(aParams.z);
    vec3 widthAxis = vec3(c, 0.0, s);
    vec3 face = vec3(-s, 0.0, c);

    // Wind as moving noise: slow gust fronts, quicker eddies, private flutter.
    vec2 wind = normalize(uWind);
    float t = uTime;
    float gust = noise(wp * 0.16 - wind * t * 0.55);
    gust = smoothstep(0.25, 0.85, gust);
    float eddy = noise(wp * 0.85 - wind * t * 1.5 + 40.0);
    float flutter = sin(t * (2.2 + r * 2.8) + r * 40.0) * (0.03 + 0.05 * gust);
    float strength = uGust * (0.7 + 0.5 * eddy) + 0.1 + 0.62 * gust + 0.2 * eddy + flutter;

    // The pointer pushes blades aside.
    vec4 rootClip = projectionMatrix * viewMatrix * modelMatrix * vec4(aOffset, 1.0);
    vec2 away = (rootClip.xy / rootClip.w - uPointer) * vec2(uAspect, 1.0);
    float near = uPointerOn * (1.0 - smoothstep(0.0, 0.2, length(away)));
    vec2 push = vec2(sign(away.x), 0.35) * near * 1.1;

    // Each blade droops its own way; wind and pointer add to that.
    vec2 rest = face.xz * (0.22 + 0.55 * r2) * (r > 0.5 ? 1.0 : -1.0);
    vec2 lean = rest + wind * strength * 1.25 + push;
    float amount = length(lean);
    vec2 dir = lean / max(amount, 0.0001);
    float angle = amount * (0.3 * y + 0.7 * y * y) * 1.45;

    vec3 pos = aOffset
      + widthAxis * position.x * w
      + vec3(dir.x, 0.0, dir.y) * sin(angle) * y * h
      + vec3(0.0, cos(angle) * y * h, 0.0);

    vec3 n = normalize(face * cos(angle) + vec3(0.0, 1.0, 0.0) * sin(angle) * sign(dot(face.xz, dir)));
    vNormal = normalize(n + widthAxis * position.x * 1.3);

    vec4 view = viewMatrix * modelMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * view;

    vY = y;
    vRand = r;
    vGust = gust;
    vClump = clump;
    vTuft = tuft;
    vShade = 0.6 * noise(wp * 0.32 + 3.0) + 0.4 * noise(wp * 0.11 - vec2(t * 0.035, 0.0));
    vFog = smoothstep(9.0, 22.0, -view.z);
  }
`;

const GRASS_FRAG = /* glsl */ `
  uniform vec3 uDark;
  uniform vec3 uMid;
  uniform vec3 uLight;
  uniform vec3 uYellow;
  uniform vec3 uDry;
  uniform vec3 uHaze;
  uniform float uNight;
  varying float vY;
  varying float vRand;
  varying float vGust;
  varying float vClump;
  varying float vTuft;
  varying float vShade;
  varying float vFog;
  varying vec3 vNormal;

  void main() {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 sun = normalize(vec3(0.35, 0.8, -0.5));

    vec3 root = mix(uDark, uMid, vClump * 0.7);
    vec3 tip = mix(uLight, uYellow, smoothstep(0.45, 0.95, vTuft) * 0.3);
    vec3 col = mix(root, tip, pow(vY, 1.25));
    col = mix(col, uDry, step(0.975, vRand) * vY * 0.4);
    col *= 0.93 + vRand * 0.12;

    float diffuse = dot(n, sun) * 0.5 + 0.5;
    float light = 0.78 + 0.42 * diffuse;
    // Back-lit: light comes through the upper blade, and gusts add a sheen.
    light += 0.16 * vY * vY + 0.18 * vGust * vY * vY;
    // Clumps shade each other, and slow cloud shadows drift over the hill.
    light *= mix(0.78, 1.06, smoothstep(0.15, 0.85, vShade));
    // Deep between the blades it is dark.
    light *= mix(0.52, 1.0, smoothstep(0.0, 0.55, vY));

    col *= light;
    col = mix(col, uHaze, vFog * 0.55);
    col = mix(col, col * vec3(0.1, 0.17, 0.3), uNight);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const GROUND_VERT = /* glsl */ `
  varying vec2 vWorld;
  varying float vFog;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    vWorld = position.xz;
    vFog = smoothstep(9.0, 22.0, -view.z);
  }
`;

const GROUND_FRAG = /* glsl */ `
  uniform vec3 uDark;
  uniform vec3 uMid;
  uniform vec3 uHaze;
  uniform float uNight;
  varying vec2 vWorld;
  varying float vFog;
  ${NOISE}
  void main() {
    float clump = noise(vWorld * 0.55 + 17.0);
    vec3 col = mix(uDark * 0.45, uMid * 0.5, clump);
    col = mix(col, uHaze, vFog * 0.55);
    col = mix(col, col * vec3(0.1, 0.17, 0.3), uNight);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Deterministic random, so the field is the same on every visit. */
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const bladeCount = (width) => {
  const base = width < 640 ? 22000 : width < 1100 ? 40000 : 60000;
  return (navigator.hardwareConcurrency || 4) <= 4 ? Math.round(base * 0.7) : base;
};

/** Draws the field into el. state.night (0 or 1) and state.gust are read every frame. */
export function growGrass(el, state) {
  const renderer = new WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, 1);
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(0, 0);
  el.append(renderer.domElement);
  const scene = new Scene();
  const camera = new PerspectiveCamera(CAMERA.fov, 1, 0.1, 80);
  const color = (hex) => ({ value: new Color(hex) });
  const night = { value: 0 };
  const palette = { uDark: color('#2f5a1c'), uMid: color('#5f9a33'), uLight: color('#9acc56'), uYellow: color('#c4dc72'), uDry: color('#b7ab6c'), uHaze: color('#cfe0d8'), uNight: night };

  const ground = new PlaneGeometry(60, 40, 200, 130);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)) - 0.015);
  scene.add(new Mesh(ground, new ShaderMaterial({ vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, uniforms: { uDark: palette.uDark, uMid: palette.uMid, uHaze: palette.uHaze, uNight: night } })));

  const verts = [], index = [];
  for (let i = 0; i < 5; i++) { const y = i / 5, half = 0.5 * (1 - y * y * 0.85); verts.push(-half, y, 0, half, y, 0); }
  verts.push(0, 1, 0);
  for (let a = 0; a < 8; a += 2) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  index.push(8, 9, 10);
  const uniforms = { uTime: { value: 0 }, uGust: { value: 0 }, uWind: { value: new Vector2(1, -0.25) }, uPointer: { value: new Vector2(9, 9) }, uPointerOn: { value: 0 }, uAspect: { value: 1 }, ...palette };
  const material = new ShaderMaterial({ vertexShader: GRASS_VERT, fragmentShader: GRASS_FRAG, side: DoubleSide, uniforms });
  let grass;
  const plant = (width, aspect) => {
    if (grass) { scene.remove(grass); grass.geometry.dispose(); }
    const count = bladeCount(width), rnd = random(7), offsets = new Float32Array(count * 3), params = new Float32Array(count * 4);
    const tan = Math.tan((CAMERA.fov * Math.PI) / 360);
    for (let n = 0; n < count; n++) {
      const z = 5.2 - 10.5 * rnd(), x = (rnd() * 2 - 1) * ((CAMERA.z - z) * tan * aspect * 1.12 + 0.6);
      offsets.set([x, height(x, z) - 0.02, z], n * 3);
      params.set([0.3 + rnd() * 0.3, 0.03 + rnd() * 0.018, (rnd() - 0.5) * 2.1, rnd()], n * 4);
    }
    const geo = new InstancedBufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(verts, 3));
    geo.setIndex(index);
    geo.setAttribute('aOffset', new InstancedBufferAttribute(offsets, 3));
    geo.setAttribute('aParams', new InstancedBufferAttribute(params, 4));
    geo.instanceCount = count;
    grass = new Mesh(geo, material);
    grass.frustumCulled = false;
    scene.add(grass);
  };

  let w = 0, h = 0;
  const resize = () => {
    const nw = el.clientWidth || 1, nh = el.clientHeight || 1;
    if (nw === w && nh === h) return;
    const replant = !grass || Math.abs(nw / nh - w / h) > 0.08;
    w = nw; h = nh;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uAspect.value = w / h;
    if (replant) plant(w, w / h);
  };

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0 };
  addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.ty = 1 - ((e.clientY - r.top) / r.height) * 2;
    pointer.on = 1;
    uniforms.uPointer.value.set(pointer.tx, pointer.ty);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.on = pointer.tx = pointer.ty = 0; });

  // Slow graphics get fewer blades first, then a lower resolution.
  let frames = 0, spent = 0, before = 0;
  const adapt = () => {
    const now = performance.now();
    if (before && now - before < 250) { spent += now - before; frames++; }
    before = now;
    if (frames < 60) return;
    const average = spent / frames;
    frames = spent = 0;
    if (average < 21) return;
    if (grass.geometry.instanceCount > 14000) grass.geometry.instanceCount = Math.round(grass.geometry.instanceCount * 0.72);
    else if (ratio > 0.6) { ratio = Math.max(0.6, ratio - 0.2); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
  };
  resize();
  const redraw = loop(el, (t, dt) => {
    if (dt) adapt();
    const k = dt ? 1 : 0;
    pointer.x += (pointer.tx - pointer.x) * 0.04 * k;
    pointer.y += (pointer.ty - pointer.y) * 0.04 * k;
    uniforms.uPointerOn.value += (pointer.on - uniforms.uPointerOn.value) * 0.08 * k;
    uniforms.uTime.value = t + 6;
    uniforms.uGust.value += (state.gust - uniforms.uGust.value) * (dt ? 0.06 : 1);
    night.value += (state.night - night.value) * (dt ? 0.03 : 1);
    camera.position.set(CAMERA.x + pointer.x * 0.18, CAMERA.y + pointer.y * 0.06, CAMERA.z);
    camera.lookAt(pointer.x * 0.08, CAMERA.y, -6);
    renderer.render(scene, camera);
  });
  new ResizeObserver(() => { resize(); redraw(); }).observe(el);
  return redraw;
}
