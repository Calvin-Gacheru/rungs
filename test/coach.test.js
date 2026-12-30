import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/coach.js';
import { BY_ID } from '../js/exercises.js';
import * as T from '../js/timers.js';
import { AREA, usable, order, totals } from '../js/logic.js';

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
  for (const [who, c] of Object.entries(people)) for (let d = 0; d < 7; d++) for (const w of [C.main(c, mon + d * D)]) if (w) {
    const ids = w.items.map(i => i.id); assert.equal(new Set(ids).size, ids.length, `${who} ${w.name} ${ids}`); assert.ok(ids.every(id => usable(BY_ID[id], c.settings)), `${who} ${ids}`);
    assert.ok(w.items.every(i => i.sets > 0 && (i.per || [i.target]).every(n => n > 0))); assert.ok(order(w.items).length > 8);
  }
});
test('main workouts take 25 to 45 minutes with seven exercises at most', () => {
  for (let d = 0; d < 6; d++) { const m = C.minutes(C.main(me(), mon + d * D), true); assert.ok(m >= 25 && m <= 45, `${d}: ${m}`); assert.ok(C.main(me(), mon + d * D).items.length <= 7); }
});
test('the first week holds 230 push-ups and 380 reps for legs, and a full year climbs to the caps and stays there', () => {
  const c = me(), first = C.weekPlan(c, mon); assert.ok(first.push.reps >= 230 && first.legs.reps >= 380, `${first.push.reps} ${first.legs.reps}`);
  let big = 0; for (let w = 0; w < 52; w++) { const wk = mon + w * 7 * D, v = C.volume('push', c, wk + 1); assert.ok(v > big || v === C.CAP.push || C.easyWeek(c, wk + 1) || C.easyWeek(c, wk - 6 * D), `week ${w}: ${v}`); assert.ok(v >= big && v <= C.CAP.push); big = v; for (let d = 0; d < 7; d++) for (const [h, f] of [[18, C.main]]) { const t = wk + d * D + h * 36e5, x = f(c, t); if (x) c.sessions.push(save(x, t)); } }
  const r = Object.fromEntries(C.road(c.sessions).map(x => [x.k, x.n])); assert.ok(r.push >= 200 && r.squat >= 200 && r.pull >= 80 && r.push < 260, JSON.stringify(r)); for (let d = 0; d < 6; d++) assert.ok(C.minutes(C.main(c, mon + (52 * 7 + d) * D), true) <= 55, d);
  assert.ok(C.main(c, mon + 52 * 7 * D).items[0].load); assert.ok(!C.main(me(), mon).items[0].load);
});
test('the big day grows with what was done and how it felt', () => {
  const day = (feel, f, ago = 7) => C.volume('push', me({ sessions: [save(C.main(me(), mon), mon, feel, f)] }), mon + ago * D);
  assert.equal(C.volume('push', me(), mon), 100); assert.equal(day('right'), 105); assert.equal(day('easy'), 108); assert.equal(day('hard'), 100); assert.equal(day('right', undefined, 21), 85);
  const two = me({ sessions: [save(C.main(me(), mon), mon), save(C.main(me(), mon), mon + 7 * D, 'right', n => Math.round(n / 3))] }); assert.equal(C.volume('push', two, mon + 14 * D), 100); // cut short: try the same again
});
test('the fifth week halves the sets if the four before it were trained, and the numbers carry on after it', () => {
  const c = me(), at = (w, d) => mon + (w * 7 + d) * D + 18 * 36e5; for (let w = 0; w < 4; w++) for (let d = 0; d < 6; d++) c.sessions.push(save(C.main(c, at(w, d)), at(w, d)));
  assert.ok(!C.easyWeek(c, at(3, 0)) && C.easyWeek(c, at(4, 0)) && !C.easyWeek(me(), at(4, 0)));
  const full = C.volume('push', c, at(4, 0)), w = C.main(c, at(4, 0)), sum = w => w.items.reduce((a, i) => a + i.sets, 0); assert.ok(w.easy && w.items.every(i => i.sets >= 1 && !i.max && (!i.per || i.per.length === i.sets))); assert.ok(sum(w) <= sum(C.main(c, at(3, 0))) * .65);
  assert.equal(C.main(c, at(4, 1)).cardio.spec.rounds, 1);
  for (let d = 0; d < 6; d++) c.sessions.push(save(C.main(c, at(4, d)), at(4, d))); assert.equal(C.volume('push', c, at(5, 0)), full); assert.ok(!C.main(c, at(5, 0)).easy);
});
test('a short evening is the first block, counts as the day, and keeps the big set growing', () => {
  for (let d = 0; d < 6; d++) { const w = C.main(me(), mon + d * D), q = C.quick(w); assert.deepEqual(q.items, w.items.filter(i => i.block === 0)); assert.ok(q.items.length === 2 && !q.cardio && q.src === w.src && C.minutes(q, true) <= 26, `${d} ${C.minutes(q, true)}`); }
  const s = save(C.quick(C.main(me(), mon)), mon); assert.equal(C.status(me({ sessions: [s] }), mon + 19 * 36e5).next, null); assert.ok(C.volume('push', me({ sessions: [s] }), mon + 7 * D) > 100);
});
test('topping out a range moves up a rung, struggling moves down, and old mornings change nothing', () => {
  const fri = mon + 4 * D, w = C.main(me(), fri), tri = c => C.main(c, fri + 7 * D).items.find(i => i.block === 2).id, at = (feel, n) => me({ sessions: [{ ...save(w, fri, feel), ex: [{ id: 'diamond-pushup', sets: Array(4).fill(n) }] }] });
  assert.equal(w.items.find(i => i.block === 2).id, 'diamond-pushup'); assert.equal(tri(at('right', 18)), 'planche-pushup'); assert.equal(tri(at('right', 15)), 'diamond-pushup'); assert.equal(tri(at('hard', 6)), 'knee-pushup');
  assert.deepEqual(C.main(me({ sessions: [{ ...save(C.main(me(), mon + 3 * D), mon, 'hard', () => 40), src: 'morning' }] }), mon + 5e7).items, C.main(me(), mon + 5e7).items);
});
test('mornings and Sundays are for a challenge, and the main workout opens at noon', () => {
  const at = (d, h) => mon + d * D + h * 36e5, pm = d => save(C.main(me(), at(d, 18)), at(d, 18)), s = (t, l = [], x) => C.status(me({ sessions: l, ...x }), t).next, ill = { skips: [{ d: '2026-12-28', why: 'ill', note: '' }] };
  assert.equal(s(at(0, 7)), 'challenge'); assert.equal(s(at(0, 12)), 'main'); assert.equal(s(at(0, 20), [pm(0)]), null); assert.equal(s(at(1, 7), [pm(0)]), 'challenge'); assert.equal(s(at(6, 18)), 'challenge');
  assert.equal(s(at(0, 13), [], ill), null); assert.equal(s(at(1, 13), [], ill), 'main'); assert.equal(C.morning, undefined);
});
test('old skipped mornings are still read, and kegels are kept as a clean list of days', () => {
  assert.equal(C.cleanSkips('x'), null); assert.deepEqual(C.cleanSkips([{ d: '2026-12-28', why: 'busy', note: 'a', z: 1 }, { d: 'x', why: 'busy' }, { d: '2026-12-28', why: 'toString' }]), [{ d: '2026-12-28', why: 'busy', note: 'a' }]);
  assert.equal(C.cleanKegels(null), null); assert.deepEqual(C.cleanKegels(['2026-12-29', '2026-12-28', '2026-12-29', 'x', 3]), ['2026-12-28', '2026-12-29']);
});
test('pairs never work the same main muscle, and no evening uses bench dips', () => {
  for (const w of [0, 4, 8]) for (let d = 0; d < 6; d++) { const l = C.main(me(), mon + (w * 7 + d) * D).items; assert.ok(l.every(i => BY_ID[i.id].group !== 'dips'));
    for (const a of l) for (const b of l) if (a !== b && a.block === b.block) assert.ok(!BY_ID[a.id].main.some(m => BY_ID[b.id].main.includes(m)), `${w} ${d}: ${a.id} ${b.id}`); }
});
test('exercises stay for four weeks at a time', () => {
  const ids = w => Array.from({ length: 6 }, (_, d) => C.main(me(), mon + (w * 7 + d) * D).items.map(i => i.id)).join();
  assert.equal(ids(0), ids(3)); assert.notEqual(ids(3), ids(4)); assert.equal(ids(4), ids(7));
});
test('two evenings open with hard, low-rep sets and long rests, kept apart from the other sets', () => {
  const w = [1, 4].map(d => C.main(me(), mon + d * D)), ids = w.flatMap(x => x.items.filter(i => i.hard).map(i => i.id));
  assert.deepEqual(ids, ['l-pullup', 'archer-pushup', 'box-pistol']); for (const x of w) for (const i of x.items.slice(0, 2)) assert.ok(i.rest >= 75 && (!i.hard || i.sets === 4 && i.target <= 6));
  const sat = mon + 4 * D, c = n => me({ sessions: [{ ...save(w[1], sat), ex: [{ id: 'archer-pushup', sets: Array(4).fill(n) }] }] });
  assert.equal(C.main(c(4), sat + 7 * D).items[0].target, 5); assert.equal(C.main(c(6), sat + 7 * D).items[0].id, 'one-arm-pushup');
});
test('no evening piles up pushing, and pulling is close behind over the week', () => {
  const n = (d, g) => C.main(me(), mon + d * D).items.filter(i => g.includes(BY_ID[i.id].group) && !BY_ID[i.id].iso).reduce((a, i) => a + i.sets, 0), all = g => [0, 1, 2, 3, 4, 5].map(d => n(d, g));
  const push = all(['push', 'dips']), pull = all(['pull', 'row']); assert.ok(Math.max(...push) <= 13, push); assert.deepEqual(push.map(n => n > 0), [true, false, true, false, true, false]); assert.deepEqual(pull.map(n => n > 0), [false, true, false, true, false, true]); assert.ok(pull.reduce((a, b) => a + b) >= push.reduce((a, b) => a + b) * .75, `${push} ${pull}`);
});
test('three evenings end with cardio, saved by the clock, that eases in and never counts as reps', () => {
  const w = [0, 1, 2, 3, 4, 5].map(d => C.main(me(), mon + d * D)); assert.deepEqual(w.map(x => !!x.cardio), [false, true, false, true, false, true]);
  for (const id of ['shadow-boxing', 'burpee', 'jump-squat', 'skipping']) assert.ok(w.filter(x => x.cardio?.items.some(i => i.id === id)).length >= 2, id);
  const a = { ...w[1], stage: 'cardio', start: 1, log: [{ i: 0, n: 3 }], idle: 0 }, segs = T.timeline(a, me().settings); T.startClock(a, segs, 1); T.sync(a, segs, 1e9); const ex = T.results(a, me().settings);
  assert.deepEqual(ex[0], { id: 'l-pullup', sets: [3] }); assert.deepEqual(ex.slice(1).map(e => [e.by, ...e.sets]), Array(4).fill(['sec', 30, 30]));
  const done = n => me({ sessions: Array.from({ length: n }, (_, i) => ({ id: i, start: mon - (i + 1) * D, end: mon, focus: 'full', src: 'day:1', feel: 'right', ex: ex.slice(1) })) });
  assert.equal(C.main(done(4), mon + D).cardio.spec.work, 35); assert.equal(C.main(done(90), mon + D).cardio.spec.work, 50);
  const t = totals([{ start: mon, end: mon, src: 'day:1', ex }], mon, mon + D); assert.equal(t.cardio.mins, 4); assert.equal(t.legs.timed, 0);
});
test('a swap holds in every workout, never doubles an exercise, and can be put back', () => {
  let s = C.setSwap(null, 'l-pullup', 'wide-pullup'); const tue = mon + D, first = (x, t = tue) => C.main(me(x), t).items[0];
  assert.equal(first({ swaps: s }).id, 'wide-pullup'); assert.equal(first({ swaps: s }).was, 'l-pullup'); assert.ok(first({ swaps: s }).hard);
  const w = C.main(me({ swaps: s }), tue), up = first({ swaps: s, sessions: [save(w, tue)] }, tue + 7 * D); assert.equal(up.id, 'wide-pullup'); assert.ok(up.target > w.items[0].target);
  s = C.setSwap(s, 'l-pullup', 'l-pullup'); assert.deepEqual(s, {}); assert.equal(first({ swaps: s }).id, 'l-pullup');
  const gone = C.main(me({ swaps: { 'l-pullup': '', burpee: '' } }), tue); assert.deepEqual(gone.out, ['l-pullup', 'burpee']); assert.equal(gone.cardio.items.length, 3);
  const both = C.main(me({ swaps: { 'l-pullup': 'close-chinup' } }), tue).items.map(i => i.id); assert.equal(new Set(both).size, both.length);
  assert.equal(C.main(me({ swaps: { pullup: 'chinup' } }), mon + 5 * D).items[0].id, 'chinup');
  assert.equal(C.swapped('a', { a: 'b', b: 'a' }), 'a'); assert.equal(C.cleanSwaps([]), null); assert.deepEqual(C.cleanSwaps({ pullup: 'nope', burpee: '', pushup: 'pushup' }), { burpee: '' });
});
test('every exercise in the plan has something to swap to', () => {
  for (const [who, c] of Object.entries(people)) for (let d = 0; d < 7; d++) for (const w of [C.main(c, mon + d * D)]) if (w) for (const [l, cardio] of [[w.items], [w.cardio?.items || [], true]]) for (const i of l) {
    const o = C.options(i.id, c, { avoid: l.map(x => x.id), main: i.main, cardio }), e = BY_ID[i.id];
    if (!cardio && !i.main && e.group !== 'cardio') { const all = Object.values(BY_ID).filter(x => AREA[x.group] === AREA[e.group] && x.id !== 'scap-pull' && !l.some(y => y.id === x.id) && usable(x, c.settings) && x.main.includes(e.main[0])); if (all.length) assert.equal(o.length, all.length, `${who} ${i.id}`); } assert.ok(o.length || i.main, `${who} ${i.id}`); assert.ok(o.every(x => usable(BY_ID[x.id], c.settings) || x.id === 'skipping'));
    for (const x of o) { const y = C.main({ ...c, swaps: { [i.id]: x.id } }, mon + d * D); if (y) { const ids = y.items.map(k => k.id); assert.equal(new Set(ids).size, ids.length); assert.ok(y.items.every(k => k.target > 0)); } }
  }
});
test('numbers are checked before they are trusted', () => {
  assert.deepEqual(C.cleanCoach({ push: 20, pull: 12, squat: 40, x: 1 }), { push: 20, pull: 12, squat: 40 }); for (const x of [null, {}, { push: -1, pull: 1, squat: 1 }, { push: '20', pull: 1, squat: 1 }]) assert.equal(C.cleanCoach(x), null);
});
test('no exercise follows itself, none has more than four sets, and the big lift comes in kinds that share its reps', () => {
  for (const [who, c] of Object.entries(people)) for (let w = 0; w < 12; w++) for (let d = 0; d < 6; d++) {
    const x = C.main(c, mon + (w * 7 + d) * D), o = order(x.items); assert.ok(x.items.every(i => i.sets <= 4), `${who} ${d}`); for (let k = 1; k < o.length; k++) assert.notEqual(o[k].i, o[k - 1].i, `${who} ${w} ${d} ${x.items[o[k].i].id}`);
  }
  const wed = C.main(me(), mon + 2 * D), sq = wed.items.filter(i => i.kind), n = sq.reduce((a, i) => a + i.sets * i.target * (BY_ID[i.id].side ? 2 : 1), 0); assert.equal(sq.length, 3); assert.ok(Math.abs(n - C.volume('squat', me(), mon + 2 * D)) < 15, n);
  assert.ok(wed.items.filter(i => BY_ID[i.id].main.includes('shoulders')).reduce((a, i) => a + i.sets, 0) >= 10);
  const old = me({ sessions: [{ id: 1, start: mon + 2 * D, end: mon + 2 * D, src: 'day:2', ex: [{ id: 'squat', sets: Array(8).fill(20) }] }] }); assert.equal(C.volume('squat', old, mon + 9 * D), 168); // an old evening of plain squats still counts in full
});
