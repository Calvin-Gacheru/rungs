import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/timers.js';
import * as L from '../js/logic.js';
import { DEFAULTS } from '../js/store.js';

const items = [{ id: 'jump-squat', n: 10 }, { id: 'burpee', n: 20 }];
const make = (mode, spec) => ({ start: 0, mode, items, spec, stage: 'main', log: [], idle: 0, pausedAt: 0 });
const spec = { work: 40, rest: 20, rounds: 2, roundRest: 60 };

test('each mode lasts as long as it says', () => {
  assert.equal(T.total(T.segments('circuit', items, spec)), 10 + 2 * (40 + 20 + 40) + 60);
  assert.equal(T.total(T.segments('tabata', items, { rounds: 8 })), 10 + 8 * 20 + 7 * 10);
  assert.equal(T.total(T.segments('emom', items, { minutes: 6 })), 370);
  assert.equal(T.total(T.segments('amrap', items, { minutes: 12 })), 730);
  for (const stage of ['warm', 'cool']) for (const kit of [[], undefined]) assert.equal(T.total(T.segments('guide', T.guide(stage, { bar: false, kit }))), 300);
});
test('a sleeping phone catches up from the clock', () => {
  const a = make('circuit', spec), g = T.timeline(a); T.startClock(a, g, 0);
  assert.equal(T.sync(a, g, 75e3), false); assert.equal(g[a.clock.i].k, 'work'); assert.equal(a.clock.i, 3); assert.equal(T.left(a, 75e3), 35e3);
  assert.equal(T.sync(a, g, 1e6), true);
  assert.deepEqual(T.results(a), [{ id: 'jump-squat', by: 'sec', sets: [40, 40] }, { id: 'burpee', by: 'sec', sets: [40, 40] }]);
});
test('pausing freezes the time left, even across a reload', () => {
  let a = make('circuit', spec); const g = T.timeline(a); T.startClock(a, g, 0); T.sync(a, g, 20e3); T.pause(a, 20e3);
  a = JSON.parse(JSON.stringify(a)); T.sync(a, g, 9e6); assert.equal(T.left(a, 9e6), 30e3);
  T.resume(a, 9e6); assert.equal(T.left(a, 9e6 + 5e3), 25e3); assert.equal(T.spent(a, 9e6 + 60e3), 80e3);
});
test('skip records the time done and back restarts', () => {
  const a = make('circuit', spec), g = T.timeline(a); T.startClock(a, g, 0); T.skip(a, g, 1e3); assert.equal(a.clock.i, 1);
  T.skip(a, g, 16e3); assert.equal(a.did[1], 15); T.back(a, g, 17e3); assert.equal(a.clock.i, 1); assert.equal(T.left(a, 17e3), 40e3);
  T.back(a, g, 40e3); assert.equal(a.clock.i, 1);
});
test('EMOM and AMRAP save reps', () => {
  const e = make('emom', { minutes: 3 }), g = T.timeline(e); T.startClock(e, g, 0); T.sync(e, g, 1e7);
  assert.deepEqual(T.results(e).map(x => x.sets), [[10, 10], [20]]);
  const m = { ...make('amrap', { minutes: 5 }), rounds: 3 }; assert.deepEqual(T.results(m)[0], { id: 'jump-squat', sets: [10, 10, 10], by: 'rep' });
});
test('how it felt shapes next week’s target', () => {
  const now = 8 * 864e5; // the week after
  const s = (feel, sets = [8, 8, 8], x = {}) => [{ start: 1, feel, ex: [{ id: 'pushup', sets }], ...x }];
  const T = (ss, t = now) => L.target('pushup', ss, t);
  assert.equal(T(s('right')), 9); assert.equal(T(s('hard')), 8, 'too hard holds'); assert.equal(T(s('easy')), 9, 'too easy offers a rung instead of a jump');
  assert.equal(T(s('right'), 2), 8, 'no rise inside the week'); assert.equal(T(s('hard', [6, 6, 6])), 6);
  assert.equal(L.extraSet('pushup', s('right', [12, 12, 12]), now), 1); assert.equal(L.extraSet('pushup', s('hard', [12, 12, 12]), now), 0); assert.equal(L.extraSet('pushup', s('hard', [12, 12, 12, 12]), now), 1);
  const light = [...s('right'), { start: now, light: true, ex: [{ id: 'pushup', sets: [5, 5] }] }]; assert.equal(T(light, now + 7 * 864e5), 9, 'a lighter week is not a missed week');
  const timed = [...s('right'), { start: 2, ex: [{ id: 'pushup', sets: [40, 40], by: 'sec' }] }, { start: 3, light: true, ex: [{ id: 'pushup', sets: [5, 5] }] }];
  assert.equal(T(timed), 9); assert.equal(L.best('pushup', timed), 8);
});
test('supersets rest after the pair, single exercises after each set', () => {
  const o = L.order([{ sets: 2, pair: true }, { sets: 2 }, { sets: 2 }], true);
  assert.deepEqual(o.map(x => `${x.i}${x.s}${x.go ? '>' : ''}`), ['00>', '10', '01>', '11', '20', '21']);
});
test('saved workouts keep every new field after a reload', () => {
  const x = { id: 5, start: 5, end: 9, focus: 'cardio', note: '', name: 'Test', src: 'w:x', mode: 'amrap', feel: 'hard', rounds: 4, light: true, ex: [{ id: 'burpee', sets: [10], by: 'rep' }] };
  assert.deepEqual(L.clean({ sessions: [x] }, DEFAULTS).sessions, [x]);
  const s = L.clean({ sessions: [], settings: { voice: false, vibrate: false, awake: false, guide: false } }, DEFAULTS).settings;
  assert.deepEqual([s.voice, s.vibrate, s.awake, s.guide, s.sound], [false, false, false, false, true]);
});
test('old saves and old backup files load unchanged', () => {
  const v1 = { v: 1, setup: true, settings: { bar: false, sound: false, rest: 60, goal: 4, minutes: 45 }, levels: { push: 'archer-pushup', pull: 'pullup', row: 'table-row', legs: 'pistol-squat', abs: 'v-up' }, active: null,
    sessions: [{ id: 111, start: 111, end: 222, focus: 'pull', note: 'good', ex: [{ id: 'table-row', sets: [8, 7, 7] }, { id: 'plank', sets: [60] }] }] };
  const c = L.clean(JSON.parse(JSON.stringify(v1)), DEFAULTS);
  assert.deepEqual(c.sessions, v1.sessions);
  for (const k in v1.levels) assert.equal(c.levels[k], v1.levels[k]);
  for (const k in v1.settings) assert.equal(c.settings[k], v1.settings[k]);
});
test('what to announce while the app is asleep', () => {
  const s = { bar: true, kit: [] }, sets = { start: 1, stage: 'main', mode: 'sets', phase: 'rest', until: 61000, pausedAt: 0, log: [{ i: 0, n: 8 }], items: [{ id: 'pushup', sets: 3, target: 10 }] };
  assert.deepEqual(T.cues(sets, s, 1000), [{ in: 60000, title: 'Rest over', body: 'Push-up, set 2 of 3. Aim for 10 reps.' }]);
  for (const x of [{ pausedAt: 5 }, { phase: 'set' }, { until: 500 }]) assert.deepEqual(T.cues({ ...sets, ...x }, s, 1000), []);
  assert.equal(T.alive(sets, s, 1000), true); assert.equal(T.alive(sets, s, 61000 + 11 * 6e4), false); assert.equal(T.alive({ ...sets, pausedAt: 5 }, s, 1000), false);
  const c = { start: 1, stage: 'main', mode: 'circuit', pausedAt: 0, log: [], items: [{ id: 'pushup' }, { id: 'squat' }], spec: { work: 40, rest: 20, rounds: 1, roundRest: 60 }, clock: { i: 0, end: 10000 } };
  assert.deepEqual(T.cues(c, s, 0).map(x => [x.in / 1000, x.title, x.body]), [[10, 'Push-up', 'Go, 40 seconds'], [50, 'Rest', '20 seconds. Next: Squat'], [70, 'Squat', 'Go, 40 seconds'], [110, 'Time’s up', 'Workout done. Open Rungs to finish.']]);
  assert.equal(T.cues(c, s, 60000).length, 2); assert.equal(T.alive(c, s, 109000), true); assert.equal(T.alive(c, s, 111000), false);
});
