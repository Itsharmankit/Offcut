import test from 'node:test';
import assert from 'node:assert/strict';
import gsap from 'gsap';
import { scatter } from '../src/shapes.js';
import { project } from '../src/shadow.js';

console.warn = () => {}; // GSAP misses ScrollTrigger here, so the test moves the scroll itself

const SIZE = 100;
const MENU = 76; // px, bottom of the menu
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

// Outline on screen of one shape
function outline(pose) {
  const points = project(pose, CORNERS), xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

for (const [cols, rows] of [[12, 3], [6, 6]]) {
  test(`hero shapes never touch each other, the trim line or the menu, ${cols} columns`, () => {
    let gap = Infinity, trimGap = Infinity, menuGap = Infinity, time = gsap.ticker.time;
    for (let run = 0; run < 15; run++) { // the spin and drift are random
      let hover, poses;
      // Every other run the page scrolls under the menu, the rest keep the shapes far below it at full size
      const top = run % 2 ? 500 : 2000;
      globalThis.scrollY = 0;
      const box = { offsetLeft: 0, offsetTop: top, offsetWidth: cols * SIZE, offsetHeight: rows * SIZE, addEventListener: (_, fn) => { hover = fn; } };
      const shapes = Array.from({ length: cols * rows }, (_, i) => ({
        style: { setProperty() {} }, parentElement: box, offsetWidth: SIZE, offsetLeft: (i % cols) * SIZE, offsetTop: top + Math.floor(i / cols) * SIZE,
      }));
      const trim = { style: {} };
      scatter(shapes, [trim], new AbortController().signal, (drawn) => { poses = drawn; });
      const scroll = gsap.globalTimeline.getChildren().find((tween) => tween.vars.p === 1).pause();
      for (let step = 0; step < 75; step++) { // the shapes appear first, then the page scrolls
        scroll.progress(Math.min(1, Math.max(0, (step - 30) / 40)));
        if (run % 2) globalThis.scrollY = scroll.progress() * (top + rows * SIZE);
        gsap.updateRoot(time += 0.04);
        if (step % 5 === 0) shapes.forEach((target, i) => i % 3 || hover({ target, clientX: i, clientY: step }));
        const boxes = poses.map(outline);
        const line = Number(trim.style.transform.match(/-?[\d.]+/)[0]);
        boxes.forEach((a, i) => {
          trimGap = Math.min(trimGap, a.top - top - line);
          if (poses[i].scale > 0) menuGap = Math.min(menuGap, a.top - scrollY - MENU);
          for (const b of boxes.slice(i + 1)) {
            gap = Math.min(gap, Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom));
          }
        });
      }
      gsap.globalTimeline.clear();
    }
    assert.ok(gap > 5.99, `shapes came within ${gap}px of each other`);
    assert.ok(trimGap > 0, `a shape came within ${trimGap}px of the trim line`);
    assert.ok(menuGap >= 0, `a shape came within ${menuGap}px of the menu`);
  });
}
