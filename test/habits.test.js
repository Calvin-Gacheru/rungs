import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../js/habits.js';
import * as R from '../js/review.js';
import { stamp, blank, merge } from '../js/sync.js';
import { clean } from '../js/logic.js';
import { DEFAULTS } from '../js/store.js';

const none = new Set(), T = '2026-12-27'; // a Sunday
const habit = (o = {}, days = []) => ({ id: 1, name: 'Water', icon: 'water', goal: 1, per: 7, log: Object.fromEntries(days.map(d => [d, o.goal || 1])), at: {}, ...o });
const back = (n, from = T) => Array.from({ length: n }, (_, i) => H.addDay(from, -i));

test('days and weeks step across months, years and clock changes', () => {
  assert.equal(H.addDay('2026-12-31', 1), '2027-01-01'); assert.equal(H.addDay('2028-03-01', -1), '2028-02-29'); assert.equal(H.addDay('2026-03-28', 2), '2026-03-30');
  assert.equal(H.monday(T), '2026-12-21'); assert.equal(H.monday('2026-12-21'), '2026-12-21');
});
test('a streak counts today once ticked, and today never breaks it early', () => {
  assert.equal(H.stats(habit({}, back(5)), T, none).streak, 5);
  assert.equal(H.stats(habit({}, back(4, '2026-12-26')), T, none).streak, 4);
  assert.equal(H.stats(habit({}, back(4, '2026-12-25')), T, none).streak, 0);
  assert.deepEqual(H.stats(habit({}, [...back(2), ...back(6, '2026-12-20')]), T, none), { unit: 'day', streak: 2, best: 6, total: 8 });
  assert.deepEqual(H.stats(habit(), T, none), { unit: 'day', streak: 0, best: 0, total: 0 });
});
test('a habit for a few days a week counts weeks, and this week can still be reached', () => {
  const h = habit({ per: 3 }, ['2026-12-07', '2026-12-09', '2026-12-13', '2026-12-14', '2026-12-16', '2026-12-18', '2026-12-22']);
  assert.deepEqual(H.stats(h, T, none), { unit: 'week', streak: 2, best: 2, total: 7 });
  assert.equal(H.inWeek(h, T, none), 1); assert.equal(H.isOpen(h, T, none), true);
  assert.equal(H.isOpen(habit({ per: 2 }, ['2026-12-21', '2026-12-22']), T, none), false);
});
test('several times a day is done only at the full count', () => {
  const h = habit({ goal: 8, log: { [T]: 7 } }); assert.equal(H.isDone(h, T, none), false); H.set(h, T, 8, 5); assert.equal(H.isDone(h, T, none), true);
});
test('a higher target keeps the days already done', () => {
  const h = H.retarget(habit({ goal: 6 }, back(3)), 8, T); assert.equal(H.stats(h, T, none).streak, 2); assert.equal(h.log[T], 6);
});
test('a saved workout ticks its habit, and deleting the workout unticks it', () => {
  const h = habit({ auto: 'workout' }), tr = H.trainedDays([{ start: new Date(2026, 11, 27, 23, 50).getTime() }]);
  assert.equal(H.isDone(h, T, tr), true); assert.equal(H.stats(h, T, tr).streak, 1); assert.equal(H.isDone(h, T, none), false); assert.equal(H.isDone(habit(), T, tr), false);
});
test('damaged or strange habits are repaired or dropped', () => {
  const r = H.cleanHabits({ habits: [null, { id: 1 }, { id: 2, name: '  Read  ', icon: 'x', goal: 0, per: 9, log: { [T]: 1, 'x': 3, '2026-12-26': -1, '2026-12-25': 'a' }, at: 4 }, { id: 2, name: 'Twin' }, { id: 3, name: 'Gone' }], habitsGone: [3, 'x'] });
  assert.deepEqual(r, { habits: [{ id: 2, name: 'Read', icon: 'check', goal: 1, per: 7, log: { [T]: 1 }, at: {} }], habitsGone: [3] });
  assert.deepEqual(H.cleanHabits(null), { habits: [], habitsGone: [] });
  const c = clean({ sessions: [], habits: [habit({}, [T])] }, DEFAULTS); assert.equal(c.habits[0].log[T], 1);
  assert.deepEqual(clean(JSON.parse(JSON.stringify(c)), DEFAULTS), c);
});

const check = raw => clean(raw, DEFAULTS), device = habits => { const d = { s: { ...structuredClone(DEFAULTS), setup: true, habits: structuredClone(habits) }, m: blank() }; stamp(d.s, d.m, 1); return d; };
const flip = v => (Array.isArray(v) ? v.map(flip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, flip(x)])) : v);
const cloud = () => { let prof = null, writes = 0; return { get prof() { return prof; }, set prof(p) { prof = p; }, get writes() { return writes; },
  sync(d, linked = true) { stamp(d.s, d.m, d.now || 2); const r = merge(d.s, d.m, [], flip(prof), linked, check); if (r.pushProfile && (!prof || r.pushProfile.up >= prof.up)) { prof = structuredClone(r.pushProfile); writes++; } d.s = r.state; d.m = r.meta; return r; } }; };
const tick = (d, id, k, n, now) => { H.set(d.s.habits.find(h => h.id === id), k, n, now); stamp(d.s, d.m, now); };

test('two devices ticking different habits offline keep every tick, then settle', () => {
  const two = [habit(), habit({ id: 2, name: 'Read' })], a = device(two), b = device(two), c = cloud(); c.sync(a); c.sync(b);
  tick(a, 1, T, 1, 100); tick(b, 2, T, 1, 200); tick(a, 1, '2026-12-26', 1, 300); tick(b, 1, T, 0, 50);
  c.sync(b); c.sync(a); c.sync(b);
  for (const d of [a, b]) { assert.equal(d.s.habits[0].log[T], 1); assert.equal(d.s.habits[0].log['2026-12-26'], 1); assert.equal(d.s.habits[1].log[T], 1); }
  const n = c.writes; for (let i = 0; i < 3; i++) { assert.equal(c.sync(a).changed, false); assert.equal(c.sync(b).changed, false); } assert.equal(c.writes, n);
});
test('taking a tick back wins over the older tick', () => {
  const a = device([habit()]), b = device([habit()]), c = cloud(); c.sync(a); c.sync(b);
  tick(a, 1, T, 1, 100); c.sync(a); c.sync(b); tick(b, 1, T, 0, 200); c.sync(b); c.sync(a); assert.equal(H.isDone(a.s.habits[0], T, none), false);
});
test('a deleted habit stays deleted, and a new one survives a clash', () => {
  const a = device([habit()]), b = device([habit()]), c = cloud(); c.sync(a); c.sync(b);
  a.s.habits = []; a.s.habitsGone = [1]; stamp(a.s, a.m, 100); b.s.habits.push(habit({ id: 9, name: 'Read' })); tick(b, 1, T, 1, 200);
  c.sync(a); c.sync(b); c.sync(a); for (const d of [a, b]) assert.deepEqual(d.s.habits.map(h => h.id), [9]);
});
test('a copy of the app from before habits can’t erase them', () => {
  const a = device([habit({}, [T])]), c = cloud(); c.sync(a);
  const { habits, habitsGone, ...old } = c.prof.data; c.prof = { up: 9999, data: old }; c.sync(a);
  assert.equal(a.s.habits.length, 1); assert.equal(c.prof.data.habits.length, 1);
});
test('an empty habit list doesn’t count as a change after updating the app', () => {
  const s = { ...structuredClone(DEFAULTS), setup: true }, { habits, habitsGone, ...before } = s, m = blank(); stamp(before, m, 1); assert.equal(stamp(s, m, 500), false);
});
test('restoring, erasing and undoing replace habits on every device', () => {
  const a = device([habit({}, [T])]), b = device([habit({}, [T])]), c = cloud(); c.sync(a); c.sync(b);
  const old = a.s; a.s = H.swapIn({ ...structuredClone(DEFAULTS), setup: true }, 1000, old); stamp(a.s, a.m, 1000); c.sync(a); c.sync(b); assert.equal(b.s.habits.length, 0);
  a.s = H.swapIn(old, 2000, a.s); stamp(a.s, a.m, 2000); c.sync(a); c.sync(b); assert.equal(b.s.habits.length, 1); assert.equal(b.s.habits[0].log[T], 1);
});
test('the evening review lists habits, and makes typed names safe', () => {
  const now = new Date(2026, 11, 27, 20).getTime(), levels = DEFAULTS.levels, r = R.build([], levels, now, [habit({}, [T]), habit({ id: 2, name: '<b>Read</b>' })]);
  assert.match(R.text(r), /Habits: 1 of 2 done\nStill open: <b>Read<\/b>/); assert.match(R.html(r, 'x'), /Done: Water/); assert.doesNotMatch(R.html(r, 'x'), /<b>Read/);
  assert.equal(R.build([], levels, now).habits, null); assert.doesNotMatch(R.html(R.build([], levels, now), 'x'), /Habits/);
});
