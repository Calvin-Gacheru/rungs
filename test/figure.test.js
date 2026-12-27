import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { figure } from '../js/figure.js';
import { EXERCISES } from '../js/exercises.js';

const at = f => new URL(`../${f}`, import.meta.url);
test('every exercise has a still and a clip, and nothing else is in the folder', () => {
  for (const dir of ['clips', 'clips/dark']) {
    const files = readdirSync(at(dir)).filter(f => f !== 'dark').sort();
    assert.deepEqual(files, EXERCISES.flatMap(e => [`${e.id}.mp4`, `${e.id}.webp`]).sort());
    for (const f of files) assert.ok(statSync(at(`${dir}/${f}`)).size > 1000, f);
  }
});
test('pictures point at files that exist and are described when they matter', () => {
  for (const e of EXERCISES) {
    for (const move of [false, true]) for (const [, f] of figure(e.id, { move }).matchAll(/(?:src|poster)="([^"]+)"/g)) assert.ok(statSync(at(f)).size, f);
    assert.match(figure(e.id, { move: true, label: e.name }), /role="img" aria-label="/); assert.match(figure(e.id), /aria-hidden="true"/);
  }
});
test('clips can play inside the page on a phone', () => { for (const a of ['muted', 'loop', 'playsinline', 'poster=']) assert.ok(figure('pushup', { move: true }).includes(a), a); });
test('a new app version keeps the saved clips', () => assert.match(readFileSync(at('sw.js'), 'utf8'), /k !== CACHE && k !== CLIPS/));
