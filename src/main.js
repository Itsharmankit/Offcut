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
import { createDissolve, createGrid } from './grid.js';
import { createMenu } from './menu.js';
import { createScrollbar } from './scrollbar.js';
import { initGallery, slideGallery } from './gallery.js';
import { initPicker } from './picker.js';
import { showPhotos } from './photos.js';
import { createToss } from './toss.js';
import { createTag } from './tag.js';
import { dealPapers, makeProducts, morphScraps, registerInk, unfoldWords } from './effects.js';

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
  slide: '(prefers-reduced-motion: no-preference) and (min-width: 768px) and (min-height: 500px)', // smaller screens swipe the prints
  mouse: '(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)',
  wide: '(min-width: 768px)', // not read below: the columns change here, so a turned phone must set everything up again
}, ({ conditions }) => {
  if (!conditions.motion) return;
  // Layout classes go on first, so ScrollTrigger measures the final layout
  root.classList.add('motion');
  root.classList.toggle('slide-on', conditions.slide);

  const lenis = new Lenis({ anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  const listeners = new AbortController();
  const { signal } = listeners;

  // Background grid: follows the mouse, and ripples on every click
  createGrid(document.querySelector('.grid-canvas'), signal);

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
      onComplete: () => { draw.destroy(); curtain.remove(); },
    });
  }

  const removeScrollbar = conditions.mouse ? createScrollbar(lenis) : null;
  const removeTag = conditions.mouse ? createTag(signal) : null;

  // Small animations play once when their element arrives (.live), and again when the mouse enters it
  const lively = gsap.utils.toArray('.tile, .step');
  lively.forEach((el) => el.addEventListener('pointerenter', () => {
    el.getAnimations({ subtree: true }).forEach((animation) => animation instanceof CSSAnimation && animation.playState === 'finished' && animation.play());
  }, { signal }));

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
  const removeShapes = scatter(shapes, document.querySelectorAll('.hero-top, .trim'), signal, shadows);

  // Hero word: runs through the list once and stops on the first word again
  const word = document.querySelector('.word > span');
  const words = gsap.timeline({ delay: 1.6 });
  for (const next of ['zines', 'packaging', 'posters']) {
    words.to(word, { yPercent: -120, duration: 0.35, ease: 'power3.in' })
      .call(() => { word.textContent = next; })
      .fromTo(word, { yPercent: 120 }, { yPercent: 0, duration: 0.5, ease: 'power3.out', immediateRender: false })
      .to({}, { duration: 0.7 });
  }

  // Statement: the page turns to ink cell by cell, and back again on the way out
  // It starts late, when most hero shapes are gone. The text and the scraps show only while the ink is almost solid, so no letter is ever cut by a square
  const line = document.querySelector('.statement h2');
  const drawInk = createDissolve(document.querySelector('.dissolve'), '#1b1230');
  const ink = { in: 0, out: 0 };
  const paint = () => {
    const p = ink.in - ink.out;
    drawInk(p, ink.out > 0);
    gsap.set([line, '.scraps'], { opacity: gsap.utils.clamp(0, 1, (p - 0.9) * 10) });
  };
  ScrollTrigger.create({ trigger: '.statement', start: 'top 45%', end: 'top top', onUpdate: (self) => { ink.in = self.progress; paint(); }, onRefresh: (self) => { ink.in = self.progress; paint(); } });
  ScrollTrigger.create({ trigger: '.statement', start: 'bottom bottom', end: 'bottom 30%', onUpdate: (self) => { ink.out = self.progress; paint(); }, onRefresh: (self) => { ink.out = self.progress; paint(); } });

  // Statement: words light up one by one
  gsap.from(SplitText.create(line, { type: 'words' }).words, {
    opacity: 0.45, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '.statement', start: 'top top', end: 'bottom bottom', scrub: true },
  });

  morphScraps(document.querySelector('.statement'));

  // Cards: each one tilts back while the next slides over it
  const cards = gsap.utils.toArray('.card');
  cards.slice(0, -1).forEach((card, i) => {
    gsap.to(card, {
      scale: 0.86, rotationX: -10, ease: 'none',
      scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 12%', scrub: true },
    });
  });

  const removeRoller = makeProducts(cards, signal);

  // Card details: the list draws itself line by line
  cards.forEach((card) => {
    gsap.from(card.querySelectorAll('.specs li'), {
      clipPath: 'inset(0 100% 0 0)', duration: 0.5, stagger: 0.08, ease: 'power3.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: card.querySelector('.specs'), start: 'top 85%', once: true },
    });
  });

  // Process heading: lines rise out of a mask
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
  const removeSlide = conditions.slide ? slideGallery(document.querySelector('.prints'), lenis, signal) : null;

  // Paper tiles: dealt from a pile
  dealPapers(document.querySelector('.tiles'), gsap.utils.toArray('.tile'), (tile) => tile.classList.add('live'));

  // Two headings with their own way in, see effects.js
  const removeInk = registerInk(document.querySelector('.prints h2'));
  unfoldWords(document.querySelector('.stock h2'));

  // Closing heading: stands still, but thrown shapes bounce off its words, see toss.js
  SplitText.create('.cta h2', { type: 'words' });

  // Process: the icons play one after the other, once they are fully on screen
  gsap.utils.toArray('.step').forEach((el, i) => ScrollTrigger.create({
    trigger: el.querySelector('svg'), start: 'bottom bottom', once: true, onEnter: () => gsap.delayedCall(conditions.slide ? i * 0.18 : 0, () => el.classList.add('live')),
  }));

  // Ending: scraps drop from under the button onto the pile, and can be thrown around after that
  // Each one falls straight down its own column, so they never touch
  const fallers = gsap.utils.toArray('.pile i:not(.gap)').filter((el) => el.offsetWidth);
  const button = document.querySelector('.cta .button');
  const floor = Math.max(...fallers.map((el) => el.offsetTop));
  const drop = gsap.timeline({ scrollTrigger: { trigger: '.pile', start: 'bottom bottom', once: true, invalidateOnRefresh: true } });
  fallers.forEach((el) => {
    // Column by column from the left. The upper row waits until the hop below it is over (0.55 s)
    const at = (el.offsetLeft / el.offsetWidth) * 0.04 + (el.offsetTop < floor - 5 ? 0.6 : 0);
    drop.fromTo(el, { y: () => Math.min(0, button.offsetTop + button.offsetHeight + 24 - el.offsetTop) }, { y: 0, duration: 0.35, ease: 'power2.in', immediateRender: true }, at)
      .fromTo(el, { scale: 0 }, { scale: 1, duration: 0.2, ease: 'power2.out', immediateRender: true }, at)
      .to(el, { y: -14, duration: 0.1, ease: 'power2.out', yoyo: true, repeat: 1 }, at + 0.35);
  });

  const resetToss = createToss(document.querySelector('.cta'), document.querySelector('.pile'), drop, signal);

  document.fonts.ready.then(() => ScrollTrigger.refresh());
  // The order form grows and shrinks with the product, which moves everything below it
  const formSize = new ResizeObserver(() => ScrollTrigger.refresh());
  formSize.observe(document.querySelector('.picker form'));

  return () => {
    document.querySelector('.curtain')?.remove(); // resized mid-opening: its animation is gone, so it would stay
    word.textContent = 'posters';
    gsap.ticker.remove(raf);
    lenis.destroy();
    formSize.disconnect();
    listeners.abort();
    drawInk.destroy();
    removeShapes();
    shadows.destroy();
    removeScrollbar?.();
    removeTag?.();
    removeSlide?.();
    removeRoller();
    removeInk();
    resetToss();
    lively.forEach((el) => el.classList.remove('live'));
    root.classList.remove('motion', 'slide-on');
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
