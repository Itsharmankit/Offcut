import test from 'node:test';
import assert from 'node:assert/strict';
import { step } from '../src/toss.js';

test('thrown shapes never overlap each other or leave the area, and come to rest', () => {
  let gap = Infinity, out = 0;
  const edge = (x, y, w, h) => ({ x, y, w, h, fixed: true, edge: true });
  const walls = [edge(-500, 800, 1800, 500), edge(-500, -500, 1800, 500), edge(-500, -500, 500, 1800), edge(800, -500, 500, 1800), { x: 250, y: 200, w: 300, h: 80, fixed: true }];
  const boxes = Array.from({ length: 13 }, (_, i) => ({ x: (i % 10) * 80, y: i < 10 ? 726 : 646, w: 74, h: 74, vx: 0, vy: 0, held: null }));
  const measure = () => {
    boxes.forEach((a, i) => {
      out = Math.max(out, -a.x, -a.y, a.x + a.w - 800, a.y + a.h - 800);
      for (const b of [...boxes.slice(i + 1), walls[4]]) gap = Math.min(gap, Math.max(b.x - a.x - a.w, a.x - b.x - b.w, b.y - a.y - a.h, a.y - b.y - b.h));
    });
  };
  for (let round = 0; round < 60; round++) {
    const box = boxes[Math.floor(Math.random() * boxes.length)];
    for (let i = 0; i < 40; i++) {
      box.held = { x: Math.random() * 900 - 50, y: Math.random() * 900 - 50 };
      for (let n = 0; n < 5; n++) { step(boxes, walls, 0.006); measure(); }
    }
    box.held = null; // let go at full speed
    for (let i = 0; i < 60; i++) { step(boxes, walls, 0.006); measure(); }
  }
  let moving = true;
  for (let i = 0; i < 2000 && moving; i++) moving = step(boxes, walls, 0.006);
  assert.ok(gap > 5.9, `shapes came within ${gap}px of each other`);
  assert.ok(out < 0.1, `a shape left the area by ${out}px`);
  assert.equal(moving, false, 'the shapes never came to rest');
});
