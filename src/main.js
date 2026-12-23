import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import './form.js';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const motion = root.classList.contains('motion');

// Depth reading: matches the depths named in the copy, 30 m at the big window.
const depth = $('[data-depth]');
const marks = [['.reef', 6], ['.kelp', 14], ['.open', 22], ['.window', 30]].map(([s, m]) => [$(s), m]);
const depthAt = (y) => {
  let y0 = 0, m0 = 0;
  for (const [el, m] of marks) {
    const y1 = Math.max(y0 + 1, el.getBoundingClientRect().top + scrollY);
    if (y < y1) return m0 + ((m - m0) * Math.max(0, y - y0)) / (y1 - y0);
    y0 = y1; m0 = m;
  }
  return m0;
};
let lastDepth = -1, lastY = 0;
const read = () => {
  const y = scrollY; if (Math.abs(y - lastY) > 4) { root.classList.toggle('going-down', y > lastY); lastY = y; }
  const d = Math.round(depthAt(y));
  if (d !== lastDepth) depth.textContent = lastDepth = d;
  root.classList.toggle('at-top', y < innerHeight * 0.5);
  root.classList.toggle('on-torch', $('.visit').getBoundingClientRect().top < 40);
};
addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read();

if (motion) {
  const lenis = new Lenis({ lerp: 0.09, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  const vh = () => innerHeight / 100, scrub = true, ease = 'none';

  // The name sinks behind the turtle and is squeezed as you leave the surface.
  const name = $('h1 span'), wide = parseFloat(getComputedStyle($('h1')).fontStretch) || 122;
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub }, defaults: { ease } })
    .fromTo(name, { fontStretch: wide + '%' }, { fontStretch: '50%' }, 0)
    .fromTo('h1', { y: 0 }, { y: () => 5 * vh() }, 0);

  $$('[data-drift]').forEach((el) => {
    const v = +el.dataset.drift;
    gsap.fromTo(el, { y: () => -v * vh() * 0.8 }, { y: () => v * vh() * 0.8, ease,
      scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub, invalidateOnRefresh: true } });
  });
  gsap.fromTo('.open .full', { yPercent: -3 }, { yPercent: 3, ease, scrollTrigger: { trigger: '.open', start: 'top bottom', end: 'bottom top', scrub } });

  $$('[data-rise]').forEach((el) => {
    const [a, b] = el.dataset.rise.split(',').map(Number);
    gsap.fromTo(el, { y: () => a * vh() }, { y: () => b * vh(), ease,
      scrollTrigger: { trigger: '.dark', start: 'top bottom', end: 'bottom bottom', scrub, invalidateOnRefresh: true } });
  });

  gsap.to('[data-lift]', { y: () => -170 * vh(), ease,
    scrollTrigger: { trigger: '.dark', start: () => 'top+=' + 75 * vh() + ' top', end: () => '+=' + 170 * vh(), scrub, invalidateOnRefresh: true } });

  // A slot of light in the dark opens into the whole window.
  gsap.fromTo('.pane', { clipPath: 'inset(34% 30% 34% 30%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease,
    scrollTrigger: { trigger: '.window', start: 'top 85%', end: 'top top', scrub } });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
