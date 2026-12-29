import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../js/squeezes.js';

test('every kegel is short, starts ready, ends relaxed, and rests between squeezes', () => {
  assert.equal(new Set(K.KEGELS.map(k => k.id)).size, 8); assert.equal(K.KEGELS[0].id, 'daily');
  for (const x of K.KEGELS) for (const days of [0, 20, 400]) {
    const l = K.steps(x, days); assert.ok(l.total <= 11.5 * 60 && l.total >= 100, `${x.id} ${l.total}`); assert.equal(l[0].k, 'Get ready'); if (x.id !== 'letgo') assert.equal(l.at(-1).e, 0, x.id);
    l.forEach((s, i) => { if (i) assert.equal(s.t, l[i - 1].t + l[i - 1].d); }); assert.ok(K.line(x, days).length < 90, K.line(x, days)); assert.ok(l.every(s => s.e >= 0 && s.e <= 1 && s.d > 0));
    if (x.id !== 'letgo') { const on = l.filter(s => s.e >= 1).reduce((n, s) => n + s.d, 0), off = l.filter(s => !s.e).reduce((n, s) => n + s.d, 0); assert.ok(off >= on, x.id); }
  }
});
test('the daily set holds both slow and quick, and slow holds grow to ten seconds', () => {
  const d = K.steps(K.K_BY_ID.daily, 0); assert.equal(d.filter(s => s.k === 'Squeeze' && s.d === 5).length, 10); assert.equal(d.filter(s => s.k === 'Squeeze' && s.d === 1).length, 10); assert.equal(d.filter(s => s.k === 'Half effort').length, 3);
  assert.deepEqual([0, 6, 7, 35, 900].map(K.holdFor), [5, 5, 6, 10, 10]); assert.equal(K.line(K.K_BY_ID.slow, 0), '3 sets of 10: squeeze 5 seconds, relax 5');
});
