import { posters, loadFont, drawPoster, W, H } from './art.js';

// The poster shown on each paper
const ART = { newsprint: 'Fix your bike', uncoated: 'High tide', recycled: 'Slow radio', coated: 'Kite day', cotton: 'Fruit market', black: 'Night bus' };

// Name, millimetres, and height compared with A0
const SIZES = [['A3', '297 × 420 mm', 0.354], ['A2', '420 × 594 mm', 0.5], ['A1', '594 × 841 mm', 0.707], ['A0', '841 × 1189 mm', 1]];

// Subject and text of the order email
export function orderLink(address, size, paper, copies) {
  const order = `${copies} ${copies === 1 ? 'copy' : 'copies'}, ${size}, ${paper}`;
  const body = `Hello,\n\nI would like to print:\n${order}\n\nMy name:\nI need it by:\n`;
  return { order, href: `${address}?subject=${encodeURIComponent(`Print order: ${order}`)}&body=${encodeURIComponent(body)}` };
}

// Build your print: a sheet that follows the choices, and an email with them filled in.
// The papers are read from the tiles, so there is one list to keep
export function initPicker(section, tiles, address) {
  const form = section.querySelector('form');
  const sample = section.querySelector('.sample');
  const papers = [...tiles].map((tile) => ({
    look: tile.classList[2], name: tile.querySelector('h3').textContent, weight: tile.querySelector('.gsm').textContent,
  }));
  const options = (name, labels, chosen) => labels.map((label, i) => `<label><input type="radio" name="${name}" value="${i}"${i === chosen ? ' checked' : ''}><span>${label}</span></label>`).join('');
  form.querySelector('.sizes').innerHTML = options('size', SIZES.map(([name]) => name), 1);
  form.querySelector('.papers').innerHTML = options('paper', papers.map(({ name }) => name), 1);

  // Each poster is drawn the first time its paper is chosen
  const prints = {};
  const print = (look) => {
    if (!prints[look]) {
      const canvas = prints[look] = Object.assign(document.createElement('canvas'), { width: W, height: H });
      loadFont().then(() => drawPoster(canvas, posters.find(({ name }) => name === ART[look])));
    }
    return prints[look];
  };

  const update = () => {
    const [size, millimetres, scale] = SIZES[form.elements.size.value];
    const paper = papers[form.elements.paper.value];
    const copies = Number(form.elements.copies.value);
    const { order, href } = orderLink(address, size, `${paper.name} ${paper.weight}`, copies);
    sample.className = `sample ${paper.look}`;
    sample.style.setProperty('--size', scale);
    sample.dataset.sheets = copies < 2 ? 0 : copies < 150 ? 1 : 2; // the edges of the sheets below
    if (sample.firstChild !== print(paper.look)) sample.replaceChildren(print(paper.look));
    section.querySelector('.table b').textContent = size;
    section.querySelector('.millimetres').textContent = millimetres;
    form.querySelector('.copies').textContent = copies;
    form.querySelector('output').textContent = order;
    section.querySelector('.button').href = href;
  };
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  update();
}
