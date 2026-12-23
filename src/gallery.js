import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { posters, loadFont, drawPoster, W, H } from './art.js';

const ORDER = [0, 3, 2, 4, 1, 5, 6, 7]; // so neighbours differ in colour

// Recent prints: a row of posters. Clicking one opens it large, with its facts
export function initGallery(section) {
  const track = section.querySelector('.track');
  const dialog = section.querySelector('dialog');
  track.innerHTML = ORDER.map((n) => `<li><button type="button" class="print" data-poster="${n}" data-tag="Open"><span class="print-art"><canvas width="500" height="707"></canvas></span><b>${posters[n].name}</b><span>${posters[n].facts[0]}</span></button></li>`).join('');

  // Draw shortly before they are needed
  new IntersectionObserver(async ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    await loadFont();
    for (const print of track.querySelectorAll('.print')) {
      drawPoster(print.querySelector('canvas'), posters[print.dataset.poster]);
      await new Promise(requestAnimationFrame); // one per frame, so scrolling stays smooth
    }
  }, { rootMargin: '100% 0px' }).observe(section);

  track.addEventListener('click', ({ target }) => {
    const print = target.closest('.print');
    if (!print) return;
    const poster = posters[print.dataset.poster];
    const large = Object.assign(document.createElement('canvas'), { width: W, height: H });
    drawPoster(large, poster);
    dialog.querySelector('canvas').replaceWith(large);
    dialog.querySelector('h3').textContent = poster.name;
    dialog.querySelectorAll('dd').forEach((fact, i) => { fact.textContent = poster.facts[i]; });
    dialog.querySelector('.use').dataset.print = poster.name;
    dialog.showModal();
  });
  // A click beside the sheet closes it too, and so does ordering it
  dialog.addEventListener('click', ({ target }) => { if (target === dialog || target.closest('.close, .use')) dialog.close(); });
}

// The row moves sideways while the page scrolls, and prints lift off the page as they pass the middle
export function slideGallery(section, lenis, signal) {
  const track = section.querySelector('.track');
  const prints = [...track.querySelectorAll('.print')];
  const run = () => Math.max(0, track.offsetWidth - document.documentElement.clientWidth);
  const measure = () => section.style.setProperty('--run', `${run()}px`);
  measure();
  ScrollTrigger.addEventListener('refreshInit', measure);

  const lift = () => {
    const middle = innerWidth / 2 - gsap.getProperty(track, 'x');
    for (const print of prints) {
      const width = print.offsetWidth;
      const away = Math.abs(print.offsetLeft + width / 2 - middle);
      print.style.setProperty('--lift', gsap.utils.clamp(0, 1, 1.3 - away / width).toFixed(3));
    }
  };
  gsap.to(track, {
    x: () => -run(), ease: 'none', onUpdate: lift,
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true, onRefresh: lift },
  });

  // Tabbing to a print scrolls the page until it is in the middle
  track.addEventListener('focusin', ({ target }) => {
    if (!target.matches(':focus-visible')) return;
    const top = section.getBoundingClientRect().top + scrollY;
    lenis.scrollTo(top + gsap.utils.clamp(0, run(), target.offsetLeft + target.offsetWidth / 2 - innerWidth / 2));
  }, { signal });

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', measure);
    section.style.removeProperty('--run');
    prints.forEach((print) => print.style.removeProperty('--lift'));
  };
}
