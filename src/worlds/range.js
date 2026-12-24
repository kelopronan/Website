// aim_devansh: a small aim map. Real mouse look, a spray pattern, and bots that peek from cover.
import { ACESFilmicToneMapping, BoxGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, EquirectangularReflectionMapping, Fog, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, RepeatWrapping, SRGBColorSpace, Scene, SphereGeometry, TextureLoader, Vector2, Vector3, WebGLRenderer } from 'three';
import { clamp, loop, mix, moving } from '../lib.js';
import { dress, fabric, unpack } from './bodies.js';
import { buildRifle, skin as paintOf } from './rifle.js';

const R = Math.random, EYE = 1.64;
const SPRAY = [[0, 0], [0.1, 1], [-0.1, 1.5], [0.1, 1.9], [-0.5, 2], [-0.8, 1.7], [-0.6, 1.2], [0.6, 0.9], [1.4, 0.5], [1.5, 0.3], [0.9, 0.5], [-0.6, 0.3], [-1.5, 0.2], [-1.6, 0.1], [-0.8, 0.3], [0.7, 0.2]];
const NAMES = ['Null', 'Off-by-one', 'Merge Conflict', 'Missing Semicolon', 'Race Condition', 'Legacy Code', 'Memory Leak', 'Friday Deploy', 'undefined', 'Timezone', 'CSS', 'Works On My Machine'];

function texture(size, paint, rx, ry) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
  paint(c.getContext('2d'), size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
const speckle = (g, s, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = R() < 0.5 ? `rgba(60,38,14,${R() * a})` : `rgba(255,240,205,${R() * a})`; const r = R() ** 3 * 9 + 1; g.fillRect(R() * s, R() * s, r, r * (0.4 + R())); } };
const wood = texture(256, (g, s) => {
  g.fillStyle = '#8f6334'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(40,22,6,${0.05 + R() * 0.2})`; g.fillRect(0, i * 43, s, 41); for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(30,16,4,${R() * 0.22})`; g.fillRect(0, i * 43 + R() * 41, s, 1.4); } g.fillStyle = '#22120480'; g.fillRect(0, i * 43 + 41, s, 3); }
  g.strokeStyle = '#6b4720'; g.lineWidth = 34; g.strokeRect(0, 0, s, s); g.beginPath(); g.moveTo(0, 0); g.lineTo(s, s); g.stroke();
  g.strokeStyle = '#2a170680'; g.lineWidth = 2; g.strokeRect(17, 17, s - 34, s - 34);
}, 1, 1);
const sign = (words) => texture(512, (g, s) => { g.fillStyle = '#8c2f1bd0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 330px "Barlow Condensed", Impact, sans-serif'; g.fillText(words, s / 2, s / 2 + 12); g.globalCompositeOperation = 'destination-out'; speckle(g, s, 1500, 0.9); }, 1, 1);

export async function buildRange(canvas, on) {
  const CAST = ['shades', 'waver', 'bored'], wardrobe = await Promise.all([...CAST, 'arms'].map(unpack));
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new Scene(), camera = new PerspectiveCamera(60, 1, 0.03, 120);
  scene.background = texture(1024, (g, s) => {
    const f = g.createLinearGradient(0, 0, 0, s); for (const [t, c] of [[0, '#2f6fb5'], [0.3, '#5e9fd4'], [0.44, '#a9cfe2'], [0.5, '#efe3c4'], [1, '#d9b67c']]) f.addColorStop(t, c); g.fillStyle = f; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) { const x = R() * s, y = s * (0.24 + R() * 0.2), w = 40 + R() * 130; for (let k = 0; k < 26; k++) { const a = x + (R() - 0.5) * w * 2, b = y + (R() - 0.5) * w * 0.22, r = 8 + R() * w * 0.24; for (const o of [-s, 0, s]) { const c = g.createRadialGradient(a + o, b, 0, a + o, b, r); c.addColorStop(0, '#ffffff2e'); c.addColorStop(1, '#ffffff00'); g.fillStyle = c; g.fillRect(a + o - r, b - r, r * 2, r * 2); } } }
  }, 1, 1);
  scene.background.mapping = EquirectangularReflectionMapping;
  scene.fog = new Fog('#dccda6', 22, 80);
  { const p = new PMREMGenerator(renderer); scene.environment = p.fromEquirectangular(scene.background).texture; scene.environmentIntensity = 0.45; p.dispose(); }
  scene.add(new HemisphereLight('#cfe6ff', '#a87f48', 0.95), camera);
  const sun = new DirectionalLight('#fff0cf', 3.6);
  sun.position.set(-11, 17, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 50 });
  scene.add(sun);

  const solid = [], mat = (o) => new MeshStandardMaterial({ roughness: 0.92, ...o });
  const box = (w, h, d, x, y, z, material, ry = 0) => { const m = new Mesh(new BoxGeometry(w, h, d), material), uv = m.geometry.attributes.uv; if (material === wall) for (let i = 0; i < 24; i++) { const f = i >> 2; uv.setXY(i, (uv.getX(i) * (f < 2 ? d : w)) / 3.2, (uv.getY(i) * (f === 2 || f === 3 ? d : h)) / 3.2); } m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); solid.push(m); return m; };
  const floor = new Mesh(new PlaneGeometry(60, 60), mat({})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); solid.push(floor);
  const load = async (file, srgb) => { const t = await new TextureLoader().loadAsync(`${import.meta.env.BASE_URL}media/lobby/${file}.webp`); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = SRGBColorSpace; return t; };
  const [slab, slabN, brick, brickN] = await Promise.all([load('paving', 1), load('paving-n'), load('wall', 1), load('wall-n')]);
  for (const t of [slab, slabN]) t.repeat.set(17, 17);
  Object.assign(floor.material, { map: slab, normalMap: slabN, color: new Color('#ffecd0') }); floor.material.needsUpdate = true;
  const wall = mat({ map: brick, normalMap: brickN, color: '#ffe7c8' }), trim = mat({ color: '#a9824d' }), crate = mat({ map: wood, roughness: 0.8 }), dark = mat({ color: '#39404a', roughness: 0.6 }), green = mat({ color: '#4d5b3f', roughness: 0.7 });
  // Back wall with two doorways and a window
  box(5, 6, 1, -9.5, 0, -14, wall); box(6, 6, 1, 0, 0, -14, wall); box(5, 6, 1, 9.5, 0, -14, wall); box(4, 2.6, 1, -5, 3.4, -14, wall); box(4, 2.6, 1, 5, 3.4, -14, wall);
  box(28, 6, 1, 0, 0, -20, wall);
  for (const x of [-5, 5]) { box(4.5, 0.3, 1.3, x, 3.3, -14, trim); }
  box(26, 0.35, 1.3, 0, 6, -14, trim);
  // Side walls and buildings
  box(1, 5, 32, -12, 0, 0, wall); box(1, 5, 32, 12, 0, 0, wall); box(1.3, 0.3, 32, -12, 5, 0, trim); box(1.3, 0.3, 32, 12, 5, 0, trim);
  box(7, 9, 7, -17, 0, -8, wall); box(8, 11, 8, 17, 0, -16, wall); box(6, 13, 6, -4, 0, -26, wall);
  const dome = new Mesh(new SphereGeometry(3, 32, 16, 0, 7, 0, 1.57), mat({ color: '#d9cba8' })); dome.position.set(-4, 13, -26); scene.add(dome);
  // Cover
  box(1.5, 1.5, 1.5, -2.6, 0, -5, crate, 0.1); box(1.5, 1.5, 1.5, -4.2, 0, -5.2, crate, -0.05); box(1.2, 1.2, 1.2, -3.5, 1.5, -5.1, crate, 0.35);
  box(1.9, 1.9, 1.9, 7.4, 0, -4.5, crate, 0.12); box(1.3, 1.3, 1.3, 3.3, 0, -8.5, crate, 0.3); box(1.3, 1.3, 1.3, 1.9, 0, -8.8, crate);
  box(3.4, 1.05, 0.7, -8, 0, -2.5, green); box(4.6, 1.0, 0.5, 0, 0, 4.6, wall); box(4.8, 0.08, 0.62, 0, 1.0, 4.6, trim);
  for (const [x, z] of [[9.6, 0.6], [9.9, -0.4], [-10.3, -8]]) { const b = new Mesh(new CylinderGeometry(0.42, 0.42, 1.15, 24), dark); b.position.set(x, 0.575, z); b.castShadow = b.receiveShadow = true; scene.add(b); solid.push(b); }
  for (const [words, x, z, ry] of [['A', 0, -13.48, 0], ['B', 11.48, -5, -Math.PI / 2]]) { const s = new Mesh(new PlaneGeometry(2.6, 2.6), mat({ map: sign(words), transparent: true })); s.position.set(x, 3.1, z); s.rotation.y = ry; s.receiveShadow = true; scene.add(s); }

  // The duck. Every programmer has one.
  const duck = new Group(), yellow = mat({ color: '#ffd21f', roughness: 0.35 });
  const ball = (r, x, y, z, m, sx = 1, sy = 1) => { const b = new Mesh(new SphereGeometry(r, 24, 16), m); b.position.set(x, y, z); b.scale.set(sx, sy, 1); b.castShadow = true; b.userData.duck = true; duck.add(b); return b; };
  ball(0.2, 0, 0.17, 0, yellow, 1.35, 0.85); ball(0.13, 0.15, 0.42, 0, yellow); ball(0.06, 0.3, 0.4, 0, mat({ color: '#f07b16' }), 1.3, 0.5);
  const shades = new Mesh(new BoxGeometry(0.1, 0.06, 0.28), mat({ color: '#0b0c0e', roughness: 0.15 })); shades.position.set(0.24, 0.46, 0); shades.visible = false; duck.add(shades);
  for (const s of [-1, 1]) ball(0.02, 0.255, 0.46, s * 0.06, mat({ color: '#111' }));
  duck.position.set(7.4, 1.9, -4.5); duck.rotation.y = -1.9; scene.add(duck);

  // Bots
  const SPOTS = [[-7.9, -14.9, 1.8, 0], [-2.1, -14.9, -1.8, 0], [2.1, -14.9, 1.8, 0], [7.9, -14.9, -1.8, 0], [-4.4, -6.3, -1.7, 0], [-2.6, -6.3, 1.7, 0], [2.6, -10, 0, 1], [7.4, -6.2, 1.8, 0], [7.4, -6.2, -1.8, 0], [-8.6, -3.4, 0, 1], [-7.4, -3.5, 0, 1]];
  const ghost = new MeshBasicMaterial();
  const makeBot = (name, i) => {
    const g = new Group(), tilt = new Group(), { body, live } = dress(name, wardrobe[i]); g.add(tilt); tilt.add(body);
    // What you see is sculpted. What you hit is a few plain shapes that are never drawn.
    const targets = [], add = (geo, x, y, z, part) => { const b = new Mesh(geo, ghost); b.position.set(x, y, z); b.visible = false; b.userData.part = part; tilt.add(b); targets.push(b); };
    for (const s of [-1, 1]) { add(new CapsuleGeometry(0.095, 0.72, 4, 10), s * 0.15, 0.5, 0.02, 'body'); add(new CapsuleGeometry(0.075, 0.34, 4, 10), s * 0.27, 1.28, 0.05, 'body'); }
    add(new BoxGeometry(0.42, 0.62, 0.34), 0, 1.22, 0.03, 'body'); add(new SphereGeometry(0.125, 16, 12), wardrobe[i].neck[0], 1.69, 0.03, 'head');
    g.visible = false; scene.add(g);
    return { g, tilt, live, targets, state: 'off', t: 0 };
  };
  const bots = CAST.map(makeBot);
  const orbs = Array.from({ length: 4 }, () => { const m = new Mesh(new SphereGeometry(0.27, 32, 24), new MeshStandardMaterial({ color: '#ff8a1c', emissive: '#ff6a00', emissiveIntensity: 0.55, roughness: 0.35 })); m.castShadow = true; m.visible = false; scene.add(m); return m; });

  // Effects: chips, holes and tracers
  const chips = new InstancedMesh(new BoxGeometry(1, 1, 1), mat({}), 160), bit = Array.from({ length: 160 }, () => ({ life: 0, p: new Vector3(), v: new Vector3(), s: 0 })), dummy = new Object3D();
  for (let i = 0; i < 160; i++) chips.setColorAt(i, new Color('#fff'));
  chips.frustumCulled = false; scene.add(chips);
  let nextBit = 0;
  const burst = (at, n, color, power = 3) => { for (let i = 0; i < n; i++) { const k = nextBit++ % 160, b = bit[k]; b.life = 0.5 + R() * 0.5; b.p.copy(at); b.v.set((R() - 0.5) * power, R() * power, (R() - 0.5) * power + 0.6); b.s = 0.02 + R() * 0.05; chips.setColorAt(k, new Color(color)); } chips.instanceColor.needsUpdate = true; };
  const holes = Array.from({ length: 48 }, () => { const m = new Mesh(new CircleGeometry(0.035, 10), new MeshBasicMaterial({ color: '#24180c', polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; scene.add(m); return m; });
  let nextHole = 0;

  // The rifle you equipped in the lobby, held in sculpted gloves
  const gun = new Group(), held = new Group(), rifle = buildRifle(paintOf(on.skin())), hands = { uHead: { value: { x: 0, y: 0, z: 0, w: 1 } }, uNeck: { value: new Vector3() }, uBreath: { value: 0 } };
  held.rotation.y = Math.PI / 2; held.position.set(0, -0.06, -0.04); held.add(rifle); gun.add(held);
  gun.scale.setScalar(0.86);
  hands.uHead.value = bots[0].live.uHead.value.clone();
  for (const p of wardrobe[3].parts) { const m = new Mesh(p.geo, fabric(hands, p.part === 'dark' ? { color: '#2a2b2e', weave: 0.35, rough: 0.75, mud: 0 } : { color: '#3f5074', weave: 0.7, fuzz: 0.4, mud: 0 })); m.frustumCulled = false; held.add(m); }
  held.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
  const flash = new Mesh(new PlaneGeometry(0.3, 0.3), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: texture(128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.25, '#ffe08a'); r.addColorStop(0.6, '#ff8a1c60'); r.addColorStop(1, '#ff8a1c00'); g.fillStyle = r; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, d = i % 2 ? 22 : 64; g.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); } g.fill(); }, 1, 1) }));
  flash.position.set(0, 0.006, -0.72); flash.visible = false; gun.add(flash);
  const glow = new PointLight('#ffb35c', 0, 7); glow.position.set(0, 0, -0.8); gun.add(glow);
  camera.add(gun);

  // Sound, all made here
  let audio;
  const noise = (length, freq, gain, type = 'lowpass') => {
    if (!on.sound()) return;
    audio ??= new AudioContext(); audio.resume();
    const b = new AudioBuffer({ length: audio.sampleRate * length, sampleRate: audio.sampleRate }), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * (1 - i / d.length) ** 4;
    const n = new AudioBufferSourceNode(audio, { buffer: b });
    n.connect(new BiquadFilterNode(audio, { type, frequency: freq })).connect(new GainNode(audio, { gain })).connect(audio.destination); n.start();
  };
  const tone = (freq, to, length, gain, type = 'sine') => {
    if (!on.sound()) return;
    audio ??= new AudioContext(); audio.resume();
    const o = new OscillatorNode(audio, { type, frequency: freq }), g = new GainNode(audio, { gain }), t = audio.currentTime;
    o.frequency.exponentialRampToValueAtTime(to, t + length); g.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length);
  };

  const view = { yaw: 0, pitch: 0, punchX: 0, punchY: 0 }, me = new Vector3(0, EYE, 9), vel = new Vector3(), keys = new Set();
  const game = { mode: 'bots', playing: false, time: 30, ammo: 30, reload: 0, held: false, cool: 0, spray: 0, sinceShot: 9, kills: 0, heads: 0, shots: 0, hits: 0, missed: 0, react: [], wait: 0, sens: 1.6 };
  let clock = 0, freeze = 0, back = 0, sway = new Vector2(), step = 0;
  const ray = new Raycaster();

  const spawnBot = (b) => {
    const free = SPOTS.map((_, i) => i).filter((i) => !bots.some((o) => o.state !== 'off' && o.spot === i)), i = free[Math.floor(R() * free.length)], [x, z, side, low] = SPOTS[i];
    const stay = mix(1.7, 0.95, clamp(game.kills / 25)) + R() * 0.4;
    Object.assign(b, { spot: i, state: 'peek', t: 0, hp: 100, x, z, side, low, stay, seen: 0, name: NAMES[Math.floor(R() * NAMES.length)] });
    b.g.visible = true; b.tilt.rotation.set(0, 0, 0); b.g.rotation.y = Math.atan2(me.x - x, me.z - z);
  };
  const moveOrb = (o) => { for (let tries = 0; tries < 20; tries++) { o.position.set(-3 + Math.floor(R() * 7), 1 + Math.floor(R() * 4) * 0.85, -3); if (!orbs.some((q) => q !== o && q.visible && q.position.distanceTo(o.position) < 0.5)) break; } o.visible = true; o.scale.setScalar(0.01); o.userData.born = clock; };
  const clear = () => { for (const b of bots) { b.state = 'off'; b.g.visible = false; } for (const o of orbs) o.visible = false; };
  const stats = () => ({ ...game, acc: game.shots ? game.hits / game.shots : 0, avg: game.react.length ? game.react.reduce((a, b) => a + b, 0) / game.react.length : 0 });
  const end = () => { game.playing = false; game.held = false; clear(); on.end(stats()); };
  const reload = () => { if (game.reload || game.ammo === 30) return; game.reload = 1.7; game.held = false; noise(0.06, 2400, 0.25, 'highpass'); setTimeout(() => noise(0.08, 1500, 0.35), 700); setTimeout(() => noise(0.07, 2800, 0.35, 'highpass'), 1350); on.ammo('Reloading'); };

  function shoot() {
    if (game.reload) return;
    if (!game.ammo) { reload(); return; }
    const juice = on.juice();
    game.ammo--; game.shots++; on.ammo(game.ammo);
    game.spray = game.sinceShot > 0.35 ? 0 : game.spray + 1; game.sinceShot = 0;
    const run = Math.min(1, Math.hypot(vel.x, vel.z) / 4.2), wild = 0.0006 + run * 0.045 + Math.min(game.spray, 12) * 0.0006;
    camera.updateMatrixWorld();
    ray.setFromCamera(new Vector2((R() - 0.5) * wild * 2, (R() - 0.5) * wild * 2), camera);
    const alive = bots.filter((b) => b.state === 'peek' || b.state === 'out').flatMap((b) => b.targets);
    const hit = ray.intersectObjects([...solid, ...alive, ...orbs.filter((o) => o.visible), ...duck.children], false)[0];
    const [kx, ky] = SPRAY[Math.min(game.spray, SPRAY.length - 1)];
    view.punchY += (0.006 + ky * 0.0062); view.punchX += kx * 0.0052;
    if (juice) { back = 1; flash.visible = true; flash.rotation.z = R() * 7; flash.scale.setScalar(0.7 + R() * 0.7); glow.intensity = 14; }
    noise(0.24, 1700, 0.42); tone(150, 42, 0.13, 0.4);
    if (hit) {
      const bot = bots.find((b) => hit.object.parent === b.tilt);
      if (hit.object.userData.duck) { shades.visible = true; tone(720, 420, 0.16, 0.25, 'square'); on.duck(); }
      else if (bot) {
        const head = hit.object.userData.part === 'head';
        game.hits++; bot.hp -= head ? 200 : 36; on.hit(bot.hp <= 0, head);
        if (juice) burst(hit.point, head ? 16 : 7, head ? '#ff9d2e' : '#c9d17a');
        if (head) tone(2100, 1300, 0.2, 0.28, 'triangle');
        if (bot.hp <= 0) { bot.state = 'down'; bot.t = 0; bot.fall = (R() - 0.5) * 0.8; game.kills++; if (head) game.heads++; game.react.push(bot.seen); if (juice) freeze = 0.045; on.kill(bot.name, head, game.kills); }
      } else if (orbs.includes(hit.object)) { game.hits++; game.kills++; game.react.push(clock - hit.object.userData.born); if (juice) burst(hit.object.position, 14, '#ff9d2e', 4); tone(900, 1700, 0.09, 0.22); on.hit(true, false); on.kill('', false, game.kills); moveOrb(hit.object); }
      else {
        const h = holes[nextHole++ % 48], n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        h.position.copy(hit.point).addScaledVector(n, 0.004); h.lookAt(hit.point.clone().add(n)); h.visible = true;
        if (juice) burst(hit.point, 5, '#d9b980', 2);
      }
    }
    if (!game.ammo) reload();
  }

  const fit = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h * 1.2 ? 68 : 59; camera.updateProjectionMatrix(); };
  fit();
  const redraw = loop(canvas, (_, real) => {
    freeze = Math.max(0, freeze - real);
    const dt = freeze ? real * 0.1 : real;
    clock += dt; game.sinceShot += dt;
    if (game.playing) {
      const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), len = Math.hypot(f, s) || 1;
      const wantX = ((s * Math.cos(view.yaw) - f * Math.sin(view.yaw)) / len) * 4.4, wantZ = ((-s * Math.sin(view.yaw) - f * Math.cos(view.yaw)) / len) * 4.4, k = 1 - 0.0008 ** dt;
      vel.x += (wantX - vel.x) * k; vel.z += (wantZ - vel.z) * k;
      me.x = Math.max(-7, Math.min(7, me.x + vel.x * dt)); me.z = Math.max(5.6, Math.min(12, me.z + vel.z * dt));
      step += Math.hypot(vel.x, vel.z) * dt;
      if ((game.time -= dt) <= 0) { game.time = 0; end(); }
      on.time(game.time);
      if (game.reload && (game.reload -= dt) <= 0) { game.reload = 0; game.ammo = 30; game.spray = 0; on.ammo(30); }
      game.cool -= dt;
      if (game.held && game.cool <= 0) { game.cool = 0.1; shoot(); }
    } else { // the menu: look around slowly
      view.yaw = Math.sin(clock * 0.17) * 0.24; view.pitch = -0.02; me.set(0, EYE, 9); vel.set(0, 0, 0);
    }
    if (game.mode === 'bots' || !game.playing) {
      game.wait -= dt;
      const live = bots.filter((b) => b.state !== 'off').length, max = game.kills > 12 ? 3 : 2;
      if (game.wait <= 0 && live < max) { spawnBot(bots.find((b) => b.state === 'off')); game.wait = 0.45 + R() * 0.5; }
    }
    for (const b of bots) {
      if (b.state === 'off') continue;
      b.t += dt;
      let out = 1;
      if (b.state === 'peek') { out = 1 - (1 - Math.min(1, b.t / 0.32)) ** 3; if (out > 0.35) b.seen += dt; if (b.t > b.stay) { b.state = 'hide'; b.t = 0; if (game.playing) game.missed++; } }
      if (b.state === 'hide') { out = 1 - Math.min(1, b.t / 0.3); if (b.t > 0.32) { b.state = 'off'; b.g.visible = false; } }
      if (b.state === 'down') { const k = Math.min(1, b.t / 0.45); b.tilt.rotation.x = -1.5 * k * k; b.tilt.rotation.z = b.fall * k; if (b.t > 0.9) { b.state = 'off'; b.g.visible = false; } }
      b.g.position.set(b.x + b.side * out, b.low ? (out - 1) * 1.25 : 0, b.z);
    }
    for (const o of orbs) if (o.visible) o.scale.setScalar(Math.min(1, (clock - o.userData.born) * 9 + 0.01));
    for (let i = 0; i < 160; i++) { const b = bit[i]; if (b.life > 0) { b.life -= dt; b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.02) { b.p.y = 0.02; b.v.multiplyScalar(0.4); } } dummy.position.copy(b.p); dummy.rotation.set(b.p.x * 9, b.p.y * 9, 0); dummy.scale.setScalar(b.life > 0 ? b.s * Math.min(1, b.life * 4) : 0); dummy.updateMatrix(); chips.setMatrixAt(i, dummy.matrix); }
    chips.instanceMatrix.needsUpdate = true;
    const settle = 0.0025 ** dt; view.punchX *= settle; view.punchY *= settle;
    if (game.sinceShot > 0.03) { flash.visible = false; glow.intensity *= 0.001 ** dt; }
    back *= 0.00002 ** dt;
    gun.scale.setScalar(camera.aspect < 1 ? 0.68 : 0.86);
    const bob = Math.min(1, Math.hypot(vel.x, vel.z) / 4), drop = game.reload ? Math.sin(clamp((1.7 - game.reload) / 1.7) * Math.PI) : 0;
    camera.position.set(me.x, me.y + Math.sin(step * 3.4) * 0.018 * bob, me.z);
    camera.rotation.set(view.pitch + view.punchY, view.yaw - view.punchX, 0, 'YXZ');
    sway.multiplyScalar(0.0006 ** dt);
    const wide = camera.aspect < 1 ? 0.1 : 0.2;
    gun.position.set(wide * 0.66 + sway.x + Math.cos(step * 1.7) * 0.006 * bob, -0.15 + sway.y - Math.abs(Math.sin(step * 1.7)) * 0.008 * bob - drop * 0.14, -0.3 + back * 0.05);
    gun.rotation.set(back * 0.055 - drop * 0.35, 0.035 + sway.x * 1.2, drop * 0.5);
    renderer.render(scene, camera);
  });
  new ResizeObserver(() => { fit(); if (!moving()) redraw(); }).observe(canvas);

  return {
    look(dx, dy) { const k = (game.sens * 0.022 * Math.PI) / 180; view.yaw -= dx * k; view.pitch = Math.max(-1.3, Math.min(1.3, view.pitch - dy * k)); sway.x = Math.max(-0.03, Math.min(0.03, sway.x - dx * 0.00012)); sway.y = Math.max(-0.02, Math.min(0.02, sway.y + dy * 0.00012)); },
    fire(down) { game.held = down && game.playing; if (game.held) { if (game.mode === 'orbs' || game.cool <= 0) { game.cool = 0.1; shoot(); } } },
    key(code, down) { if (down) keys.add(code); else keys.delete(code); if (down && code === 'KeyR') reload(); },
    start(mode) { clear(); keys.clear(); Object.assign(game, { mode, playing: true, time: 30, ammo: 30, reload: 0, held: false, cool: 0, spray: 0, kills: 0, heads: 0, shots: 0, hits: 0, missed: 0, react: [], wait: 0.5 }); view.yaw = view.pitch = view.punchX = view.punchY = 0; me.set(0, EYE, 9); if (mode === 'orbs') orbs.forEach(moveOrb); on.ammo(30); on.time(30); },
    stop() { if (game.playing) { game.playing = false; game.held = false; clear(); } },
    sens(v) { game.sens = v; },
    bare(yes) { gun.visible = !yes; },
    equip(id) { rifle.userData.paint.map = paintOf(id); rifle.userData.paint.needsUpdate = true; },
    get playing() { return game.playing; },
    // Used by the tests: where a live target sits, as an angle from the crosshair
    aimAt(what) { const b = bots.find((o) => o.state === 'peek' && o.seen > 0.1), o = orbs.find((q) => q.visible), p = what === 'duck' ? duck.position.clone().setY(duck.position.y + 0.2) : o ? o.position.clone() : b && b.g.localToWorld(new Vector3(0, 1.69, 0)); if (!p) return null; p.sub(camera.position); return { yaw: Math.atan2(-p.x, -p.z) - camera.rotation.y, pitch: Math.atan2(p.y, Math.hypot(p.x, p.z)) - camera.rotation.x, k: (game.sens * 0.022 * Math.PI) / 180 }; },
  };
}
