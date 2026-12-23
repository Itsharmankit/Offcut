import gsap from 'gsap';
import { fitScale } from './shadow.js';

const GAP = 6; // px always left between two shapes
const MENU = 76; // px from the top of the screen to below the menu

// Every shape owns a slot that grows with the scroll. Slots never overlap, and a shape
// is scaled down whenever its turned outline would leave its slot, so shapes never touch
// ahead: elements above the shapes. They rise with the top row's slot, so no shape reaches them
// paint: draws their shadows, see shadow.js
export function scatter(shapes, ahead, signal, paint) {
  const { random } = gsap.utils;
  const scroll = { p: 0 };
  const states = shapes.map((el) => ({
    el, pop: 0, turn: 0, turns: 0, drift: random(0, 0.6),
    depth: random(-0.2, 0.14), spinX: random(-70, 70), spinY: random(-70, 70),
  }));
  let size, band, lift;

  const measure = () => {
    const box = shapes[0].parentElement;
    const cols = Math.round(box.offsetWidth / shapes[0].offsetWidth);
    size = box.offsetWidth / cols;
    const rows = Math.round(box.offsetHeight / size);
    band = 440 / rows;
    lift = 60 + (rows - 1 + 0.6 + 0.2) * band; // top row, largest drift, plus half its slot's growth
    for (const s of states) {
      s.column = Math.round((s.el.offsetLeft - box.offsetLeft) / size) - (cols - 1) / 2;
      s.above = rows - 1 - Math.round((s.el.offsetTop - box.offsetTop) / size);
      s.homeX = box.offsetLeft + box.offsetWidth / 2 + s.column * size;
      s.homeY = box.offsetTop + (rows - s.above - 0.5) * size;
    }
  };
  const render = () => {
    const { p } = scroll;
    for (const el of ahead) el.style.transform = `translateY(${-lift * p}px)`;
    // Slots: columns move apart evenly, rows by a band minus the largest drift
    const slotX = size * (1 + 0.35 * p) - GAP, slotY = size + band * 0.4 * p - GAP;
    const poses = states.map((s) => {
      const rx = s.spinX * p, ry = s.spinY * p;
      const x = s.column * size * 0.35 * p, y = -p * (60 + (s.above + s.drift) * band);
      const pose = { x: s.homeX + x, y: s.homeY + y, size, rx, ry, turn: s.turn, depth: s.depth };
      // Shapes shrink away just below the menu, so they never touch it
      const room = gsap.utils.clamp(0, 1, (pose.y - size / 2 - scrollY - MENU) / size);
      pose.scale = Math.max(0, Math.min(s.pop * (1 + s.depth * p), fitScale(pose, slotX, slotY))) * room;
      s.el.style.transform = `translate(${x}px, ${y}px) perspective(1200px) rotateZ(${s.turn}deg) rotateY(${ry}deg) rotateX(${rx}deg) scale(${pose.scale})`;
      // Paper turned away from the light gets a little darker
      s.el.style.setProperty('--shade', 0.2 * (1 - Math.abs(Math.cos((rx * Math.PI) / 180) * Math.cos((ry * Math.PI) / 180))));
      return pose;
    });
    paint(poses, p);
  };

  measure();
  render();
  gsap.to(states, { pop: 1, duration: 0.7, delay: 0.4, ease: 'back.out(1.4)', stagger: { amount: 0.6, from: 'random' }, onUpdate: render });
  gsap.to(scroll, {
    p: 1, ease: 'none', onUpdate: render,
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.5, onRefresh: () => { measure(); render(); } },
  });

  // A shape makes a quarter turn when the pointer passes over it
  let last = '';
  shapes[0].parentElement.addEventListener('pointerover', ({ target, clientX, clientY }) => {
    const s = states.find(({ el }) => el === target);
    const at = `${clientX},${clientY}`;
    if (!s || at === last) return; // a still pointer would retrigger as the shape resizes under it
    last = at;
    s.turns += 90;
    gsap.to(s, { turn: s.turns, duration: 0.6, ease: 'back.out(2)', overwrite: 'auto', onUpdate: render });
  }, { signal });

  return () => [...shapes, ...ahead].forEach((el) => { el.removeAttribute('style'); });
}
