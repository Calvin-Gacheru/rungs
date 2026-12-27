import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/plan.js';
import * as L from '../js/logic.js';
import { PROGRAMS } from '../js/programs.js';
import { BY_ID } from '../js/exercises.js';
import { DEFAULTS } from '../js/store.js';

const levels = { ...DEFAULTS.levels, push: 'decline-pushup', pull: 'pullup', legs: 'bulgarian-squat', abs: 'leg-raise' }, settings = DEFAULTS.settings;
const ctx = (o = {}) => ({ levels, settings, sessions: [], ...o });
const lean = () => P.begin('lean', '2026-12-28'); // a Monday
const run = (p, key, c = ctx()) => P.session(p, P.slots(p, new Set()).find(x => x.key === key), c);
const save = (p, key, date) => { const s = { id: P.dayTime(date) + 1, start: P.dayTime(date), end: P.dayTime(date), ex: [] }; p.done[key] = s.id; return s; };

test('Lean 2027 week matches the plan', () => {
  const p = lean(), wk = P.slots(p, new Set()).filter(x => x.w === 2);
  assert.deepEqual(wk.map(x => x.name), ['Strength A', 'Conditioning', 'Strength B', 'Brisk walk', 'Strength A', 'Conditioning']);
  assert.deepEqual(wk.map(x => x.date), ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16']);
  assert.deepEqual(run(p, '2-0').items.map(i => [i.id, i.sets, i.target]), [['decline-pushup', 3, 6], ['pullup', 3, 4], ['bulgarian-squat', 3, 8], ['pike-pushup', 3, 5], ['leg-raise', 3, 8]]);
  assert.deepEqual(run(p, '2-2').items.map(i => [i.id, i.sets, i.target]), [['diamond-pushup', 3, 6], ['table-row', 3, 6], ['box-pistol', 3, 6], ['glute-bridge', 3, 10], ['hollow-hold', 3, 15]]);
  assert.deepEqual(run(p, '2-1').spec, { work: 40, rest: 20, rounds: 4, roundRest: 60 }); assert.equal(run(p, '2-3').mode, 'walk');
});
test('first two weeks are shorter and every fourth is about 40% lighter', () => {
  const p = lean(), vol = k => { const s = run(p, k, ctx({ sessions: [{ start: 1, ex: ['decline-pushup', 'pullup', 'bulgarian-squat', 'pike-pushup', 'leg-raise'].map(id => ({ id, sets: [9, 9, 9] })) }] })); return s.items.reduce((n, i) => n + i.sets * i.target, 0); };
  assert.equal(run(p, '0-0').items[0].sets, 2); assert.equal(run(p, '1-1').spec.rounds, 2);
  for (const w of [3, 7, 11]) { assert.equal(run(p, `${w}-0`).light, true); const r = vol(`${w}-0`) / vol(`${w - 1}-0`); assert.ok(r > .54 && r < .66, `${r}`); const c = run(p, `${w}-1`).spec; assert.ok(Math.abs(c.rounds * c.work / 160 - .6) < .06); }
});
test('miss a day: the next day shows its own workout and nothing resets', () => {
  const p = lean(), done = [save(p, '0-0', '2026-12-28')], wed = P.overview(p, done, '2026-12-30');
  assert.equal(wed.due.name, 'Strength B'); assert.deepEqual(wed.missed.map(x => x.key), ['0-1']); assert.equal(wed.count, 1); assert.equal(wed.week, 0);
  P.moveTo(p, '0-1', '2027-01-03'); const sun = P.overview(p, done, '2027-01-03'); assert.equal(sun.due.name, 'Conditioning'); assert.ok(!sun.missed.some(x => x.key === '0-1'));
  const later = P.overview(p, done, '2027-01-05'); assert.equal(later.week, 1); assert.equal(later.due.key, '1-1'); assert.equal(later.count, 1);
});
test('deleting a workout un-ticks its day, and rest days have nothing due', () => {
  const p = lean(); save(p, '0-0', '2026-12-28'); assert.equal(P.overview(p, [], '2026-12-28').due.key, '0-0'); assert.equal(P.overview(p, [], '2027-01-03').due, null);
});
test('pausing carries on from the same week', () => {
  const p = lean(); P.pause(p, '2027-01-13'); P.unpause(p, '2027-02-02'); const o = P.overview(p, [], '2027-02-02');
  assert.equal(o.week, 2); assert.equal(o.due.key, '2-1'); assert.equal(o.missed.length, 0);
});
test('starting midweek does not count earlier days as missed; repeating a week holds it', () => {
  const p = P.begin('lean', '2026-12-31'); assert.equal(P.overview(p, [], '2026-12-31').missed.length, 0); assert.equal(P.overview(p, [], '2026-12-31').due.name, 'Brisk walk');
  assert.equal(P.begin('lean', '2027-01-03').start, '2027-01-04'); P.repeatWeek(p, 0); assert.equal(P.overview(p, [], '2027-01-05').week, 0);
});
test('fewer days drops the walk first; days can be anything', () => {
  const p = P.begin('lean', '2026-12-28', { days: [6, 0, 2] }), wk = P.slots(p, new Set()).filter(x => x.w === 0);
  assert.deepEqual(wk.map(x => [x.name, x.date]), [['Strength A', '2026-12-28'], ['Strength B', '2026-12-30'], ['Strength A', '2027-01-03']]);
  const f = P.begin('lean', '2026-12-28', { days: [0, 1, 2, 3, 4] }); assert.ok(!P.slots(f, new Set()).some(x => x.kind === 'walk'));
});
test('programs fit the level and kit of whoever runs them', () => {
  const s = { ...settings, bar: false }; assert.equal(run(lean(), '2-0', ctx({ settings: s, levels: { ...levels, row: 'table-row' } })).items[1].id, 'table-row');
  const newbie = run(lean(), '2-0', ctx({ levels: { ...DEFAULTS.levels, push: 'incline-pushup', legs: 'assisted-squat', abs: 'dead-bug' } })).items.map(i => i.id);
  assert.equal(newbie[0], 'incline-pushup'); assert.equal(newbie[2], 'assisted-squat');
  assert.equal(run(lean(), '2-0', ctx({ levels: { ...levels, push: 'archer-pushup' } })).items[0].id, 'archer-pushup');
  for (const prog of PROGRAMS) for (const lv of [levels, DEFAULTS.levels, newbieLevels]) for (const set of [{ ...settings, bar: true }, { ...settings, bar: false, kit: [] }]) {
    const p = P.begin(prog.id, '2026-12-28', { base: 30 }); for (const x of P.slots(p, new Set())) { const r = P.session(p, x, ctx({ levels: lv, settings: set })); if (r.mode === 'walk') continue;
      assert.ok(r.items.length, prog.id); assert.equal(new Set(r.items.map(i => i.id)).size, r.items.length, `${prog.id} ${x.key} ${r.items.map(i => i.id)}`); if (!prog.needs || set.bar) for (const i of r.items) assert.ok(L.usable(BY_ID[i.id], set), `${prog.id} ${i.id}`); }
  }
});
const newbieLevels = { push: 'wall-pushup', pull: 'dead-hang', row: 'towel-row', legs: 'assisted-squat', abs: 'dead-bug', dips: 'bent-dip', back: 'superman-hold' };
test('100 push-ups scales from the best set and follows a new best', () => {
  const p = P.begin('hundred', '2026-12-28', { base: 30 }), a = run(p, '0-0').items[0]; assert.equal(a.per.length, 5); assert.equal(a.per[0], 15); assert.equal(a.max, true);
  assert.equal(run(p, '0-0', ctx({ best: 40 })).items[0].per[0], 20);
});
test('30-day foundation ends inside 30 days and Core 28 has rest days', () => {
  const f = P.slots(P.begin('foundation', '2026-12-28'), new Set()); assert.equal(P.daysBetween('2026-12-28', f.at(-1).date), 28);
  const c = P.slots(P.begin('core28', '2026-12-28'), new Set()); assert.equal(c.length, 20); assert.ok(P.daysBetween('2026-12-28', c.at(-1).date) < 28);
});
test('calendar file is valid and only lists what is left', () => {
  const p = lean(), done = [save(p, '0-0', '2026-12-28')], t = P.ics(p, done, '2026-12-28', '06:30', 0);
  assert.equal((t.match(/BEGIN:VEVENT/g) || []).length, 71); assert.ok(t.includes('DTSTART:20261229T063000')); assert.ok(t.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)); assert.ok(t.endsWith('END:VCALENDAR\r\n'));
});
test('a program survives a reload and a backup', () => {
  const p = lean(); save(p, '0-0', '2026-12-28'); P.moveTo(p, '0-1', '2027-01-03'); p.skip.push('0-2');
  assert.deepEqual(L.clean(JSON.parse(JSON.stringify({ sessions: [], program: p })), DEFAULTS).program, p); assert.equal(L.clean({ sessions: [], program: { id: 'x' } }, DEFAULTS).program, null);
});
