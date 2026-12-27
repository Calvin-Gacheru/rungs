import test from 'node:test';
import assert from 'node:assert/strict';
import { WORKOUTS, LEVELS, build, lengthOf, browse, cleanRoutine, runRoutine, routineFrom, isQuiet, substitute, picks, W_BY_ID } from '../js/workouts.js';
import { BY_ID } from '../js/exercises.js';
import * as L from '../js/logic.js';
import { DEFAULTS } from '../js/store.js';

test('there are at least 40 workouts covering every type and length asked for', () => {
  assert.ok(WORKOUTS.length >= 40); assert.equal(new Set(WORKOUTS.map(w => w.id)).size, WORKOUTS.length); assert.equal(new Set(WORKOUTS.map(w => w.name)).size, WORKOUTS.length);
  const has = (f, mins) => { for (const m of mins) assert.ok(WORKOUTS.some(w => w.min === m && f(w)), `${f} ${m}`); };
  has(w => w.area === 'full' && w.type === 'strength', [15, 30, 45]); has(w => w.area === 'push', [10, 20, 30]);
  has(w => w.area === 'pull' && w.kit.includes('bar'), [10, 20, 30]); has(w => w.area === 'pull' && !w.kit.includes('bar'), [10, 20, 30]);
  has(w => w.area === 'legs', [10, 20, 30]); has(w => w.area === 'abs', [5, 10, 15, 20]); has(w => w.type === 'circuit' && w.area === 'cardio', [7, 12, 20, 30]);
  has(w => isQuiet(w) && w.id.startsWith('quiet'), [10, 20]); has(w => w.area === 'mobility', [5, 10, 20]);
});
test('every version runs within 15% of its label, using only the kit it lists', () => {
  for (const w of WORKOUTS) for (let l = 0; l < LEVELS.length; l++) {
    for (const it of w.levels[l]) { assert.ok(BY_ID[it.id], `${w.id}: ${it.id}`); for (const k of BY_ID[it.id].kit) assert.ok(w.kit.includes(k), `${w.id} ${LEVELS[l]} needs ${k} for ${it.id}`); }
    const mins = lengthOf(build(w, l)) / 60; assert.ok(Math.abs(mins - w.min) <= w.min * .15, `${w.id} ${LEVELS[l]}: ${mins.toFixed(1)} of ${w.min}`);
  }
});
test('versions change the exercises and an EMOM minute leaves some rest', () => {
  for (const w of WORKOUTS) {
    const ids = w.levels.map(l => l.map(i => i.id).join()); assert.equal(new Set(ids).size, 3, w.id);
    if (w.type === 'emom') for (let l = 0; l < 3; l++) for (const it of build(w, l).items) { const e = BY_ID[it.id]; assert.ok((e.hold ? it.n : it.n * 3) * (e.side ? 2 : 1) <= 50, `${w.id} ${it.id}`); }
  }
});
test('missing kit is swapped for something possible', () => {
  const s = { bar: false, kit: [] };
  for (const w of WORKOUTS) for (let l = 0; l < 3; l++) { const p = build(w, l, s); for (const it of p.items) assert.ok(L.usable(BY_ID[it.id], s), `${w.id} ${it.id}`); assert.equal(new Set(p.items.map(i => i.id)).size >= new Set(w.levels[l].map(i => i.id)).size, true, w.id); }
  assert.equal(BY_ID[substitute('pullup', { bar: false, kit: ['table'] })].group, 'row');
});
test('filters', () => {
  assert.ok(browse({ time: '10', area: 'abs' }).every(w => w.min <= 10 && w.area === 'abs')); assert.ok(browse({ kit: 'none' }).every(w => !w.kit.length));
  assert.ok(browse({ quiet: true }).every(isQuiet)); assert.deepEqual(browse({ fav: true }, {}, ['mob-5']).map(w => w.id), ['mob-5']); assert.ok(browse({ q: 'tabata' }).length >= 3);
});
test('feeling hard shortens the work in a circuit', () => {
  const w = WORKOUTS.find(x => x.id === 'cond-20'), a = build(w, 1), b = build(w, 1, null, [{ start: 1, src: 'w:cond-20:1', feel: 'hard', ex: [] }]);
  assert.equal(b.spec.work, a.spec.work - 5); assert.equal(b.spec.rest, a.spec.rest + 5);
});
test('routines survive a save, run as built, and can come from a past workout', () => {
  const r = cleanRoutine({ id: 7, name: ' Mine ', items: [{ id: 'pushup', sets: 3, n: 12, rest: 0, pair: true }, { id: 'squat', sets: 2, n: 20, rest: 45 }, { id: 'nope', sets: 1 }] });
  assert.equal(r.items.length, 2); assert.deepEqual(L.clean({ sessions: [], routines: [r], favs: ['mob-5'] }, DEFAULTS).routines, [r]);
  const p = runRoutine(r); assert.equal(p.items[0].target, 12); assert.equal(L.order(p.items, true)[0].go, true);
  assert.deepEqual(routineFrom({ name: 'A', ex: [{ id: 'plank', sets: [30, 40] }] }, 60).items, [{ id: 'plank', sets: 2, n: 40, rest: 60, pair: false }]);
});
test('three suggestions that fit the kit, change by day and stay put within one', () => {
  for (const s of [{ bar: true, kit: ['chair', 'table', 'wall'], minutes: 30, goal: 5 }, { bar: false, kit: [], minutes: 15, goal: 3 }]) {
    const days = [0, 1, 2, 3, 4].map(d => picks(s, [], d).map(p => p.x.id));
    for (const l of days) { assert.equal(l.length, 3); assert.equal(new Set(l).size, 3); for (const id of l) assert.ok(W_BY_ID[id].kit.every(k => (k === 'bar' ? s.bar : s.kit.includes(k)))); }
    assert.deepEqual(picks(s, [], 2).map(p => p.x.id), days[2]); assert.ok(new Set(days.flat()).size > 3);
  }
});
