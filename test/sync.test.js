import test from 'node:test';
import assert from 'node:assert/strict';
import { stamp, blank, merge, profile } from '../js/sync.js';
import { clean } from '../js/logic.js';
import { DEFAULTS } from '../js/store.js';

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

// Everything version 2 saves, with nothing left at its default.
const V2 = { setup: true, noted: true, levels: { ...DEFAULTS.levels, push: 'decline-pushup', dips: 'raised-dip', back: 'prone-y' }, favs: ['core-5'],
  settings: { body: true, days: [0, 2, 4], kit: ['chair', 'band'], bar: true, sound: false, voice: false, vibrate: false, awake: false, guide: false, rest: 60, goal: 3, minutes: 45, level: 2 },
  routines: [{ id: 7, name: 'Garage', items: [{ id: 'pushup', sets: 3, n: 10, rest: 60, pair: true }, { id: 'plank', sets: 2, n: 40, rest: 60, pair: false }] }],
  program: { id: 'lean', start: '2026-12-28', from: '2026-12-28', days: [0, 1, 2, 3, 4, 5], done: { '0-0': 100, '0-3': 102 }, skip: ['0-1'], moved: { '0-2': '2027-01-03' }, paused: '2027-01-05', base: 30 },
  goals: [{ id: 9, ex: 'l-sit', sets: 1, n: 20, by: '2027-12-31' }], body: [{ d: '2027-01-01', kg: 80.5, waist: 90 }], backupAt: 3, active: null,
  sessions: [{ id: 100, start: 100, end: 1900000, focus: 'full', note: 'ok', name: 'Strength A', src: 'p:lean:Strength A', mode: 'sets', feel: 'hard', light: true, ex: [{ id: 'pushup', sets: [10, 9] }] },
    { id: 101, start: 101, end: 600101, focus: 'full', note: '', name: 'Fitness test', mode: 'test', light: true, ex: [{ id: 'pushup', sets: [30] }, { id: 'squat', sets: [45], by: 'rep' }] },
    { id: 102, start: 102, end: 2400102, focus: 'walk', note: '', name: 'Brisk walk', mode: 'walk', ex: [] },
    { id: 103, start: 103, end: 600103, focus: 'cardio', note: '', mode: 'amrap', feel: 'easy', rounds: 4, ex: [{ id: 'burpee', sets: [10, 10], by: 'rep' }] }] };
const v2check = raw => clean(raw, DEFAULTS), reload = s => { const raw = JSON.parse(JSON.stringify(s)); return { ...v2check(raw), setup: raw.setup, active: raw.active || null }; };
const v2device = (o = {}) => { const d = { s: { ...structuredClone(DEFAULTS), ...structuredClone(o) }, m: blank() }; stamp(d.s, d.m, 1); return d; };
const go = (d, rows, prof, linked) => { const r = merge(d.s, d.m, shuffle(rows), shuffle(prof), linked, v2check); return { ...r, s: reload(r.state), m: r.meta }; };

test('every version 2 field survives a save, a sync to another device and a reload', () => {
  const a = v2device(reload(V2)); for (const k in V2) if (k !== 'settings') assert.deepEqual(a.s[k], V2[k], k); assert.deepEqual(a.s.settings, V2.settings);
  const up = go(a, [], null, false), rows = JSON.parse(JSON.stringify(up.push)), prof = JSON.parse(JSON.stringify(up.pushProfile));
  const b = go(v2device(), rows, prof, false); assert.deepEqual(b.s, a.s);
  const again = go({ s: b.s, m: b.m }, rows, prof, true); assert.deepEqual([again.push.length, again.pushProfile, again.changed], [0, null, false]);
});
test('a first sign-in joins routines, favourites, body log and program with the account', () => {
  const mine = { ...reload(V2), sessions: [] }, theirs = { up: 50, data: { ...structuredClone(DEFAULTS), setup: true, routines: [{ ...V2.routines[0], id: 8, name: 'Hotel' }], favs: ['full-30'], body: [{ d: '2026-12-01', kg: 82 }] } };
  const r = go(v2device(mine), [], theirs, false);
  assert.deepEqual(r.s.routines.map(x => x.name), ['Hotel', 'Garage']); assert.deepEqual(r.s.favs, ['full-30', 'core-5']); assert.equal(r.s.body.length, 2); assert.equal(r.s.program.id, 'lean');
  assert.equal(r.pushProfile.up, 51); assert.equal(r.pushProfile.data.routines.length, 2); assert.equal(r.s.levels.push, 'pushup', 'rungs still come from the account');
});
test('an account written by the old version doesn’t clear version 2 data', () => {
  const r = go(v2device(reload(V2)), [], { up: 99, data: { setup: true, levels: { push: 'archer-pushup', pull: 'pullup', row: 'table-row', legs: 'squat', abs: 'plank' }, settings: { bar: true, sound: true, rest: 90, goal: 4, minutes: 30 } } }, true);
  assert.equal(r.s.levels.push, 'archer-pushup'); assert.equal(r.s.settings.rest, 90); for (const k of ['routines', 'program', 'goals', 'body', 'favs']) assert.deepEqual(r.s[k], V2[k], k); assert.deepEqual(r.s.settings.kit, V2.settings.kit);
});
test('a workout in progress stays on its device in version 2 too', () => {
  const active = { stage: 'main', clock: { i: 2, end: 5 }, log: [1] }, d = v2device({ ...reload(V2), active }), r = go(d, [], { up: 99, data: { ...structuredClone(DEFAULTS), setup: true, active: { log: [] } } }, true);
  assert.deepEqual(r.state.active, active); assert.ok(!('active' in go(d, [], null, true).pushProfile.data));
});

test('swapped exercises follow the account, and so does putting them all back', () => {
  const row = d => ({ up: d.m.pup, data: profile(d.s) }), a = device([w(1)], { swaps: { 'l-pullup': 'pullup' } }, 50), b = device([w(1)], {}, 10);
  assert.ok(!('swaps' in profile({ ...b.s, swaps: null })));
  const got = merge(b.s, b.m, [], row(a), true, check).state; assert.deepEqual(got.swaps, { 'l-pullup': 'pullup' });
  a.s.swaps = {}; a.m.pup = 60; assert.deepEqual(merge(got, { ...b.m, pup: 50 }, [], row(a), true, check).state.swaps, {});
});
