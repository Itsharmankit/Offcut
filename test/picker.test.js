import test from 'node:test';
import assert from 'node:assert/strict';
import { orderLink } from '../src/picker.js';

test('the order email holds the choices, safely encoded', () => {
  const { order, href } = orderLink('mailto:a@example.com', 'A2', 'Black & white 1%', 1);
  assert.equal(order, '1 copy, A2, Black & white 1%');
  const url = new URL(href);
  assert.equal(url.pathname, 'a@example.com');
  assert.ok(!url.search.includes('+')); // mail apps show a plus sign as it is
  assert.equal(url.searchParams.get('subject'), `Print order: ${order}`);
  assert.ok(url.searchParams.get('body').includes(order));
  assert.ok(orderLink('mailto:a@example.com', 'A3', 'Coated', 2).order.startsWith('2 copies'));
});
