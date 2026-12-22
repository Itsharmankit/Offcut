export const W = 1000, H = 1414; // drawing size of a poster, A-series ratio
const FONT = '"Bricolage Grotesque Variable", sans-serif';
const C = { paper: '#ece6f2', ink: '#1b1230', tomato: '#ff5a36', cobalt: '#2f4bff', marigold: '#ffb800', mint: '#8fd6b4' };

const circle = (c, x, y, r, color, from = 0, to = Math.PI * 2) => {
  c.fillStyle = color;
  c.beginPath(); c.arc(x, y, r, from, to); c.fill();
};
const text = (c, lines, color, y, size) => {
  c.fillStyle = color;
  c.font = `800 ${size}px ${FONT}`;
  c.letterSpacing = `${-0.04 * size}px`;
  lines.forEach((line, i) => c.fillText(line, 64, y + i * size * 0.92));
};
const small = (c, line, color, y) => {
  c.fillStyle = color;
  c.font = `600 40px ${FONT}`;
  c.letterSpacing = '0px';
  c.fillText(line, 70, y);
};

const line = (c, color, width, path, dash = []) => {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.setLineDash(dash);
  c.beginPath(); path(); c.stroke();
};
// Printed shading: dots on a slanted grid. size(x, y) gives each radius, 0 skips the dot
const halftone = (c, x, y, w, h, color, size) => {
  for (let row = 0; row * 11 < h; row++) {
    for (let px = x + (row % 2) * 11; px < x + w; px += 22) {
      const r = size(px, y + row * 11);
      if (r > 0.8) circle(c, px, y + row * 11, r, color);
    }
  }
};
const right = (c, lines, color, y) => {
  c.textAlign = 'right';
  c.fillStyle = color;
  c.font = `600 34px ${FONT}`;
  c.letterSpacing = '0px';
  lines.forEach((words, i) => c.fillText(words, W - 64, y + i * 42));
  c.textAlign = 'left';
};
// Tiny gaps in the ink, like real paper
const grain = (c) => {
  for (let i = 0; i < 7000; i++) {
    c.fillStyle = i % 2 ? '#ffffff24' : '#1b12301c';
    c.fillRect(Math.random() * W, Math.random() * H, 2.5, 2.5);
  }
};

// Replace these with your own artwork. To use an image: c.drawImage(img, 0, 0, W, H)
// facts: size, paper and run. The first three are the ones that peel
export const posters = [
  { bg: C.cobalt, name: 'High tide', facts: ['A2', 'Uncoated, 140 gsm', '120 copies'], draw(c) {
    circle(c, 730, 560, 190, C.marigold);
    halftone(c, 540, 400, 380, 360, C.tomato, (x, y) => (Math.hypot(x - 730, y - 560) < 180 ? (y - 480) / 26 : 0));
    line(c, C.ink, 6, () => [[610, 300], [690, 262]].forEach(([x, y]) => { // gulls
      c.moveTo(x - 34, y - 12); c.quadraticCurveTo(x - 14, y - 26, x, y); c.quadraticCurveTo(x + 14, y - 26, x + 34, y - 12);
    }));
    [C.mint, C.paper, C.tomato].forEach((color, row) => {
      const y = 800 + row * 125;
      for (let x = row % 2 ? 0 : -125; x < W + 125; x += 250) {
        circle(c, x + 125, y, 125, color, Math.PI, 0);
        line(c, C.ink, 5, () => [92, 60, 28].forEach((r) => { c.moveTo(x + 125 - r, y); c.arc(x + 125, y, r, Math.PI, 0); }));
      }
      if (row === 0) { // swimmer, half behind the next wave
        circle(c, 372, 792, 46, C.ink);
        circle(c, 372, 776, 47, C.tomato, Math.PI, 0);
        line(c, C.ink, 30, () => { c.moveTo(440, 850); c.quadraticCurveTo(500, 700, 590, 800); });
      }
      c.fillStyle = color;
      c.fillRect(0, y - 1, W, H);
    });
    halftone(c, 0, 1060, W, 200, C.ink, (x, y) => (y - 1060) / 45);
    text(c, ['High', 'tide'], C.paper, 230, 250);
    right(c, ['North steps', 'Bring a towel'], C.paper, 92);
    small(c, 'Open-water swimming, Sundays at seven', C.ink, 1340);
  } },
  { bg: C.ink, name: 'Night bus', facts: ['A1', 'Coated, 200 gsm', '40 copies'], draw(c) {
    for (let i = 0; i < 46; i++) circle(c, (i * 383) % W, 40 + ((i * 227) % 560), i % 5 ? 3 : 6, C.paper);
    circle(c, 720, 330, 190, C.marigold);
    halftone(c, 530, 150, 380, 370, C.tomato, (x, y) => (Math.hypot(x - 720, y - 330) < 180 ? (x - 760) / 20 : 0));
    circle(c, 640, 290, 170, C.ink);
    c.fillStyle = '#ffb80055'; // headlight
    c.beginPath(); c.moveTo(840, 940); c.lineTo(W, 860); c.lineTo(W, 1130); c.lineTo(840, 985); c.fill();
    c.fillStyle = C.tomato; c.beginPath(); c.roundRect(-80, 640, 930, 400, [0, 120, 30, 0]); c.fill();
    [40, 240, 440].forEach((x, i) => {
      c.save();
      c.beginPath(); c.rect(x, 710, 160, 150); c.clip();
      c.fillStyle = C.paper; c.fillRect(x, 710, 160, 150);
      circle(c, x + 80, 790, 34, [C.ink, C.cobalt, C.ink][i]); // passengers
      circle(c, x + 80, 890, 62, [C.marigold, C.ink, C.mint][i]);
      line(c, C.ink, 5, () => { c.moveTo(x, 742); c.lineTo(x + 160, 742); });
      c.restore();
    });
    c.fillStyle = C.mint; c.fillRect(640, 710, 210, 150);
    line(c, C.ink, 6, () => { c.moveTo(790, 852); c.lineTo(710, 772); }); // wiper
    c.fillStyle = C.ink; c.beginPath(); c.roundRect(640, 654, 130, 46, 8); c.fill();
    c.fillStyle = C.marigold; c.font = `800 36px ${FONT}`; c.letterSpacing = '1px'; c.fillText('N 27', 664, 690);
    line(c, C.paper, 8, () => { c.moveTo(0, 912); c.lineTo(790, 912); });
    circle(c, 822, 962, 20, C.marigold);
    [170, 660].forEach((x) => {
      circle(c, x, 1040, 90, C.cobalt); circle(c, x, 1040, 36, C.paper);
      line(c, C.paper, 5, () => c.arc(x, 1040, 66, 0, 7), [14, 20]);
    });
    line(c, C.paper, 10, () => { c.moveTo(30, 1200); c.lineTo(W, 1200); }, [90, 60]);
    text(c, ['Night', 'bus'], C.paper, 230, 210);
    small(c, 'Songs for the long way home', C.paper, 1340);
  } },
  { bg: C.marigold, name: 'Fruit market', facts: ['A3', 'Recycled, 170 gsm', '500 copies'], draw(c) {
    c.fillStyle = '#ffffff55'; // tablecloth
    for (let i = 0; i < 90; i++) if ((i + Math.floor(i / 10)) % 2) c.fillRect((i % 10) * 100, 450 + Math.floor(i / 10) * 100, 100, 100);
    [[250, 700], [750, 700], [250, 1080], [750, 1080]].forEach(([x, y], i) => {
      circle(c, x, y, 165, [C.tomato, C.ink, C.cobalt, C.tomato][i]);
      halftone(c, x - 165, y - 165, 330, 330, i === 1 ? C.cobalt : C.ink, (px, py) => (Math.hypot(px - x, py - y) < 156 ? (px - x + py - y) / 24 - 1 : 0));
      line(c, C.paper, 12, () => c.arc(x, y, 128, Math.PI * 1.02, Math.PI * 1.3)); // shine
      c.fillStyle = C.mint;
      c.beginPath(); c.moveTo(x, y - 90);
      c.quadraticCurveTo(x, y - 230, x + 140, y - 230);
      c.quadraticCurveTo(x + 140, y - 90, x, y - 90); c.fill();
      line(c, C.ink, 5, () => { c.moveTo(x, y - 90); c.lineTo(x + 108, y - 198); c.moveTo(x + 45, y - 135); c.lineTo(x + 92, y - 132); c.moveTo(x + 66, y - 156); c.lineTo(x + 63, y - 200); });
      c.save(); // sticker
      c.translate(x - 20, y + 30); c.rotate(-0.2);
      c.fillStyle = C.paper; c.beginPath(); c.ellipse(0, 0, 74, 46, 0, 0, 7); c.fill();
      line(c, C.ink, 4, () => c.ellipse(0, 0, 64, 37, 0, 0, 7));
      c.fillStyle = C.ink; c.textAlign = 'center'; c.font = `700 32px ${FONT}`; c.letterSpacing = '0px';
      c.fillText(['ripe', 'sweet', 'sour', 'local'][i], 0, 10);
      c.restore();
    });
    text(c, ['Fruit', 'market'], C.ink, 210, 220);
    right(c, ['Harbour car park', 'From eight'], C.ink, 92);
    small(c, 'Saturdays, until it runs out', C.ink, 1340);
  } },
  { bg: C.tomato, name: 'Slow radio', facts: ['A2', 'Recycled, 170 gsm', '80 copies'], draw(c) {
    line(c, C.ink, 12, () => { c.moveTo(700, 650); c.lineTo(850, 380); });
    circle(c, 850, 380, 24, C.marigold);
    line(c, C.paper, 12, () => [70, 120].forEach((r) => { c.moveTo(850 + r * Math.cos(-2.2), 380 + r * Math.sin(-2.2)); c.arc(850, 380, r, -2.2, -0.9); }));
    c.fillStyle = C.ink; c.beginPath(); c.roundRect(90, 640, 820, 560, 60); c.fill();
    circle(c, 340, 920, 200, C.paper);
    halftone(c, 140, 720, 400, 400, C.ink, (x, y) => (Math.hypot(x - 340, y - 920) < 186 ? 5 : 0));
    circle(c, 340, 920, 52, C.tomato);
    circle(c, 730, 830, 120, C.marigold);
    line(c, C.ink, 7, () => { for (let a = 0; a < 12; a++) { const x = Math.cos(a * 0.5236), y = Math.sin(a * 0.5236); c.moveTo(730 + x * 88, 830 + y * 88); c.lineTo(730 + x * 106, 830 + y * 106); } });
    line(c, C.tomato, 14, () => { c.moveTo(730, 830); c.lineTo(780, 772); });
    [C.mint, C.cobalt, C.paper].forEach((color, i) => circle(c, 640 + i * 90, 1070, 30, color));
    text(c, ['Slow', 'radio'], C.paper, 230, 220);
    small(c, 'One record a night, all the way through', C.paper, 1340);
  } },
  { bg: C.paper, name: 'Small plants', facts: ['A3', 'Uncoated, 140 gsm', '200 copies'], draw(c) {
    const leaf = (x, y, size, angle, color) => {
      c.save(); c.translate(x, y); c.rotate(angle);
      c.fillStyle = color; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-size * 0.5, -size * 0.6, 0, -size); c.quadraticCurveTo(size * 0.5, -size * 0.6, 0, 0); c.fill();
      line(c, C.ink, 4, () => { c.moveTo(0, 0); c.lineTo(0, -size * 0.75); });
      c.restore();
    };
    circle(c, 720, 420, 170, C.marigold);
    [-0.9, -0.45, 0, 0.45, 0.9].forEach((a, i) => leaf(210, 960, 290 - Math.abs(a) * 60, a, i % 2 ? C.mint : C.cobalt));
    [-0.7, 0, 0.7].forEach((a, i) => leaf(510, 1000, 330 - Math.abs(a) * 90, a, i % 2 ? C.tomato : C.mint));
    [-1.1, -0.55, 0, 0.55, 1.1].forEach((a, i) => leaf(800, 960, 220, a, i % 2 ? C.cobalt : C.mint));
    [[210, C.tomato], [510, C.marigold], [800, C.ink]].forEach(([x, color]) => {
      c.fillStyle = color; c.beginPath(); c.moveTo(x - 115, 960); c.lineTo(x + 115, 960); c.lineTo(x + 82, 1180); c.lineTo(x - 82, 1180); c.fill();
      c.fillStyle = C.paper; c.fillRect(x - 100, 1010, 200, 12);
    });
    c.fillStyle = C.ink; c.fillRect(0, 1180, W, 26);
    text(c, ['Small', 'plants'], C.ink, 230, 220);
    small(c, 'Swap a cutting, take a cutting', C.ink, 1340);
  } },
  { bg: C.mint, name: 'Kite day', facts: ['A1', 'Coated, 200 gsm', '60 copies'], draw(c) {
    [[640, 480, 190, C.tomato, C.marigold], [270, 760, 130, C.cobalt, C.paper], [780, 900, 105, C.ink, C.tomato]].forEach(([x, y, r, a, b]) => {
      line(c, C.ink, 5, () => { c.moveTo(x, y + r * 1.4); c.bezierCurveTo(x - 140, y + r * 2, x + 80, y + r * 2.4, 480, 1230); });
      [[-1, 0, a], [1, 0, b]].forEach(([side, , color]) => {
        c.fillStyle = color; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + side * r * 0.75, y); c.lineTo(x, y + r * 1.4); c.fill();
      });
      line(c, C.ink, 5, () => { c.moveTo(x - r * 0.75, y); c.lineTo(x + r * 0.75, y); c.moveTo(x, y - r); c.lineTo(x, y + r * 1.4); });
    });
    circle(c, 480, 2410, 1200, C.cobalt);
    circle(c, 480, 1225, 20, C.tomato);
    text(c, ['Kite', 'day'], C.ink, 230, 230);
    small(c, 'Top of the hill, if it blows', C.paper, 1340);
  } },
  { bg: C.cobalt, name: 'Chess club', facts: ['A2', 'Recycled, 170 gsm', '150 copies'], draw(c) {
    for (let i = 0; i < 10; i++) { c.fillStyle = (i + Math.floor(i / 5)) % 2 ? C.ink : C.paper; c.fillRect((i % 5) * 200, 860 + Math.floor(i / 5) * 200, 200, 200); }
    [[300, 1010, 1, C.tomato], [700, 1010, 1.35, C.marigold]].forEach(([x, y, s, color]) => {
      c.fillStyle = color;
      c.beginPath(); c.moveTo(x - 45 * s, y - 250 * s); c.lineTo(x + 45 * s, y - 250 * s); c.lineTo(x + 85 * s, y - 40 * s); c.lineTo(x - 85 * s, y - 40 * s); c.fill();
      c.beginPath(); c.roundRect(x - 110 * s, y - 50 * s, 220 * s, 50 * s, 14 * s); c.fill();
      c.beginPath(); c.roundRect(x - 75 * s, y - 275 * s, 150 * s, 30 * s, 12 * s); c.fill();
      circle(c, x, y - 320 * s, 68 * s, color);
      line(c, '#ffffffaa', 10, () => c.arc(x, y - 320 * s, 44 * s, 3.3, 4.4));
    });
    text(c, ['Chess', 'club'], C.paper, 230, 230);
    small(c, 'Beginners sit by the window', C.paper, 1340);
  } },
  { bg: C.marigold, name: 'Fix your bike', facts: ['A2', 'Newsprint, 55 gsm', '300 copies'], draw(c) {
    [[270, C.cobalt], [730, C.tomato]].forEach(([x, color]) => {
      circle(c, x, 960, 205, C.ink); circle(c, x, 960, 175, C.paper);
      line(c, C.ink, 4, () => { for (let a = 0; a < 16; a++) { c.moveTo(x, 960); c.lineTo(x + 175 * Math.cos(a * 0.3927), 960 + 175 * Math.sin(a * 0.3927)); } });
      circle(c, x, 960, 34, color);
    });
    line(c, C.tomato, 26, () => { c.moveTo(270, 960); c.lineTo(400, 700); c.lineTo(655, 700); c.lineTo(480, 960); c.lineTo(270, 960); c.moveTo(480, 960); c.lineTo(385, 660); c.moveTo(730, 960); c.lineTo(640, 630); });
    line(c, C.ink, 26, () => { c.moveTo(325, 650); c.lineTo(440, 650); c.moveTo(640, 630); c.lineTo(720, 600); });
    circle(c, 480, 960, 48, C.ink); circle(c, 480, 960, 18, C.marigold);
    text(c, ['Fix your', 'bike'], C.ink, 210, 200);
    small(c, 'Tools on the table, tea in the pot', C.ink, 1340);
  } },
];

export const loadFont = () => document.fonts.load(`800 100px ${FONT}`).catch(() => {});

// Draws a poster on a canvas, at whatever width the canvas has
export function drawPoster(canvas, { bg, draw }) {
  const c = canvas.getContext('2d');
  c.scale(canvas.width / W, canvas.width / W);
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  draw(c);
  grain(c);
}
