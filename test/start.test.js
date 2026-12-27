import test from 'node:test';
import assert from 'node:assert/strict';
import { place, recommend, AIMS, EXPERIENCE } from '../js/start.js';
import { BY_ID } from '../js/exercises.js';
import { P_BY_ID } from '../js/programs.js';
import { DEFAULTS } from '../js/store.js';

test('answers become starting rungs', () => {
  const l = place({ exp: 'regular', push: 30, pull: 6, squat: 50, plank: 90 }, DEFAULTS.levels);
  assert.deepEqual([l.push, l.pull, l.legs, l.abs, l.row], ['decline-pushup', 'pullup', 'bulgarian-squat', 'leg-raise', 'table-row']);
  for (const exp in EXPERIENCE) for (const n of [undefined, 0, 1, 5, 9, 20, 41, 200]) for (const [g, id] of Object.entries(place({ exp, push: n, pull: n, squat: n, plank: n }, DEFAULTS.levels))) assert.equal(BY_ID[id].group, g);
});
test('redoing the questions keeps the rung for anything left blank', () => {
  const now = { ...DEFAULTS.levels, push: 'archer-pushup', legs: 'pistol-squat' }, l = place({ exp: 'regular', squat: 15 }, now, false);
  assert.equal(l.push, 'archer-pushup'); assert.equal(l.legs, 'squat'); assert.equal(l.row, now.row);
});
test('every answer leads to a program, and beginners start with the foundation', () => {
  for (const aim in AIMS) for (const exp in EXPERIENCE) for (const bar of [true, false]) for (const push of [undefined, 0, 10, 30]) { const r = recommend({ aim, exp, bar, push }); assert.ok(P_BY_ID[r.id] && r.why); if (P_BY_ID[r.id].needs === 'bar') assert.ok(bar); }
  assert.equal(recommend({ aim: 'lean', exp: 'regular', bar: true, push: 30 }).id, 'lean'); assert.equal(recommend({ aim: 'skill', exp: 'new', bar: true }).id, 'foundation'); assert.equal(recommend({ aim: 'pull', exp: 'some', bar: true, pull: 0, push: 10 }).id, 'first-pullup');
});
