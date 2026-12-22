const DEPTH = 1200; // perspective distance
const RAD = Math.PI / 180;

// Points of an arc, in degrees, y pointing down
const arc = (x, y, r, from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = (from + ((to - from) * i) / steps) * RAD;
  return [x + r * Math.cos(a), y + r * Math.sin(a)];
});
// Outlines in a 2x2 cell, clockwise. Same shapes as the classes in style.css
const OUTLINES = {
  sq: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
  tri: [[-1, -1], [1, -1], [-1, 1]],
  dia: [[0, -1], [1, 0], [0, 1], [-1, 0]],
  circ: arc(0, 0, 1, 0, 360, 32),
  quarter: [[-1, -1], ...arc(-1, -1, 2, 0, 90, 12)],
  leaf: [...arc(1, 1, 2, 180, 270, 12), ...arc(-1, -1, 2, 0, 90, 12)],
  arch: [...arc(0, 0, 1, 180, 360, 16), [1, 1], [-1, 1]],
};

// How far a flat shape's right and down directions reach along x, y and z once it is turned
function axes({ rx, ry, turn }) {
  const [sx, cx, sy, cy, sz, cz] = [rx, ry, turn].flatMap((a) => [Math.sin(a * RAD), Math.cos(a * RAD)]);
  return [[cz * cy, cz * sx * sy - sz * cx], [sz * cy, sz * sx * sy + cz * cx], [-sy, sx * cy]];
}

// Largest scale at which a turned shape, seen in perspective, still fits a slot of width x height
export function fitScale(pose, width, height) {
  const [w, h, d] = axes(pose).map(([a, b]) => Math.abs(a) + Math.abs(b));
  const near = DEPTH / (DEPTH - (d * pose.size) / 2); // perspective enlarges the nearest corner most
  return Math.min(width / (pose.size * w * near), height / (pose.size * h * near));
}

// Screen position of points on a shape
export function project(pose, points) {
  const half = (pose.size / 2) * pose.scale, turned = axes(pose);
  return points.map(([u, v]) => {
    const [a, b, c] = turned.map(([right, down]) => (right * u + down * v) * half);
    const near = DEPTH / (DEPTH - c);
    return [pose.x + a * near, pose.y + b * near];
  });
}

const area = (points) => points.reduce((sum, [x, y], i) => {
  const [nx, ny] = points[(i + 1) % points.length];
  return sum + x * ny - nx * y;
}, 0);

// Soft shadows under the hero shapes, on one canvas behind them.
// Returns paint(poses, lift), with paint.destroy()
export function createShadows(hero, shapes) {
  const canvas = Object.assign(document.createElement('canvas'), { className: 'shadows', ariaHidden: 'true' });
  const c = canvas.getContext('2d');
  const outlines = shapes.map((el) => OUTLINES[el.classList[0]]);
  hero.prepend(canvas);

  // lift: how high the shapes float, 0 to 1. Shadows move away and get softer with it
  const paint = (poses, lift) => {
    canvas.width = hero.clientWidth; // also clears it. Blurred anyway, so no need for more pixels
    canvas.height = hero.clientHeight;
    canvas.style.filter = `blur(${poses[0].size * (0.03 + 0.07 * lift)}px)`;
    // One path for all, so shadows never darken each other
    c.beginPath();
    poses.forEach((pose, i) => {
      const away = pose.size * pose.scale * (0.05 + (0.2 + pose.depth * 0.5) * lift); // nearer shapes throw it further
      const cast = project(pose, outlines[i]);
      if (area(cast) < 0) cast.reverse();
      cast.forEach(([x, y], n) => (n ? c.lineTo(x + away * 0.6, y + away) : c.moveTo(x + away * 0.6, y + away)));
      c.closePath();
    });
    c.fillStyle = '#1b123052';
    c.fill();
  };
  paint.destroy = () => canvas.remove();
  return paint;
}
