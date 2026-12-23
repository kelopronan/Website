// Shared by every page: motion on/off, a canvas loop, and the hidden extras counter.
const root = document.documentElement;
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };
const load = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

const wanted = load('motion');
root.dataset.motion = wanted ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'on');
export const moving = () => root.dataset.motion === 'on';
export const onMotion = (fn) => addEventListener('motionchange', fn);
export function setMotion(on) {
  root.dataset.motion = on ? 'on' : 'off';
  save('motion', root.dataset.motion);
  dispatchEvent(new Event('motionchange'));
}

/** Runs draw(seconds, delta) while el is on screen. With motion off it draws one still frame. */
export function loop(el, draw) {
  let raf = 0, visible = false, last = 0, clock = 0;
  const tick = (now) => {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    clock += dt;
    draw(clock, dt);
    raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(raf);
    last = 0;
    if (!visible || document.hidden) return;
    if (moving()) raf = requestAnimationFrame(tick);
    else draw(clock || 2, 0);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(el);
  document.addEventListener('visibilitychange', sync);
  onMotion(sync);
  return sync; // call it to redraw when motion is off
}

/** A canvas that matches its box. Returns live width and height in CSS pixels. */
export function stage(canvas, onResize) {
  const ctx = canvas.getContext('2d');
  const s = { ctx, w: 0, h: 0 };
  const fit = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    s.w = canvas.clientWidth || 1;
    s.h = canvas.clientHeight || 1;
    canvas.width = Math.round(s.w * ratio);
    canvas.height = Math.round(s.h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    onResize?.(s);
  };
  fit();
  new ResizeObserver(fit).observe(canvas);
  return s;
}

/** Calls fn when someone types the word anywhere outside a text box. */
export function typed(word, fn) {
  let buffer = '';
  addEventListener('keydown', (e) => {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-word.length);
    if (buffer === word) { buffer = ''; fn(); }
  });
}

export const SECRETS = ['home', 'gradian', 'kiln', 'argus', 'vortex', 'voiceguard', 'shooter', 'dashboard', '404'];
const list = () => (load('secrets') || '').split(',').filter((id) => SECRETS.includes(id));
export const allFound = () => list().length === SECRETS.length;

let hideTimer;
export function say(text) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = text;
  toast.dataset.show = '';
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => delete toast.dataset.show, 5500);
}
export function found(id, text) {
  const have = list();
  const fresh = !have.includes(id);
  if (fresh) save('secrets', [...have, id].join(','));
  count();
  say(allFound() && fresh ? `${text} That's all nine. Go back to the home page.` : text);
}
export function count() {
  const el = document.querySelector('#secret-count');
  if (el) el.textContent = `${list().length} of ${SECRETS.length} secrets found`;
}

const clamp = (x) => Math.min(1, Math.max(0, x));
const scrubs = new Set();
const measure = () => {
  const vh = innerHeight;
  for (const { el, fn, kind } of scrubs) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 2) continue;
    fn(kind === 'pin' ? clamp(-r.top / Math.max(1, r.height - vh)) : clamp((vh * 0.98 - r.top) / (vh * 0.42)));
  }
};
let queued = false;
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; measure(); }); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
addEventListener('load', queue);
/** Calls fn(0..1) as el scrolls. 'pin' runs over a tall section, 'enter' runs while el comes into view. */
export function scrub(el, fn, kind = 'enter') {
  if (!el) return;
  scrubs.add({ el, fn, kind });
  queue();
}
export const mix = (a, b, t) => a + (b - a) * t;
export { clamp };
