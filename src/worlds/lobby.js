// The lobby: a ruined courtyard, four operators sculpted in tools/operators.mjs, and whatever rifle you equipped.
import { ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Points, PointsMaterial, Euler, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loop, mix, moving } from '../lib.js';
import { dress, NOISE, unpack } from './bodies.js';
import { buildRifle, place, skin } from './rifle.js';

const base = import.meta.env.BASE_URL;
let seed = 11;
const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const canvasTexture = (w, h, draw, srgb = true) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new CanvasTexture(c); if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };
const leafSpray = (hue) => canvasTexture(256, 256, (g) => { for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 98, s = 15 + R() * 17; g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(R() * 6.283); g.fillStyle = `hsl(${hue + (R() - 0.5) * 26} ${34 + R() * 22}% ${17 + R() * 25}%)`; g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.8, -s * 0.2, 0, s); g.quadraticCurveTo(-s * 0.8, -s * 0.2, 0, -s); g.fill(); g.strokeStyle = '#ffffff18'; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.stroke(); g.restore(); } });
const frond = () => canvasTexture(128, 512, (g, w, h) => { g.strokeStyle = '#56702f'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 6); g.stroke(); for (let i = 0; i < 40; i++) { const t = i / 40, y = h - 26 - t * (h - 34), l = Math.sin(Math.min(1, t * 1.25 + 0.16) * 3.1) * 60; for (const s of [-1, 1]) { g.fillStyle = `hsl(${82 + R() * 20} ${44 + R() * 14}% ${24 + R() * 18}%)`; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * l * 0.5, y - 17, 64 + s * l, y - 13); g.quadraticCurveTo(64 + s * l * 0.5, y + 4, 64, y + 6); g.fill(); } } });

/** Builds the world. on.pick(name) runs when someone clicks an operator. */
export async function buildLobby(canvas, on) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), small = matchMedia('(max-width: 860px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.25));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; // nobody moves enough to need new shadows
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
  const scene = new Scene(), camera = new PerspectiveCamera(34, 1, 0.05, 90), HAZE = '#b4c4bd';
  scene.background = new Color('#cfdcd6'); scene.fog = new Fog(HAZE, 5.5, 25);

  // Light: a warm sun from behind the left wall, sky from above, and a little bounce so faces read
  const hemi = new HemisphereLight('#d3e4ee', '#8a8262', 1.25); scene.add(hemi);
  const sun = new DirectionalLight('#ffdfae', 5.2); sun.position.set(-5.2, 8.4, 4.6); sun.target.position.set(0, 0.4, -1); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.018; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5, bottom: -4, near: 1, far: 22 }); scene.add(sun, sun.target);
  const rim = new DirectionalLight('#cfe6ff', 2.2); rim.position.set(4, 4, -6); scene.add(rim); const face = new DirectionalLight('#fff4e2', 0.75); face.position.set(0.6, 1.6, 6); scene.add(face);

  // Something for the lenses and metal to reflect
  { const sky = new Scene(), dome = new Mesh(new SphereGeometry(10, 32, 16), new MeshBasicMaterial({ side: DoubleSide, map: canvasTexture(256, 128, (g) => { const f = g.createLinearGradient(0, 0, 0, 128); for (const [t, c] of [[0, '#dcecf5'], [0.42, '#a9bfbd'], [0.5, '#5c6650'], [0.56, '#6b624c'], [1, '#3b382d']]) f.addColorStop(t, c); g.fillStyle = f; g.fillRect(0, 0, 256, 128); g.fillStyle = '#30392a'; for (let i = 0; i < 40; i++) g.fillRect(R() * 256, 30 + R() * 14, 4 + R() * 12, 40); g.fillStyle = '#fff6e0'; g.beginPath(); g.ellipse(70, 26, 17, 11, 0, 0, 7); g.fill(); g.fillRect(150, 16, 34, 26); }) })); sky.add(dome); const p = new PMREMGenerator(renderer); scene.environment = p.fromScene(sky, 0.02).texture; scene.environmentIntensity = 0.55; p.dispose(); }

  const loader = new TextureLoader(), tex = async (file, srgb) => { const t = await loader.loadAsync(`${base}media/lobby/${file}.webp`); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = SRGBColorSpace; return t; };
  const [paving, pavingN, wall, wallN, ...squad] = await Promise.all([tex('paving', 1), tex('paving-n'), tex('wall', 1), tex('wall-n'), ...['lead', 'waver', 'shades', 'bored'].map(unpack)]);

  // Stone. Every block takes its texture from where it stands in the world, so nothing stretches.
  const stone = (map, normalMap, scale, color = '#fff') => { const m = new MeshLambertMaterial({ map, normalMap, color }); m.normalScale.set(1.35, 1.35);
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; ${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>
      float big = n3(vAt*.55+4.), mid = texture2D(map, vMapUv*.23).g*1.5; diffuseColor.rgb *= .58 + .55*big + .28*mid; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.62,.78,.42), .75*smoothstep(.52,.78,mid*.55+big*.5+.22*smoothstep(1.2,.0,vAt.y)*step(.05,vAt.y)));
      diffuseColor.rgb *= mix(.55, 1., smoothstep(-.02,.42,vAt.y) + step(vAt.y,.004));`); }; m.userData.scale = scale; return m; };
  const floorM = stone(paving, pavingN, 3.1, '#f1e9d8'), wallM = stone(wall, wallN, 2.6, '#e6e2d4'), darkM = stone(wall, wallN, 2.6, '#aaa796'), stepM = stone(wall, wallN, 3.2, '#d2cebf');
  const bins = new Map();
  const put = (geo, mat, x, y, z, ry = 0, rz = 0) => {
    const g = geo.toNonIndexed(); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), s = mat.userData.scale;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [u, v] = ay > ax && ay > az ? [p.getX(i), -p.getZ(i)] : ax > az ? [-p.getZ(i) * Math.sign(n.getX(i)), p.getY(i)] : [p.getX(i) * Math.sign(n.getZ(i) || 1), p.getY(i)]; uv[i * 2] = u / s; uv[i * 2 + 1] = v / s; }
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    bins.set(mat, [...(bins.get(mat) ?? []), g]);
  };
  const block = (w, h, d, mat, x, y, z, ry, rz) => put(new BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry, rz);
  put(new PlaneGeometry(44, 44).rotateX(-Math.PI / 2), floorM, 0, 0, -8);
  // Left: a temple front with steps and carved pillars
  for (let i = 0; i < 5; i++) block(1.0, 0.19 * (i + 1), 13, stepM, -3.35 - i * 0.42, 0, -4.4 - i * 0.03);
  block(3, 7, 15, wallM, -7.4, 0.9, -5);
  for (const z of [-0.2, -3.1, -6.0, -8.9]) { block(0.95, 5.6, 0.95, wallM, -5.55, 0.9, z); block(1.25, 0.5, 1.25, darkM, -5.55, 0.9, z); block(1.2, 0.34, 1.2, darkM, -5.55, 3.7, z); for (let k = 0; k < 4; k++) block(0.12, 0.42, 0.52, darkM, -5.05, 1.65 + k * 0.5, z, 0, 0); }
  block(1.6, 0.5, 15, darkM, -5.7, 4.6, -5); block(2.2, 0.3, 15, wallM, -5.8, 5.1, -5);
  // Right: a broken wall with a ledge
  block(1.3, 3.0, 9.4, wallM, 4.95, 0, -4.6); block(1.7, 0.22, 9.6, darkM, 4.85, 3.0, -4.6); block(1.2, 0.8, 4.4, wallM, 5.1, 3.2, -6.6); block(1.25, 0.5, 1.8, wallM, 5.05, 3.2, -1.6, 0.03);
  block(1.6, 0.42, 1.0, stepM, 3.85, 0, -3.1, 0.2); block(0.7, 0.36, 0.8, stepM, 3.75, 0.42, -3.2, -0.3); block(0.8, 0.3, 0.6, stepM, 3.5, 0, -1.55, 0.7);
  // Back: a gate, and a stepped ruin in the haze behind it
  for (const x of [-2.75, 2.35]) { block(1.25, 3.7, 1.25, wallM, x, 0, -10.2); block(1.55, 0.4, 1.55, darkM, x, 0, -10.2); block(1.5, 0.3, 1.5, darkM, x, 3.4, -10.2); }
  block(6.9, 0.75, 1.15, wallM, -0.2, 3.7, -10.2); block(5.4, 0.45, 1.0, wallM, -0.6, 4.45, -10.2, 0, 0.012); block(6, 1.9, 1.1, wallM, -6.4, 0, -10.6); block(5, 1.5, 1.1, wallM, 5.6, 0, -10.4);
  for (let i = 0; i < 7; i++) block(13 - i * 1.7, 1.05, 9 - i * 1.1, wallM, 0.6, i * 1.05, -20); block(2.2, 1.9, 2, wallM, 0.6, 7.3, -20);
  for (let i = 0; i < 6; i++) block(2.3, 0.18 * (i + 1), 0.42, stepM, -0.2, 0, -12.3 - i * 0.4);
  // Rubble and a few loose stones
  for (let i = 0; i < 34; i++) { const s = 0.06 + R() ** 2 * 0.24, side = R() < 0.5; block(s * 1.5, s, s * 1.2, stepM, side ? -2.6 + R() * 0.45 : 3.6 + R() * 0.7, 0, -8 + R() * 8.6, R() * 3, (R() - 0.5) * 0.3); }
  for (const [mat, list] of bins) { const m = new Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; m.renderOrder = 2; scene.add(m); } // after the people, so hidden stone costs nothing

  // Plants
  const dummy = new Object3D(), grow = (geo, map, spots, color = '#fff', shadow = true) => { const mat = new MeshLambertMaterial({ map, color, alphaTest: 0.42, side: DoubleSide }), m = new InstancedMesh(geo, mat, spots.length); spots.forEach(([x, y, z, rx, ry, rz, s, tone = 1], i) => { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz, 'YXZ'); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, new Color().setScalar(tone)); }); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
  const leaves = leafSpray(92), ivy = leafSpray(84), leaf = new PlaneGeometry(1, 1), many = small ? 0.55 : 1, vines = [], crowns = [];
  for (let i = 0; i < 620 * many; i++) { const z = -8.8 + R() * 8.8, drop = R() ** 1.7 * (1.3 + Math.sin(z * 2.1) * 0.8 + Math.sin(z * 5.3) * 0.35); vines.push([4.24 - R() * 0.1, 3.18 - Math.max(0, drop), z, (R() - 0.5) * 0.9, -Math.PI / 2 + (R() - 0.5) * 1.1, R() * 6, 0.24 + R() * 0.26, 0.65 + R() * 0.6]); }
  for (let i = 0; i < 230 * many; i++) vines.push([4.3 + R() * 1.2, 3.2 + R() * 0.16, -9 + R() * 9.2, -1.2 + R(), R() * 6, 0, 0.3 + R() * 0.3, 0.8 + R() * 0.5]);
  for (let i = 0; i < 200 * many; i++) { const z = -9 + R() * 9, drop = R() ** 2 * 1.7; vines.push([-4.88 + R() * 0.12, 5.1 - drop, z, (R() - 0.5), Math.PI / 2 + (R() - 0.5), R() * 6, 0.3 + R() * 0.28, 0.6 + R() * 0.5]); }
  for (let i = 0; i < 150 * many; i++) vines.push([-3.6 + R() * 6.4, 4.9 - R() ** 2 * 1.35, -9.55 + R() * 0.1, 0, (R() - 0.5), R() * 6, 0.32 + R() * 0.32, 0.7 + R() * 0.5]);
  grow(leaf, ivy, vines);
  const bark = new MeshLambertMaterial({ color: '#4a4236' });
  for (const [x, z, h, r, lean] of [[-3.7, -12.6, 8.5, 0.2, 0.05], [3.9, -12.2, 9, 0.24, -0.06], [7.4, -9, 9, 0.28, -0.1], [-1.9, -15.5, 9, 0.17, 0.03], [5.6, -16, 10, 0.2, 0], [-6.8, -15, 10, 0.24, 0.04], [2.1, -16.5, 9, 0.14, -0.04]]) { const t = new Mesh(new CylinderGeometry(r * 0.55, r * 1.3, h, 9, 5), bark); t.position.set(x, h / 2, z); t.rotation.z = lean; t.receiveShadow = true; scene.add(t); for (let i = 0; i < 74 * many; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 2.5; crowns.push([x - lean * h + Math.cos(a) * d, h * 0.44 + R() * 4.2, z + Math.sin(a) * d * 0.8, (R() - 0.5) * 1.4, R() * 6, R() * 6, 0.8 + R() * 0.9, 0.55 + R() * 0.8]); } }
  for (let i = 0; i < 210 * many; i++) { const x = -9 + R() * 18; crowns.push([x, R() ** 1.4 * 5.4 * (0.45 + Math.min(1, Math.abs(x - 0.4) / 4.5)), -13.6 - R() * 3, (R() - 0.5), (R() - 0.5) * 1.5, R() * 6, 0.9 + R() * 1.1, 0.45 + R() * 0.7]); }
  grow(leaf, leaves, crowns, '#dfe8c0', false);
  const roof = []; for (let i = 0; i < 74; i++) { const x = -7.4 + R() * 9.2, z = -6 + R() * 10.6; if (Math.hypot(x + 3.05, z - 2.75) < 0.95) continue; roof.push([x, 5.3 + R() * 1.6, z, -1.57 + (R() - 0.5), R() * 6, 0, 0.7 + R() * 1.1]); }
  const shade = grow(leaf, leaves, roof); shade.material.colorWrite = shade.material.depthWrite = false;
  const blade = new PlaneGeometry(0.2, 0.85, 1, 8); { const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 0.85 + 0.5; p.setXYZ(i, p.getX(i) * (1 - t * 0.25), Math.sin(t * 1.9) * 0.44, t * t * 0.62 + t * 0.12); } blade.computeVertexNormals(); }
  const ferns = [], bush = (x, z, s, n = 13, y = 0) => { for (let i = 0; i < n; i++) ferns.push([x + (R() - 0.5) * 0.1, y, z + (R() - 0.5) * 0.1, (R() - 0.5) * 0.35, (i / n) * 6.283 + R() * 0.3, 0, s * (0.75 + R() * 0.5), 0.75 + R() * 0.5]); };
  for (const f of [[-2.75, -0.9, 0.95], [-2.95, -2.6, 0.8], [-2.8, -5, 1], [-2.9, -7.2, 1.1], [3.95, -1.1, 1.15], [4.1, -2.3, 0.9], [3.5, -4.6, 1.1], [4.05, -5.8, 1.2], [3.6, -7.6, 1], [-4.4, -9.6, 1.4], [3.6, -9.5, 1.3], [-1.75, -9.7, 0.8], [1.4, -9.6, 0.7], [4.2, 0.3, 1.2], [-3.1, 0.35, 1.1]]) bush(...f);
  bush(-2.05, 1.55, 1.0, 15); bush(-2.45, 1.1, 1.15, 13); bush(2.75, 1.0, 0.9, 11);
  grow(blade, frond(), ferns);

  // Sunbeams and dust
  const beam = new MeshBasicMaterial({ map: canvasTexture(64, 256, (g) => { const f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, '#ffeccb'); f.addColorStop(0.75, '#ffeccb50'); f.addColorStop(1, '#ffeccb00'); g.fillStyle = f; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = 'destination-in'; const e = g.createLinearGradient(0, 0, 64, 0); e.addColorStop(0, '#0000'); e.addColorStop(0.5, '#000'); e.addColorStop(1, '#0000'); g.fillStyle = e; g.fillRect(0, 0, 64, 256); }), transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide });
  const beams = [[-2.6, -7.5, 1.6, 0.5], [-1.1, -8.4, 0.9, 0.52], [0.7, -7, 1.9, 0.48], [2.3, -8, 0.8, 0.5]].map(([x, z, w, a]) => { const m = new Mesh(new PlaneGeometry(w, 9), beam); m.position.set(x, 3.6, z); m.rotation.z = a; scene.add(m); return m; });
  const dustN = 130, dust = new BufferGeometry(), home = new Float32Array(dustN * 3).map((_, i) => [(R() - 0.5) * 7, R() * 3, -5 + R() * 7.4][i % 3]);
  dust.setAttribute('position', new BufferAttribute(home.slice(), 3));
  scene.add(Object.assign(new Points(dust, new PointsMaterial({ size: 0.014, color: '#fff3d6', transparent: true, opacity: 0.6, depthWrite: false })), { frustumCulled: false }));

  // The squad
  const blobM = new MeshBasicMaterial({ map: canvasTexture(128, 128, (g) => { const f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, '#000c'); f.addColorStop(0.45, '#0007'); f.addColorStop(1, '#0000'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false });
  const SPOTS = { lead: [-0.02, 0, 0.12, 1], waver: [1.2, -2.25, -0.14, 0.985], shades: [2.12, -1.8, -0.3, 1.0], bored: [-1.55, -1.95, 0.3, 0.99] }, people = {};
  ['lead', 'waver', 'shades', 'bored'].forEach((name, k) => {
    const info = squad[k], g = new Group(), { body, live } = dress(name, info);
    const [x, z, ry, s] = SPOTS[name]; g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); g.add(body); scene.add(g);
    const gun = info.guns[0] && place(buildRifle(skin(name === 'lead' ? on.skin() : 'standard')), info.guns[0]);
    if (gun) { if (name !== 'lead') gun.userData.paint.map = null, gun.userData.paint.color.set('#5b4a36'); body.add(gun); gun.traverse((m) => { m.userData.who = name; }); }
    { const blob = new Mesh(new PlaneGeometry(1.15, 0.85).rotateX(-Math.PI / 2), blobM); blob.position.set(x, 0.006, z + 0.03); scene.add(blob); }
    people[name] = { g, body, live, gun, phase: k * 1.7, look: new Euler(), want: [0, 0], nod: 0, hop: 0, tag: new Vector3(x, name === 'lead' ? 0.0 : 0, z) };
  });

  // The inspect room: one rifle, slowly turning
  const room = new Scene(), roomCam = new PerspectiveCamera(26, 1, 0.05, 20); room.environment = scene.environment; room.environmentIntensity = 0.7;
  const key = new DirectionalLight('#fff', 2.3), fill = new DirectionalLight('#9fc4ff', 0.8); key.position.set(1, 2.4, 3); fill.position.set(-2, 0.4, 1.4); room.add(key, fill, new HemisphereLight('#fff', '#444', 0.5));
  const show = buildRifle(skin(on.skin())), pivot = new Group(); show.position.set(-0.15, -0.045, 0); pivot.add(show); room.add(pivot);
  const thumb = (id, w = 460, h = 230) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), old = [canvas.width, canvas.height], map = show.userData.paint.map, ratio = renderer.getPixelRatio();
    show.userData.paint.map = skin(id); pivot.rotation.set(0.12, -0.42, 0.1); pivot.position.set(0, 0, 0); roomCam.aspect = w / h; roomCam.position.set(0, 0, 1.22); roomCam.updateProjectionMatrix();
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(room, roomCam);
    c.getContext('2d').drawImage(canvas, 0, 0);
    show.userData.paint.map = map; renderer.setPixelRatio(ratio); renderer.setSize(old[0] / ratio, old[1] / ratio, false);
    return c;
  };

  const portrait = (name, size = 112) => {
    const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), p = people[name], cam = new PerspectiveCamera(20, 1, 0.05, 40), old = [canvas.width, canvas.height], ratio = renderer.getPixelRatio();
    const at = new Vector3(0, 1.66, 0.04).applyMatrix4(p.g.matrixWorld); cam.position.copy(new Vector3(-0.12, 1.68, 1.35).applyMatrix4(p.g.matrixWorld)); cam.lookAt(at);
    renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.render(scene, cam); c.getContext('2d').drawImage(canvas, 0, 0); renderer.setPixelRatio(ratio); renderer.setSize(old[0] / ratio, old[1] / ratio, false);
    return c;
  };

  // Camera: one place to stand for each tab, and it leans with the mouse
  const VIEWS = { home: [0, 1.32, 5.0, 0.12, 1.0, 0], loadout: [0.5, 1.4, 2.75, 0.52, 1.25, 0], play: [0.3, 1.3, 4.3, 0.42, 1.06, 0], side: [0.2, 1.36, 4.6, 0.3, 1.04, 0] };
  let view = 'home', mode = 'lobby', mouse = [0, 0], lean = [0, 0], spin = [0.12, -0.5], drag = null, now = [...VIEWS.home], first = true, calm = 0;
  const eye = new Vector3();
  const fit = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = roomCam.aspect = w / h; const tall = w / h; camera.fov = tall < 0.8 ? 46 : tall < 1.3 ? 40 : 34; camera.updateProjectionMatrix(); };
  const tags = () => { for (const [name, p] of Object.entries(people)) { eye.copy(p.tag); if (name === 'lead') eye.y = 0.62; else eye.y = -0.02; eye.project(camera); const x = (eye.x * 0.5 + 0.5) * canvas.clientWidth, y = (-eye.y * 0.5 + 0.5) * canvas.clientHeight; eye.copy(p.tag).setY(1.95).project(camera); on.tag(name, x, y, (-eye.y * 0.5 + 0.5) * canvas.clientHeight); } };
  const draw = loop(canvas, (t, dt) => {
    if (mode === 'inspect') {
      if (!drag && dt) spin[1] += dt * 0.35;
      const wide = roomCam.aspect = camera.aspect; pivot.rotation.set(spin[0], spin[1], 0); pivot.position.set(wide > 1.3 ? -0.2 : 0, wide > 1.3 ? 0.02 : 0.24, 0); roomCam.position.set(0, 0, wide > 1.3 ? 2.0 : 3.1 / Math.min(1, wide * 1.35)); roomCam.updateProjectionMatrix();
      renderer.setClearColor(0, 0); renderer.render(room, roomCam); return;
    }
    const k = dt && !first ? 1 - 0.012 ** dt : 1, to = view === 'loadout' && camera.aspect < 0.8 ? [0, 1.24, 2.0, 0, 0.84, 0] : VIEWS[view] ?? VIEWS.side, back = camera.aspect < 0.8 ? 1.2 : camera.aspect < 1.3 ? 0.7 : 0; first = false;
    now = now.map((v, i) => mix(v, to[i] + (i === 2 ? back : 0), k)); lean = lean.map((v, i) => mix(v, mouse[i], dt ? 1 - 0.03 ** dt : 1));
    camera.position.set(now[0] + lean[0] * 0.16, now[1] - lean[1] * 0.07, now[2]); camera.lookAt(now[3], now[4], now[5]); camera.updateMatrixWorld();
    for (const [name, p] of Object.entries(people)) {
      const w = name === 'lead' ? [lean[0] * 0.62, lean[1] * 0.3] : [Math.sin(t * 0.31 + p.phase) * 0.34 + Math.sin(t * 0.13 + p.phase * 3) * 0.2, Math.sin(t * 0.23 + p.phase) * 0.08];
      p.nod = Math.max(0, p.nod - dt * 1.6);
      p.want = p.want.map((v, i) => mix(v, w[i], dt ? 1 - 0.02 ** dt : 1));
      p.look.set(p.want[1] + Math.sin(p.nod * 12.5) * 0.2 * p.nod, p.want[0], 0, 'YXZ'); p.live.uHead.value.setFromEuler(p.look);
      const breath = Math.sin(t * 1.5 + p.phase); p.live.uBreath.value = breath;
      p.body.rotation.set(0, Math.sin(t * 0.4 + p.phase) * 0.014, Math.sin(t * 0.55 + p.phase) * 0.006);
      if (p.gun) p.gun.position.y = p.gun.userData.y ??= p.gun.position.y; if (p.gun) p.gun.position.y = p.gun.userData.y + breath * 0.004;
    }
    const pos = dust.attributes.position; for (let i = 0; i < dustN; i++) pos.setXYZ(i, home[i * 3] + Math.sin(t * 0.13 + i) * 0.4, (home[i * 3 + 1] + t * 0.02 * (1 + (i % 5) * 0.2)) % 3, home[i * 3 + 2] + Math.cos(t * 0.11 + i * 2) * 0.3); pos.needsUpdate = true;
    beams.forEach((m, i) => { m.scale.x = 1 + Math.sin(t * 0.23 + i * 2) * 0.12; });
    renderer.setClearColor(0, 1); renderer.render(scene, camera); tags();
    if (dt > 0.034 && t > 3) { if (++calm === 40 && renderer.getPixelRatio() > 0.8) { renderer.setPixelRatio(renderer.getPixelRatio() * 0.75); fit(); calm = 0; } } else calm = Math.max(0, calm - 0.5);
  });
  fit();
  await renderer.compileAsync(scene, camera);
  new ResizeObserver(() => { fit(); first = true; draw(); }).observe(canvas);
  const again = () => { if (!moving()) draw(); };

  const box = canvas.getBoundingClientRect.bind(canvas);
  addEventListener('pointermove', (e) => { const r = box(); if (!r.width) return; if (drag) { spin[1] += (e.clientX - drag[0]) * 0.008; spin[0] = Math.max(-0.9, Math.min(0.9, spin[0] + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; again(); } else if (e.pointerType === 'mouse') mouse = [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1]; });
  canvas.addEventListener('pointerdown', (e) => { if (mode === 'inspect') drag = [e.clientX, e.clientY]; });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { drag = null; });
  /** Who stands under the pointer: a simple upright box each is close enough. */
  const under = (e) => { const r = box(); let hit = null, depth = 9; for (const [name, p] of Object.entries(people)) { const a = eye.copy(p.tag).setY(1.85).project(camera).clone(), b = eye.copy(p.tag).setY(0).project(camera).clone(), x = r.left + (a.x * 0.5 + 0.5) * r.width, y1 = r.top + (-a.y * 0.5 + 0.5) * r.height, y2 = r.top + (-b.y * 0.5 + 0.5) * r.height; if (e.clientY > y1 && e.clientY < y2 && Math.abs(e.clientX - x) < (y2 - y1) * 0.19 && b.z < depth) { depth = b.z; hit = name; } } return hit; };
  canvas.addEventListener('click', (e) => { if (mode === 'lobby') { const who = under(e); if (who) { people[who].nod = 1; on.pick(who); } } });
  canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = mode === 'inspect' ? 'grab' : under(e) ? 'pointer' : ''; });

  if (window.__test) window.__scene = scene;
  return {
    look(name) { view = name; mode = 'lobby'; again(); },
    inspect(id) { mode = 'inspect'; show.userData.paint.map = skin(id); show.userData.paint.needsUpdate = true; spin = [0.12, -0.55]; again(); },
    equip(id) { const p = people.lead.gun.userData.paint; p.map = skin(id); p.needsUpdate = true; people.lead.nod = 1; again(); },
    nod(name) { if (people[name]) people[name].nod = 1; },
    thumb, portrait, info: () => ({ ...renderer.info.render, ratio: renderer.getPixelRatio() }),
  };
}
