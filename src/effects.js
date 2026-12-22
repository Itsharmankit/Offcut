import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, MorphSVGPlugin, ScrambleTextPlugin);

// Every effect in this file is used once on the page, so no two sections move alike

// The same shapes as in the CSS, as paths in a 100 x 100 box
const SHAPES = {
  crumb: 'M44 44H56V56H44Z',
  circ: 'M50 0A50 50 0 0 1 50 100A50 50 0 0 1 50 0Z',
  quarter: 'M0 0H100A100 100 0 0 1 0 100Z',
  leaf: 'M0 100A100 100 0 0 1 100 0A100 100 0 0 1 0 100Z',
  arch: 'M0 50A50 50 0 0 1 100 50V100H0Z',
  tri: 'M0 0H100L0 100Z',
  dia: 'M50 0L100 50L50 100L0 50Z',
};
// First shape, second shape, and which corner to start from where the plugin's own guess folds the shape flat
const MORPHS = [['circ', 'quarter'], ['dia', 'tri'], ['arch', 'circ'], ['quarter', 'leaf', 0], ['leaf', 'arch'], ['tri', 'dia']];

// Statement: scraps grow from crumbs and change shape on the spot. They stay inside their own box, so they never touch
export function morphScraps(section) {
  const timeline = gsap.timeline({ defaults: { ease: 'power1.inOut', duration: 1 }, scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
  section.querySelectorAll('.scraps path').forEach((path, i) => {
    timeline.fromTo(path, { morphSVG: SHAPES.crumb }, { morphSVG: SHAPES[MORPHS[i][0]] }, i * 0.18)
      .to(path, { morphSVG: { shape: SHAPES[MORPHS[i][1]], shapeIndex: MORPHS[i][2] ?? 'auto' } }, 1.7 + i * 0.18);
  });
}

// Service cards: each picture is made the way the product is made
const MAKE = {
  // An ink roller runs down and leaves the print behind
  posters(art, shapes) {
    const roller = Object.assign(document.createElement('b'), { className: 'roller' });
    art.append(roller);
    return gsap.timeline()
      .fromTo(roller, { opacity: 1, top: '0%' }, { top: '100%', duration: 1.6, ease: 'none' })
      .fromTo(shapes.slice(0, 2), { '--inked': '0%' }, { '--inked': '100%', duration: 0.8, ease: 'none' }, 0)
      .fromTo(shapes.slice(2), { '--inked': '0%' }, { '--inked': '100%', duration: 0.8, ease: 'none' }, 0.8)
      .to(roller, { opacity: 0, duration: 0.2 });
  },
  // Two pages open from the spine
  zines(art, shapes) {
    const page = (side, turn, origin) => [shapes.filter((_, i) => i % 2 === side), { rotationY: turn, transformOrigin: origin }, { rotationY: 0, duration: 1.3, ease: 'power3.inOut' }];
    return gsap.timeline().fromTo(...page(0, 88, 'calc(100% + 4px) 50%')).fromTo(...page(1, -88, '-4px 50%'), 0.25);
  },
  // Four flaps close one after another, clockwise
  packaging(art, shapes) {
    const flaps = [[0, { rotationX: -100, transformOrigin: '50% 0%' }], [1, { rotationY: -100, transformOrigin: '100% 50%' }], [3, { rotationX: 100, transformOrigin: '50% 100%' }], [2, { rotationY: 100, transformOrigin: '0% 50%' }]];
    const timeline = gsap.timeline();
    flaps.forEach(([i, open], n) => timeline.fromTo(shapes[i], { ...open, opacity: 0 }, { rotationX: 0, rotationY: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }, n * 0.35));
    return timeline;
  },
};
// Plays once on arrival, and again when the mouse enters the card
export function makeProducts(cards, signal) {
  for (const card of cards) {
    const art = card.querySelector('.art');
    const kind = Object.keys(MAKE).find((name) => art.classList.contains(name));
    const shapes = [...art.querySelectorAll('i')];
    if (!shapes.length) continue; // a photo took their place
    const timeline = MAKE[kind](art, shapes).pause(0);
    ScrollTrigger.create({ trigger: card, start: 'top 40%', once: true, onEnter: () => timeline.play() });
    card.addEventListener('pointerenter', () => timeline.progress() === 1 && timeline.restart(), { signal });
  }
  return () => document.querySelectorAll('.roller').forEach((roller) => roller.remove());
}

// Scrolling words lean into the speed of the scroll, and straighten when it stops
export function leanRows(rows, lenis) {
  const lean = rows.map((row, i) => [gsap.quickTo(row, 'skewX', { duration: 0.5, ease: 'power3.out' }), i ? 1 : -1]);
  lenis.on('scroll', ({ velocity }) => lean.forEach(([to, side]) => to(gsap.utils.clamp(-18, 18, velocity * 0.45 * side))));
}

// "Off the press lately": three misprinted ink layers slide into register
export function registerInk(title) {
  gsap.fromTo(title, { '--off': 1, color: '#1b123000' }, {
    '--off': 0, color: '#1b1230', duration: 1.6, ease: 'expo.inOut',
    scrollTrigger: { trigger: title, start: 'top 80%', once: true },
    onStart: () => title.classList.add('misprint'),
    onComplete: () => title.classList.remove('misprint'),
  });
  return () => title.classList.remove('misprint');
}

// "Paper on the shelf": every word folds open like a sheet
export function unfoldWords(title) {
  gsap.from(SplitText.create(title, { type: 'words' }).words, {
    rotationX: -92, transformPerspective: 700, transformOrigin: '50% 0%', opacity: 0, duration: 1.1, stagger: 0.14, ease: 'back.out(1.6)',
    scrollTrigger: { trigger: title, start: 'top 80%', once: true },
  });
}

// "From file to finished": unreadable file data turns into the finished line
export function decodeTitle(title) {
  const text = title.textContent;
  title.ariaLabel = text;
  gsap.to(title, {
    duration: 1.8, ease: 'none', scrambleText: { text, chars: '01/<>{}#%&', revealDelay: 0.3, speed: 0.6 },
    scrollTrigger: { trigger: title, start: 'top 75%', once: true },
    // Odd characters are wider, so hold the height or the page below would jump
    onStart: () => { title.style.height = `${title.offsetHeight}px`; },
    onComplete: () => { title.style.height = ''; },
  });
  return () => { title.textContent = text; title.style.height = ''; title.removeAttribute('aria-label'); };
}

// "Build your print": letters are set one by one, like metal type pushed along a rail
export function setType(title) {
  gsap.from(SplitText.create(title, { type: 'words, chars' }).chars, {
    x: () => innerWidth * 0.6, opacity: 0, duration: 0.9, stagger: 0.045, ease: 'expo.out',
    scrollTrigger: { trigger: title, start: 'top 85%', once: true },
  });
}

// Papers: they lie in one pile and are dealt onto the shelf. In a single column they slide in from the sides instead
export function dealPapers(list, tiles, onDealt) {
  const piled = list.offsetWidth > tiles[0].offsetWidth * 1.5;
  const land = (tile) => () => { gsap.set(tile, { clearProps: 'zIndex' }); onDealt(tile); };
  tiles.forEach((tile, i) => {
    gsap.from(tile, {
      x: piled ? () => (list.offsetWidth - tile.offsetWidth) / 2 - tile.offsetLeft : (i % 2 ? 1 : -1) * innerWidth,
      y: piled ? () => tiles[0].offsetTop - tile.offsetTop : 0,
      rotation: (i % 2 ? 1 : -1) * (piled ? 2 + i : 8), zIndex: tiles.length - i, duration: 1, delay: piled ? i * 0.09 : 0, ease: 'power3.inOut',
      scrollTrigger: { trigger: piled ? list : tile, start: piled ? 'top 60%' : 'top bottom', once: true, invalidateOnRefresh: true },
      onComplete: land(tile),
    });
  });
}
