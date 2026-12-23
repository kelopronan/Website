import Lenis from 'lenis';
import { count, moving, onMotion, say, scrub, setMotion } from './lib.js';

const motion = document.querySelector('#motion');
let lenis;
const apply = () => {
  motion.setAttribute('aria-pressed', moving());
  motion.title = moving() ? 'Turn motion off' : 'Turn motion on';
  if (moving()) lenis ??= new Lenis({ autoRaf: true, anchors: { offset: -70 }, lerp: 0.09 });
  else { lenis?.destroy(); lenis = undefined; }
};
addEventListener('holdscroll', ({ detail }) => (detail ? lenis?.stop() : lenis?.start())); // the aim trainer needs the page still
motion.hidden = false;
motion.addEventListener('click', () => setMotion(!moving()));
onMotion(apply);
apply();

for (const el of document.querySelectorAll('[data-rise]')) {
  scrub(el, (p) => {
    const eased = 1 - (1 - p) ** 2;
    el.style.setProperty('--p', eased.toFixed(3));
    el.classList.toggle('in', eased > 0.995);
  });
}
const door = document.querySelector('.next');
scrub(door, (p) => door.style.setProperty('--p', p.toFixed(3)));
for (const film of document.querySelectorAll('video[data-ambient]')) {
  film.muted = true;
  const sync = () => (moving() ? film.play().catch(() => {}) : film.pause());
  onMotion(sync);
  sync();
}

const scrolled = () => document.documentElement.toggleAttribute('data-scrolled', scrollY > 60);
addEventListener('scroll', scrolled, { passive: true });
scrolled();

const hint = document.querySelector('#hint');
if (document.body.dataset.hint) {
  hint.hidden = false;
  hint.addEventListener('click', () => say(document.body.dataset.hint));
  count();
}
