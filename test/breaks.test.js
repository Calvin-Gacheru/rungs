import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/breaks.js';
import { swapIn } from '../js/habits.js';
import { stamp, blank, merge } from '../js/sync.js';
import { clean } from '../js/logic.js';
import { DEFAULTS } from '../js/store.js';
const N = new Date(2026, 11, 27, 12).getTime(), D = B.DAY, br = (o = {}) => ({ id: 1, name: 'Soda', icon: 'nodrink', start: N - 20 * D, why: '', cost: 0, slips: {}, urges: {}, ...o });

test('time free runs from the last slip, and the best run is remembered', () => {
  assert.deepEqual([B.free(br(), N).days, B.free(br(), N).best, B.free(br(), N).next], [20, 20, 30]);
  const f = B.free(br({ slips: { [N - 5 * D]: 'stress', [N - 4 * D]: 'stress', [N - 3 * D]: 0 }, cost: 700 }), N);
  assert.deepEqual([f.days, f.best, f.next, f.last, f.slips, f.top, f.kept], [4, 15, 7, 3, 2, 'stress', 400]); assert.ok(f.part > .24 && f.part < .26);
  assert.equal(B.free(br({ start: N + D }), N).days, 0); assert.equal(B.free(br({ start: N - 4000 * D }), N).next, 7300); assert.equal(B.free(br({ slips: { [N - 30 * D]: 'other' } }), N).days, 20);
  assert.deepEqual([B.span(5e5), B.span(36e5), B.span(D), B.span(3 * D)], ['Just started', '1 hour', '1 day', '3 days']);
});
test('strange data is repaired or dropped, and survives a save', () => {
  const r = B.cleanBreaks({ breaks: [null, { id: 1, name: 'x' }, br({ icon: 'zz', cost: -4, slips: { a: 'stress', [N]: 'constructor', [N + 1]: 0 }, why: 5 }), br()], breaksGone: ['q', 7] });
  assert.equal(r.breaks.length, 1); assert.deepEqual([r.breaks[0].icon, r.breaks[0].cost, r.breaks[0].why, r.breaks[0].slips], ['stop', 0, '', { [N]: 'other', [N + 1]: 0 }]); assert.deepEqual(r.breaksGone, [7]);
  const c = clean({ sessions: [], breaks: [br({ slips: { [N]: 'bored' } })] }, DEFAULTS); assert.deepEqual(clean(JSON.parse(JSON.stringify(c)), DEFAULTS), c); assert.equal(c.breaks.length, 1);
});
const check = raw => clean(raw, DEFAULTS), device = l => { const d = { s: { ...structuredClone(DEFAULTS), setup: true, breaks: structuredClone(l) }, m: blank() }; stamp(d.s, d.m, 1); return d; };
const cloud = () => { const c = { prof: null, writes: 0, sync(d) { stamp(d.s, d.m, 2); const r = merge(d.s, d.m, [], structuredClone(c.prof), true, check); if (r.pushProfile && (!c.prof || r.pushProfile.up >= c.prof.up)) { c.prof = structuredClone(r.pushProfile); c.writes++; } d.s = r.state; d.m = r.meta; return r; } }; return c; };
test('slips logged on two devices both count, one taken back stays gone, and syncing settles', () => {
  const a = device([br()]), b = device([br()]), c = cloud(); c.sync(a); c.sync(b);
  a.s.breaks[0].slips[N - D] = 'stress'; stamp(a.s, a.m, 100); b.s.breaks[0].slips[N - 2 * D] = 'bored'; b.s.breaks[0].urges[N] = 1; stamp(b.s, b.m, 200); c.sync(b); c.sync(a); c.sync(b);
  for (const d of [a, b]) { assert.equal(B.slipsOf(d.s.breaks[0]).length, 2); assert.equal(B.free(d.s.breaks[0], N).urges, 1); }
  a.s.breaks[0].slips[N - D] = 0; stamp(a.s, a.m, 300); b.s.breaks[0].name = 'Fizzy drinks'; stamp(b.s, b.m, 400); c.sync(a); c.sync(b); c.sync(a);
  for (const d of [a, b]) { assert.equal(B.slipsOf(d.s.breaks[0]).length, 1); assert.equal(d.s.breaks[0].name, 'Fizzy drinks'); }
  const n = c.writes; c.sync(a); c.sync(b); assert.equal(c.writes, n);
});
test('deleting, erasing, undoing and an older app all behave', () => {
  const a = device([br()]), b = device([br()]), c = cloud(); c.sync(a); c.sync(b);
  const { breaks, breaksGone, ...old } = c.prof.data; c.prof = { up: 50, data: old }; c.sync(a); assert.equal(a.s.breaks.length, 1); assert.equal(c.prof.data.breaks.length, 1); c.sync(b);
  const was = a.s; a.s = swapIn({ ...structuredClone(DEFAULTS), setup: true }, 1000, was); stamp(a.s, a.m, 1000); c.sync(a); c.sync(b); assert.equal(b.s.breaks.length, 0);
  a.s = swapIn(was, 2000, a.s); stamp(a.s, a.m, 2000); c.sync(a); c.sync(b); assert.equal(b.s.breaks.length, 1);
  a.s.breaksGone = [...a.s.breaksGone, a.s.breaks[0].id]; a.s.breaks = []; stamp(a.s, a.m, 3000); c.sync(a); c.sync(b); assert.equal(b.s.breaks.length, 0);
});
test('people who never use it see no change when the app updates', () => { const s = { ...structuredClone(DEFAULTS), setup: true }, { breaks, breaksGone, ...before } = s, m = blank(); stamp(before, m, 1); assert.equal(stamp(s, m, 500), false); });
