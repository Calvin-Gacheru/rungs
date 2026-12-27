// Pure rules: no DOM, no storage. Tested in test/logic.test.js.
import { EXERCISES, BY_ID, isVariant } from './exercises.js';

export const FOCUS = { full: 'Full body', push: 'Push', pull: 'Pull', legs: 'Legs', abs: 'Abs' };
const WORK = 40; // seconds a set takes, on average

export const usable = (e, s) => s.bar || !e.bar;
export const pullGroup = s => (s.bar ? 'pull' : 'row');
export const activeGroups = s => ['push', pullGroup(s), 'legs', 'abs'];
export const ladder = (group, s) => EXERCISES.filter(e => e.group === group && !isVariant(e) && usable(e, s));
export const fullLadder = group => EXERCISES.filter(e => e.group === group && !isVariant(e));

// The current rung, stepping down to the nearest usable one if the bar is gone.
export function current(group, levels, s) {
  const all = fullLadder(group), ok = ladder(group, s);
  let i = Math.max(0, all.findIndex(e => e.id === levels[group]));
  while (i > 0 && !ok.includes(all[i])) i--;
  return ok.includes(all[i]) ? all[i] : ok[0];
}
export function neighbour(id, step, s) {
  const e = BY_ID[id], l = ladder(e.group, s), i = l.indexOf(e);
  return i < 0 ? null : l[i + step] || null;
}
export function variants(group, levels, s) {
  const i = fullLadder(group).findIndex(e => e.id === levels[group]);
  return EXERCISES.filter(e => e.group === group && isVariant(e) && usable(e, s) && e.from <= Math.max(0, i));
}

export function lastSets(id, sessions) {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const hit = sessions[i].ex.find(e => e.id === id && e.sets.length);
    if (hit) return hit.sets;
  }
  return null;
}
// Next target: last time's weakest set plus one (five seconds for holds), kept inside the range.
export function target(id, sessions) {
  const e = BY_ID[id], last = lastSets(id, sessions);
  if (!last) return e.lo;
  return Math.max(e.lo, Math.min(e.hi, Math.min(...last) + (e.hold ? 5 : 1)));
}
// Three sets, all at the top of the range: ready for the next rung.
export function ready(entry) {
  const e = BY_ID[entry.id];
  return !!e && !isVariant(e) && entry.sets.length >= 3 && entry.sets.every(n => n >= e.hi);
}

export function generate({ focus, minutes, levels, settings: s, sessions, seed = sessions.length }) {
  const rest = minutes <= 15 ? Math.min(60, s.rest) : s.rest;
  const total = Math.max(4, Math.floor(((minutes - 3) * 60) / (WORK + rest)));
  const per = total < 10 ? 2 : 3;
  const P = pullGroup(s);
  const main = g => current(g, levels, s);
  const vars = g => { const v = variants(g, levels, s); return v.map((_, i) => v[(i + seed) % v.length]); };
  const easier = g => neighbour(main(g).id, -1, s);
  const mix = (...lists) => { const out = []; for (let i = 0; lists.some(l => i < l.length); i++) for (const l of lists) if (l[i]) out.push(l[i]); return out; };
  const more = g => [...vars(g), easier(g)].filter(Boolean);
  const pool = {
    full: [main('push'), main(P), main('legs'), main('abs'), ...mix(more('legs'), more('push'), more('abs'), more(P))],
    push: [main('push'), ...mix(more('push'), [main('abs')])],
    pull: [main(P), ...mix(more(P), [main('abs')], vars('abs'))],
    legs: [main('legs'), ...mix(more('legs'), [main('abs')])],
    abs: [main('abs'), ...more('abs')],
  }[focus];
  let list = [...new Set(pool)];
  // Low rungs unlock few variations, so a long session tops up with abs and legs work.
  if (list.length < total / 4) list = [...new Set([...list, ...vars('abs'), main('legs'), ...vars('legs')])];
  const n = Math.max(2, Math.min(list.length, Math.round(total / per)));
  const sets = Math.max(2, Math.min(4, Math.floor(total / n)));
  return { focus, minutes, rest, items: pairUp(list.slice(0, n)).map(e => ({ id: e.id, sets, target: target(e.id, sessions) })) };
}
// Where possible, put a different area second in each pair.
function pairUp(list) {
  const left = [...list], out = [];
  while (left.length) {
    const a = left.shift(), j = left.findIndex(e => e.group !== a.group);
    out.push(a); if (left.length) out.push(left.splice(Math.max(0, j), 1)[0]);
  }
  return out;
}
export const estimate = p => Math.round(3 + p.items.reduce((a, i) => a + i.sets, 0) * (WORK + p.rest) / 60);

// Exercises run in alternating pairs, so one muscle group rests while the other works.
export function order(items) {
  const steps = [];
  for (let i = 0; i < items.length; i += 2) {
    const pair = [i, i + 1].filter(k => k < items.length);
    for (let s = 0; s < Math.max(...pair.map(k => items[k].sets)); s++)
      for (const k of pair) if (s < items[k].sets) steps.push({ i: k, s });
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
  for (const x of sessions) for (const e of x.ex) { const g = BY_ID[e.id]?.group; const k = g === 'row' ? 'pull' : g; if (k in seen) seen[k] = Math.max(seen[k], x.start); }
  return Object.keys(seen).sort((a, b) => seen[a] - seen[b])[0];
}
export const best = (id, sessions) => Math.max(0, ...sessions.flatMap(x => x.ex.filter(e => e.id === id).flatMap(e => e.sets)));

// Accept only well-formed data from a backup file; returns null if it isn't one.
export function clean(raw, defaults) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.sessions)) return null;
  const num = (v, a, b, d) => (Number.isFinite(v) && v >= a && v <= b ? v : d);
  const s = raw.settings || {}, D = defaults.settings, levels = { ...defaults.levels };
  for (const g in levels) { const e = BY_ID[raw.levels?.[g]]; if (e && e.group === g && !isVariant(e)) levels[g] = e.id; }
  const sessions = raw.sessions.filter(x => x && Number.isFinite(x.start) && Array.isArray(x.ex)).map((x, i) => ({
    id: Number.isFinite(x.id) ? x.id : x.start + i, start: x.start, end: num(x.end, x.start, x.start + DAY, x.start),
    focus: FOCUS[x.focus] ? x.focus : 'full', note: String(x.note || '').slice(0, 500),
    ex: x.ex.filter(e => e && BY_ID[e.id] && Array.isArray(e.sets)).map(e => ({ id: e.id, sets: e.sets.filter(n => Number.isFinite(n) && n > 0 && n < 10000).map(Math.round) })).filter(e => e.sets.length),
  })).filter(x => x.ex.length).sort((a, b) => a.start - b.start);
  return { v: 1, setup: true, levels, sessions, active: null, settings: {
    bar: typeof s.bar === 'boolean' ? s.bar : D.bar, sound: typeof s.sound === 'boolean' ? s.sound : D.sound,
    rest: num(s.rest, 15, 300, D.rest), goal: num(s.goal, 1, 7, D.goal), minutes: num(s.minutes, 10, 60, D.minutes) } };
}
