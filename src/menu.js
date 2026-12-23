import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Wide bar at the top, pill while scrolling, and in the footer the pill grows into the
// panel: its logo and links fly to their places there. Returns a cleanup function
export function createMenu(nav, footer, morphs) {
  nav.style.transition = 'none'; // no stretching while the page loads
  nav.classList.toggle('wide', scrollY < 80);
  nav.offsetWidth; // applies the width before the transition is back
  nav.style.transition = '';
  ScrollTrigger.create({
    start: 80, end: 'max',
    onEnter: () => nav.classList.remove('wide'),
    onLeaveBack: () => nav.classList.add('wide'),
  });
  if (!morphs) return () => nav.classList.remove('wide');

  const root = document.documentElement;
  const panel = footer.querySelector('.panel');
  const pairs = [
    [nav.querySelector('.logo'), panel.querySelector('.wordmark')],
    ...[...nav.querySelectorAll('nav a')].map((link, i) => [link, panel.querySelectorAll('nav a')[i]]),
  ];
  let morph = null;
  root.classList.add('morphs');

  const close = () => {
    morph?.kill();
    // revert() can leave start values behind after a resize, so clear them by hand
    gsap.set([nav, ...panel.querySelectorAll('.wordmark, nav a, .clock, .button, .note')], { clearProps: 'all' });
    morph = null;
    nav.classList.remove('open');
    panel.classList.remove('open');
  };
  const build = () => {
    // .open also switches the width transition off, so the pill is measured at its final size
    nav.classList.remove('wide');
    nav.classList.add('open');
    panel.classList.add('open');
    const from = nav.getBoundingClientRect();
    const to = panel.getBoundingClientRect();
    morph = gsap.timeline({ paused: true, defaults: { duration: 0.9, ease: 'power3.inOut', immediateRender: false }, onReverseComplete: close });
    morph.fromTo(nav,
      { left: from.left, top: from.top, width: from.width, height: from.height, borderRadius: from.height / 2, backgroundColor: '#1b1230' },
      { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 28, backgroundColor: '#ece6f2' }, 0);
    pairs.forEach(([a, b]) => {
      const start = a.getBoundingClientRect(), end = b.getBoundingClientRect();
      if (!start.width) { morph.set(b, { opacity: 0 }, 0).to(b, { opacity: 1, duration: 0.4 }, 0.5); return; } // hidden on phones
      morph.fromTo(b, {
        x: start.left - end.left, y: start.top + start.height / 2 - end.top - end.height / 2,
        scale: parseFloat(getComputedStyle(a).fontSize) / parseFloat(getComputedStyle(b).fontSize),
        color: '#ffffff', transformOrigin: '0 50%',
      }, { x: 0, y: 0, scale: 1, color: '#1b1230' }, 0); // in step with the shape, so text never leaves it
    });
    const rest = panel.querySelectorAll('.clock, .button, .note');
    morph.set(rest, { y: 24, opacity: 0 }, 0).to(rest, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: 'power2.out' }, 0.65);
  };

  // The panel is invisible until the footer is there, so tabbing into it brings the footer up
  const reveal = () => { if (!panel.classList.contains('open')) footer.scrollIntoView({ block: 'end' }); };
  panel.addEventListener('focusin', reveal);

  ScrollTrigger.create({
    trigger: footer, start: 'top 45%', end: 'bottom bottom',
    onEnter: () => {
      if (!morph) build();
      morph.play().time(Math.max(morph.time(), 0.001)); // render now, or the open state shows for one frame
    },
    onLeaveBack: () => morph?.reverse(),
    onRefresh: (self) => {
      close();
      root.style.setProperty('--panel', `${panel.offsetHeight}px`);
      if (self.progress > 0) { build(); morph.progress(1); }
    },
  });
  return () => { panel.removeEventListener('focusin', reveal); close(); nav.classList.remove('wide'); root.classList.remove('morphs'); };
}
