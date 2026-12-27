// A small sample history, small enough to add up by hand. The sums are written next to each check.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/stats.js';
import { clean } from '../js/logic.js';
import { DEFAULTS } from '../js/store.js';

const at = (d, h = 7) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).getTime();
const s = (d, min, ex, more = {}) => ({ id: at(d), start: at(d), end: at(d) + min * 6e4, focus: 'full', note: '', ex, mode: 'sets', ...more });
const H = [
  s('2026-12-30', 10, [{ id: 'pushup', sets: [5] }]), // the week before
  s('2027-01-04', 30, [{ id: 'pushup', sets: [10, 10, 8] }, { id: 'squat', sets: [20, 20] }], { feel: 'right' }),
  s('2027-01-06', 40, [{ id: 'pistol-squat', sets: [3, 2] }, { id: 'plank', sets: [30] }]),
  s('2027-01-08', 40, [], { mode: 'walk', focus: 'walk', name: 'Brisk walk' }),
  s('2027-01-10', 20, [{ id: 'burpee', sets: [40, 40], by: 'sec' }, { id: 'pushup', sets: [40, 40], by: 'sec' }], { mode: 'circuit' }),
];
const now = at('2027-01-10', 20), week = N.between(H, ...N.period('week', now));

test('week and month totals match the sample by hand', () => {
  // Workouts: Mon, Wed, Fri, Sun. Minutes: 30+40+40+20. Sets: 5+3+0+4. Reps: 28+40 on Monday, 5 pistols on each side = 10 on Wednesday.
  const w = N.summary(H, 'week', now); assert.deepEqual(w.now, { workouts: 4, minutes: 130, sets: 12, reps: 78 }); assert.deepEqual(w.before, { workouts: 1, minutes: 10, sets: 1, reps: 5 });
  const m = N.summary(H, 'month', now); assert.equal(m.now.workouts, 4); assert.equal(m.before.workouts, 1);
});
test('sets per muscle: one for a main muscle, half for a helper', () => {
  const m = Object.fromEntries(N.muscleSets(week.slice(0, 2)));
  // Push-ups 3 sets: chest 3, triceps 3, shoulders 1.5, abs 1.5. Squats 2 and pistols 2: quads 4, glutes 4, hamstrings 2, lower back 1, hip flexors 1, calves 1. Plank 1: abs +1, obliques .5, shoulders +.5.
  assert.deepEqual(m, { quads: 4, glutes: 4, chest: 3, triceps: 3, abs: 2.5, shoulders: 2, hamstrings: 2, lowerback: 1, hipflexors: 1, calves: 1, obliques: .5 });
});
test('personal bests keep the first day they were reached and skip timed work', () => {
  const b = Object.fromEntries(N.bests([...H, s('2027-01-12', 10, [{ id: 'pushup', sets: [10] }])]).map(x => [x.id, x]));
  assert.equal(b.pushup.n, 10); assert.equal(b.pushup.t, at('2027-01-04')); assert.equal(b.burpee, undefined);
});
test('goals look at one workout and cap every set', () => {
  const g = { ex: 'pushup', sets: 3, n: 10 }; // 10 + 10 + 8 of 30
  assert.equal(N.goalAt(g, H).done, 28 / 30); assert.equal(N.goalAt(g, H).met, null);
  assert.equal(N.goalAt(g, [s('2027-01-04', 9, [{ id: 'pushup', sets: [30] }])]).done, 10 / 30);
  assert.equal(N.goalAt({ ex: 'pistol-squat', sets: 1, n: 3 }, H).met, at('2027-01-06'));
});
test('fitness tests come round every four weeks, across a clock change', () => {
  const t = s('2027-03-20', 10, [{ id: 'pushup', sets: [30] }, { id: 'squat', sets: [45], by: 'rep' }], { mode: 'test', light: true });
  assert.equal(N.testIn(H, now), null); assert.equal(N.testIn([t], at('2027-04-16')), 1); assert.equal(N.testIn([t], at('2027-04-17')), 0);
  assert.deepEqual(N.testHistory('squat', [t]), [{ t: t.start, v: 45 }]);
});
test('calories need a weight and follow time, effort and weight', () => {
  assert.equal(N.kcal(H[1], null), null);
  assert.equal(N.kcal(H[1], 80), 168); // 4 × 3.5 × 80 / 200 × 30
  assert.equal(N.kcal(H[3], 80), 241); // 4.3 × 3.5 × 80 / 200 × 40 = 240.8
  assert.equal(N.kcal(H[4], 80), 196); // burpees 8 and push-ups 6 average 7: 7 × 3.5 × 80 / 200 × 20
  const body = [{ d: '2027-01-05', kg: 80 }, { d: '2027-01-09', kg: 79 }]; assert.equal(N.weightOn(body, at('2027-01-08')), 80); assert.equal(N.weightOn(body, at('2027-01-01')), 80); assert.equal(N.weightOn([], now), null);
});
test('25 achievements, and rest days never break a streak', () => {
  assert.equal(N.BADGES.length, 25); assert.equal(new Set(N.BADGES.map(b => b[0])).size, 25);
  const once = Array.from({ length: 4 }, (_, i) => s(`2027-01-${String(4 + 7 * i).padStart(2, '0')}`, 30, [{ id: 'pushup', sets: [5] }])), got = l => N.earned(l).filter(b => b.t).map(b => b.id);
  assert.deepEqual(got(once), ['first', 'wk4', 'row4']); assert.ok(!got(once.filter((_, i) => i !== 1)).includes('row4'));
  assert.ok(got([...once, s('2027-02-03', 9, [{ id: 'decline-pushup', sets: [6] }])]).includes('up1')); assert.deepEqual(got([]), []);
});
test('CSV has one line per set and is safe to open in a spreadsheet', () => {
  const l = N.csv([{ ...H[1], note: 'Felt "good", mostly' }, { ...H[3], name: '=1+1' }]).trim().split('\r\n');
  assert.equal(l.length, 1 + 5 + 1); assert.equal(l[1], '2027-01-04,Full body,Full body,30,Push-up,1,10,reps,About right,"Felt ""good"", mostly"'); assert.ok(l[6].startsWith("2027-01-08,'=1+1,Walk,40,"));
});
test('goals, body log and tests survive a backup, and old saves get the starting goals', () => {
  const old = clean({ sessions: H }, DEFAULTS); assert.equal(old.goals.length, 5); assert.deepEqual(old.body, []); assert.equal(old.settings.body, false); assert.equal(old.sessions.length, 5);
  const c = clean({ sessions: [s('2027-01-04', 9, [{ id: 'pushup', sets: [30] }], { mode: 'test', light: true })], goals: [], body: [{ d: '2027-01-05', kg: 80, waist: 9 }, { d: 'x', kg: 80 }], backupAt: 1, settings: { body: true } }, DEFAULTS);
  assert.deepEqual(c.goals, []); assert.deepEqual(c.body, [{ d: '2027-01-05', kg: 80 }]); assert.equal(c.sessions[0].mode, 'test'); assert.equal(c.backupAt, 1); assert.equal(c.settings.body, true); assert.deepEqual(clean(JSON.parse(JSON.stringify(c)), DEFAULTS), c);
  assert.equal(N.backupDue({ sessions: Array(20) }), true); assert.equal(N.backupDue({ sessions: Array(30), backupAt: 11 }), false);
});
