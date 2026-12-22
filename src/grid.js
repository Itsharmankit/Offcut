import gsap from 'gsap';

export const CELL = 40; // keep equal to --cell in style.css
export const COLORS = ['#ff5a36', '#2f4bff', '#ffb800', '#8fd6b4'];

// Same input, same "random" number, so a cell keeps its colour and timing
export const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function fit(canvas) {
  const dpr = Math.min(devicePixelRatio, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  return { c, w, h };
}

// Lights up background grid cells under the mouse, and in rings from ripple()
export function createGrid(canvas, signal) {
  const cells = new Map(); // "col,row" in page coordinates -> brightness 0..1
  const ripples = new Set();
  let running = false;

  const light = (col, row, amount) => {
    const key = `${col},${row}`;
    cells.set(key, Math.min(1, Math.max(cells.get(key) ?? 0, amount)));
  };

  function frame(time, delta) {
    const { c, w, h } = fit(canvas);
    const top = scrollY;
    const first = Math.floor(top / CELL), last = Math.ceil((top + h) / CELL);

    for (const ring of ripples) {
      ring.r += delta * 1.1;
      if (ring.r > ring.max) ripples.delete(ring);
      for (let row = first; row < last; row++) {
        for (let col = 0; col < w / CELL; col++) {
          const away = Math.abs(Math.hypot((col + 0.5) * CELL - ring.x, (row + 0.5) * CELL - ring.y) - ring.r);
          if (away < CELL && hash(col, row) > 0.45) light(col, row, 0.9 * (1 - ring.r / ring.max));
        }
      }
    }

    const fade = Math.exp(-delta / 380);
    c.lineWidth = 2;
    for (const [key, value] of cells) {
      if (value < 0.02) { cells.delete(key); continue; }
      cells.set(key, value * fade);
      const [col, row] = key.split(',').map(Number);
      if (row < first || row >= last) continue;
      const x = col * CELL, y = row * CELL - top, mid = CELL / 2;
      c.globalAlpha = value * 0.45;
      c.fillStyle = COLORS[Math.floor(hash(row, col) * COLORS.length)];
      c.fillRect(x + 1, y + 1, CELL - 1, CELL - 1);
      c.globalAlpha = value;
      c.strokeStyle = '#fff';
      c.beginPath();
      c.moveTo(x + mid, y + mid - 6); c.lineTo(x + mid, y + mid + 6);
      c.moveTo(x + mid - 6, y + mid); c.lineTo(x + mid + 6, y + mid);
      c.stroke();
    }
    // Sleep when nothing is lit
    if (!cells.size && !ripples.size) { gsap.ticker.remove(frame); running = false; }
  }
  const wake = () => { if (!running) { running = true; gsap.ticker.add(frame); } };

  const ripple = (x, y) => {
    ripples.add({ x, y: y + scrollY, r: 0, max: Math.max(innerWidth, innerHeight) * 0.8 });
    wake();
  };

  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const col = Math.floor(e.clientX / CELL), row = Math.floor((e.clientY + scrollY) / CELL);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) light(col, row, 1);
        else if (Math.random() < 0.12) light(col + dx, row + dy, 0.6);
      }
    }
    wake();
  }, { signal, passive: true });
  addEventListener('click', (e) => e.detail && ripple(e.clientX, e.clientY), { signal });
  signal.addEventListener('abort', () => { gsap.ticker.remove(frame); fit(canvas); });

  return { ripple };
}

// Returns draw(p, up): fills the canvas with growing square cells, p = 0 empty, p = 1 solid.
// Cells sit on the page's background grid. up = true empties the bottom rows first.
// Elements in clipped are cut to exactly the same squares
export function createDissolve(canvas, color, clipped = []) {
  const size = CELL * 3;
  let last = [-1, false];
  const draw = (p, up = false, force = false) => {
    if (p === last[0] && !force) return;
    last = [p, up];
    const { c, w, h } = fit(canvas);
    c.fillStyle = color;
    if (p <= 0 || p >= 1) {
      if (p >= 1) c.fillRect(0, 0, w, h);
      for (const el of clipped) el.style.clipPath = p >= 1 ? 'none' : 'path("M0 0")';
      return;
    }
    const dpr = Math.min(devicePixelRatio, 2);
    const snap = (n) => Math.round(n * dpr) / dpr; // whole screen pixels, so every edge is sharp
    const pageTop = Math.round(canvas.getBoundingClientRect().top + scrollY);
    const shift = -(pageTop % size);
    const cols = Math.ceil(w / size), rows = Math.ceil((h - shift) / size);
    const squares = [];
    for (let row = 0; row < rows; row++) {
      // Cells on the top or bottom edge use only their visible part, so none is sliced flat
      const from = Math.max(0, row * size + shift), to = Math.min(h, (row + 1) * size + shift);
      for (let col = 0; col < cols; col++) {
        const order = up ? (row + 1) / rows : 1 - row / rows;
        const start = 0.6 * (0.45 * order + 0.55 * hash(col, row));
        const grown = gsap.utils.clamp(0, 1, (p - start) / 0.4);
        if (grown < 0.01) continue;
        const gapX = (size * (1 - grown)) / 2, gapY = ((to - from) * (1 - grown)) / 2;
        const x = snap(col * size + gapX), y = snap(from + gapY);
        const right = snap((col + 1) * size - gapX), bottom = snap(to - gapY);
        c.fillRect(x, y, right - x, bottom - y);
        squares.push([x, y, right - x, bottom - y]);
      }
    }
    for (const el of clipped) {
      const left = el.offsetLeft, top = el.offsetTop;
      const path = squares.map(([x, y, w, h]) => `M${x - left} ${y - top}h${w}v${h}h${-w}z`).join('');
      el.style.clipPath = `path("${path || 'M0 0'}")`;
    }
  };
  const observer = new ResizeObserver(() => draw(Math.max(last[0], 0), last[1], true));
  observer.observe(canvas);
  draw.destroy = () => { observer.disconnect(); for (const el of clipped) el.style.clipPath = ''; };
  return draw;
}
