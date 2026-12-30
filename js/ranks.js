// Ranks: how strong someone is at pushing, pulling, legs and core, and in each muscle. No DOM, no storage: it all follows from
// saved workouts. Tested in test/ranks.test.js. Names and numbers are Rungs' own judgement, not a published standard.
import { BY_ID, MUSCLES } from './exercises.js';
import { CAP, family } from './coach.js';

export const TIERS = ['Ground', 'Foothold', 'Ledge', 'Ridge', 'Summit', 'Skyline', 'Stratosphere', 'Orbit'];
const TOP = TIERS.length - 1, STEP = ['I', 'II', 'III'], EPS = 1e-9;
// Where each rank starts: the most in one set, and the most of one exercise in a whole workout. Either gets there.
// The next step names a workout total only up to where the coach stops adding reps. Core is in seconds of plank.
const say = (n, cap) => (a, b) => `${a} ${n} in one set${b <= cap ? `, or ${b} in one workout` : ''}`;
export const LIFTS = {
  push: { name: 'Push', set: [0, 10, 20, 32, 48, 65, 82, 100], day: [0, 40, 80, 140, 220, 310, 400, 500], say: say('push-ups', CAP.push) },
  pull: { name: 'Pull', set: [0, 4, 9, 15, 21, 27, 33, 40], day: [0, 12, 30, 60, 110, 190, 320, 500], say: say('pull-ups', CAP.pull) },
  legs: { name: 'Legs', set: [0, 20, 40, 65, 95, 130, 165, 200], day: [0, 50, 100, 165, 245, 330, 415, 500], say: say('squats', CAP.squat) },
  core: { name: 'Core', set: [0, 30, 60, 100, 150, 200, 250, 300], day: [0, 90, 180, 300, 450, 650, 850, 1100], say: (a, b) => `a ${a}-second plank, or ${b} seconds of planks in one workout` },
};
// What one logged rep or second is worth in push-ups, pull-ups, squats or seconds of plank. One-sided exercises are logged per side,
// so their numbers cover both. `~` marks exercises that rank their own muscles but say little about the whole lift.
const WORTH = Object.fromEntries(Object.entries({
  push: 'wall-pushup:.15 incline-pushup:.5 knee-pushup:.6 pushup:1 wide-pushup:1 diamond-pushup:1.3 decline-pushup:1.25 staggered-pushup:2.2 spiderman-pushup:2.2 t-pushup:2.2 hindu-pushup:1.3 clap-pushup:1.6 pike-pushup:1.6 planche-pushup:2.2 archer-pushup:5 one-arm-pushup:14 handstand-pushup:5 shoulder-tap:~.8 wall-handstand:~.8 bent-dip:~.5 straight-dip:~.8 raised-dip:~1 chair-dip:1.8 side-raise:~.6',
  pull: 'negative-pullup:.5 band-pullup:.5 chinup:.9 close-chinup:.9 pullup:1 wide-pullup:1.15 commando-pullup:1.1 towel-pullup:1.4 l-pullup:1.5 archer-pullup:4 muscle-up:4 towel-row:.15 bent-row:.25 table-row:.4 raised-row:.5 dead-hang:~.3 superman-hold:~.12 snow-angel:~.35 prone-y:~.4 prone-swimmer:~.5',
  legs: 'assisted-squat:.5 squat:1 sumo-squat:1 pulse-squat:1.1 jump-squat:1.5 split-squat:2.4 reverse-lunge:2.2 walking-lunge:2.2 curtsy-lunge:2.2 lateral-lunge:2.2 step-up:2.2 bulgarian-squat:3 jumping-lunge:3.5 box-pistol:6 shrimp-squat:8 pistol-squat:10 skater-jump:~2 wall-sit:~.6 glute-bridge:~.9 single-bridge:~2.2 single-deadlift:~3.5 hamstring-curl:~5 nordic-negative:~14 calf-raise:~.9 single-calf:~2.5',
  core: 'plank:1 side-plank:1.5 hollow-hold:2.5 l-sit:8 flutter-kick:1.2 crunch:1.5 reverse-crunch:2.5 toe-touch:2 leg-raise:4 hanging-knee-raise:4 hanging-leg-raise:7 v-up:5 hollow-rock:5 up-down-plank:4 dragon-negative:14 dead-bug:3 bicycle-crunch:3 scissor-kick:2 mountain-climber:1.5 plank-tap:2 heel-tap:~1.5 russian-twist:~2 side-dip:~4 bird-dog:~2',
}).flatMap(([k, l]) => l.split(' ').map(t => { const [id, n] = t.split(':'); return [id, { k, x: +n.replace('~', ''), own: n[0] === '~' }]; })));
export const liftOf = id => (WORTH[id] && !WORTH[id].own ? WORTH[id].k : null);

// A score runs from 0 to 7: the whole part is the rank and the rest is the way to the next one.
const at = (v, l) => { if (v >= l[TOP]) return TOP; const i = l.findLastIndex(n => n <= v); return i + (v - l[i]) / (l[i + 1] - l[i]); };
const need = (score, l) => { const i = Math.min(TOP - 1, Math.floor(score + EPS)); return Math.ceil(l[i] + (score - i) * (l[i + 1] - l[i]) - 1e-6); };
export const step = score => (score >= TOP ? TOP * 3 : Math.floor(score * 3 + EPS)); // three steps to a rank
export const tier = score => Math.min(TOP, Math.floor(score + EPS));
export const nameOf = score => (score === null ? 'No rank yet' : TIERS[tier(score)] + (score >= TOP ? '' : ` ${STEP[step(score) % 3]}`));
// The next step up for a lift: how far along, and what gets there. Null at the top.
export function next(k, score) {
  const s = step(score ?? 0); if (s >= TOP * 3) return null;
  const to = (s + 1) / 3; return { done: Math.max(0, Math.min(1, (score ?? 0) * 3 - s)), name: nameOf(to + EPS), how: LIFTS[k].say(need(to, LIFTS[k].set), need(to, LIFTS[k].day)) };
}
// Sets from real workouts and the fitness test count. Workouts typed in by hand and exercises done by the clock don't.
const counts = (x, e) => x.mode && WORTH[e.id] && (!e.by || (e.by === 'rep' && x.mode === 'test'));
// Bests only ever go up, so a rank never drops.
export function ranks(sessions) {
  const lifts = Object.fromEntries(Object.keys(LIFTS).map(k => [k, null])), muscles = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, null]));
  const up = (o, k, n) => { if (k in o && (o[k] === null || n > o[k])) o[k] = n; };
  // The kinds of one lift share the reps of a big evening, so together they count as one total.
  for (const x of sessions) for (const k in family) { const l = x.ex.filter(e => family[k].includes(e.id) && !e.by && counts(x, e)); if (l.length > 1) up(lifts, k, at(l.reduce((n, e) => n + e.sets.reduce((a, b) => a + b, 0) * WORTH[e.id].x, 0), LIFTS[k].day)); }
  for (const x of sessions) for (const e of x.ex) {
    if (!counts(x, e)) continue; const { k, x: worth, own } = WORTH[e.id], L = LIFTS[k];
    const big = worth <= (k === 'core' ? 4 : 1.5) ? e.sets.reduce((a, b) => a + b, 0) * worth : 0; // a whole workout's total is about endurance, so the hardest versions rank by their best set
    const score = Math.max(at(Math.max(...e.sets) * worth, L.set), at(big, L.day));
    if (!own) up(lifts, k, score); for (const m of BY_ID[e.id].main) up(muscles, m, score); for (const m of BY_ID[e.id].help) up(muscles, m, score * .6); // helping counts for less
  }
  const l = Object.values(lifts); return { lifts, muscles, all: l.some(n => n !== null) ? l.reduce((a, n) => a + (n || 0), 0) / l.length : null };
}
// What changed between two moments: every step up, biggest rank first. `rank` is true when the name itself is new.
export function climbed(before, after) {
  const l = [['all', before.all, after.all], ...Object.keys(LIFTS).map(k => [k, before.lifts[k], after.lifts[k]])];
  return l.filter(([, a, b]) => b !== null && (a === null || step(b) > step(a))).map(([k, a, b]) => ({ k, score: b, rank: a === null || tier(b) > tier(a) })).sort((a, b) => b.rank - a.rank || b.score - a.score);
}

// Days trained in a row. A day off ill and Sundays, which have no main workout, keep the run going without adding to it.
export function dayStreak(sessions, skips, now, dayKey) {
  const on = new Set(sessions.map(x => dayKey(x.start))), off = new Set((skips || []).map(x => x.d)), t = dayKey(now), noon = k => new Date(`${k}T12:00`), back = k => { const d = noon(k); d.setDate(d.getDate() - 1); return dayKey(d.getTime()); };
  const safe = k => off.has(k) || noon(k).getDay() === 0, run = k => { let n = 0; while (on.has(k) || safe(k)) { if (on.has(k)) n++; k = back(k); } return n; };
  const today = on.has(t); return { n: run(today || safe(t) ? t : back(t)), best: Math.max(0, ...[...on].map(run)), today };
}
