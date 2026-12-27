import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/review.js';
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
});
