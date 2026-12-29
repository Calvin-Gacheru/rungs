import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../js/challenges.js';
import * as C from '../js/coach.js';
import * as T from '../js/timers.js';
import { BY_ID } from '../js/exercises.js';
import { usable, clean } from '../js/logic.js';
import { DEFAULTS } from '../js/store.js';

const D = 864e5, mon = new Date(2026, 11, 28, 18).getTime(), full = { bar: true, kit: ['chair', 'table', 'wall', 'door', 'towel', 'blocks'] }, bare = { bar: false, kit: [] };
const save = (w, t, k = 1) => ({ id: t, start: t, end: t + 6e5, src: w.src, mode: w.mode, focus: 'full', ex: w.mode === 'sets' ? w.items.map(i => ({ id: i.id, sets: (i.per || Array(i.sets).fill(i.target)).slice(0, Math.ceil(i.sets * k)) })) : w.items.map(i => ({ id: i.id, by: 'sec', sets: Array(w.spec.rounds).fill(w.spec.work) })) });
test('every challenge uses real exercises, once each a day, and only what someone has', () => {
  for (const s of [full, bare]) { for (const x of H.MONTHS) for (let l = 0; l < 3; l++) for (const n of H.WORKDAYS) { const ids = H.day(x, l, n, s).items.map(i => i.id); assert.ok(ids.every(id => BY_ID[id]) && new Set(ids).size === ids.length, `${x.id} ${l} ${n} ${ids}`); if (s === full) assert.ok(ids.every(id => usable(BY_ID[id], s) || id === 'skipping'), ids); }
    for (const x of H.ONCE) x.levels.forEach((_, l) => { const w = H.once(x, l, s); assert.ok(w.items.every(i => BY_ID[i.id]), x.id); assert.equal(new Set(w.items.map(i => i.id)).size, w.items.length, x.id); }); }
  assert.equal(new Set(Object.keys(H.C_BY_ID)).size, H.MONTHS.length + H.ONCE.length);
});
test('thirty days hold 23 workouts, each level is harder than the last, and the end is harder than the start', () => {
  assert.equal(H.WORKDAYS.length, 23); assert.equal(H.WORKDAYS.at(-1), 30); assert.equal(H.day(H.MONTHS[0], 0, 4), null);
  const len = w => (w.mode === 'sets' ? C.minutes(w) : T.total(T.segments(w.mode, w.items, w.spec)) / 60), sum = w => (w.mode === 'sets' ? w.items.reduce((a, i) => a + i.sets * i.target, 0) : w.spec.work * w.spec.rounds);
  for (const x of H.MONTHS) for (let l = 0; l < 3; l++) { const k = x.levels[l].length, a = H.day(x, l, 1), b = H.day(x, l, H.WORKDAYS[Math.floor(22 / k) * k]); assert.ok(sum(b) > sum(a) * 1.15, `${x.id} ${l} ${sum(a)} ${sum(b)}`); for (const n of H.WORKDAYS) { const m = len(H.day(x, l, n)); assert.ok(m >= 1 && m <= 32, `${x.id} ${l} ${n} ${m}`); } }
});
test('days open one at a time, rest days are real, and being late never resets anything', () => {
  const x = H.MONTHS[0], run = { id: 'm-abs', level: 1, from: mon - 1 }, l = [], at = (d, k = 1) => l.push(save(H.day(x, 1, k), mon + d * D)), p = d => H.progress(run, l, C.dayKey?.(mon + d * D) ?? new Date(mon + d * D).toLocaleDateString('en-CA'));
  assert.deepEqual([p(0).next, p(0).ready], [1, true]); at(0, 1); assert.deepEqual([p(0).next, p(0).ready, p(1).ready], [2, false, true]); at(1, 2); at(2, 3);
  assert.deepEqual([p(3).next, p(3).ready, p(4).ready, p(20).ready], [5, false, true, true]); assert.equal(p(20).count, 3);
  assert.equal(H.progress({ ...run, from: mon + D }, l, '2027-01-20').done[1], undefined); // started again
  for (const n of H.WORKDAYS.slice(3)) at(n, n); assert.ok(p(40).over);
});
test('stopping early doesn’t tick a day, and changing level keeps the days', () => {
  const x = H.MONTHS[0]; assert.ok(!H.dayDone(save(H.day(x, 1, 1), mon, .3))); assert.ok(H.dayDone(save(H.day(x, 1, 1), mon)));
  assert.equal(H.progress({ id: 'm-abs', level: 2, from: 0 }, [save(H.day(x, 0, 1), mon)], '2026-12-30').next, 2);
});
test('scores: rounds, times and bests, only for finished tries', () => {
  const o = k => H.C_BY_ID[`o-${k}`], h = o('hundred'), w = H.once(h, 2); assert.equal(w.items[0].per.reduce((a, b) => a + b), 100);
  assert.equal(H.score(save(w, mon)), 600); assert.equal(H.score(save(w, mon, .5)), null); assert.equal(H.score({ ...save(w, mon), src: 'day:1' }), null);
  const m = H.once(o('maxpush'), 0, full, 31); assert.equal(m.items[0].target, 31); assert.equal(H.score({ src: m.src, ex: [{ id: 'pushup', sets: [34] }] }), 34);
  const r = n => ({ id: n, start: mon, end: mon + 12e5, src: H.once(o('rounds'), 1).src, rounds: n, ex: [] }); assert.deepEqual(H.tries(o('rounds'), 1, [r(9), r(12)]), { n: 2, best: 12 }); assert.equal(H.tries(o('rounds'), 0, [r(9)]).n, 0);
  assert.deepEqual(H.tries(h, 2, [save(w, mon), { ...save(w, mon), end: mon + 5e5 }]), { n: 2, best: 500 }); assert.deepEqual(H.once(o('countdown'), 1).items[0].per, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
});
test('challenges never move the coach’s plan, and don’t count as the day’s workout', () => {
  const set = { sessions: [], settings: { ...full, rest: 45 }, coach: null }, extra = H.MONTHS.flatMap(x => [1, 2, 3].map(n => save(H.day(x, 2, n), mon - (4 - n) * D))), more = { ...set, sessions: extra };
  for (let d = 0; d < 6; d++) assert.deepEqual(C.main(more, mon + d * D).items.filter(i => !i.per).map(i => [i.id, i.id === 'squat' ? 0 : i.target]), C.main(set, mon + d * D).items.filter(i => !i.per).map(i => [i.id, i.id === 'squat' ? 0 : i.target]), d);
  assert.equal(C.status({ ...set, sessions: [save(H.day(H.MONTHS[0], 1, 1), mon - 36e5)] }, mon).next, 'main');
});
test('saved challenges are checked, and older copies see nothing new', () => {
  assert.equal(H.cleanRuns(undefined), null); assert.deepEqual(H.cleanRuns([{ id: 'm-abs', level: 1, from: 5, x: 1 }, { id: 'm-abs', level: 2, from: 6 }, { id: 'm-nope', level: 1, from: 5 }, { id: 'o-seven', level: 0, from: 5 }, { id: 'm-plank', level: 7, from: 5 }]), [{ id: 'm-abs', level: 1, from: 5 }]);
  assert.equal(clean({ ...structuredClone(DEFAULTS), sessions: [] }, DEFAULTS).challenges, null); assert.equal(H.parse('c:m-abs:3:1').day, 3); assert.equal(H.parse('c:x-abs:3:1'), null);
});
