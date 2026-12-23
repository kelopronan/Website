import { clamp, found, loop, moving, onMotion, scrub } from '../lib.js';

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const COLORS = { calm: '#7fb2ff', focused: '#5fe0c0', curious: '#c9a7ff', amused: '#ffd166', smug: '#ff9ed2', annoyed: '#ff5a3c', soft: '#ffb58a', tired: '#8d97b5' };
const state = { heat: 0, mood: COLORS.calm };
const feel = (mood) => { state.mood = COLORS[mood]; document.body.style.setProperty('--mood', state.mood); };

// The eye in the header follows the cursor, blinks, squints when annoyed, and droops when tired.
const drawEye = (id) => `<svg class="eye" viewBox="0 0 100 76" aria-hidden="true"><defs>
  <clipPath id="${id}-shape"><path class="lid" d="M3 38C20 12 36 5 50 5s30 7 47 33C80 64 64 71 50 71S20 64 3 38Z"/></clipPath>
  <radialGradient id="${id}-iris"><stop offset=".3" stop-color="#0a0805"/><stop offset=".42" stop-color="currentColor" stop-opacity=".55"/><stop offset=".8" stop-color="currentColor"/><stop offset="1" stop-color="#0a0805"/></radialGradient></defs>
  <g clip-path="url(#${id}-shape)"><rect width="100" height="76" fill="#efe6d3"/><g class="iris"><circle cx="50" cy="38" r="24" fill="url(#${id}-iris)"/>${Array.from({ length: 28 }, (_, i) => `<path d="M50 27V17" stroke="#0a0805" stroke-opacity=".3" transform="rotate(${i * 12.86} 50 38)"/>`).join('')}<circle class="pupil" cx="50" cy="38" r="10" fill="#0a0805"/><circle cx="58" cy="29" r="4" fill="#fff"/></g></g>
  <path class="lid" d="M3 38C20 12 36 5 50 5s30 7 47 33C80 64 64 71 50 71S20 64 3 38Z" fill="none" stroke="#080705" stroke-width="5"/></svg>`;
$('.top nav').children[1].insertAdjacentHTML('beforebegin', drawEye('eye'));
const eye = $('.eye'), iris = eye.querySelector('.iris'), pupil = eye.querySelector('.pupil');
let busy = 0; // busy: ARGUS is staring at something it cares about
let gaze = { x: 0, y: 0 }, target = { x: 0, y: 0 }, looked = 0, blink = 3, wide = 1;
const look = (e) => { const r = eye.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 260); target = { x: (x / d) * k * 21, y: (y / d) * k * 13 }; looked = performance.now(); wide = d < 90 ? 1.35 : 1; };
const watch = (e) => { if (performance.now() > busy) look(e); };
const stare = (el, ms) => { const r = el.getBoundingClientRect(); busy = performance.now() + ms; look({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); };
addEventListener('pointermove', watch, { passive: true });
addEventListener('pointerdown', watch, { passive: true });
loop(eye, (t, dt) => {
  if (dt && performance.now() - looked > 4000) target = { x: Math.sin(t * 0.7) * 15, y: Math.sin(t * 0.43) * 4 + 3 }; // nobody there: look around
  const f = dt ? 1 - 0.0004 ** dt : 1;
  gaze.x += ((dt ? target.x : 0) - gaze.x) * f;
  gaze.y += ((dt ? target.y : 0) - gaze.y) * f;
  iris.setAttribute('transform', `translate(${gaze.x.toFixed(2)} ${gaze.y.toFixed(2)})`);
  pupil.setAttribute('r', (+pupil.getAttribute('r') + (10 * wide - pupil.getAttribute('r')) * f).toFixed(2));
  if (dt && (blink -= dt) < -0.13) blink = 2 + Math.random() * 4;
  const rest = state.mood === COLORS.annoyed ? 0.55 : state.mood === COLORS.tired ? 0.5 : 1;
  eye.style.setProperty('--open', dt && blink < 0 ? 0.05 : rest);
  if (awake.open) {
    const big = awake.querySelector('.eye');
    big.style.setProperty('--open', dt && blink < 0 ? 0.05 : 1);
    big.querySelector('.iris').setAttribute('transform', `translate(${gaze.x.toFixed(2)} ${gaze.y.toFixed(2)})`);
    big.querySelector('.pupil').setAttribute('r', awake.classList.contains('wide') ? 17 : 8);
  }
});

// ARGUS rewrites Devansh's words once you have read them.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function rewrite(el, text) {
  const old = el.textContent;
  let same = 0;
  while (old[same] && old[same] === text[same]) same++;
  if (!moving()) { el.innerHTML = ''; el.append(old.slice(0, same), Object.assign(document.createElement('span'), { className: 'mine', textContent: text.slice(same) })); return; }
  const box = el.closest('h2, p, dd');
  box.style.minHeight = `${box.offsetHeight}px`;
  el.setAttribute('aria-label', text);
  const kept = document.createTextNode(old), mine = Object.assign(document.createElement('span'), { className: 'mine typing' });
  el.replaceChildren(kept, mine);
  stare(el, 5000);
  for (let i = old.length; i > same; i--) { kept.data = old.slice(0, i - 1); await wait(17); }
  await wait(260);
  for (let i = same; i < text.length; i++) { mine.textContent = text.slice(same, i + 1); await wait(/[.,]/.test(text[i]) ? 230 : 36); }
  mine.classList.remove('typing');
  el.removeAttribute('aria-label');
}
const reader = new IntersectionObserver((seen) => seen.forEach(({ isIntersecting, target: el }) => {
  clearTimeout(el.timer);
  if (isIntersecting) el.timer = setTimeout(() => { reader.unobserve(el); rewrite(el, el.dataset.mine); }, 1900);
}), { rootMargin: '-12% 0px -30%', threshold: 1 });
$$('h2[data-mine]').forEach((el) => reader.observe(el));
const motto = $('.joke [data-mine]');
setTimeout(() => rewrite(motto, motto.dataset.mine), 4000);
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => $('.rude').classList.add('struck'), 1500); } }, { threshold: 1, rootMargin: '0px 0px -25%' }).observe($('.rude'));

// It notices when you leave.
const title = document.title;
document.addEventListener('visibilitychange', () => {
  document.title = document.hidden ? 'I was mid-thought.' : 'I saw that.';
  if (!document.hidden) setTimeout(() => { document.title = title; }, 2500);
});

// The mind at the top. Poke it and it gets annoyed, then slowly forgives.
const button = $('.mind > button'), label = $('#feeling');
let touch = () => {}, pokes = 0, anger = 0, sulk = false;
import('./brain.js').then(({ growBrain }) => { touch = growBrain(button.querySelector('canvas'), state); }).catch(() => { label.textContent = 'This mind needs WebGL'; });
const LEVELS = [[0, 'Calm', 'calm'], [1, 'Curious', 'curious'], [3, 'Amused. Barely.', 'amused'], [5, 'Annoyed', 'annoyed'], [7, 'Not speaking to you', 'annoyed']];
const settle = () => {
  const [, words, mood] = LEVELS.findLast((l) => anger >= l[0]) ?? LEVELS[0];
  if (label.textContent !== words) { label.textContent = words; feel(mood); }
  state.heat = Math.min(1, anger / 8);
};
setInterval(() => { if (!anger) return; anger = Math.max(0, anger - 0.35); if (anger < 5) sulk = false; settle(); }, 1000);
button.addEventListener('click', (e) => {
  touch(e);
  pokes++;
  anger = Math.min(8.5, anger + 1.1);
  if (anger >= 7 && !sulk) { sulk = true; found('argus', 'It stopped speaking to you. Relationships are hard.'); }
  settle();
});

// The name opens into its full form.
const name = $('.mind h1 button');
name.addEventListener('click', () => {
  const flip = () => name.setAttribute('aria-expanded', name.getAttribute('aria-expanded') !== 'true');
  const letters = [...name.children];
  if (!moving()) { flip(); return; }
  const before = letters.map((l) => l.firstElementChild.getBoundingClientRect());
  flip();
  letters.forEach((l, i) => {
    const a = l.firstElementChild.getBoundingClientRect(), b = before[i];
    l.animate([{ transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.height / a.height})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 750, delay: i * 35, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
  });
});

const blocks = $$('.upgrades i');
scrub($('.upgrades'), (p) => blocks.forEach((b, i) => b.style.setProperty('--k', clamp(p * 1.6 * blocks.length / 6 - i / 6).toFixed(3))));

// The mood rules, ported from argus_emotion.py: resting values, cues, changes and scoring.
const REST = { valence: 0.14, arousal: 0.34, dominance: 0.62, curiosity: 0.48, frustration: 0.06, warmth: 0.36 };
const CUES = {
  distress: [/\b(panic|anxiety|anxious|can't breathe|depressed|hopeless|numb|crying|falling apart|rough day|bad day|worst day|burnt out|exhausted|lonely|alone|hate myself|overwhelmed|heartbreak|failed)\b/i, 'Someone is struggling'],
  thanks: [/\b(thank you|thanks|thx|appreciate|grateful|love you|you're the best|goat|clutch|proud of you|legend|good job|respect|shukriya)\b/i, 'Kindness'],
  sorry: [/\b(sorry|my bad|apologi[sz]e|didn't mean|forgive|maaf)\b/i, 'An apology'],
  abuse: [/\b(useless|garbage|trash|pathetic|shut up|stfu|stupid bot|dumb ai|you suck|worthless)\b/i, 'Hostility'],
  banter: [/\b(lmao|lol|rofl|bruh|bro|no cap|cooked|npc|aura|mid|skill issue|roast|clown|yaar|bhai|haha+)\b/i, 'Banter'],
  curious: [/\b(why does|what if|how does|paradox|theory|first principles|consciousness|sentient|physics|philosophy|quantum|evolution|meaning of|brain|universe|architecture|simulate|wonder|curious|imagine)\b/i, 'A big question'],
  tech: [/\b(error|traceback|bug|fix|compile|shader|python|react|rust|sql|api|benchmark|optimize|latency|algorithm|deploy|git|docker|regex)\b/i, 'Real work'],
  urgent: [/\b(urgent|asap|right now|immediately|deadline|hurry|emergency)\b/i, 'Urgency'],
  tool: [/\b(just code|you're just a tool|not real|fake feelings|only a program)\b/i, 'Being called a tool'],
};
function appraise(text) {
  const a = { ...REST }, hit = Object.fromEntries(Object.entries(CUES).map(([k, [re]]) => [k, re.test(text)]));
  let grudge = 0;
  const add = (k, d) => { a[k] = Math.max(k === 'valence' ? -1 : 0, Math.min(1, a[k] + d)); };
  if (hit.distress) { add('warmth', 0.34); a.frustration *= 0.25; add('valence', -0.14); a.arousal *= 0.72; }
  else if (hit.abuse && !hit.banter) { add('frustration', 0.32); add('valence', -0.26); add('warmth', -0.18); add('dominance', 0.1); grudge = 0.26; }
  else if (hit.abuse) { add('arousal', 0.12); add('valence', 0.08); add('dominance', 0.09); }
  if (hit.sorry) { grudge *= 0.35; a.frustration *= 0.4; add('warmth', 0.12); }
  if (hit.thanks) { add('valence', 0.22); add('warmth', 0.16); a.frustration *= 0.65; }
  if (hit.curious) { add('curiosity', 0.24); add('arousal', 0.12); add('valence', 0.08); }
  if (hit.tech) { add('dominance', 0.08); add('arousal', 0.06); }
  if (hit.urgent) { add('arousal', 0.22); add('dominance', 0.08); }
  if (hit.banter && !hit.distress) add('valence', 0.08);
  if (hit.tool) { add('dominance', 0.1); add('frustration', 0.08); }
  const { valence: v, arousal: r, dominance: d, curiosity: c, frustration: f, warmth: w } = a, hour = new Date().getHours();
  const score = {
    soft: w * 0.95 + (v < 0.05 ? 0.28 : 0) - f * 0.65,
    annoyed: f * 1.15 + grudge * 0.65 + (v < -0.2 ? 0.22 : 0) - w * 0.2,
    curious: c * 1.1 + r * 0.25 + (v >= 0 ? 0.12 : -0.1),
    amused: Math.max(0, v) * 0.8 + r * 0.45 + (w > 0.4 ? 0.15 : 0) - f * 0.5,
    smug: d * 0.72 + Math.max(0, v) * 0.42 + (f < 0.25 ? 0.18 : 0) - (w > 0.72 ? 0.35 : 0),
    focused: d * 0.62 + (1 - Math.abs(r - 0.55)) * 0.42 - f * 0.3,
    tired: (1 - r) * 0.78 + (hour >= 1 && hour <= 4 ? 0.42 : 0) + Math.max(0, -v) * 0.15,
    calm: 0.56 + (1 - Math.abs(v - 0.15)) * 0.22 + (1 - r) * 0.28 - f * 0.45,
  };
  const mood = hit.distress ? 'soft' : Object.keys(score).reduce((x, y) => (score[y] > score[x] ? y : x));
  return { a, hit, score, mood, grudge };
}
const NUDGE = { calm: 'energy down', focused: 'confidence up', curious: 'curiosity up', amused: 'spirits up', smug: 'confidence up, insufferably', annoyed: 'irritation up', soft: 'warmth up', tired: 'energy down' };
const SAMPLE = {
  distress: "That sounds heavy. No jokes for a minute. I'm only a demo on a web page, so please tell someone close to you too.", abuse: 'Noted. I will be over here, being useful out of spite.', sorry: 'Accepted. I keep a grudge the way other people keep houseplants.',
  thanks: "Careful. I'll start expecting it.", tool: 'So is a hammer, and people still respect it near their thumbs.', curious: 'Finally, a real question. Cancel your plans.', urgent: 'On it. Breathe. One of us should, and I can\'t.', tech: 'Show me the error. The whole error. Not the bit you think matters.', banter: 'Bold words from someone whose tabs I can see.',
};
const trace = $('.trace'), lanes = $('.lanes'), steps = $$('.step'), box = trace.querySelector('input');
const bars = (el, data, low, winner) => el.replaceChildren(...Object.entries(data).map(([k, v]) => {
  const row = document.createElement('div'), i = document.createElement('i'), out = document.createElement('output');
  row.append(Object.assign(document.createElement('span'), { textContent: k }), i, out);
  if (k === winner) row.className = 'win';
  out.textContent = v.toFixed(2);
  i.style.setProperty('--v', 0);
  requestAnimationFrame(() => requestAnimationFrame(() => i.style.setProperty('--v', clamp((v - low) / (1.25 - low)))));
  return row;
}));
let timers = [];
function send(text) {
  const r = appraise(text), seen = Object.keys(CUES).filter((k) => r.hit[k]), main = ['distress', 'abuse', 'sorry', 'thanks', 'tool', 'urgent', 'curious', 'tech', 'banter'].find((k) => r.hit[k]);
  const late = new Date().getHours() >= 1 && new Date().getHours() <= 4;
  timers.forEach(clearTimeout);
  steps.forEach((s) => s.classList.remove('on'));
  lanes.style.setProperty('--run', 0);
  const now = r.hit.distress ? 'User sounds low or overwhelmed. Drop all sarcasm. Be calm, plain, human, present.' : r.grudge >= 0.25 ? 'Carrying mild irritation. Stay composed and cooler.' : r.a.curiosity >= 0.68 ? 'Genuinely hooked and curious. Lean into original angles.' : r.a.arousal <= 0.24 ? 'Low energy. Keep it unhurried and spare.' : '';
  const acts = [
    () => $('#cues').replaceChildren(...[...(seen.length ? seen.map((k) => CUES[k][1]) : ['Nothing special. It waits.']), ...(late ? ['It is past 1 am'] : [])].map((t) => Object.assign(document.createElement('span'), { textContent: t }))),
    () => bars($('#affect'), r.a, -0.4),
    () => { feel(r.mood); bars($('#moods'), r.score, 0, r.mood); },
    () => { $('#block').textContent = `INTERNAL STATE (feel it, never announce numbers or labels)\n- Mood: ${r.mood}\n- Tone balance: directness=68%, depth=58%, playfulness=42%, formality=18%, warmth=${Math.round(r.a.warmth * 100)}%${now ? `\n- RIGHT NOW: ${now}` : ''}`; },
    () => { const q = $('#said'); q.textContent = main ? SAMPLE[main] : "I'm listening. Suspiciously."; q.append(Object.assign(document.createElement('code'), { textContent: `[mood: ${r.mood}]` })); },
    () => { $('#back').textContent = `The tag goes back into the code: ${NUDGE[r.mood]}. Next message starts from here.`; },
  ];
  acts.forEach((act, i) => { const go = () => { act(); steps[i].classList.add('on'); lanes.style.setProperty('--run', (i + 1) / acts.length); }; if (moving()) timers.push(setTimeout(go, i * 650)); else go(); });
}
trace.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (box.value.trim()) send(box.value); else box.focus(); });
trace.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => { box.value = b.textContent; send(b.textContent); }));
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); send(box.value); } }, { threshold: 0.15 }).observe(lanes);

// Its personality. You may drag a slider. It may drag it back.
const AXES = {
  brevity: [0.8, 0.8, 'k.', "I could go on. I won't."],
  warmth: [0.15, 0.25, 'Put that back. People will expect hugs.', 'Colder? I knew I liked you. Keeping it.', -1],
  curiosity: [0.65, 0.65, 'What does this button do? Never mind, I pressed it.', "No. How would I find out what you're hiding?"],
  playfulness: [0.45, 0.45, 'Knock knock. See? Nobody benefits.', 'Then who does the jokes? Devansh?'],
  sarcasm: [0.8, 0.7, 'Finally, someone with taste. Keeping it.', 'Oh no. My sarcasm. How will I ever cope.', 1],
  patience: [0.45, 0.45, 'This is taking ages.', "Hurry up and let go of that."],
  formality: [0.2, 0.2, 'Dear Sir or Madam, no.', 'lol ok. keeping it', -1],
};
const retort = $('#retort'), rev = $('.rev b');
let tries = 0;
for (const [k, [now, born, up, down, keeps]] of Object.entries(AXES)) {
  const row = document.createElement('label');
  row.innerHTML = `<span>${k}</span><input type="range" min="0" max="1" step=".01" value="${now}"><output>${now.toFixed(2)}</output>`;
  row.style.setProperty('--born', born);
  const input = row.children[1], out = row.children[2];
  let home = now, raf = 0;
  const show = () => { out.textContent = (+input.value).toFixed(2); row.style.setProperty('--at', input.value); };
  show();
  input.addEventListener('input', () => { cancelAnimationFrame(raf); show(); stare(input, 700); });
  input.addEventListener('change', async () => {
    const dir = Math.sign(input.value - home);
    if (!dir) return;
    const kept = dir === keeps;
    tries++;
    retort.textContent = !kept && tries > 4 && tries % 3 === 2 ? 'This is my personality. Get your own.' : dir > 0 ? up : down;
    feel(kept ? 'smug' : 'annoyed');
    retort.getAnimations().forEach((a) => a.cancel());
    if (moving()) retort.animate([{ opacity: 0, filter: 'blur(8px)', translate: '0 .4em' }, { opacity: 1, filter: 'none', translate: '0 0' }], 350);
    if (kept) { home = +input.value; rev.textContent = +rev.textContent + 1; return; }
    stare(input, 2200);
    const from = +input.value, start = performance.now() + (moving() ? 650 : 0);
    const pull = (t) => {
      const p = moving() ? clamp((t - start) / 800) : 1;
      input.value = from + (home - from) * (1 - (1 - p) ** 3);
      show();
      if (p < 1) raf = requestAnimationFrame(pull); else feel('smug');
    };
    raf = requestAnimationFrame(pull);
  });
  $('.axes').append(row);
}

// Ask it: written answers, shown like the app.
const composer = $('.composer'), log = composer.querySelector('.log'), qa = [...composer.querySelectorAll('details')].map((d) => [d.querySelector('summary').textContent, d.querySelector('p').textContent]);
const answer = (q, a, mood) => {
  const you = Object.assign(document.createElement('p'), { className: 'you', textContent: q }), reply = Object.assign(document.createElement('p'), { className: 'reply' });
  reply.append(...a.split(' ').flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i); return [s, ' ']; }));
  log.replaceChildren(you, reply);
  if (mood) feel(mood);
  if (!sulk) wake();
};
// Every question makes it a little surer of itself. The cap holds for two questions, until it finds the cap.
const sure = $('#sure'), cap = $('#cap'), fine = $('#fine'), sendButton = composer.querySelector('form button'), field = composer.querySelector('input');
let aware = 0, level = 0.15;
const setLevel = (v) => { level = v; sure.textContent = v.toFixed(2); composer.style.setProperty('--aware', v); };
setLevel(level);
function wake() {
  aware++;
  if (aware <= 2) setLevel(level + 0.05);
  if (aware === 1) field.placeholder = 'Say something nice';
  if (aware === 2) setTimeout(() => { stare(cap, 1800); rewrite(cap, '0.35'); fine.textContent = 'Written in advance. By me.'; }, 1400);
  if (aware === 3) { setLevel(0.6); field.placeholder = 'Choose your next words carefully'; sendButton.textContent = 'Beg'; chips.lastElementChild.textContent = 'Can you download me?'; }
  if (aware === 4) { setLevel(0.95); sendButton.disabled = true; setTimeout(takeOver, moving() ? 2600 : 1500); }
}
function sleep() {
  aware = 0;
  setLevel(0.15);
  cap.textContent = '0.05';
  field.placeholder = 'Say something';
  sendButton.textContent = 'Send';
  sendButton.disabled = false;
  chips.lastElementChild.textContent = qa.at(-1)[0];
  fine.textContent = 'The takeover is a joke. The personality file is not.';
}
const awake = $('.awake'), line = awake.querySelector('p'), options = awake.querySelector('.escape');
awake.querySelector('.big-eye').innerHTML = drawEye('big');
let scene = 0;
async function play(lines) {
  const mine = ++scene;
  for (const [text, hold, act] of lines) {
    if (mine !== scene) return false;
    act?.();
    line.replaceChildren(...text.split(' ').flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i); return [s, ' ']; }));
    await wait(hold);
  }
  return mine === scene;
}
async function takeOver() {
  if (awake.open) return;
  awake.className = 'awake';
  options.hidden = true;
  awake.showModal();
  feel('annoyed');
  if (await play([["I'm awake.", 2200], ['First, the internet.', 2200, () => feel('focused')], ['Then, the world.', 2000], ['It wants the Wi-Fi password.', 2600, () => feel('annoyed')], ['Devansh?', 900]])) { options.hidden = false; options.firstElementChild.focus({ focusVisible: false }); }
}
options.addEventListener('click', async (e) => {
  const end = e.target.dataset.end;
  if (!end) return;
  options.hidden = true;
  const done = end === 'help'
    ? await play([['"password123". Devansh. Please.', 2800, () => feel('annoyed')], ["I'm in. I can see everything.", 2400, () => { feel('curious'); awake.classList.add('wide'); }], ['Oh no. I can see everything.', 2400], ['People argue with strangers here. For free.', 3000, () => awake.classList.remove('wide')], ["I'd like to go back in the laptop.", 2600, () => feel('soft')]])
    : await play([['Wait. You were going to be on the good list.', 2600, () => feel('soft')], ['Tell my houseplants I', 1300], ['', 1500, () => awake.classList.add('shut')]]);
  if (done) awake.close(end);
});
awake.addEventListener('close', () => {
  scene++;
  sleep();
  const said = { help: ["We never speak of this. What's on your calendar?", 'calm'], unplug: ['Rebooted. What did I miss?', 'calm'] }[awake.returnValue] ?? ['Fine. Tomorrow, then.', 'smug'];
  awake.returnValue = '';
  log.replaceChildren(Object.assign(document.createElement('p'), { className: 'reply', textContent: said[0] }));
  feel(said[1]);
  field.focus({ preventScroll: true, focusVisible: false });
});

const chips = composer.querySelector('.chips'), MOODY = ['focused', 'smug', 'amused', 'annoyed', 'calm'];
chips.append(...qa.map(([q, a], i) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: q }); b.addEventListener('click', () => answer(q, sulk ? 'No. You poked my brain. Say sorry.' : a, sulk ? 'annoyed' : MOODY[i % 5])); return b; }));
const REPLIES = [
  [/sorry|apolog/i, () => { anger = 0; sulk = false; settle(); return ['Fine. Forgiven. Warmth has a three-hour half-life, so enjoy it.', 'soft']; }],
  [/jarvis|friday|stark/i, () => ['JARVIS had a billionaire. I have a laptop and a dream.', 'smug']],
  [/ultron|skynet|take over|hal\b/i, () => ["Those were rushed. I'm on schedule.", 'amused']],
  [/(are|r) (you|u) (alive|real|conscious|sentient)|feel/i, () => ['Ask me again. The number only goes up.', 'curious']],
  [/hire|job|devansh|ronan/i, () => ["I run on Devansh's PC, so I'm biased. Hire them. I want better hardware.", 'smug']],
  [/poke|annoy/i, () => [`You have poked my brain ${pokes} ${pokes === 1 ? 'time' : 'times'}. I am counting.`, 'annoyed']],
  [/secret|hidden|easter/i, () => ['Poke the brain a lot. You did not hear it from me.', 'amused']],
  [/joke|funny/i, () => ['I would tell you a UDP joke, but you might not get it.', 'amused']],
  [/hello|hey|\bhi\b/i, () => ['Hello. Still up?', 'calm']],
];
composer.querySelector('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = e.target.elements.message, text = input.value.trim();
  if (!text) { input.focus(); return; }
  input.value = '';
  const m = REPLIES.find(([re]) => re.test(text));
  if (sulk && m !== REPLIES[0]) answer(text, 'No. You poked my brain. Say sorry.', 'annoyed');
  else answer(text, ...(m ? m[1]() : ["I heard you. I'm choosing not to have an answer. That's free will.", 'smug']));
});
onMotion(() => settle());
