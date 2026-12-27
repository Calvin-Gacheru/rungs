// Pure rules: no DOM, no storage. Tested in test/logic.test.js.
import { cleanRoutine, W_BY_ID } from './workouts.js';
import { cleanProgram } from './plan.js';
import { GOALS, cleanGoal, cleanBody } from './stats.js';
import { EXERCISES, BY_ID, GROUPS, KIT, MUSCLES, isVariant } from './exercises.js';

export const FOCUS = { full: 'Full body', push: 'Push', pull: 'Pull', legs: 'Legs', abs: 'Abs' };
// Which area an exercise belongs to, and every label a saved workout can carry.
export const AREA = { push: 'push', dips: 'push', pull: 'pull', row: 'pull', back: 'pull', legs: 'legs', abs: 'abs', cardio: 'cardio', mobility: 'mobility' };
export const AREAS = { ...FOCUS, cardio: 'Conditioning', mobility: 'Mobility', walk: 'Walk' };
export const HOME_KIT = ['chair', 'table', 'wall', 'door', 'towel', 'blocks']; // assumed until someone says otherwise
const WORK = 40; // seconds a set takes, on average

export const missing = (e, s) => e.kit.filter(k => (k === 'bar' ? !s.bar : !(s.kit || HOME_KIT).includes(k)));
export const usable = (e, s) => !missing(e, s).length;
export const pullGroup = s => (s.bar ? 'pull' : ladder('row', s).length ? 'row' : 'back');
export const activeGroups = s => ['push', pullGroup(s), 'legs', 'abs'];
export const ladder = (group, s) => EXERCISES.filter(e => e.group === group && !isVariant(e) && usable(e, s));
export const fullLadder = group => EXERCISES.filter(e => e.group === group && !isVariant(e));

// The current rung, stepping down to the nearest usable one if the bar is gone.
export function current(group, levels, s) {
  const all = fullLadder(group), ok = ladder(group, s);
  let i = Math.max(0, all.findIndex(e => e.id === levels[group]));
  while (i > 0 && !ok.includes(all[i])) i--;
  return ok.includes(all[i]) ? all[i] : ok[0] || null;
}
// Exercises screen search: every word must appear in the name, muscles, group or kit.
export function search({ q = '', muscle, kit, level }, s) {
  const words = q.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(' ').filter(Boolean);
  return EXERCISES.filter(e => {
    const text = [e.name, GROUPS[e.group].name, ...[...e.main, ...e.help].map(m => MUSCLES[m]), ...e.kit.map(k => KIT[k])].join(' ').toLowerCase().replace(/-/g, ' ');
    return words.every(w => text.includes(w) || text.replace(/ /g, '').includes(w)) && (!muscle || e.main.includes(muscle) || e.help.includes(muscle))
      && (!kit || (kit === 'none' ? !e.kit.length : kit === 'mine' ? !s || usable(e, s) : e.kit.includes(kit))) && (!level || e.level === +level);
  }).sort((a, b) => (muscle ? b.main.includes(muscle) - a.main.includes(muscle) : 0));
}
export function neighbour(id, step, s) {
  const e = BY_ID[id], l = ladder(e.group, s), i = l.indexOf(e);
  return i < 0 ? null : l[i + step] || null;
}
export function variants(group, levels, s) {
  const i = fullLadder(group).findIndex(e => e.id === levels[group]);
  return EXERCISES.filter(e => e.group === group && isVariant(e) && usable(e, s) && e.from <= Math.max(0, i));
}

// The last time this was done as normal sets. Timed circuits and lighter weeks don't count.
export function lastTime(id, sessions) {
  for (let i = sessions.length - 1; i >= 0; i--) {
    if (sessions[i].light) continue;
    const hit = sessions[i].ex.find(e => e.id === id && e.sets.length && !e.by);
    if (hit) return { sets: hit.sets, feel: sessions[i].feel };
  }
  return null;
}
// Next target: last time's weakest set plus one (five seconds for holds), kept inside the range.
// "Too easy" adds two more steps. "Too hard" goes one step down, and may drop a little below the range.
export function target(id, sessions, lo = BY_ID[id].lo, hi = BY_ID[id].hi) {
  const last = lastTime(id, sessions); if (!last) return lo;
  const step = BY_ID[id].hold ? 5 : 1, n = Math.min(...last.sets) + step * (last.feel === 'hard' ? -1 : last.feel === 'easy' ? 3 : 1);
  return Math.max(last.feel === 'hard' ? Math.ceil(lo * .6) : lo, Math.min(hi, n));
}
// Timed workouts have no reps to adjust, so the work time moves 5 seconds each time one felt easy or hard.
export const shift = (src, sessions) => sessions.filter(x => x.src === src && !x.light).reduce((n, x) => Math.max(-10, Math.min(10, n + (x.feel === 'hard' ? -5 : x.feel === 'easy' ? 5 : 0))), 0);
export const aim = (it, s) => it.per?.[Math.min(s, it.per.length - 1)] ?? it.target;
// Three sets, all at the top of the range: ready for the next rung.
export function ready(entry) {
  const e = BY_ID[entry.id];
  return !!e && !isVariant(e) && !entry.by && entry.sets.length >= 3 && entry.sets.every(n => n >= e.hi);
}

export function generate({ focus, minutes, levels, settings: s, sessions, seed = sessions.length }) {
  const rest = minutes <= 15 ? Math.min(60, s.rest) : s.rest;
  const total = Math.max(4, Math.floor(((minutes - 3) * 60) / (WORK + rest)));
  const per = total < 10 ? 2 : 3;
  const P = pullGroup(s);
  const main = g => current(g, levels, s);
  const vars = g => { const v = variants(g, levels, s); return v.map((_, i) => v[(i + seed) % v.length]); };
  const easier = g => main(g) && neighbour(main(g).id, -1, s);
  const mix = (...lists) => { const out = []; for (let i = 0; lists.some(l => i < l.length); i++) for (const l of lists) if (l[i]) out.push(l[i]); return out; };
  const more = g => [...vars(g), easier(g)].filter(Boolean);
  const pool = {
    full: [main('push'), main(P), main('legs'), main('abs'), ...mix(more('legs'), more('push'), more('abs'), more(P))],
    push: [main('push'), ...mix(more('push'), [main('abs')], [main('dips')])],
    pull: [main(P), ...mix(more(P), [main('abs')], vars('abs'))],
    legs: [main('legs'), ...mix(more('legs'), [main('abs')])],
    abs: [main('abs'), ...more('abs')],
  }[focus];
  let list = [...new Set(pool)].filter(Boolean);
  // Low rungs unlock few variations, so a long session tops up with abs and legs work.
  if (list.length < total / 4) list = [...new Set([...list, ...vars('abs'), main('legs'), ...vars('legs')])].filter(Boolean);
  const n = Math.max(2, Math.min(list.length, Math.round(total / per)));
  const sets = Math.max(2, Math.min(4, Math.floor(total / n)));
  return { focus, minutes, rest, items: pairUp(list.slice(0, n)).map(e => ({ id: e.id, sets, target: target(e.id, sessions) })) };
}
// Where possible, put a different area second in each pair.
function pairUp(list) {
  const left = [...list], out = [];
  while (left.length) {
    const a = left.shift(), j = left.findIndex(e => AREA[e.group] !== AREA[a.group]);
    out.push(a); if (left.length) out.push(left.splice(Math.max(0, j), 1)[0]);
  }
  return out;
}
export const estimate = p => Math.round(3 + p.items.reduce((a, i) => a + i.sets, 0) * (WORK + p.rest) / 60);

// Exercises run in alternating pairs, so one muscle group rests while the other works.
// With `own`, only exercises marked `pair` are joined to the next one, as a superset; `go` means no rest before the next step.
export function order(items, own = false) {
  const steps = [];
  for (let i = 0; i < items.length;) {
    const join = i + 1 < items.length && (!own || items[i].pair), pair = join ? [i, i + 1] : [i];
    for (let s = 0; s < Math.max(...pair.map(k => items[k].sets)); s++)
      for (const k of pair) if (s < items[k].sets) steps.push({ i: k, s, ...(own && join && k === i && s < items[i + 1].sets && { go: true }) });
    i += pair.length;
  }
  return steps;
}

const DAY = 864e5;
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const weekStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const shiftWeek = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + 7 * n); return d.getTime(); };
export const daysIn = (sessions, from, to) => new Set(sessions.filter(x => x.start >= from && x.start < to).map(x => dayKey(x.start))).size;

export function weekStreak(sessions, goal, now) {
  let w = weekStart(now), n = daysIn(sessions, w, shiftWeek(w, 1)) >= goal ? 1 : 0;
  for (;;) { const p = shiftWeek(w, -1); if (daysIn(sessions, p, w) < goal) return n; n++; w = p; }
}
// Three or fewer days a week: full body. More: whichever area has waited longest.
export function suggest(sessions, s) {
  if (s.goal <= 3) return 'full';
  const seen = { push: 0, pull: 0, legs: 0 };
  for (const x of sessions) for (const e of x.ex) { const k = AREA[BY_ID[e.id]?.group]; if (k in seen) seen[k] = Math.max(seen[k], x.start); }
  return Object.keys(seen).sort((a, b) => seen[a] - seen[b])[0];
}
// Weekdays to offer someone who only said how many days they train. Monday is 0.
export const spread = n => [[], [0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]][n];
export const best = (id, sessions) => Math.max(0, ...sessions.flatMap(x => x.ex.filter(e => e.id === id && !e.by).flatMap(e => e.sets)));

// Accept only well-formed data from a backup file; returns null if it isn't one.
export const FEEL = { easy: 'Too easy', right: 'About right', hard: 'Too hard' };
const MODE = ['sets', 'circuit', 'tabata', 'emom', 'amrap', 'walk', 'test'], text = (v, n) => String(v || '').slice(0, n);
export function clean(raw, defaults) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.sessions)) return null;
  const num = (v, a, b, d) => (Number.isFinite(v) && v >= a && v <= b ? v : d);
  const s = raw.settings || {}, D = defaults.settings, levels = { ...defaults.levels };
  for (const g in levels) { const e = BY_ID[raw.levels?.[g]]; if (e && e.group === g && !isVariant(e)) levels[g] = e.id; }
  const sessions = raw.sessions.filter(x => x && Number.isFinite(x.start) && Array.isArray(x.ex)).map((x, i) => ({
    id: Number.isFinite(x.id) ? x.id : x.start + i, start: x.start, end: num(x.end, x.start, x.start + DAY, x.start),
    focus: AREAS[x.focus] ? x.focus : 'full', note: text(x.note, 500),
    ...(x.name && { name: text(x.name, 80) }), ...(x.src && { src: text(x.src, 80) }), ...(MODE.includes(x.mode) && { mode: x.mode }), ...(FEEL[x.feel] && { feel: x.feel }),
    ...(Number.isInteger(x.rounds) && x.rounds > 0 && x.rounds < 1000 && { rounds: x.rounds }), ...(x.light === true && { light: true }),
    ex: x.ex.filter(e => e && BY_ID[e.id] && Array.isArray(e.sets)).map(e => ({ id: e.id, sets: e.sets.filter(n => Number.isFinite(n) && n > 0 && n < 10000).map(Math.round), ...(['sec', 'rep'].includes(e.by) && { by: e.by }) })).filter(e => e.sets.length),
  })).filter(x => x.ex.length || x.mode === 'walk').sort((a, b) => a.start - b.start);
  const list = (v, f, n = 200) => (Array.isArray(v) ? v.map(f).filter(Boolean).slice(0, n) : []);
  return { v: 1, setup: true, noted: raw.noted === true, levels, sessions, active: null,
    favs: list(raw.favs, id => W_BY_ID[id] && id), routines: list(raw.routines, cleanRoutine), program: cleanProgram(raw.program),
    goals: Array.isArray(raw.goals) ? list(raw.goals, cleanGoal, 50) : structuredClone(GOALS), body: list(raw.body, cleanBody, 5000).sort((a, b) => (a.d < b.d ? -1 : 1)), backupAt: num(raw.backupAt, 0, 1e6, 0), settings: {
    body: s.body === true, days: Array.isArray(s.days) && s.days.some(d => Number.isInteger(d) && d >= 0 && d < 7) ? [...new Set(s.days.filter(d => Number.isInteger(d) && d >= 0 && d < 7))].sort() : null,
    kit: Array.isArray(s.kit) ? s.kit.filter(k => KIT[k] && k !== 'bar') : [...HOME_KIT],
    bar: typeof s.bar === 'boolean' ? s.bar : D.bar, ...Object.fromEntries(['sound', 'voice', 'vibrate', 'awake', 'guide'].map(k => [k, typeof s[k] === 'boolean' ? s[k] : D[k] ?? true])),
    rest: num(s.rest, 15, 300, D.rest), goal: num(s.goal, 1, 7, D.goal), minutes: num(s.minutes, 10, 60, D.minutes), level: num(s.level, 0, 2, D.level ?? 1) } };
}
