import { found, loop, stage } from '../lib.js';

const $ = (id) => document.querySelector(`#${id}`);
const inputs = { pitch: $('pitch'), jitter: $('jitter'), noise: $('noise') };
const read = () => ({ cv: +inputs.pitch.value, jitter: +inputs.jitter.value / 1000, flat: +inputs.noise.value / 100 });

// Same thresholds and weights as model_handler.py in the project, for three of its six checks.
// The other three are held at normal human values. The voice is assumed to sit at 150 Hz.
export function judge({ cv, jitter, flat }) {
  const std = cv * 1.5, checks = [];
  if (cv < 2.5 || std < 2) checks.push([0.05, 5, 'Pitch is locked in place, like a monotone clone']);
  else if (cv < 4.5 || std < 3.8) checks.push([0.3, 2, 'Pitch barely moves']);
  else if ((cv >= 5.5 && cv <= 45) || (std >= 5 && std <= 55)) checks.push([0.94, 3, 'Pitch rises and falls like speech']);
  else checks.push([0.7, 1.5, 'Pitch is very expressive']);
  if (jitter < 0.0035) checks.push([0.1, 3, 'No natural tremor in the voice']);
  else if (jitter >= 0.007 && jitter <= 0.12) checks.push([0.93, 2.5, 'Tremor looks like real vocal cords']);
  else if (jitter > 0.22) checks.push([0.25, 2, 'Pitch jumps between frames']);
  else checks.push([0.75, 1.5, 'Tremor is within a normal range']);
  if (flat > 0.3) checks.push([0.08, 4, 'Hiss like a voice generator leaves behind']);
  else if (flat > 0.25) checks.push([0.25, 2, 'More hiss than usual']);
  else if (flat <= 0.22) checks.push([0.93, 2.5, 'Clear tone, like a real throat']);
  else checks.push([0.75, 1, 'Some room noise']);
  const all = [...checks, [0.94, 3], [0.92, 2], [0.92, 2]];
  let score = all.reduce((sum, [v, w]) => sum + v * w, 0) / all.reduce((sum, [, w]) => sum + w, 0);
  const severe = all.filter(([v]) => v <= 0.2).length;
  if (cv < 2.5 || jitter < 0.0035) score = Math.min(score, 0.15);
  else if (severe >= 2) score = Math.min(score, 0.25);
  else if (severe === 1) score = Math.min(score, 0.65);
  score = Math.max(0.04, Math.min(0.97, score));
  return { score, label: score >= 0.52 ? 'HUMAN' : score <= 0.38 ? 'SYNTHETIC' : 'UNCERTAIN', reasons: checks.map((c) => c[2]) };
}
const update = () => {
  const v = read(), r = judge(v);
  $('pitch-out').textContent = `${v.cv}%`;
  $('jitter-out').textContent = `${(v.jitter * 100).toFixed(1)}%`;
  $('noise-out').textContent = v.flat.toFixed(2);
  document.querySelector('.machine svg').style.setProperty('--score', r.score);
  $('verdict').textContent = r.label;
  $('verdict').dataset.v = r.label;
  $('score').textContent = `Trust score ${Math.round(r.score * 100)} of 100`;
  document.querySelector('.reasons').replaceChildren(...r.reasons.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
  // Secret: a perfect robot.
  const robot = v.cv === 0 && v.jitter === 0;
  if (robot && !document.body.classList.contains('robot')) found('voiceguard', 'PERFECT PITCH. ZERO TREMOR. HELLO, FELLOW HUMAN.');
  document.body.classList.toggle('robot', robot);
};
// Each control is a strip of paper. It shows what the sound does as you drag the pen along it.
const strips = Object.entries(inputs).map(([kind, input]) => {
  let draw;
  const canvas = input.previousElementSibling, p = stage(canvas, () => draw?.());
  const grain = Float32Array.from({ length: 2400 }, () => Math.random() * 2 - 1);
  draw = () => {
    const { ctx, w, h } = p, at = (input.value - input.min) / (input.max - input.min), pen = 14 + at * (w - 28);
    ctx.clearRect(0, 0, w, h);
    for (const [from, to, color, width] of [[pen, w - 14, '#c9b99a', 1.2], [14, pen, '#b3261e', 1.9]]) {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let x = from; x <= to; x++) {
        const u = (x - 14) / (w - 28), g = grain[x | 0];
        const y = kind === 'pitch' ? Math.sin(x * 0.075) * u * h * 0.32 : kind === 'jitter' ? Math.sin(x * 0.2) * h * 0.1 + (x % 5 < 1 ? g : g * 0.3) * u * h * 0.32 : Math.sin(x * 0.2) * h * 0.1 * (1 - u) + g * u * h * 0.34;
        ctx.lineTo(x, h * 0.6 + y);
      }
      ctx.stroke();
    }
  };
  draw();
  return draw;
});
Object.values(inputs).forEach((el) => el.addEventListener('input', () => { update(); strips.forEach((d) => d()); }));
update();

// The paper trace across the top follows the same settings.
const s = stage($('trace'), () => redraw?.());
let kick = 0;
const wobble = (x) => Math.sin(x * 0.7) * 0.6 + Math.sin(x * 1.9 + 1) * 0.4;
var redraw = loop($('trace'), (t, dt) => {
  const { ctx, w, h } = s, v = read();
  kick = Math.max(0, kick - dt * 0.8);
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--ink');
  ctx.beginPath();
  for (let x = 0; x <= w; x += 1.5) {
    const time = t * 1.6 + x / 90, syllable = 0.25 + 0.75 * Math.abs(Math.sin(time * 1.3)) ** 1.5;
    const phase = x * 0.42 + t * 26 + wobble(time) * v.cv * 0.16;
    const y = Math.sin(phase) * syllable * h * 0.27 + (Math.random() - 0.5) * h * (v.jitter * 0.9 + v.flat * 0.35) + Math.sin(x * 0.09 - t * 22) * kick * h * 0.2;
    ctx.lineTo(x, h / 2 + y);
  }
  ctx.stroke();
});
for (const item of document.querySelectorAll('.exam details')) item.addEventListener('toggle', () => { if (item.open) kick = 1; });

// "Hear it" builds a rough vowel from the sliders, only when pressed.
let audio;
$('hear').addEventListener('click', async () => {
  audio ??= new AudioContext();
  await audio.resume();
  const v = read(), now = audio.currentTime + 0.05, length = 1.7;
  const out = new GainNode(audio, { gain: 0 }), osc = new OscillatorNode(audio, { type: 'sawtooth', frequency: 150 });
  for (let i = 0; i <= length * 100; i++) osc.frequency.setValueAtTime(150 * (1 + (wobble(i / 14) * v.cv) / 100 + (Math.random() - 0.5) * 2 * v.jitter), now + i / 100);
  for (const [f, q, g] of [[700, 6, 0.7], [1150, 9, 0.45], [2600, 11, 0.2]]) osc.connect(new BiquadFilterNode(audio, { type: 'bandpass', frequency: f, Q: q })).connect(new GainNode(audio, { gain: g })).connect(out);
  const hiss = new AudioBuffer({ length: audio.sampleRate * length, sampleRate: audio.sampleRate }), data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * v.flat * 0.25;
  const noise = new AudioBufferSourceNode(audio, { buffer: hiss });
  noise.connect(out);
  out.connect(audio.destination);
  out.gain.linearRampToValueAtTime(0.32, now + 0.08);
  out.gain.setValueAtTime(0.32, now + length - 0.25);
  out.gain.linearRampToValueAtTime(0, now + length);
  for (const node of [osc, noise]) { node.start(now); node.stop(now + length); }
  $('hear').disabled = true;
  osc.onended = () => { $('hear').disabled = false; };
});
