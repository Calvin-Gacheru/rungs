// Pure numbers for the Progress screens: no DOM, no storage. Tested in test/stats.test.js.
import { BY_ID, MUSCLES } from './exercises.js';
import { KINDS, FEEL, dayKey, weekStart, daysIn, weekStreak, fullLadder } from './logic.js';

const DAY = 864e5, add = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
export const between = (sessions, from, to) => sessions.filter(x => x.start >= from && x.start < to);
export const minutes = x => Math.round((x.end - x.start) / 6e4);
// Reps on each side count twice. Holds and timed work have seconds, not reps.
export const repsOf = x => x.ex.reduce((n, e) => n + (e.by === 'sec' || (BY_ID[e.id].hold && e.by !== 'rep') ? 0 : e.sets.reduce((a, b) => a + b, 0) * (BY_ID[e.id].side ? 2 : 1)), 0);
export const setsOf = x => x.ex.reduce((n, e) => n + e.sets.length, 0);

// Sets for each muscle: 1 for a main muscle, half for one that helps.
export function muscleSets(sessions) {
  const out = {};
  for (const x of sessions) for (const e of x.ex) { const m = BY_ID[e.id], n = e.sets.length; for (const k of m.main) out[k] = (out[k] || 0) + n; for (const k of m.help) out[k] = (out[k] || 0) + n / 2; }
  return Object.entries(out).sort((a, b) => b[1] - a[1] || MUSCLES[a[0]].localeCompare(MUSCLES[b[0]]));
}
export const totals = l => ({ workouts: l.length, minutes: l.reduce((n, x) => n + minutes(x), 0), sets: l.reduce((n, x) => n + setsOf(x), 0), reps: l.reduce((n, x) => n + repsOf(x), 0) });
export function period(kind, now, back = 0) {
  if (kind === 'week') { const w = add(weekStart(now), -7 * back); return [w, add(w, 7)]; }
  const d = new Date(now), m = i => new Date(d.getFullYear(), d.getMonth() + i, 1).getTime(); return [m(-back), m(1 - back)];
}
export const summary = (sessions, kind, now) => ({ now: totals(between(sessions, ...period(kind, now))), before: totals(between(sessions, ...period(kind, now, 1))) });

// The best set of each exercise and the day it was first reached, newest first. Timed circuits don't count.
export function bests(sessions) {
  const out = {};
  for (const x of sessions) for (const e of x.ex) { if (e.by) continue; const n = Math.max(...e.sets), o = out[e.id]; if (!o || n > o.n) out[e.id] = { id: e.id, n, t: x.start }; }
  return Object.values(out).sort((a, b) => b.t - a.t);
}
export const history = (id, sessions) => sessions.flatMap(x => x.ex.filter(e => e.id === id && !e.by).map(e => ({ t: x.start, v: Math.max(...e.sets) })));

/* ---------- fitness test: saved as a workout with mode 'test' ---------- */
export const TESTS = [['pushup', 'Most push-ups', 'reps'], ['pullup', 'Most pull-ups', 'reps'], ['squat', 'Squats in 60 seconds', 'reps'], ['plank', 'Longest plank', 'seconds']];
export const testHistory = (id, sessions) => sessions.filter(x => x.mode === 'test').flatMap(x => x.ex.filter(e => e.id === id).map(e => ({ t: x.start, v: e.sets[0] })));
// Days until the next test, four weeks after the last; 0 or less means due, null means never tested.
export function testIn(sessions, now) {
  const last = sessions.filter(x => x.mode === 'test').at(-1); if (!last) return null;
  return 28 - Math.round((new Date(dayKey(now)) - new Date(dayKey(last.start))) / DAY);
}

/* ---------- goals ---------- */
export const GOALS = [
  { id: 1, ex: 'decline-pushup', sets: 3, n: 10, by: '2027-03-31' }, { id: 2, ex: 'pullup', sets: 1, n: 8, by: '2027-06-30' }, { id: 3, ex: 'pistol-squat', sets: 1, n: 5, by: '2027-09-30' },
  { id: 4, ex: 'one-arm-pushup', sets: 1, n: 1, by: '2027-12-31' }, { id: 5, ex: 'l-sit', sets: 1, n: 20, by: '2027-12-31' },
];
// How close the best single workout came. Every set is capped at the goal, so one huge set can't stand in for three.
export function goalAt(g, sessions) {
  let done = 0, sets = [], t = null;
  for (const x of sessions) for (const e of x.ex) {
    if (e.id !== g.ex || e.by) continue;
    const top = [...e.sets].sort((a, b) => b - a).slice(0, g.sets), p = top.reduce((a, b) => a + Math.min(b, g.n), 0) / (g.sets * g.n);
    if (p > done) { done = p; sets = top; t = x.start; }
  }
  return { done, sets, met: done >= 1 ? t : null };
}
export const cleanGoal = (g, i) => (g && BY_ID[g.ex] && Number.isInteger(g.sets) && g.sets > 0 && g.sets <= 10 && Number.isInteger(g.n) && g.n > 0 && g.n < 10000 && /^\d{4}-\d\d-\d\d$/.test(g.by) ? { id: Number.isFinite(g.id) ? g.id : i + 1, ex: g.ex, sets: g.sets, n: g.n, by: g.by } : null);

/* ---------- body log and calories ---------- */
export function cleanBody(b) {
  const ok = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi; if (!b || !/^\d{4}-\d\d-\d\d$/.test(b.d)) return null;
  const o = { d: b.d, ...(ok(b.kg, 25, 350) && { kg: b.kg }), ...(ok(b.waist, 40, 250) && { waist: b.waist }) }; return o.kg || o.waist ? o : null;
}
export const weightOn = (body, t) => { const l = body.filter(b => b.kg), k = dayKey(t); return ([...l].reverse().find(b => b.d <= k) || l[0])?.kg || null; };
// Rough effort levels (METs): 1 is sitting still. Strength sets include the rest between them.
const MET = { cardio: 8, mobility: 2.5, strength: 4, timed: 6, walk: 4.3 };
export function kcal(x, kg) {
  if (!kg) return null; if (x.mode === 'walk') return Math.round(MET.walk * 3.5 * kg / 200 * minutes(x));
  const timed = ['circuit', 'tabata', 'emom', 'amrap'].includes(x.mode); let m = 0, n = 0;
  for (const e of x.ex) { const g = BY_ID[e.id].group; m += e.sets.length * (MET[g] || (timed ? MET.timed : MET.strength)); n += e.sets.length; }
  return n ? Math.round(m / n * 3.5 * kg / 200 * minutes(x)) : 0;
}

/* ---------- achievements: worked out from the history, so an edit or a restored backup always agrees ---------- */
// Each returns the moment it was earned, or null.
const nth = n => ss => ss[n - 1]?.start ?? null;
const running = (f, n) => ss => { let s = 0; for (const x of ss) if ((s += f(x)) >= n) return x.start; return null; };
const did = (id, n = 1) => ss => ss.find(x => x.ex.some(e => e.id === id && !e.by && Math.max(...e.sets) >= n))?.start ?? null;
const weeks = n => ss => { const seen = new Set(); for (const x of ss) { seen.add(weekStart(x.start)); if (seen.size >= n) return x.start; } return null; };
const inRow = n => ss => { let last = null, run = 0; for (const x of ss) { const w = weekStart(x.start); if (w === last) continue; run = last !== null && add(last, 7) === w ? run + 1 : 1; last = w; if (run >= n) return x.start; } return null; };
// A rung counts as climbed when it's trained after a lower rung of the same ladder.
const rungs = n => ss => { const top = {}; let c = 0; for (const x of ss) for (const e of x.ex) { const g = BY_ID[e.id].group, i = fullLadder(g).findIndex(y => y.id === e.id); if (i < 0 || e.by) continue; if (g in top && i > top[g] && ++c >= n) return x.start; top[g] = Math.max(top[g] ?? 0, i); } return null; };
const walks = n => ss => ss.filter(x => x.mode === 'walk')[n - 1]?.start ?? null;
export const BADGES = [
  ['first', 'On the board', 'Finish your first workout', nth(1)], ['w10', 'Ten down', '10 workouts', nth(10)], ['w25', 'Quarter century', '25 workouts', nth(25)], ['w50', 'Fifty up', '50 workouts', nth(50)], ['w100', 'Three figures', '100 workouts', nth(100)], ['w200', 'Part of the furniture', '200 workouts', nth(200)],
  ['wk4', 'Month one', 'Train in 4 different weeks', weeks(4)], ['wk12', 'A full season', 'Train in 12 different weeks', weeks(12)], ['wk26', 'Half a year', 'Train in 26 different weeks', weeks(26)], ['wk52', 'All year round', 'Train in 52 different weeks', weeks(52)],
  ['row4', 'Four in a row', 'Train 4 weeks running', inRow(4)], ['row8', 'Eight in a row', 'Train 8 weeks running', inRow(8)], ['row16', 'Sixteen in a row', 'Train 16 weeks running', inRow(16)],
  ['r1k', 'First thousand', '1,000 reps in total', running(repsOf, 1000)], ['r10k', 'Ten thousand', '10,000 reps in total', running(repsOf, 10000)], ['h10', 'Ten hours in', '10 hours of training', running(minutes, 600)], ['h50', 'Fifty hours in', '50 hours of training', running(minutes, 3000)],
  ['up1', 'Next rung', 'Train a higher rung for the first time', rungs(1)], ['up5', 'Climber', 'Climb 5 rungs', rungs(5)], ['up10', 'Head for heights', 'Climb 10 rungs', rungs(10)],
  ['pull', 'Over the bar', 'One full pull-up', did('pullup')], ['push30', 'Thirty straight', '30 push-ups in one set', did('pushup', 30)], ['pistol', 'On one leg', 'One pistol squat on each leg', did('pistol-squat')], ['plank2', 'Two-minute plank', 'Hold a plank for 120 seconds', did('plank', 120)], ['walk10', 'Out of the house', '10 brisk walks', walks(10)],
];
export const earned = sessions => BADGES.map(([id, name, how, f]) => ({ id, name, how, t: f(sessions) }));

/* ---------- files ---------- */
export const backupDue = s => s.sessions.length - (s.backupAt || 0) >= 20;
// One line per set. Quotes are doubled, and a leading = + - @ is made plain text so a spreadsheet won't run it.
const cell = v => { let s = String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function csv(sessions) {
  const rows = [['Date', 'Workout', 'Type', 'Minutes', 'Exercise', 'Set', 'Amount', 'Unit', 'Felt', 'Note']];
  for (const x of sessions) {
    const a = [dayKey(x.start), x.name || KINDS[x.focus], KINDS[x.focus], minutes(x)], z = [x.feel ? FEEL[x.feel] : '', x.note];
    if (!x.ex.length) rows.push([...a, '', '', '', '', ...z]);
    for (const e of x.ex) e.sets.forEach((n, i) => rows.push([...a, BY_ID[e.id].name, i + 1, n, e.by === 'sec' || (BY_ID[e.id].hold && e.by !== 'rep') ? 'seconds' : BY_ID[e.id].side ? 'reps each side' : 'reps', ...z]));
  }
  return rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
export { daysIn, weekStreak };
