import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, MorphSVGPlugin);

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
      .fromTo(roller, { top: '0%' }, { top: '100%', duration: 1.1, ease: 'none' })
      .fromTo(roller, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0)
      .fromTo(shapes.slice(0, 2), { '--inked': '0%' }, { '--inked': '100%', duration: 0.55, ease: 'none' }, 0)
      .fromTo(shapes.slice(2), { '--inked': '0%' }, { '--inked': '100%', duration: 0.55, ease: 'none' }, 0.55)
      .to(roller, { opacity: 0, duration: 0.2 });
  },
  // Two pages open from the spine
  zines(art, shapes) {
    const page = (side, turn, origin) => [shapes.filter((_, i) => i % 2 === side), { rotationY: turn, transformOrigin: origin }, { rotationY: 0, duration: 0.9, ease: 'power3.inOut' }];
    return gsap.timeline().fromTo(...page(0, 60, 'calc(100% + 4px) 50%')).fromTo(...page(1, -60, '-4px 50%'), 0.15);
  },
  // Four flaps close one after another, clockwise
  packaging(art, shapes) {
    const flaps = [[0, { rotationX: -60, transformOrigin: '50% 0%' }], [1, { rotationY: -60, transformOrigin: '100% 50%' }], [3, { rotationX: 60, transformOrigin: '50% 100%' }], [2, { rotationY: 60, transformOrigin: '0% 50%' }]];
    const timeline = gsap.timeline();
    flaps.forEach(([i, open], n) => timeline.fromTo(shapes[i], open, { rotationX: 0, rotationY: 0, duration: 0.55, ease: 'power3.out' }, n * 0.2));
    return timeline;
  },
};
// Plays once when half of the picture is on screen, and again when the mouse enters the card
export function makeProducts(cards, signal) {
  for (const card of cards) {
    const art = card.querySelector('.art');
    const kind = Object.keys(MAKE).find((name) => art.classList.contains(name));
    const shapes = [...art.querySelectorAll('i')];
    if (!shapes.length) continue; // a photo took their place
    const timeline = MAKE[kind](art, shapes).pause(0);
    ScrollTrigger.create({ trigger: art, start: 'center bottom', once: true, onEnter: () => timeline.play() });
    card.addEventListener('pointerenter', () => timeline.progress() === 1 && timeline.restart(), { signal });
  }
  return () => document.querySelectorAll('.roller').forEach((roller) => roller.remove());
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

// Papers: they lie in one pile and are dealt onto the shelf. In a single column they slide in from the sides instead
export function dealPapers(list, tiles, onDealt) {
  const piled = list.offsetWidth > tiles[0].offsetWidth * 1.5;
  const land = (tile) => () => {
    gsap.set(tile, { clearProps: 'zIndex' });
    ScrollTrigger.create({ trigger: tile, start: 'center bottom', once: true, onEnter: () => onDealt(tile) }); // a lower row waits until it is on screen
  };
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
