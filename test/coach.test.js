import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/coach.js';
import { BY_ID } from '../js/exercises.js';
import { usable, order } from '../js/logic.js';

const D = 864e5, mon = new Date(2026, 11, 28).getTime(), kit = ['chair', 'table', 'wall', 'door', 'towel', 'blocks'];
const me = (x = {}) => ({ sessions: [], settings: { bar: true, kit, rest: 45 }, coach: null, ...x });
const save = (w, t, feel = 'right', f = n => n) => ({ id: t, start: t, end: t + 24e5, focus: 'full', src: w.src, feel, ex: w.items.map(i => ({ id: i.id, sets: (i.per || Array(i.sets).fill(i.target)).map(f) })) });
const PART = { chest: ['chest'], back: ['upperback', 'lats'], shoulders: ['shoulders'], arms: ['triceps', 'biceps'], legs: ['quads', 'glutes', 'hamstrings'], abs: ['abs', 'obliques'] };
const people = { him: me(), beginner: me({ coach: { push: 3, pull: 0, squat: 10 } }), noBar: me({ settings: { bar: false, kit, rest: 60 } }), nothing: me({ settings: { bar: false, kit: [], rest: 60 }, coach: { push: 8, pull: 0, squat: 20 } }), strong: me({ coach: { push: 60, pull: 25, squat: 120 } }) };

test('every part of the body is trained at least three evenings a week, and abs on five', () => {
  for (const [who, c] of Object.entries(people)) for (let w = 0; w < 6; w++) {
    const days = Array.from({ length: 6 }, (_, d) => new Set(C.main(c, mon + (w * 7 + d) * D + 7e7).items.flatMap(i => BY_ID[i.id].main)));
    for (const [p, ms] of Object.entries(PART)) { const n = days.filter(s => ms.some(m => s.has(m))).length; assert.ok(n >= 3, `${who}: ${p} ${n}`); }
    assert.ok(days.slice(0, 5).every(s => s.has('abs') || s.has('obliques')), who);
  }
  assert.equal(C.main(me(), mon + 6 * D), null);
});
test('each workout can be done with what someone has, and never repeats an exercise', () => {
  for (const [who, c] of Object.entries(people)) for (let d = 0; d < 7; d++) for (const w of [C.main(c, mon + d * D), C.morning(c, mon + d * D)]) if (w) {
    const ids = w.items.map(i => i.id); assert.equal(new Set(ids).size, ids.length, `${who} ${w.name} ${ids}`); assert.ok(ids.every(id => usable(BY_ID[id], c.settings)), `${who} ${ids}`);
    assert.ok(w.items.every(i => i.sets > 0 && (i.per || [i.target]).every(n => n > 0))); assert.ok(order(w.items).length > 8);
  }
});
test('main workouts take about 40 minutes and mornings about 10', () => {
  for (let d = 0; d < 6; d++) { const m = C.minutes(C.main(me(), mon + d * D), true); assert.ok(m >= 30 && m <= 45, `${d}: ${m}`); }
  assert.ok(C.minutes(C.morning(me(), mon)) <= 12);
});
test('the first week holds 600 push-ups and 600 squats, and a full year climbs to 500 in one go', () => {
  const c = me(), first = C.weekPlan(c, mon); assert.ok(first.push.reps >= 600 && first.legs.reps >= 600, `${first.push.reps} ${first.legs.reps}`);
  let big = 0; for (let w = 0; w < 52; w++) { const wk = mon + w * 7 * D, v = C.volume('push', c, wk + 1); assert.ok(v > big || v === C.GOAL, `week ${w}: ${v}`); big = v; for (let d = 0; d < 7; d++) for (const [h, f] of [[6, C.morning], [18, C.main]]) { const t = wk + d * D + h * 36e5, x = f(c, t); if (x) c.sessions.push(save(x, t)); } }
  const r = Object.fromEntries(C.road(c.sessions).map(x => [x.k, x.n])); assert.ok(r.push >= 500 && r.squat >= 500 && r.pull >= 300, JSON.stringify(r));
});
test('the big day grows with what was done and how it felt', () => {
  const day = (feel, f, ago = 7) => C.volume('push', me({ sessions: [save(C.main(me(), mon), mon, feel, f)] }), mon + ago * D);
  assert.equal(C.volume('push', me(), mon), 80); assert.equal(day('right'), 84); assert.equal(day('easy'), 86); assert.equal(day('hard'), 80); assert.equal(day('right', undefined, 21), 68);
  const two = me({ sessions: [save(C.main(me(), mon), mon), save(C.main(me(), mon), mon + 7 * D, 'right', n => Math.round(n / 3))] }); assert.equal(C.volume('push', two, mon + 14 * D), 80); // cut short: try the same again
});
test('topping out a range moves up a rung, struggling moves down, and mornings change nothing', () => {
  const thu = mon + 3 * D, w = C.main(me(), thu), press = c => C.main(c, thu + 7 * D).items[0].id, at = (feel, n) => me({ sessions: [{ ...save(w, thu, feel), ex: [{ id: 'decline-pushup', sets: Array(4).fill(n) }] }] });
  assert.equal(w.items[0].id, 'decline-pushup'); assert.equal(press(at('right', 20)), 'archer-pushup'); assert.equal(press(at('right', 15)), 'decline-pushup'); assert.equal(press(at('hard', 6)), 'knee-pushup');
  assert.deepEqual(C.main(me({ sessions: [save(C.morning(me(), mon), mon)] }), mon + 5e7).items, C.main(me(), mon + 5e7).items);
});
test('what comes next: morning before noon, then the main workout, and only mornings on Sunday', () => {
  const at = (d, h) => mon + d * D + h * 36e5, am = d => save(C.morning(me(), at(d, 7)), at(d, 7)), pm = d => save(C.main(me(), at(d, 18)), at(d, 18)), s = (t, ...l) => { const x = C.status(me({ sessions: l }), t); return [x.next, x.other]; };
  assert.deepEqual(s(at(0, 7)), ['morning', 'main']); assert.deepEqual(s(at(0, 8), am(0)), ['main', null]); assert.deepEqual(s(at(0, 18)), ['main', 'morning']); assert.deepEqual(s(at(0, 20), pm(0)), ['morning', null]); assert.deepEqual(s(at(0, 20), am(0), pm(0)), [null, null]);
  assert.deepEqual(s(at(6, 18)), ['morning', null]); assert.deepEqual(s(at(6, 18), am(6)), [null, null]);
});
test('two evenings open with hard, low-rep sets and long rests, kept apart from the other sets', () => {
  const w = [1, 5].map(d => C.main(me(), mon + d * D)), ids = w.flatMap(x => x.items.filter(i => i.hard).map(i => i.id));
  assert.deepEqual(ids, ['l-pullup', 'archer-pushup', 'box-pistol']); for (const x of w) for (const i of x.items.slice(0, 2)) assert.ok(i.rest >= 75 && (!i.hard || i.sets === 4 && i.target <= 6));
  const sat = mon + 5 * D, c = n => me({ sessions: [{ ...save(w[1], sat), ex: [{ id: 'archer-pushup', sets: Array(4).fill(n) }] }] });
  assert.equal(C.main(c(4), sat + 7 * D).items[0].target, 5); assert.equal(C.main(c(6), sat + 7 * D).items[0].id, 'one-arm-pushup'); assert.equal(C.main(c(6), sat + 5 * D).items[0].id, 'decline-pushup');
});
test('no evening piles up pushing, and pulling is close behind over the week', () => {
  const n = (d, g) => C.main(me(), mon + d * D).items.filter(i => g.includes(BY_ID[i.id].group)).reduce((a, i) => a + i.sets, 0), all = g => [0, 1, 2, 3, 4, 5].map(d => n(d, g));
  const push = all(['push', 'dips']), pull = all(['pull', 'row']); assert.ok(Math.max(...push) <= 11, push); assert.ok(pull.reduce((a, b) => a + b) >= push.reduce((a, b) => a + b) * .75, `${push} ${pull}`);
});
test('numbers are checked before they are trusted', () => {
  assert.deepEqual(C.cleanCoach({ push: 20, pull: 12, squat: 40, x: 1 }), { push: 20, pull: 12, squat: 40 }); for (const x of [null, {}, { push: -1, pull: 1, squat: 1 }, { push: '20', pull: 1, squat: 1 }]) assert.equal(C.cleanCoach(x), null);
});
