import test from 'node:test';
import assert from 'node:assert/strict';
import { figure, hasPose } from '../js/figure.js';
import { EXERCISES } from '../js/exercises.js';

test('every exercise draws cleanly, still and moving', () => {
  for (const e of EXERCISES) for (const move of [false, true]) {
    assert.ok(hasPose(e.id), e.id);
    assert.doesNotMatch(figure(e.id, { move }), /NaN|undefined|Infinity|#ID/, e.id);
  }
});
test('gradients never clash between figures, and every one used exists', () => {
  const html = EXERCISES.map(e => figure(e.id, { move: true })).join('');
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]), have = new Set(ids);
  assert.equal(have.size, ids.length);
  for (const m of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(have.has(m[1]), m[1]);
});
