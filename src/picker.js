import { posters, loadFont, drawPoster, W, H } from './art.js';

// Example prices in pounds, change them here. `setup` is added once per order.
// Sizes: name, millimetres, size of the preview, price of one poster or one zine page
export const PRODUCTS = {
  Poster: {
    legend: 'Size', setup: 15, ready: '5 working days', file: 'PDF with 3 mm extra on every side, or a rough sketch',
    sizes: [['A3', '297 × 420 mm', 0.354, 1.2], ['A2', '420 × 594 mm', 0.5, 2.4], ['A1', '594 × 841 mm', 0.707, 4.8], ['A0', '841 × 1189 mm', 1, 9.6]],
  },
  Zine: {
    legend: 'Size', setup: 30, ready: '8 working days', file: 'PDF with single pages in order, the cover first',
    sizes: [['A6', '105 × 148 mm', 0.354, 0.04], ['A5', '148 × 210 mm', 0.5, 0.06], ['A4', '210 × 297 mm', 0.707, 0.1]],
  },
  // Made to size, so there is no fixed price
  Packaging: {
    legend: 'Type', ready: '10 working days', file: 'The size of what goes inside, and your artwork as a PDF',
    sizes: [['Box', 'Cut to your size', 0.8], ['Sleeve', 'Cut to your size', 0.8], ['Label', 'Cut to your size', 0.8]],
  },
};
const PAPER_COST = { Newsprint: 0.7, Uncoated: 1, Recycled: 1.1, Coated: 1.2, Cotton: 2, 'Black card': 1.8 };
const PAGES = ['8', '16', '24', '32', '48'];
const MAX = 500;
const START = { product: 'Poster', size: 'A2', paper: 'Uncoated', pages: '16', copies: 100, art: 'High tide' };

// Flat templates for the preview: outline, then folds
const TEMPLATES = {
  Box: ['M36 14H64V42H92V70H64V126H36V70H8V42H36Z', 'M36 42H64V70H36ZM36 98H64'],
  Sleeve: ['M8 45H92V95H8Z', 'M29 45V95M50 45V95M71 45V95'],
  Label: ['M26 40H74Q80 40 80 46V94Q80 100 74 100H26Q20 100 20 94V46Q20 40 26 40Z', ''],
};

const sizeOf = ({ product, size }) => PRODUCTS[product].sizes.find(([name]) => name === size);
export const toCopies = (value) => Math.min(MAX, Math.max(1, Math.round(Number(value)) || 1));

// Whole pounds, or null when it needs a quote
export function priceOf(choice) {
  const { setup } = PRODUCTS[choice.product], unit = sizeOf(choice)[3];
  if (!unit) return null;
  const sheets = choice.product === 'Zine' ? Number(choice.pages) : 1;
  return Math.round(setup + unit * sheets * PAPER_COST[choice.paper] * choice.copies);
}

export function describe({ product, size, paper, pages, copies }, weight) {
  const thing = product === 'Packaging' ? size.toLowerCase() : product.toLowerCase();
  const many = copies === 1 ? thing : thing === 'box' ? 'boxes' : `${thing}s`;
  return [`${copies} ${many}`, product !== 'Packaging' && size, product === 'Zine' && `${pages} pages`, `${paper} ${weight}`].filter(Boolean).join(', ');
}

// Subject and text of the order email
export function orderLink(address, order, price, product) {
  const body = `Hello,\n\nI would like to print:\n${order}\n${price}\n\n${product === 'Packaging' ? 'Size of what goes inside:\n' : ''}My name:\nI need it by:\n`;
  return { body, href: `${address}?subject=${encodeURIComponent(`Print order: ${order}`)}&body=${encodeURIComponent(body)}` };
}

// Build your print: a sheet that follows the choices, and an email with them filled in.
// The papers are read from the tiles, so there is one list to keep
export function initPicker(section, tiles, address) {
  const form = section.querySelector('form');
  const sample = section.querySelector('.sample');
  const said = form.querySelector('.said');
  const papers = Object.fromEntries([...tiles].map((tile) => [tile.querySelector('h3').textContent, {
    look: tile.dataset.look, weight: tile.querySelector('.gsm').textContent,
  }]));
  const options = (place, name, labels) => {
    form.querySelector(place).innerHTML = labels.map((label) => `<label><input type="radio" name="${name}" value="${label}"><span>${label}</span></label>`).join('');
  };
  options('.products', 'product', Object.keys(PRODUCTS));
  options('.papers', 'paper', Object.keys(papers));
  options('.pages', 'pages', PAGES);

  // Each picture is made the first time it is needed
  const pictures = {};
  const picture = ({ product, size, art }) => {
    const key = product === 'Packaging' ? size : art;
    if (!pictures[key]) {
      if (product === 'Packaging') {
        const [cut, fold] = TEMPLATES[size];
        pictures[key] = document.createRange().createContextualFragment(`<svg viewBox="0 0 100 141"><path class="cut" d="${cut}"/><path class="fold" d="${fold}"/></svg>`).firstChild;
      } else {
        const canvas = pictures[key] = Object.assign(document.createElement('canvas'), { width: W, height: H });
        loadFont().then(() => drawPoster(canvas, posters.find(({ name }) => name === key)));
      }
    }
    return pictures[key];
  };

  let choice = {}, order;

  // Shows a choice in the form, the preview and the email
  const show = (next) => {
    const { sizes, legend, ready, file } = PRODUCTS[next.product];
    if (next.product !== choice.product) {
      options('.sizes', 'size', sizes.map(([name]) => name));
      form.querySelector('.size-name').textContent = legend;
      form.querySelector('.for-zine').hidden = next.product !== 'Zine';
    }
    if (!sizeOf(next)) next.size = sizes[next.product === 'Packaging' ? 0 : 1][0];
    choice = next;
    for (const name of ['product', 'size', 'paper', 'pages']) form.elements[name].value = choice[name];
    if (document.activeElement !== form.elements.copies) form.elements.copies.value = choice.copies; // leave a half-typed number alone
    form.elements.slide.value = choice.copies;

    const { look, weight } = papers[choice.paper];
    const [size, millimetres, scale] = sizeOf(choice);
    const pounds = priceOf(choice);
    const total = pounds === null ? 'We send you a quote' : `£${pounds.toLocaleString('en-GB')}`;
    const each = pounds === null ? '' : `, £${(pounds / choice.copies).toFixed(2)} each`;
    const text = describe(choice, weight);
    const link = orderLink(address, text, pounds === null ? 'Please send me a quote.' : `Price shown: ${total}, before delivery`, choice.product);
    order = link.body;
    form.querySelector('.button').href = link.href;
    form.querySelector('output').textContent = text;
    form.querySelector('.price').textContent = pounds === null ? total : `${total}${each}, before delivery`;
    form.querySelector('.ready').textContent = `${ready} after you approve the proof`;
    form.querySelector('.file').textContent = file;
    said.textContent = '';

    sample.className = `sample ${look} ${choice.product.toLowerCase()}`;
    sample.style.setProperty('--size', scale);
    sample.dataset.sheets = choice.copies < 2 ? 0 : choice.copies < 150 ? 1 : 2; // the edges of the sheets below
    const image = picture(choice);
    if (sample.firstChild !== image) sample.replaceChildren(image);
    section.querySelector('.table b').textContent = size;
    section.querySelector('.millimetres').textContent = millimetres;
    section.querySelector('.total').textContent = pounds === null ? 'Quote' : total;
    try { sessionStorage.order = JSON.stringify(choice); } catch { /* storage is blocked: the order is just not kept */ }
  };

  form.addEventListener('input', ({ target }) => {
    const { product, size, paper, pages, copies, slide } = form.elements;
    if (target === copies && !copies.value) return; // emptied to type a new number
    show({ ...choice, product: product.value, size: size.value, paper: paper.value, pages: pages.value, copies: toCopies((target === slide ? slide : copies).value) });
  });
  form.elements.copies.addEventListener('blur', () => { form.elements.copies.value = choice.copies; });
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-step]');
    if (button) show({ ...choice, copies: toCopies(choice.copies + Number(button.dataset.step)) });
  });
  form.querySelector('.copy').addEventListener('click', async () => {
    const to = address.replace('mailto:', '');
    try {
      await navigator.clipboard.writeText(`To: ${to}\n\n${order}`);
      said.textContent = `Copied. Paste it into a message to ${to}.`;
    } catch {
      said.textContent = `Your browser blocked copying. Please write to ${to}.`;
    }
  });

  // "Print like this" and "Use this paper" elsewhere on the page fill in the form
  document.addEventListener('click', ({ target }) => {
    const link = target.closest('.use');
    if (!link) return;
    const tile = link.closest('.tile');
    if (tile) show({ ...choice, paper: tile.querySelector('h3').textContent });
    else {
      const { name, facts: [size, paper, run] } = posters.find((poster) => poster.name === link.dataset.print);
      show({ ...choice, product: 'Poster', size, paper: paper.split(',')[0], copies: parseInt(run), art: name });
    }
  });

  let saved;
  try { saved = JSON.parse(sessionStorage.order); } catch { /* nothing kept */ }
  const known = saved && PRODUCTS[saved.product] && papers[saved.paper] && PAGES.includes(saved.pages) && posters.some(({ name }) => name === saved.art);
  show(known ? { ...saved, copies: toCopies(saved.copies) } : { ...START });
}
