import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as L from '../js/logic.js';
import { EXERCISES, BY_ID, GROUPS, MUSCLES, KIT } from '../js/exercises.js';
import { DEFAULTS } from '../js/store.js';

test('every exercise is complete', () => {
  assert.ok(EXERCISES.length >= 100);
  for (const e of EXERCISES) {
    assert.ok(GROUPS[e.group] && e.name && e.how.length > 30 && e.watch.length > 6, e.id);
    assert.ok(e.main.length && [...e.main, ...e.help].every(m => MUSCLES[m]), e.id);
    assert.ok(e.level >= 1 && e.level <= 5 && e.kit.every(k => KIT[k]), e.id);
    if (GROUPS[e.group].timed) assert.ok(e.hold, e.id);
  }
});
test('search and filters', () => {
  const ids = f => L.search(f).map(e => e.id);
  assert.ok(ids({ q: 'push up' }).includes('pushup')); assert.ok(ids({ q: 'PUSHUP' }).includes('pushup'));
  assert.deepEqual(ids({ q: 'nordic' }), ['nordic-negative']); assert.deepEqual(ids({ q: 'zzz' }), []);
  assert.ok(ids({ muscle: 'calves', level: '1', kit: 'none' }).includes('calf-raise'));
  assert.ok(ids({ kit: 'none' }).every(id => !BY_ID[id].kit.length));
  assert.ok(ids({ kit: 'bar' }).every(id => BY_ID[id].bar));
});
test('plans only use kit the person has, even with none at all', () => {
  const settings = { bar: false, kit: [], rest: 90, goal: 3, minutes: 30, sound: true };
  for (const focus in L.FOCUS) { const p = L.generate({ focus, minutes: 30, levels: DEFAULTS.levels, settings, sessions: [] }); assert.ok(p.items.length >= 2); for (const i of p.items) assert.deepEqual(BY_ID[i.id].kit, []); }
});
test('every script is saved for offline use', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of readdirSync(new URL('../js', import.meta.url))) assert.ok(sw.includes(`'js/${f}'`) || sw.includes(`'js/${f}?v=`), f);
});
test('the lock and account files use one version number everywhere', async () => {
  const { readFileSync } = await import('node:fs'), all = ['index.html', 'js/lock.js', 'sw.js'].flatMap(f => [...readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').matchAll(/(?:account|lock)\.js\?v=(\d+)/g)].map(m => m[1]));
  assert.equal(all.length, 5); assert.equal(new Set(all).size, 1);
});
