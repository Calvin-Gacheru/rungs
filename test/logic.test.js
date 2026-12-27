import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { EXERCISES, BY_ID, GROUPS, PLACEMENT } from '../js/exercises.js';

const settings = { bar: true, rest: 90, goal: 3, minutes: 30, sound: true };
const levels = { push: 'pushup', pull: 'pullup', row: 'bent-row', legs: 'squat', abs: 'plank' };
const gen = o => L.generate({ focus: 'full', minutes: 30, levels, settings, sessions: [], ...o });
const at = (d, ex) => ({ id: d, start: new Date(2026, 11, d, 9).getTime(), ex });

test('library is consistent', () => {
  assert.equal(new Set(EXERCISES.map(e => e.id)).size, EXERCISES.length);
  for (const e of EXERCISES) { assert.ok(GROUPS[e.group]); assert.ok(e.lo < e.hi, e.id); }
  for (const g in PLACEMENT) for (const [, id] of PLACEMENT[g].a) assert.equal(BY_ID[id].group, g);
});
test('every plan is valid at every level, focus, time and kit', () => {
  for (const bar of [true, false]) for (const minutes of [15, 30, 45]) for (const focus in L.FOCUS)
    for (const g of Object.keys(GROUPS)) for (const e of L.fullLadder(g)) {
      const p = gen({ focus, minutes, settings: { ...settings, bar }, levels: { ...levels, [g]: e.id } });
      assert.ok(p.items.length >= 2);
      assert.equal(new Set(p.items.map(i => i.id)).size, p.items.length);
      for (const i of p.items) { assert.ok(bar || !BY_ID[i.id].bar, i.id); assert.ok(i.sets >= 2 && i.target >= BY_ID[i.id].lo); }
      if (focus !== 'abs') assert.ok(Math.abs(L.estimate(p) - minutes) <= 9, `${focus} ${minutes}: ${L.estimate(p)}`);
    }
});
test('full body covers all four areas', () => {
  for (const minutes of [15, 30, 45]) assert.deepEqual(new Set(gen({ minutes }).items.map(i => BY_ID[i.id].group)), new Set(['push', 'pull', 'legs', 'abs']));
});
test('no bar swaps pull-ups for rows and steps down hanging abs', () => {
  const s = { ...settings, bar: false };
  assert.equal(L.pullGroup(s), 'row');
  assert.equal(L.current('abs', { abs: 'hanging-knee-raise' }, s).id, 'hollow-hold');
});
const NOW = new Date(2026, 11, 16, 12).getTime(); // Wednesday; its week starts Monday 14
test('targets step up once a week and hold within it', () => {
  const T = (id, ss) => L.target(id, ss, NOW), p = (d, sets) => at(d, [{ id: 'pushup', sets }]);
  assert.equal(T('pushup', []), 6);
  assert.equal(T('pushup', [p(9, [9, 8, 7])]), 8);
  assert.equal(T('pushup', [p(9, [9, 8, 7]), p(14, [8, 8, 8])]), 8, 'same all week');
  assert.equal(T('pushup', [p(9, [9, 8, 7]), p(14, [5, 5, 5])]), 8, 'a bad day does not lower it');
  assert.equal(T('pushup', [p(1, [8, 8, 8])]), 8, 'holds after a missed week');
  assert.equal(T('pushup', [p(9, [20, 20])]), 12);
  assert.equal(T('plank', [at(9, [{ id: 'plank', sets: [30] }])]), 35);
});
test('at the top of the range the next week adds a set', () => {
  assert.equal(L.extraSet('pushup', [at(9, [{ id: 'pushup', sets: [12, 12, 12] }])], NOW), 1);
  assert.equal(L.extraSet('pushup', [at(9, [{ id: 'pushup', sets: [12, 12, 11] }])], NOW), 0);
  assert.equal(L.extraSet('pushup', [at(14, [{ id: 'pushup', sets: [12, 12, 12] }])], NOW), 0);
});
test('weekly totals and goals', () => {
  const ss = [at(8, [{ id: 'pushup', sets: [10, 10] }, { id: 'table-row', sets: [8] }]), at(10, [{ id: 'pike-pushup', sets: [5] }, { id: 'split-squat', sets: [10] }, { id: 'plank', sets: [30] }])];
  const wk = L.weekStart(NOW), t = L.totals(ss, L.shiftWeek(wk, -1), wk), lv = { ...levels, row: 'table-row', legs: 'split-squat' };
  assert.deepEqual([t.push.reps, t.pull.reps, t.legs.reps, t.abs.secs], [25, 8, 20, 30]);
  const g = L.goals(ss, wk, lv);
  assert.deepEqual([g.push.reps, g.pull.reps, g.legs.reps, g.abs.secs], [28, 9, 22, 33]);
  assert.equal(L.goals(ss, L.shiftWeek(wk, 1), lv).push.reps, 25, 'repeats after a missed week');
  assert.equal(L.goals(ss, wk, { ...lv, push: 'diamond-pushup' }).push.reps, 18, 'eases after moving up');
  assert.equal(L.goals([], wk, lv), null);
});
test('ready needs three sets at the top of the range', () => {
  assert.equal(L.ready({ id: 'pushup', sets: [12, 12, 12] }), true);
  assert.equal(L.ready({ id: 'pushup', sets: [12, 12] }), false);
  assert.equal(L.ready({ id: 'pushup', sets: [12, 12, 11] }), false);
});
test('order alternates pairs and covers every set', () => {
  const o = L.order([{ sets: 3 }, { sets: 2 }, { sets: 2 }]);
  assert.deepEqual(o.map(x => `${x.i}${x.s}`), ['00', '10', '01', '11', '02', '20', '21']);
});
test('streak counts weeks on goal and forgives the current week', () => {
  const now = new Date(2026, 11, 23, 12).getTime(); // Wednesday
  const s = [8, 9, 15, 17].map(d => at(d, []));
  assert.equal(L.weekStreak(s, 2, now), 2);
  assert.equal(L.weekStreak([...s, at(21, []), at(22, [])], 2, now), 3);
  assert.equal(L.weekStreak([], 2, now), 0);
});
test('four or more days rotates to the area that waited longest', () => {
  const s = [at(1, [{ id: 'pullup', sets: [5] }]), at(2, [{ id: 'squat', sets: [5] }]), at(3, [{ id: 'pushup', sets: [5] }])];
  assert.equal(L.suggest(s, { ...settings, goal: 5 }), 'pull');
});
test('clean rejects junk and drops bad entries', () => {
  const D = { settings, levels };
  assert.equal(L.clean({}, D), null); assert.equal(L.clean([], D), null);
  const c = L.clean({ sessions: [{ start: 5, ex: [{ id: 'pushup', sets: [5, 'x', -1] }, { id: '<b>', sets: [1] }] }, { start: 'x' }], levels: { push: 'squat' }, settings: { rest: 1e9 } }, D);
  assert.deepEqual(c.sessions[0].ex, [{ id: 'pushup', sets: [5] }]); assert.equal(c.sessions.length, 1);
  assert.equal(c.levels.push, 'pushup'); assert.equal(c.settings.rest, 90);
});
test('first pair of a push day is not two push-ups', () => {
  const p = gen({ focus: 'push' }).items.map(i => BY_ID[i.id].group);
  assert.notEqual(p[0], p[1]);
});
test('every exercise has a drawing', async () => {
  globalThis.matchMedia = () => ({ matches: true });
  const { figure } = await import('../js/figure.js');
  for (const e of EXERCISES) assert.doesNotMatch(figure(e.id), /NaN|undefined/, e.id);
});
test('a pull workout is mostly pulling, at every level, length and kit', () => {
  const sets = [{ bar: true }, { bar: false }, { bar: false, kit: [] }], rungs = [{ pull: 'dead-hang', row: 'towel-row', back: 'superman-hold' }, { pull: 'pullup', row: 'table-row', back: 'prone-y' }, { pull: 'archer-pullup', row: 'raised-row', back: 'prone-swimmer' }];
  for (const s of sets) for (const r of rungs) for (const minutes of [15, 30, 45]) for (let seed = 0; seed < 4; seed++) {
    const ids = gen({ focus: 'pull', minutes, seed, levels: { ...levels, ...r }, settings: { ...settings, ...s } }).items.map(i => i.id), pull = ids.filter(id => L.AREA[BY_ID[id].group] === 'pull').length;
    assert.ok(pull / ids.length >= (s.kit && minutes === 45 ? .5 : .6), `${JSON.stringify(s)} ${minutes}: ${ids}`);
  }
});
