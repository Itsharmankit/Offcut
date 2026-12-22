import gsap from 'gsap';

const GAP = 6; // px always left between two shapes
const GRAVITY = 2600, FASTEST = 2600; // px per second

// Moves a box along one axis, only as far as there is free space. That is why boxes can never overlap
function shift(box, axis, distance, all) {
  const [at, length, acrossAt, across, speed] = axis === 'x' ? ['x', 'w', 'y', 'h', 'vx'] : ['y', 'h', 'x', 'w', 'vy'];
  let room = Math.abs(distance), hit = null;
  for (const other of all) {
    if (other === box) continue;
    const gap = other.edge ? 0 : GAP;
    if (box[acrossAt] + box[across] + gap <= other[acrossAt] + 0.01 || other[acrossAt] + other[across] + gap <= box[acrossAt] + 0.01) continue;
    const free = distance > 0 ? other[at] - gap - box[at] - box[length] : box[at] - other[at] - other[length] - gap;
    if (free < -1 || free >= room) continue; // behind, or too far to matter
    room = Math.max(0, free);
    hit = other;
  }
  box[at] += Math.sign(distance) * room;
  if (!hit) return;
  if (hit.fixed || hit.held) { box[speed] = Math.abs(box[speed]) < 90 ? 0 : box[speed] * -0.35; return; }
  // Two loose boxes share their speed, with a little bounce. A held one just pushes
  const mean = (box[speed] + hit[speed]) / 2, bounce = ((box[speed] - hit[speed]) / 2) * 0.3;
  hit[speed] = box.held ? box[speed] : mean + bounce;
  if (!box.held) box[speed] = mean - bounce;
}

// One moment of the game. boxes: {x, y, w, h, vx, vy, held: {x, y} | null}, walls: {x, y, w, h, fixed}
// Returns true while something moves
export function step(boxes, walls, dt) {
  const all = [...boxes, ...walls];
  let moving = false;
  boxes.sort((a, b) => b.y - a.y); // lowest first, so a pile settles from the floor up
  for (const box of boxes) {
    const { x, y } = box;
    if (box.held) {
      box.vx = (box.held.x - x) * 16;
      box.vy = (box.held.y - y) * 16;
    } else {
      box.vy += GRAVITY * dt;
      box.vx *= Math.abs(box.vy) < 60 ? 0.93 : 0.998; // slides to a stop on the ground
    }
    box.vx = Math.max(-FASTEST, Math.min(FASTEST, box.vx));
    box.vy = Math.max(-FASTEST, Math.min(FASTEST, box.vy));
    shift(box, 'y', box.vy * dt, all);
    shift(box, 'x', box.vx * dt, all);
    if (box.held || Math.abs(box.x - x) + Math.abs(box.y - y) > 0.02) moving = true;
  }
  return moving;
}

// The shapes at the end can be picked up and thrown. The heading and the button are in the way too.
// drop: the entrance animation, finished early when somebody grabs a shape
export function createToss(section, pile, drop, signal) {
  let boxes = null, walls, held = null, still = 0;

  const start = () => {
    drop.progress(1);
    const area = section.getBoundingClientRect();
    const place = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - area.left, y: r.top - area.top, w: r.width, h: r.height }; };
    boxes = [...pile.children].filter((el) => el.offsetWidth && !el.matches('.gap'))
      .map((el) => ({ el, ...place(el), vx: 0, vy: 0, held: null, turn: 0 }));
    for (const box of boxes) { box.homeX = box.x; box.homeY = box.y; }
    const words = section.querySelectorAll('h2 > *');
    const edge = (x, y, w, h) => ({ x, y, w, h, fixed: true, edge: true });
    walls = [
      ...[...words, section.querySelector('.button')].map((el) => ({ ...place(el), fixed: true })),
      edge(-500, area.height, area.width + 1000, 500), edge(-500, -500, area.width + 1000, 500),
      edge(-500, -500, 500, area.height + 1000), edge(area.width, -500, 500, area.height + 1000),
    ];
  };
  const reset = () => {
    gsap.ticker.remove(frame);
    boxes?.forEach(({ el }) => { el.style.translate = el.style.rotate = ''; });
    boxes = held = null;
  };
  function frame(time, delta) {
    const steps = Math.min(8, Math.max(1, Math.ceil(delta / 6)));
    let moving = false;
    for (let i = 0; i < steps; i++) moving = step(boxes, walls, Math.min(delta, 48) / steps / 1000) || moving;
    for (const box of boxes) box.el.style.translate = `${box.x - box.homeX}px ${box.y - box.homeY}px`;
    still = moving ? 0 : still + 1;
    if (still > 20) gsap.ticker.remove(frame);
  }

  const point = (e) => {
    const area = section.getBoundingClientRect();
    return { x: e.clientX - area.left, y: e.clientY - area.top };
  };
  pile.addEventListener('pointerdown', (e) => {
    if (e.button || !e.target.matches('i:not(.gap)')) return;
    if (!boxes) start();
    held = boxes.find(({ el }) => el === e.target);
    if (!held) return;
    const { x, y } = point(e);
    held.grab = { x: x - held.x, y: y - held.y };
    held.held = { x: held.x, y: held.y };
    pile.setPointerCapture(e.pointerId);
    still = 0;
    gsap.ticker.remove(frame);
    gsap.ticker.add(frame);
  }, { signal });
  pile.addEventListener('pointermove', (e) => {
    if (!held) return;
    const { x, y } = point(e);
    held.held = { x: x - held.grab.x, y: y - held.grab.y };
  }, { signal });
  pile.addEventListener('lostpointercapture', () => {
    if (!held) return;
    const box = held;
    box.held = held = null;
    if (Math.hypot(box.vx, box.vy) < 500) return;
    // Thrown: half a turn, smaller while it turns so its corners stay inside its box
    const from = `${box.turn}deg`, to = `${(box.turn += 180)}deg`;
    box.el.style.rotate = to;
    box.el.animate([
      { rotate: from, scale: 1 }, { rotate: from, scale: 0.68, offset: 0.2 }, { rotate: to, scale: 0.68, offset: 0.8 }, { rotate: to, scale: 1 },
    ], { duration: 600, easing: 'ease-in-out' });
  }, { signal });
  addEventListener('resize', reset, { signal });
  return reset;
}
