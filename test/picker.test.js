import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, describe, orderLink, priceOf, toCopies } from '../src/picker.js';

const poster = { product: 'Poster', size: 'A2', paper: 'Uncoated', pages: '16', copies: 100 };

test('the order email holds the choices, safely encoded', () => {
  const order = '1 poster, A2, Black & white 1%';
  const { href } = orderLink('mailto:a@example.com', order, 'Price shown: £17', 'Poster');
  const url = new URL(href);
  assert.equal(url.pathname, 'a@example.com');
  assert.ok(!url.search.includes('+')); // mail apps show a plus sign as it is
  assert.equal(url.searchParams.get('subject'), `Print order: ${order}`);
  assert.ok(url.searchParams.get('body').includes(`${order}\nPrice shown: £17`));
});

test('the order is described per product', () => {
  assert.equal(describe({ ...poster, copies: 1 }, '140 gsm'), '1 poster, A2, Uncoated 140 gsm');
  assert.equal(describe({ ...poster, product: 'Zine', size: 'A5' }, '140 gsm'), '100 zines, A5, 16 pages, Uncoated 140 gsm');
  assert.equal(describe({ ...poster, product: 'Packaging', size: 'Box' }, '140 gsm'), '100 boxes, Uncoated 140 gsm');
});

test('prices: setup plus every copy, and a quote for packaging', () => {
  assert.equal(priceOf(poster), 255); // 15 + 100 x 2.40
  assert.equal(priceOf({ ...poster, product: 'Zine', size: 'A5' }), 126); // 30 + 100 x 16 x 0.06
  assert.equal(priceOf({ ...poster, product: 'Packaging', size: 'Box' }), null);
  for (const paper of ['Newsprint', 'Uncoated', 'Recycled', 'Coated', 'Cotton', 'Black card']) {
    for (const product of ['Poster', 'Zine']) for (const [size] of PRODUCTS[product].sizes) assert.ok(priceOf({ ...poster, product, size, paper }) > 0);
  }
});

test('copies stay a whole number from 1 to 500', () => {
  assert.deepEqual(['120', '0', '-4', '9999', '2.6', 'x'].map(toCopies), [120, 1, 1, 500, 3, 1]);
});
