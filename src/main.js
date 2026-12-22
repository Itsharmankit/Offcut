import gsap from 'gsap';
import { scatter } from './shapes.js';
import { createShadows } from './shadow.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { initPaper } from './paper.js';
import { initFooter } from './footer.js';
import { initClock } from './clock.js';
import { COLORS, createDissolve, createGrid } from './grid.js';
import { createMenu } from './menu.js';
import { createScrollbar } from './scrollbar.js';
import { initGallery, slideGallery } from './gallery.js';
import { initPicker } from './picker.js';
import { showPhotos } from './photos.js';
import { createToss } from './toss.js';
import { createTag } from './tag.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

// Hero pattern: "shape colour" per cell, "-" leaves a gap
const pattern = `
  - quarter,mint - tri,tomato leaf,cobalt arch,marigold - circ,tomato - quarter,cobalt dia,marigold -
  arch,cobalt circ,marigold tri,ink quarter,tomato sq,mint circ,ink leaf,marigold sq,cobalt tri,mint arch,tomato - leaf,mint
  sq,tomato leaf,mint sq,marigold dia,cobalt quarter,ink sq,tomato arch,mint quarter,marigold circ,cobalt sq,mint tri,tomato sq,ink`;
const pile = `
  - - tri,mint - - circ,tomato - - - leaf,cobalt - -
  sq,marigold arch,cobalt sq,ink quarter,tomato leaf,mint sq,cobalt arch,marigold circ,ink sq,tomato quarter,mint dia,marigold sq,cobalt`;
const toShapes = (cells) => cells.trim().split(/\s+/)
  .map((cell) => `<i class="${cell.replace('-', 'gap').replace(',', ' ')}"></i>`).join('');
document.querySelector('.shapes').innerHTML = toShapes(pattern);
document.querySelector('.pile').innerHTML = toShapes(pile);

initPaper(document.querySelector('.proof'));
initGallery(document.querySelector('.prints'));
initPicker(document.querySelector('.picker'), document.querySelectorAll('.tile'), document.querySelector('.cta .button').href);
showPhotos();
initFooter(document.querySelector('.footer'));
initClock(document.querySelector('.clock'));

const root = document.documentElement;
const mm = gsap.matchMedia();

mm.add({
  motion: '(prefers-reduced-motion: no-preference)',
  wheel: '(prefers-reduced-motion: no-preference) and (min-width: 1024px) and (min-height: 600px)',
  mouse: '(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)',
}, ({ conditions }) => {
  if (!conditions.motion) return;
  // Layout classes go on first, so ScrollTrigger measures the final layout
  root.classList.add('motion');
  root.classList.toggle('wheel-on', conditions.wheel);

  const lenis = new Lenis({ anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  const listeners = new AbortController();
  const { signal } = listeners;

  // Background grid: follows the mouse, and ripples on every click
  const grid = createGrid(document.querySelector('.grid-canvas'), signal);

  // Opening: the ink curtain breaks into cells. Runs once per page load
  if (root.classList.contains('loading')) {
    const curtain = Object.assign(document.createElement('canvas'), { className: 'curtain', ariaHidden: 'true' });
    document.body.append(curtain);
    const draw = createDissolve(curtain, '#1b1230');
    draw(1);
    root.classList.remove('loading');
    const cover = { p: 1 };
    gsap.to(cover, {
      p: 0, duration: 1, delay: 0.15, ease: 'power1.inOut',
      onUpdate: () => draw(cover.p),
      onComplete: () => { draw.destroy(); curtain.remove(); grid.ripple(innerWidth / 2, innerHeight * 0.6); },
    });
  }

  const removeScrollbar = conditions.mouse ? createScrollbar(lenis) : null;
  const removeTag = conditions.mouse ? createTag(signal) : null;

  // Small animations play once when their element arrives (.live), and again when the mouse enters it
  const lively = gsap.utils.toArray('.card, .tile, .step');
  lively.forEach((el) => el.addEventListener('pointerenter', () => {
    el.getAnimations({ subtree: true }).forEach((animation) => animation instanceof CSSAnimation && animation.playState === 'finished' && animation.play());
  }, { signal }));
  const arrive = (el, start, trigger = el) => ScrollTrigger.create({ trigger, start, once: true, onEnter: () => el.classList.add('live') });

  // Buttons: split into letters, the hover itself is in the CSS
  gsap.utils.toArray('.button').forEach((button) => {
    SplitText.create(button, { type: 'words, chars', charsClass: 'letter' })
      .chars.forEach((letter, i) => letter.style.setProperty('--i', i));
  });

  // Hero: the trim line draws itself
  gsap.from('.trim hr', { scaleX: 0, duration: 1.4, delay: 0.7, ease: 'power3.inOut' });
  gsap.from('.trim i, .trim b', { scale: 0, duration: 0.5, delay: 1.2, stagger: 0.08, ease: 'back.out(3)' });

  // Hero: shapes pop in, then fan out and spin as you scroll away
  const shapes = gsap.utils.toArray('.shapes i:not(.gap)');
  const shadows = createShadows(document.querySelector('.hero'), shapes);
  const removeShapes = scatter(shapes, document.querySelectorAll('.hero h1, .trim'), signal, shadows);

  // Hero word: runs through the list once and stops on the first word again
  const word = document.querySelector('.word > span');
  const words = gsap.timeline({ delay: 1.6 });
  for (const next of ['zines', 'packaging', 'posters']) {
    words.to(word, { yPercent: -120, duration: 0.35, ease: 'power3.in' })
      .call(() => { word.textContent = next; })
      .fromTo(word, { yPercent: 120 }, { yPercent: 0, duration: 0.5, ease: 'power3.out', immediateRender: false })
      .to({}, { duration: 1.1 });
  }

  // Statement: the page turns to ink cell by cell, and back again on the way out
  // An ink-coloured copy of the text lies under the squares, so it stays readable where they are cut away
  const line = document.querySelector('.statement h2');
  const shade = line.cloneNode(true);
  shade.className = 'shade';
  shade.ariaHidden = 'true';
  line.parentElement.prepend(shade);
  const drawInk = createDissolve(document.querySelector('.dissolve'), '#1b1230', [line, document.querySelector('.scraps')]);
  const ink = { in: 0, out: 0 };
  const paint = () => drawInk(ink.in - ink.out, ink.out > 0);
  ScrollTrigger.create({ trigger: '.statement', start: 'top 80%', end: 'top top', onUpdate: (self) => { ink.in = self.progress; paint(); }, onRefresh: (self) => { ink.in = self.progress; paint(); } });
  ScrollTrigger.create({ trigger: '.statement', start: 'bottom bottom', end: 'bottom 30%', onUpdate: (self) => { ink.out = self.progress; paint(); }, onRefresh: (self) => { ink.out = self.progress; paint(); } });

  // Statement: words light up one by one
  [line, shade].forEach((copy) => {
    gsap.from(SplitText.create(copy, { type: 'words', aria: copy === line ? 'auto' : 'none' }).words, {
      opacity: 0.2, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: '.statement', start: 'top top', end: 'bottom bottom', scrub: true },
    });
  });

  // Statement: see-through scraps roll in from below and pile up as the words light
  gsap.from('.scraps i', {
    yPercent: 240, rotation: (i) => (i % 2 ? 180 : -180), stagger: 0.12, ease: 'power2.out',
    scrollTrigger: { trigger: '.statement', start: 'top top', end: 'bottom bottom', scrub: 0.5 },
  });

  // Cards: each one tilts back while the next slides over it
  const cards = gsap.utils.toArray('.card');
  cards.slice(0, -1).forEach((card, i) => {
    gsap.to(card, {
      scale: 0.86, rotationX: -10, ease: 'none',
      scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 12%', scrub: true },
    });
  });

  // Card shapes: spin in small, and only grow to full size once they stand straight
  cards.forEach((card) => {
    const shapes = card.querySelectorAll('.art i');
    gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 85%', end: 'top 35%', scrub: 0.5 } })
      .fromTo(shapes, { scale: 0.2, rotation: (i) => (i % 2 ? 180 : -180) }, { scale: 0.68, rotation: 0, stagger: 0.1, ease: 'power2.out' })
      .to(shapes, { scale: 1, stagger: 0.1, ease: 'power2.out' }, 0.5);
    arrive(card, 'top 30%'); // then they turn in quarters, see the CSS
  });

  // Card details: the list draws itself line by line
  cards.forEach((card) => {
    gsap.from(card.querySelectorAll('.specs li'), {
      clipPath: 'inset(0 100% 0 0)', duration: 0.8, stagger: 0.12, ease: 'power3.inOut', clearProps: 'clipPath',
      scrollTrigger: { trigger: card, start: 'top 45%', once: true },
    });
  });

  // Marquee: the two rows slide in opposite directions
  gsap.utils.toArray('.row').forEach((row, i) => {
    gsap.fromTo(row, { xPercent: i ? -45 : 0 }, {
      xPercent: i ? 0 : -45, ease: 'none',
      scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: 0.5 },
    });
  });

  // Headings: lines rise out of a mask
  gsap.utils.toArray('.rise').forEach((heading) => {
    SplitText.create(heading, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, {
        yPercent: 105, duration: 1, ease: 'power4.out', stagger: 0.1,
        scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
      }),
    });
  });

  // Recent prints: the row slides sideways
  const removeSlide = slideGallery(document.querySelector('.prints'), lenis, signal);

  // Paper tiles: swing up into place, then lean towards the mouse
  gsap.set('.tile', { rotationX: -65, z: -400, opacity: 0, transformOrigin: '50% 100%' });
  ScrollTrigger.batch('.tile', {
    start: 'top 95%', once: true,
    onEnter: (batch) => gsap.to(batch, { rotationX: 0, z: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, onComplete: () => batch.forEach(tilt) }),
  });
  gsap.utils.toArray('.tile').forEach((tile) => arrive(tile, 'top 70%'));
  function tilt(tile) {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || signal.aborted) return;
    gsap.set(tile, { transformOrigin: '50% 50%' });
    const turnX = gsap.quickTo(tile, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    const turnY = gsap.quickTo(tile, 'rotationY', { duration: 0.5, ease: 'power3.out' });
    tile.addEventListener('pointermove', (e) => {
      const box = tile.getBoundingClientRect();
      turnX((0.5 - (e.clientY - box.top) / box.height) * 18);
      turnY(((e.clientX - box.left) / box.width - 0.5) * 18);
    }, { signal });
    tile.addEventListener('pointerleave', () => { turnX(0); turnY(0); }, { signal });
  }

  // Paper, process and closing headings: letters pop up one by one, then a wave of ink runs through them with the scroll
  gsap.utils.toArray('.stock h2, .process h2, .cta h2').forEach((title) => {
    const { chars } = SplitText.create(title, { type: 'words, chars' });
    gsap.from(chars, {
      yPercent: 70, rotation: (i) => (i % 2 ? 25 : -25), scale: 0, duration: 0.7, stagger: 0.03, ease: 'back.out(2)',
      scrollTrigger: { trigger: title, start: 'top 85%', once: true },
    });
    gsap.to(chars, {
      keyframes: [{ y: '-0.14em', color: (i) => COLORS[i % COLORS.length] }, { y: 0, color: '#1b1230' }], stagger: 0.12, ease: 'none',
      scrollTrigger: conditions.wheel && title.closest('.process') // there the heading stays put while the wheel turns
        ? { trigger: '.process', start: 'top top', end: 'bottom bottom', scrub: 0.5 }
        : { trigger: title, start: 'top 65%', end: 'top 20%', scrub: 0.5 }, // the Paper link stops at 16%, so be done by then
    });
  });

  // Process: steps sit on the rim of a big wheel that turns with the scroll
  if (conditions.wheel) {
    const angle = 22;
    const steps = gsap.utils.toArray('.step');
    arrive(steps[0], 'top 40%', '.process');
    gsap.set(steps, { rotation: (i) => i * angle, transformOrigin: '50% 1400px' });
    gsap.fromTo('.wheel', { rotation: 0, transformOrigin: '0 1400px' }, {
      rotation: -angle * (steps.length - 1), ease: 'none',
      scrollTrigger: {
        trigger: '.process', start: 'top top', end: 'bottom bottom', scrub: true,
        onUpdate: ({ progress }) => {
          const front = progress * (steps.length - 1);
          steps.slice(0, Math.round(front) + 1).forEach((el) => el.classList.add('live')); // icons play at the top of the wheel
          // Cards further round fade out, or their corners would hang into the next section
          steps.forEach((el, i) => { el.style.opacity = gsap.utils.clamp(0, 1, (1.8 - Math.abs(i - front)) * 2); });
        },
      },
    });
  } else {
    gsap.utils.toArray('.step').forEach((el) => arrive(el, 'top 70%'));
  }

  // Ending: scraps drop onto the pile, and can be thrown around after that
  const drop = gsap.from('.pile i:not(.gap)', {
    y: () => -innerHeight - 200, rotation: () => gsap.utils.random(-200, 200), duration: 1.3, ease: 'bounce.out',
    stagger: { amount: 0.8, from: 'random' },
    scrollTrigger: { trigger: '.cta', start: 'top 35%', once: true },
  });

  const resetToss = createToss(document.querySelector('.cta'), document.querySelector('.pile'), drop, signal);

  document.fonts.ready.then(() => ScrollTrigger.refresh());

  return () => {
    document.querySelector('.curtain')?.remove(); // resized mid-opening: its animation is gone, so it would stay
    word.textContent = 'posters';
    gsap.ticker.remove(raf);
    lenis.destroy();
    listeners.abort();
    drawInk.destroy();
    removeShapes();
    shadows.destroy();
    shade.remove();
    removeScrollbar?.();
    removeTag?.();
    removeSlide();
    resetToss();
    lively.forEach((el) => { el.classList.remove('live'); el.style.opacity = ''; });
    root.classList.remove('motion', 'wheel-on');
  };
});

// Menu: bar, pill, then the footer panel. On its own, because a phone's address bar can change
// the height past 640px, and that must not restart the animations above
mm.add({
  motion: '(prefers-reduced-motion: no-preference)',
  morphs: '(prefers-reduced-motion: no-preference) and (min-height: 640px)', // the open panel needs this much room
}, ({ conditions }) => {
  if (!conditions.motion) return;
  return createMenu(document.querySelector('.nav'), document.querySelector('.footer'), conditions.morphs);
});
