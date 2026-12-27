import test from 'node:test';
import assert from 'node:assert/strict';
import { stamp, blank, merge } from '../js/sync.js';
import { clean } from '../js/logic.js';

const D = { settings: { bar: true, sound: true, rest: 90, goal: 3, minutes: 30 }, levels: { push: 'pushup', pull: 'dead-hang', row: 'towel-row', legs: 'squat', abs: 'plank' } };
const w = (id, n = 5) => ({ id, start: id, end: id, focus: 'push', note: '', ex: [{ id: 'pushup', sets: [n] }] });
const check = raw => clean(raw, D);
const device = (sessions = [], o = {}, pup) => { const d = { s: { setup: true, sessions, active: null, ...structuredClone(D), ...o }, m: blank() }; stamp(d.s, d.m, 1); if (pup) d.m.pup = pup; return d; };
// Postgres hands JSON back with its keys in another order.
const shuffle = v => (Array.isArray(v) ? v.map(shuffle) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, shuffle(x)])) : v);
// A stand-in account that follows the database rule: stale writes are ignored.
const cloud = () => { const rows = new Map(); let prof = null; return { rows, get prof() { return prof; },
  sync(d, linked = true) { const r = merge(d.s, d.m, shuffle([...rows.values()]), shuffle(prof), linked, check); for (const x of r.push) if (!rows.has(x.id) || x.up >= rows.get(x.id).up) rows.set(x.id, x); if (r.pushProfile && (!prof || r.pushProfile.up >= prof.up)) prof = r.pushProfile; stamp(r.state, r.meta, 5000); return { s: r.state, m: r.meta }; } }; };
const edit = (d, fn, now) => { d = structuredClone(d); fn(d.s); stamp(d.s, d.m, now); return d; };
const sets = d => d.s.sessions.map(x => x.ex[0].sets[0]);

test('history made before sync existed is uploaded', () => {
  const c = cloud(); c.sync(device([w(1), w(2)]));
  assert.equal(c.rows.size, 2);
});
test('two devices end up with the same workouts', () => {
  const c = cloud(); let a = c.sync(device([w(1, 5)]), false), b = c.sync(device([w(2, 6)]), false);
  a = c.sync(a); assert.deepEqual(sets(a), [5, 6]); assert.deepEqual(sets(b), [5, 6]);
});
test('the newest edit wins, whichever device syncs first', () => {
  const c = cloud(); let a = c.sync(device([w(1, 5)])), b = c.sync(device([]), false);
  a = edit(a, s => { s.sessions[0].ex[0].sets = [7]; }, 100); b = edit(b, s => { s.sessions[0].ex[0].sets = [9]; }, 200);
  b = c.sync(b); a = c.sync(a); b = c.sync(b);
  assert.deepEqual([sets(a), sets(b)], [[9], [9]]);
});
test('deleting reaches the other device, and undo brings it back', () => {
  const c = cloud(); let a = c.sync(device([w(1), w(2)])), b = c.sync(device([]), false); const old = a.s.sessions[0];
  a = c.sync(edit(a, s => { s.sessions = s.sessions.slice(1); }, 100)); b = c.sync(b);
  assert.equal(b.s.sessions.length, 1); assert.equal(c.rows.get(1).data, null);
  a = c.sync(edit(a, s => { s.sessions = [old, ...s.sessions]; }, 100)); b = c.sync(b);
  assert.equal(b.s.sessions.length, 2);
});
test('a new device takes the account’s rungs instead of overwriting them', () => {
  const c = cloud(); c.sync(device([], { levels: { ...D.levels, push: 'archer-pushup' } }, 50));
  const b = c.sync(device([], {}, 999), false);
  assert.equal(b.s.levels.push, 'archer-pushup'); assert.equal(c.prof.data.levels.push, 'archer-pushup');
});
test('a second sync with no changes sends nothing', () => {
  const c = cloud(), a = c.sync(device([w(1), w(2)])), b = c.sync(device([]), false);
  for (const d of [a, b]) { const r = merge(d.s, d.m, shuffle([...c.rows.values()]), shuffle(c.prof), true, check); assert.deepEqual([r.push.length, r.pushProfile, r.changed], [0, null, false]); }
});
test('bad rows from the account are ignored', () => {
  const d = device([w(1)]), r = merge(d.s, d.m, [{ id: 9, up: 5, gone: false, data: { ex: 'x' } }, { id: 8, up: 5, gone: false, data: null }], { up: 9, data: {} }, true, check);
  assert.equal(r.state.sessions.length, 1);
});
test('fields added by a later version of the app sync too', () => {
  const pass = r => ({ ...r, sessions: r.sessions }), d = device([{ ...w(1), feel: 'hard' }], { routines: [{ name: 'Mine' }] });
  const r = merge(d.s, d.m, [], null, true, pass);
  assert.equal(r.push[0].data.feel, 'hard'); assert.equal(r.pushProfile.data.routines[0].name, 'Mine');
  const e = device([]), back = merge(e.s, e.m, r.push, r.pushProfile, false, pass);
  assert.equal(back.state.sessions[0].feel, 'hard'); assert.equal(back.state.routines[0].name, 'Mine');
});
test('a workout in progress stays on its device', () => {
  const d = device([], { active: { log: [1] } });
  assert.equal(merge(d.s, d.m, [], null, true, check).pushProfile.data.active, undefined);
  assert.deepEqual(merge(d.s, d.m, [], { up: 99, data: { ...D, setup: true } }, true, check).state.active, { log: [1] });
});
