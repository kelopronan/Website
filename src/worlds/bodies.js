// The sculpted people, shared by the lobby and the aim trainer. See tools/operators.mjs for how they are made.
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';

const base = import.meta.env.BASE_URL, cache = {};
/** Each file is fetched once, however many people wear it. */
export const unpack = (name) => (cache[name] ??= fetchBody(name));
/** Unpacks one operator. The numbers are stored as differences, bytes apart, inside gzip. */
async function fetchBody(name) {
  const res = await fetch(`${base}media/operators/${name}.bin`);
  if (!res.ok) throw new Error(name);
  const raw = new Uint8Array(await res.arrayBuffer());
  // Some servers unzip the file on the way. Only unzip it if it is still zipped.
  const buf = raw[0] === 0x1f && raw[1] === 0x8b ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : raw;
  const size = new DataView(buf.buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + size))), data = buf.subarray(4 + size);
  const read = (at, rows, parts, bytes, out) => { for (let c = 0; c < parts; c++) { let last = 0; for (let r = 0; r < rows; r++) { let z = 0; for (let b = 0; b < bytes; b++) z |= data[at + (c * bytes + b) * rows + r] << (b * 8); last += (z >>> 1) ^ -(z & 1); out[r * parts + c] = last; } } return out; };
  for (const p of info.parts) {
    const pos = read(p.p, p.count, 3, 2, new Float32Array(p.count * 3)), nor = read(p.n, p.count, 3, 1, new Float32Array(p.count * 3)), aux = read(p.a, p.count, 2, 1, new Float32Array(p.count * 2));
    for (let i = 0; i < pos.length; i++) { pos[i] = p.lo[i % 3] + (pos[i] / p.steps) * p.span; nor[i] /= 63; }
    for (let i = 0; i < p.count; i++) { aux[i * 2] /= 63; aux[i * 2 + 1] /= 31; }
    p.geo = new BufferGeometry();
    p.geo.setAttribute('position', new BufferAttribute(pos, 3)); p.geo.setAttribute('normal', new BufferAttribute(nor, 3)); p.geo.setAttribute('aux', new BufferAttribute(aux, 2));
    p.geo.setIndex(new BufferAttribute(read(p.i, p.index, 1, 3, new Uint32Array(p.index)), 1));
  }
  return info;
}
export const NOISE = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** A material that knows about the baked shade, breathes, and turns its head. */
export function fabric(live, { color, second = color, rough = 0.95, metal = 0, camo = 0, weave = 0.5, fuzz = 0, env = 0.6, mud = 0.4 }) {
  const m = new MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: env });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, live, { uSecond: { value: new Color(second) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aux; varying float vAo; varying vec3 vAt; uniform vec4 uHead; uniform vec3 uNeck; uniform float uBreath;
      vec3 turn(vec3 v, vec4 q){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec4 hq = normalize(mix(vec4(0,0,0,1), uHead, aux.y)); objectNormal = turn(objectNormal, hq);`)
      .replace('#include <begin_vertex>', `vAt = position; vAo = aux.x;
      vec3 transformed = turn(position - uNeck, hq) + uNeck;
      float lung = smoothstep(.95,1.4,position.y); transformed.y += lung*uBreath*.006; transformed.z += smoothstep(.95,1.3,position.y)*(1.-smoothstep(1.35,1.6,position.y))*uBreath*.004;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vAo; varying vec3 vAt; uniform vec3 uSecond; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float near = 1. - smoothstep(2., 7., length(vViewPosition));
      float grain = n3(vAt*90.), fine = mix(.5, n3(vAt*vec3(620.,900.,620.)), near);
      ${camo ? 'float blot = n3(vAt*vec3(15.,20.,15.)) * .65 + n3(vAt*vec3(37.,48.,37.)+7.) * .35; diffuseColor.rgb = mix(diffuseColor.rgb, uSecond, smoothstep(.5,.54,blot)); diffuseColor.rgb *= 1. - .28*smoothstep(.62,.66,n3(vAt*24.+31.));' : ''}
      diffuseColor.rgb *= mix(1., .72 + .38*grain + .3*(fine-.5), ${weave.toFixed(2)});
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30,.25,.18), ${mud.toFixed(2)}*smoothstep(.42,.02,vAt.y)*n3(vAt*17.));
      float shade = mix(.1, 1., vAo); diffuseColor.rgb *= mix(vec3(.55,.6,.7), vec3(1.), vAo) * shade;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (grain-.5)*.18, .04, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 bump = vec3(fine, fract(fine*7.3), fract(fine*3.7)) - .5; normal = normalize(normal + bump*near*${(weave * 0.34).toFixed(3)}); }`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.) * ${fuzz.toFixed(2)} * vAo;
      outgoingLight *= mix(.55, 1., vAo);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `op${camo}|${weave}|${fuzz}|${mud}`;
  return m;
}
export const LOOKS = {
  lead: { cloth: { color: '#3a4a68', weave: 0.7, fuzz: 0.5 }, gear: { color: '#666c50', weave: 0.6, fuzz: 0.25, rough: 0.88 }, dark: { color: '#2c2b2b', weave: 0.35, rough: 0.72 }, hood: { color: '#2a3449', weave: 0.7, fuzz: 0.5 }, rubber: { color: '#26282b', rough: 0.52, weave: 0.18, env: 1 }, metal: { color: '#3a3d40', rough: 0.42, metal: 0.65, weave: 0.1, env: 1.1 }, lens: { color: '#0b0d10', rough: 0.05, metal: 0.1, weave: 0, env: 2.4 } },
  waver: { cloth: { color: '#374662', weave: 0.7, fuzz: 0.4 }, gear: { color: '#4a505a', weave: 0.6, fuzz: 0.2 }, dark: { color: '#2c2b2b', weave: 0.3, rough: 0.75 }, hood: { color: '#2a3449', weave: 0.7, fuzz: 0.4 }, rubber: { color: '#17181a', rough: 0.5, weave: 0.1, env: 1 }, metal: { color: '#3a3d40', rough: 0.4, metal: 0.6, weave: 0.1 }, lens: { color: '#0b0d10', rough: 0.05, weave: 0, env: 2 } },
  shades: { cloth: { color: '#b9a888', weave: 0.6, fuzz: 0.3 }, gear: { color: '#59604a', weave: 0.6, fuzz: 0.2 }, dark: { color: '#2b241c', weave: 0.3, rough: 0.8 }, hood: { color: '#24221f', weave: 0.7, fuzz: 0.4 }, skin: { color: '#a8764f', weave: 0.12, rough: 0.62 }, metal: { color: '#2a2b2d', rough: 0.4, metal: 0.4, weave: 0 }, lens: { color: '#08090b', rough: 0.06, weave: 0, env: 2.2 }, cap: { color: '#d97a24', weave: 0.6, fuzz: 0.3 } },
  bored: { cloth: { color: '#a59a80', weave: 0.6, fuzz: 0.3 }, gear: { color: '#464b3c', weave: 0.6, fuzz: 0.2 }, dark: { color: '#26211b', weave: 0.3, rough: 0.8 }, hood: { color: '#1f1f20', weave: 0.7, fuzz: 0.4 }, skin: { color: '#8f6243', weave: 0.12, rough: 0.62 }, lens: { color: '#1a100a', rough: 0.12, weave: 0, env: 1.4 } },
};
// Trousers of the two in tan are a different cloth: colour them by height.
const TROUSERS = { shades: '#4c5140', bored: '#3d4336' };

/** A person, ready to stand in a scene. live holds the head turn and the breath. */
export function dress(name, info, style = name) {
  const body = new Group(), looks = LOOKS[style], live = { uHead: { value: new Quaternion() }, uNeck: { value: new Vector3(...info.neck) }, uBreath: { value: 0 } };
  for (const p of info.parts) {
    const material = fabric(live, looks[p.part]), m = new Mesh(p.geo, material);
    if (p.part === 'cloth' && TROUSERS[style]) {
      const make = material.onBeforeCompile;
      material.onBeforeCompile = (s) => { make(s); s.uniforms.uTrouser = { value: new Color(TROUSERS[style]) }; s.fragmentShader = s.fragmentShader.replace('varying float vAo;', 'varying float vAo; uniform vec3 uTrouser;').replace('float near =', 'diffuseColor.rgb = mix(uTrouser, diffuseColor.rgb, step(1.03, vAt.y + (abs(vAt.x) > .2 ? step(.12, vAt.y - .8) : 0.))); float near ='); };
      material.customProgramCacheKey = () => 'op-trousers';
    }
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.who = name;
    body.add(m);
  }
  return { body, live };
}
