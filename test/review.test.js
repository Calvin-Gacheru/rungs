import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/review.js';
import * as L from '../js/logic.js';
import { EXERCISES } from '../js/exercises.js';
const levels = { push: 'pushup', pull: 'pullup', row: 'table-row', legs: 'squat', abs: 'plank' };
const at = (d, h, ex) => ({ id: d, start: new Date(2026, 11, d, h).getTime(), ex });

test('wall time follows the person’s time zone', () => {
  const t = Date.UTC(2026, 11, 27, 21, 30); // half past midnight on the 28th in Nairobi
  const d = new Date(R.wallTime(t, 'Africa/Nairobi'));
  assert.deepEqual([d.getDate(), d.getHours(), d.getMinutes()], [28, 0, 30]);
});
test('review shows today, the week and Sunday’s next goals', () => {
  const ss = [at(16, 9, [{ id: 'pushup', sets: [10, 10] }]), at(23, 9, [{ id: 'pushup', sets: [11] }]), at(27, 9, [{ id: 'plank', sets: [40] }])];
  const r = R.build(ss, levels, new Date(2026, 11, 27, 20).getTime());
  assert.equal(R.subject(r), 'Today: abs 40 s held');
  assert.equal(r.areas[0].week, '11 reps'); assert.equal(r.areas[0].goal, '22 reps'); assert.equal(r.areas[0].pct, 50);
  assert.deepEqual(r.next, [['Push-ups', '13 reps'], ['Abs', '44 s held']]);
  assert.match(R.text(r), /Next week’s goals/); assert.doesNotMatch(R.html(r, 'https://x/'), /undefined|NaN|null/);
});
test('a day off and an empty history both read well', () => {
  const r = R.build([], levels, new Date(2026, 11, 23, 20).getTime());
  assert.equal(R.subject(r), 'No workout logged today'); assert.match(R.html(r, 'https://x/'), /Nothing logged yet/); assert.equal(r.next, null);
});
test('exercises from a newer version of the app are skipped, not fatal', () => {
  const r = R.build([at(23, 9, [{ id: 'burpee-from-v2', sets: [9] }, { id: 'pushup', sets: [5] }]), at(23, 10, [{ id: 'nope', sets: [1] }])], levels, new Date(2026, 11, 23, 20).getTime());
  assert.equal(R.subject(r), 'Today: push-ups 5 reps');
});
test('the email function’s bundled copy matches the app', async () => {
  const B = await import('../supabase/functions/evening-review/lib.js');
  const ss = [at(16, 9, [{ id: 'pushup', sets: [10, 10] }, { id: 'split-squat', sets: [8] }]), at(27, 9, [{ id: 'plank', sets: [40] }])], now = new Date(2026, 11, 27, 20).getTime();
  assert.equal(B.html(B.build(ss, levels, now), 'x'), R.html(R.build(ss, levels, now), 'x'));
  const me = { settings: { bar: true, kit: ['chair', 'table', 'wall'], rest: 45 }, coach: { push: 20, pull: 12, squat: 40 } }, a = R.build(ss, levels, now, [], me); assert.equal(B.html(B.build(ss, levels, now, [], me), 'x'), R.html(a, 'x')); assert.ok(a.areas.every((x, i) => i > 3 || x.goal) && a.next.length === 4);
});

const day = (d, ex, o = {}) => { const start = new Date(2026, 11, d, 9).getTime(); return { id: d, start, end: start + (o.mins || 0) * 6e4, ex, ...o }; };
const sum = (...ss) => L.totals(ss, 0, Infinity);
test('dips count as push, floor back work as pull, and mobility is left out', () => {
  const t = sum(day(23, [{ id: 'bent-dip', sets: [10] }, { id: 'prone-y', sets: [8] }, { id: 'pushup', sets: [5] }, ...EXERCISES.filter(e => e.group === 'mobility').map(e => ({ id: e.id, sets: [30] }))]));
  assert.equal(t.push.reps, 15); assert.equal(t.pull.reps, 8); assert.equal(Object.values(t).reduce((n, a) => n + a.sets, 0), 3);
});
test('conditioning is in minutes, and timed push-ups are never counted as reps', () => {
  const c = [{ id: 'burpee', sets: [40, 40], by: 'sec' }, { id: 'pushup', sets: [40, 40], by: 'sec' }];
  let t = sum(day(23, c, { focus: 'cardio', mode: 'circuit', mins: 20 })); assert.equal(t.cardio.mins, 20); assert.equal(t.push.reps, 0); assert.equal(t.push.timed, 0);
  t = sum(day(23, c, { focus: 'full', mode: 'circuit', mins: 20 })); assert.equal(t.cardio.mins, 1); assert.equal(t.push.timed, 80); // 80 seconds of burpees
  t = sum(day(24, [], { focus: 'walk', mode: 'walk', mins: 40 })); assert.equal(t.cardio.mins, 40);
  const g = L.goals([day(16, [], { mode: 'walk', mins: 40 })], new Date(2026, 11, 21).getTime(), levels); assert.equal(g.cardio.mins, 44);
  const r = R.build([day(23, [], { focus: 'walk', mode: 'walk', mins: 40 })], levels, new Date(2026, 11, 23, 20).getTime()); assert.equal(R.subject(r), 'Today: conditioning 40 minutes');
});
test('a stretching day reads as training, not as a day off', () => {
  const r = R.build([day(23, [{ id: EXERCISES.find(e => e.group === 'mobility').id, sets: [30], by: 'sec' }])], levels, new Date(2026, 11, 23, 20).getTime());
  assert.equal(R.subject(r), 'Today: mobility work'); assert.match(R.text(r), /Mobility work/); assert.doesNotMatch(R.html(r, 'x'), /undefined|NaN/);
});
test('no exercise can crash the review, in the app or in the email copy', async () => {
  const B = await import('../supabase/functions/evening-review/lib.js'), now = new Date(2026, 11, 27, 20).getTime();
  for (const e of EXERCISES) for (const by of [undefined, 'sec', 'rep']) for (const focus of ['full', 'cardio']) {
    const x = { id: e.id, sets: [10, 8], ...(by && { by }) }, ss = [day(16, [x], { focus, mins: 10 }), day(27, [x], { focus, mins: 10 })], h = R.html(R.build(ss, levels, now), 'x');
    assert.doesNotMatch(h + R.text(R.build(ss, undefined, now)), /undefined|NaN|null/, e.id); assert.equal(B.html(B.build(ss, levels, now), 'x'), h, e.id);
  }
});
