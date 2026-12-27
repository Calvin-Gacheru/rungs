// Habit rules, kept apart from the screen: what counts as done, streaks, checking saved habits, and combining two devices.
// A habit is { id, name, icon, goal: times a day, per: days a week, auto: 'workout' ticks it from saved workouts, rem: 'HH:MM' for its own phone reminder,
//   log: { day: times }, at: { day: ms } }. `at` dates the latest ticks, so two devices can be combined day by day.
import { cleanBreaks, joinBreaks } from './breaks.js';

export const ICONS = ['workout', 'water', 'protein', 'stretch', 'sleep', 'nodrink', 'book', 'walk', 'fruit', 'calm', 'pill', 'check'];
export const IDEAS = [['Workout', 'workout', 1, 4, 'workout'], ['Water', 'water', 8, 7], ['Protein meals', 'protein', 3, 7], ['Stretch', 'stretch', 1, 7], ['In bed by 10:30', 'sleep', 1, 7], ['No soda', 'nodrink', 1, 7],
  ['Read 10 pages', 'book', 1, 7], ['Walk 20 minutes', 'walk', 1, 7], ['Fruit and vegetables', 'fruit', 1, 7], ['Quiet time', 'calm', 1, 7]];
export const MAX = 24, KEEP = 14; // most habits at once, and how many latest ticks keep their date
const DAY = /^\d{4}-\d\d-\d\d$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const noon = k => new Date(`${k}T12:00`);
const keyOf = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const addDay = (k, n) => { const d = noon(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const monday = k => addDay(k, -((noon(k).getDay() + 6) % 7));

export const make = ([name, icon, goal, per, auto], id) => ({ id, name, icon, goal, per, ...(auto && { auto }), log: {}, at: {} });
export const trainedDays = sessions => new Set(sessions.map(x => keyOf(x.start)));
// How many times a habit was done on a day. `trained` is the set of days with a saved workout.
export const count = (h, k, trained) => Math.max(h.log[k] || 0, h.auto === 'workout' && trained.has(k) ? h.goal : 0);
export const isDone = (h, k, trained) => count(h, k, trained) >= h.goal;
export const inWeek = (h, k, trained) => { const m = monday(k); let n = 0; for (let i = 0; i < 7; i++) if (isDone(h, addDay(m, i), trained)) n++; return n; };
// Still to do today: not ticked, and this week's days not reached yet.
export const isOpen = (h, k, trained) => !isDone(h, k, trained) && (h.per === 7 || inWeek(h, k, trained) < h.per);

export function set(h, k, n, now) {
  h.log[k] = n; h.at[k] = Math.max(now, (h.at[k] || 0) + 1);
  return trim(h);
}
// A higher target applies from today. Days that were done before stay done.
export function retarget(h, goal, today) {
  const log = Object.fromEntries(Object.entries(h.log).map(([k, n]) => [k, k < today && n >= h.goal ? Math.max(n, goal) : n]));
  return { ...h, goal, log };
}
function trim(h) {
  h.at = Object.fromEntries(Object.entries(h.at).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1)).slice(0, KEEP));
  for (const k in h.log) if (!h.log[k] && !h.at[k]) delete h.log[k]; // a zero matters only while its date can still win
  return h;
}
const doneDays = (h, trained) => [...new Set([...Object.keys(h.log), ...(h.auto ? trained : [])])].filter(k => isDone(h, k, trained)).sort();
// Everyday habits count days in a row. The others count weeks that reached their number of days. Today, or this week, never breaks a streak before it's over.
export function stats(h, today, trained) {
  const all = doneDays(h, trained).filter(k => k <= today), daily = h.per === 7, step = daily ? 1 : 7;
  let units = all;
  if (!daily) { const n = {}; for (const k of all) n[monday(k)] = (n[monday(k)] || 0) + 1; units = Object.keys(n).filter(k => n[k] >= h.per).sort(); }
  let best = 0, run = 0, last = null;
  for (const k of units) { run = last && addDay(last, step) === k ? run + 1 : 1; best = Math.max(best, run); last = k; }
  const cur = daily ? today : monday(today);
  return { unit: daily ? 'day' : 'week', streak: last === cur || last === addDay(cur, -step) ? run : 0, best, total: all.length };
}
export const summary = (habits, k, trained) => { const done = habits.filter(h => isDone(h, k, trained)), open = habits.filter(h => isOpen(h, k, trained)); return { done, open, of: done.length + open.length }; };

// The server runs on UTC, so shift times to read as the person's own clock.
export function wallTime(t, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(t).map(x => [x.type, +x.value]));
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second).getTime();
}

/* ---------- saved data ---------- */
const int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
export function cleanHabit(h) {
  const name = typeof h?.name === 'string' ? h.name.trim().slice(0, 40) : '';
  if (!name || !Number.isFinite(h.id)) return null;
  const days = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => DAY.test(k) && !isNaN(noon(k)) && ok(v)));
  return trim({ id: h.id, name, icon: ICONS.includes(h.icon) ? h.icon : 'check', goal: int(h.goal, 1, 20, 1), per: int(h.per, 1, 7, 7), ...(h.auto === 'workout' && { auto: 'workout' }), ...(TIME.test(h.rem) && { rem: h.rem }),
    log: days(h.log, v => Number.isInteger(v) && v >= 0 && v <= 99), at: days(h.at, v => Number.isFinite(v) && v > 0) });
}
const cleanGone = l => (Array.isArray(l) ? l.filter(Number.isFinite) : []);
export function cleanHabits(raw) {
  const gone = [...new Set(cleanGone(raw?.habitsGone))].sort((a, b) => a - b).slice(-300), seen = new Set(gone);
  return { habits: (Array.isArray(raw?.habits) ? raw.habits : []).map(cleanHabit).filter(h => h && !seen.has(h.id) && seen.add(h.id)).slice(0, MAX), habitsGone: gone };
}
// Two devices' habits as one. `a` has the newer names and order. Ticks are combined day by day, the latest winning.
// Deleted habits stay deleted, because their ids are remembered.
export function join(a, b) {
  const A = cleanHabits(a), B = cleanHabits(b), other = new Map(B.habits.map(h => [h.id, h]));
  const both = A.habits.map(h => {
    const o = other.get(h.id); other.delete(h.id); if (!o) return h;
    const log = { ...h.log }, at = { ...h.at };
    for (const k of new Set([...Object.keys(o.log), ...Object.keys(o.at)])) if (!(k in log) && !(k in at) || (o.at[k] || 0) > (at[k] || 0)) { log[k] = o.log[k] || 0; if (o.at[k]) at[k] = o.at[k]; }
    return { ...h, log, at };
  });
  return cleanHabits({ habits: [...both, ...other.values()], habitsGone: [...A.habitsGone, ...B.habitsGone] });
}
// Everything on the Habits screen, built or being broken, combined.
export const joinAll = (a, b) => ({ ...join(a, b), ...joinBreaks(a, b) });
// Before the saved state is swapped whole (restore, erase, undo): give its habits new ids and retire the current ones,
// or syncing would mix the old habits back in.
export function swapIn(next, now, old) {
  let id = now; const was = cleanHabits(old), to = cleanHabits(next), wasB = cleanBreaks(old), toB = cleanBreaks(next);
  return { ...next, habits: to.habits.map(h => ({ ...h, id: id++ })), habitsGone: [...new Set([...was.habitsGone, ...to.habitsGone, ...was.habits.map(h => h.id), ...to.habits.map(h => h.id)])],
    breaks: toB.breaks.map(b => ({ ...b, id: id++ })), breaksGone: [...new Set([...wasB.breaksGone, ...toB.breaksGone, ...wasB.breaks.map(b => b.id), ...toB.breaks.map(b => b.id)])] };
}
