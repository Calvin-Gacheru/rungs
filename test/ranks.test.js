import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/ranks.js';
import { EXERCISES, MUSCLES } from '../js/exercises.js';
import { dayKey } from '../js/logic.js';

const D = 864e5, mon = new Date(2026, 11, 28, 18).getTime();
const w = (ex, o = {}) => ({ id: 1, start: mon, end: mon + 6e5, mode: 'sets', ex: Object.entries(ex).map(([id, sets]) => ({ id, sets })), ...o });

test('every strength exercise is ranked, and every muscle can be', () => {
  const all = EXERCISES.filter(e => !['mobility', 'cardio'].includes(e.group)), missing = all.filter(e => e.id !== 'scap-pull' && R.ranks([w({ [e.id]: [10] })]).muscles[e.main[0]] === null);
  assert.deepEqual(missing.map(e => e.id), []); const r = R.ranks(all.map(e => w({ [e.id]: [10] }))); assert.deepEqual(Object.keys(MUSCLES).filter(m => r.muscles[m] === null), []);
});
test('a rank comes from the best set or the best workout, and harder versions count for more', () => {
  const push = ex => R.ranks([w(ex)]).lifts.push;
  assert.equal(R.nameOf(push({ pushup: [20] })), 'Ledge I'); assert.equal(R.nameOf(push({ pushup: Array(8).fill(10) })), 'Ledge I'); assert.equal(R.nameOf(push({ pushup: [5] })), 'Ground II');
  assert.ok(push({ 'archer-pushup': [6] }) > push({ pushup: [20] })); assert.ok(push({ 'knee-pushup': [20] }) < push({ pushup: [20] }));
  assert.equal(R.nameOf(push({ pushup: Array(10).fill(50) })), 'Orbit'); assert.equal(R.next('push', 7), null);
  assert.equal(R.ranks([w({ 'calf-raise': [200] })]).lifts.legs, null);
});
test('the next step says exactly what reaches it', () => {
  for (const [k, id] of [['push', 'pushup'], ['pull', 'pullup'], ['legs', 'squat'], ['core', 'plank']]) for (let s = .05; s < 7; s += .11) {
    const n = R.next(k, s), [a, b] = n.how.match(/\d+/g).map(Number), got = ex => R.step(R.ranks([w(ex)]).lifts[k]);
    assert.equal(got({ [id]: [a] }) >= R.step(s) + 1, true, `${k} ${s} ${n.how}`); if (b === undefined) assert.ok(s > 3 && k !== 'core'); else assert.ok(got({ [id]: [Math.floor(b / 9) * 1, ...Array(8).fill(Math.floor(b / 9)), b % 9].filter(Boolean) }) >= R.step(s) + 1, `${k} ${s} ${n.how}`);
    assert.equal(R.nameOf((R.step(s) + 1) / 3 + 1e-9), n.name);
  }
});
test('typed-in workouts and timed cardio don’t count, the test does, and a rank never drops', () => {
  assert.equal(R.ranks([w({ pushup: [90] }, { mode: undefined })]).all, null); assert.equal(R.ranks([w({}, { ex: [{ id: 'jump-squat', sets: [30], by: 'sec' }] })]).all, null);
  assert.ok(R.ranks([w({}, { mode: 'test', ex: [{ id: 'squat', sets: [40], by: 'rep' }] })]).lifts.legs >= 2);
  const a = R.ranks([w({ pushup: [30] })]), b = R.ranks([w({ pushup: [30] }), w({ pushup: [5] })]); assert.deepEqual(a, b); assert.deepEqual(R.climbed(a, b), []);
});
test('climbing lists new ranks before small steps, and the whole rank is the middle of the four', () => {
  const a = R.ranks([w({ pushup: [20], pullup: [9], squat: [40], plank: [60] })]); assert.equal(a.all, 2); const b = R.ranks([w({ pushup: [33], pullup: [11], squat: [40], plank: [60] })]), c = R.climbed(a, b);
  assert.deepEqual(c.map(x => [x.k, x.rank]), [['push', true], ['all', false], ['pull', false]].filter(x => c.some(y => y.k === x[0]))); assert.equal(c[0].k, 'push');
});
test('the day streak forgives a rest day and Sundays, but not a plain miss', () => {
  const s = l => l.map(d => ({ start: mon + d * D })), k = d => ({ d: dayKey(mon + d * D), why: 'busy' }), f = (l, skips, now = 0) => R.dayStreak(s(l), skips, mon + now * D, dayKey);
  assert.deepEqual(f([-2, -1, 0]), { n: 3, best: 3, today: true }); assert.deepEqual(f([-2, -1]), { n: 2, best: 2, today: false }); assert.equal(f([-3, -2]).n, 2); assert.equal(f([-3, -2], [], 1).n, 0); assert.equal(f([-3, -2, 0]).best, 3); assert.equal(f([-4, -2]).best, 1); assert.equal(f([-3, -2]).best, 2);
  assert.equal(f([-3, -1, 0], [k(-2)]).n, 3); assert.equal(f([-3, -1, 0], [k(-2)]).best, 3); assert.equal(f([-1], [k(0)]).n, 1); assert.equal(f([], []).n, 0); assert.equal(f([0, 0]).n, 1);
});
