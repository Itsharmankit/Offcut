import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, MorphSVGPlugin);

// Every effect in this file is used once on the page, so no two sections move alike

// Statement: scraps grow from crumbs into the shapes drawn in the page. They stay inside their own box, so they never touch
export function morphScraps(section) {
  gsap.from(section.querySelectorAll('.scraps path'), {
    morphSVG: 'M44 44H56V56H44Z', ease: 'power1.inOut', stagger: 0.18,
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
  });
}

// Service cards: each picture is made the way the product is made
const MAKE = {
  // An ink roller runs down the bare sheet and leaves the print behind
  posters(art) {
    const roller = Object.assign(document.createElement('b'), { className: 'roller' });
    art.append(roller);
    return gsap.timeline()
      .fromTo(roller, { top: '0%' }, { top: '100%', duration: 1.1, ease: 'none' })
      .fromTo(roller, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0)
      .fromTo(art.querySelector('canvas'), { '--inked': '0%' }, { '--inked': '100%', duration: 1.1, ease: 'none' }, 0)
      .to(roller, { opacity: 0, duration: 0.2 });
  },
  // Two pages open from the spine
  zines(art) {
    const [left, right] = art.querySelectorAll('.page');
    const open = { rotationY: 0, duration: 0.9, ease: 'power3.inOut' };
    return gsap.timeline().fromTo(left, { rotationY: 60, transformOrigin: '100% 50%' }, open).fromTo(right, { rotationY: -60, transformOrigin: '0% 50%' }, open, 0.15);
  },
  // Four flaps close one after another: first the two sides, then back and front meet in the middle
  packaging(art) {
    return gsap.timeline().fromTo(art.querySelectorAll('.flap'), { '--turn': -25 }, { '--turn': 90, duration: 0.6, stagger: 0.22, ease: 'power3.inOut' });
  },
};
// Plays once when half of the picture is on screen, and again when the mouse enters the card
export function makeProducts(cards, signal) {
  for (const card of cards) {
    const art = card.querySelector('.art');
    const kind = Object.keys(MAKE).find((name) => art.classList.contains(name));
    if (art.classList.contains('has-photo')) continue;
    const timeline = MAKE[kind](art).pause(0);
    ScrollTrigger.create({ trigger: art, start: 'center bottom', once: true, onEnter: () => timeline.play() });
    card.addEventListener('pointerenter', () => timeline.progress() === 1 && timeline.restart(), { signal });
  }
  return () => document.querySelectorAll('.roller').forEach((roller) => roller.remove());
}

// "Off the press lately": slightly misprinted ink slides into register
export function registerInk(title) {
  gsap.fromTo(title, { '--off': 1, color: '#1b123000' }, {
    '--off': 0, color: '#1b1230', duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: title, start: 'top 80%', once: true },
    onStart: () => title.classList.add('misprint'),
    onComplete: () => title.classList.remove('misprint'),
  });
  return () => title.classList.remove('misprint');
}

// "Paper on the shelf": every word settles flat like a sheet
export function unfoldWords(title) {
  gsap.from(SplitText.create(title, { type: 'words' }).words, {
    rotationX: -45, transformPerspective: 700, transformOrigin: '50% 0%', opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out',
    scrollTrigger: { trigger: title, start: 'top 80%', once: true },
  });
}

// Papers: each roll opens a little after it comes into view, and gets its hole punched last.
// An observer and not ScrollTrigger, because on phones the papers also come in from the side
export function unrollPapers(tiles, onOpen) {
  const rolls = new Map(tiles.map((tile) => [tile, gsap.timeline({ paused: true })
    .fromTo(tile, { '--open': 0, '--hole': '-1px' }, { '--open': 1, duration: 1.1, ease: 'power2.inOut' })
    .to(tile, { '--hole': '11px', duration: 0.3, ease: 'back.out(3)' }, '-=0.1')
    .eventCallback('onComplete', () => whole.observe(tile))]));
  const watch = (options, onSeen) => new IntersectionObserver((entries, observer) => entries.filter((entry) => entry.isIntersecting).forEach(({ target }, i) => {
    observer.unobserve(target);
    onSeen(target, i);
  }), options);
  const part = watch({ rootMargin: '99999px -15% -25% 0px' }, (tile, i) => rolls.get(tile).delay(i * 0.14).restart(true)); // one row opens left to right. Papers above the screen count too, so nobody scrolls back up to closed rolls
  const whole = watch({ threshold: 0.95 }, onOpen); // its own effect waits until the whole sheet is on screen
  tiles.forEach((tile) => part.observe(tile));
  return () => { part.disconnect(); whole.disconnect(); };
}
