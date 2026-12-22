import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Thin draggable scrollbar that replaces the browser's own. Returns a cleanup function
export function createScrollbar(lenis) {
  const bar = Object.assign(document.createElement('div'), { className: 'scrollbar', ariaHidden: 'true' });
  const thumb = document.createElement('i');
  bar.append(thumb);
  document.body.append(bar);
  document.documentElement.classList.add('own-scrollbar');

  let size = 0, room = 0, grab = null, idle;
  const update = () => {
    thumb.style.transform = `translateY(${lenis.progress * room}px)`;
    bar.classList.add('busy');
    clearTimeout(idle);
    idle = setTimeout(() => bar.classList.remove('busy'), 900);
  };
  const measure = () => {
    const track = bar.clientHeight;
    size = Math.max(48, (track * innerHeight) / (lenis.limit + innerHeight));
    room = track - size;
    thumb.style.height = `${size}px`;
    update();
  };
  const move = (e, immediate) => lenis.scrollTo(((e.clientY - bar.getBoundingClientRect().top - grab) / room) * lenis.limit, { immediate });

  bar.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault(); // no text selection while dragging
    const onThumb = e.target === thumb;
    grab = onThumb ? e.clientY - thumb.getBoundingClientRect().top : size / 2;
    if (!onThumb) { move(e, false); grab = null; return; }
    bar.setPointerCapture(e.pointerId);
    bar.classList.add('held');
  });
  bar.addEventListener('pointermove', (e) => grab !== null && move(e, true));
  bar.addEventListener('lostpointercapture', () => { grab = null; bar.classList.remove('held'); });

  lenis.on('scroll', update);
  ScrollTrigger.addEventListener('refresh', measure);
  measure();
  return () => {
    clearTimeout(idle);
    ScrollTrigger.removeEventListener('refresh', measure);
    document.documentElement.classList.remove('own-scrollbar');
    bar.remove();
  };
}
