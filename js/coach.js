// The coach: decides every workout, so there is nothing to choose. A main workout
// Monday to Saturday, and numbers that rise as they are met. No DOM, no saved plan: it all follows from past workouts.
// Tested in test/coach.test.js.
import { BY_ID } from './exercises.js';
import { AREA, usable, target, best, totals, weekStart, shiftWeek, dayKey } from './logic.js';

export const START = { push: 20, pull: 12, squat: 40 }; // most reps in one go, until someone says otherwise
// Where the big sets stop growing. Beyond this they mostly build endurance and wear on the joints, so weight is added instead.
export const CAP = { push: 200, squat: 200, pull: 80 }, NAMES = { push: 'push-ups', squat: 'squats', pull: 'pull-ups' };
export const cleanCoach = c => (c && typeof c === 'object' && ['push', 'pull', 'squat'].every(k => Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= 500) ? { push: c.push, pull: c.pull, squat: c.squat } : null);

// Exercise ladders, easiest first: id, the reps of the main lift someone needs to begin there, and the range to work in.
// Reaching the top of the range in every set moves on to the next one.
const L = (by, text) => ({ by, rungs: text.split(' ').map(t => { const [id, need, r] = t.split(':'), [lo, hi] = r.split('-').map(Number); return { id, need: +need, lo, hi }; }) });
const LADDERS = {
  // The strength ladders: few reps of something hard, with long rests.
  heavypull: L('pull', 'negative-pullup:0:3-6 chinup:2:3-6 pullup:6:3-6 l-pullup:10:3-6 archer-pullup:18:3-6'),
  heavypush: L('push', 'knee-pushup:0:4-8 pushup:5:4-8 decline-pushup:12:5-8 archer-pushup:18:3-6 one-arm-pushup:50:3-6'),
  heavyleg: L('squat', 'assisted-squat:0:6-10 split-squat:15:6-10 bulgarian-squat:25:5-8 box-pistol:35:4-8 shrimp-squat:60:4-8 pistol-squat:90:3-8'),
  press: L('push', 'incline-pushup:0:8-15 knee-pushup:4:8-15 decline-pushup:12:10-20 archer-pushup:35:6-12 one-arm-pushup:80:3-8'),
  narrow: L('push', 'knee-pushup:0:6-12 diamond-pushup:10:8-18 planche-pushup:40:5-12'),
  shoulders: L('push', 'shoulder-tap:0:8-16 pike-pushup:8:8-16 handstand-pushup:50:3-8'),
  chin: L('pull', 'negative-pullup:0:3-8 chinup:2:3-10 close-chinup:9:6-12 commando-pullup:16:5-12 towel-pullup:22:4-10'),
  row: L('pull', 'towel-row:0:10-15 bent-row:0:8-15 table-row:4:8-15 raised-row:14:8-15'),
  rear: L('pull', 'snow-angel:0:8-15 prone-y:5:10-20 prone-swimmer:20:10-20'),
  single: L('squat', 'assisted-squat:0:10-15 split-squat:15:8-15 bulgarian-squat:30:10-18 shrimp-squat:100:5-10 pistol-squat:150:4-10'),
  hinge: L('squat', 'glute-bridge:0:12-20 single-bridge:20:10-16 hamstring-curl:30:6-12 nordic-negative:120:3-8'),
  hang: L('pull', 'reverse-crunch:0:8-15 leg-raise:3:8-15 hanging-knee-raise:8:8-15 hanging-leg-raise:15:6-14'),
  brace: L('push', 'dead-bug:0:6-12 plank:8:30-60 hollow-hold:15:20-50 hollow-rock:35:10-25'),
};
// Exercises outside the ladders. Ones with a choice stay for four weeks, then change.
const MIX = { side: ['side-dip:8-18', 'bicycle-crunch:12-25', 'side-plank:20-45'], raise: ['side-raise:12-25'] };
const INSTEAD = { heavypull: 'row', chin: 'row', row: 'rear', hang: 'brace' }; // with no bar or table

// Monday to Saturday, five exercises at most, so an evening never feels like a list. `*push` is the big set of the week for that lift, 
// `!` marks a strength exercise with long rests, and `squats` is plain squats for reps. Exercises run in pairs that work different muscles, so one part rests while the other works.
export const WEEK = [
  { name: 'Chest and shoulders', plan: '*push row:4 raise:3 hang:3 single:3', lift: 'push' },
  { name: 'Arms and back', plan: '!heavypull:4 narrow:4 chin:3 side:3', cardio: 'shadow-boxing jump-squat skipping burpee' },
  { name: 'Legs and shoulders', plan: '*squat shoulders:3 hinge:3 chin:3 side:3', lift: 'squat' },
  { name: 'Chest and abs', plan: 'press:4 row:4 narrow:3 hang:3 raise:3', cardio: 'skipping burpee shadow-boxing jump-squat' },
  { name: 'Back and legs', plan: '*pull squats:4 raise:3 side:3', lift: 'pull', cardio: 'shadow-boxing burpee skipping high-knees' },
  { name: 'Full strength', plan: '!heavypush:4 !heavyleg:4 chin:3 shoulders:3 hinge:3' },
];
export const dow = t => (new Date(t).getDay() + 6) % 7;
// Mornings belong to challenges now. Workouts saved from the old morning plan still count, but never set the coach's targets.
const isMorning = x => x.src === 'morning', isMain = x => /^day:\d$/.test(x.src || '');
// Challenges are extras: they count towards the week, ranks and the streak, but never move the coach's targets or ladders.
export const isExtra = x => /^c:/.test(x.src || '');
export const ours = src => src === 'morning' || /^day:\d$/.test(src || '');

/* ---------- exercises someone has swapped or taken out ---------- */
// swaps = { exercise: what to do instead, or '' to leave it out }. It holds in every workout until it is put back.
export const cleanSwaps = s => (s && typeof s === 'object' && !Array.isArray(s) ? Object.fromEntries(Object.entries(s).filter(([a, b]) => BY_ID[a] && (b === '' || BY_ID[b]) && a !== b).slice(0, 200)) : null);
export function swapped(id, swaps) { const seen = new Set(); while (id && swaps && Object.hasOwn(swaps, id) && !seen.has(id)) { seen.add(id); id = swaps[id]; } return id; }
export function setSwap(swaps, from, to) { const s = { ...swaps }; if (to === from) delete s[from]; else { s[from] = to; delete s[to]; } return s; }
const LOUD = ['jump-squat', 'skater-jump', 'jumping-lunge', 'mountain-climber'], isCardio = e => e.group === 'cardio' || LOUD.includes(e.id);
// Everything that could stand in for an exercise: it trains the muscle listed first and needs nothing they don't have. Easier first, closest match first. The day's main lift only trades with its own kind.
export function options(id, c, { avoid = [], main: lead = false, cardio = false } = {}) {
  const e = BY_ID[id]; cardio ||= e.group === 'cardio';
  const l = Object.values(BY_ID).filter(x => x.id !== id && !avoid.includes(x.id) && !['mobility', 'cardio'].includes(cardio ? '' : x.group) && x.id !== 'scap-pull' && (cardio ? isCardio(x) : AREA[x.group] === AREA[e.group]) && (usable(x, c.settings) || x.id === 'skipping') && swapped(x.id, c.swaps) === x.id
    && (!lead || x.group === e.group && !x.side && !x.hold && x.level <= e.level && (e.group !== 'legs' || /squat/.test(x.id))));
  const score = x => 2 * x.main.filter(m => e.main.includes(m)).length + (x.group === e.group ? 2 : 0) + (x.hold === e.hold ? 1 : 0) - Math.abs(x.level - e.level);
  const same = l.filter(x => cardio || x.main.includes(e.main[0])), near = (same.length ? same : l).sort((a, b) => score(b) - score(a));
  return [-1, 0, 1].flatMap(step => near.filter(x => Math.sign(x.level - e.level) === step).map(x => ({ id: x.id, step })));
}

/* ---------- where someone is now ---------- */
const nums = c => c.coach || START;
// What the main lift is for this person: the full movement as soon as they can do it.
export function lift(k, c) { const id = plainLift(k, c), to = swapped(id, c.swaps); return to && usable(BY_ID[to], c.settings) ? to : id; }
function plainLift(k, c) {
  const n = nums(c)[k]; if (k === 'squat') return 'squat';
  if (k === 'push') return n < 5 && best('pushup', c.sessions) < 5 ? 'knee-pushup' : 'pushup';
  if (!c.settings.bar) return ['table-row', 'bent-row', 'towel-row'].find(id => usable(BY_ID[id], c.settings)) || 'prone-y';
  return n < 3 && best('pullup', c.sessions) < 3 ? 'negative-pullup' : 'pullup';
}
const sum = l => l.reduce((a, b) => a + b, 0), days = 864e5;
// Total reps for the big day: about 5% more than last time, 8% if it felt easy. It holds when it felt too hard or was cut
// short, and steps back after two weeks away.
const SEED = { push: 4, squat: 4, pull: 2.5 }, GROW = { easy: 1.08, hard: 1 };
export function volume(k, c, now) {
  const id = lift(k, c), day = `day:${WEEK.findIndex(d => d.lift === k)}`, seed = Math.min(CAP[k], Math.max(12, Math.round((nums(c)[k] || 5) * SEED[k])));
  const done = c.sessions.filter(x => x.src === day && x.start < now).map(x => ({ x, n: sum(x.ex.find(e => e.id === id && !e.by)?.sets || []) })).filter(p => p.n), past = done.filter(p => !easyWeek(c, p.x.start)).slice(-3); if (!past.length) return seed;
  const last = past.at(-1), top = Math.max(...past.map(p => p.n));
  if (now - done.at(-1).x.start > 16 * days) return Math.min(CAP[k], Math.max(12, Math.round(top * .85)));
  const g = last.n < top * .85 ? 1 : GROW[last.x.feel] || 1.05;
  return Math.min(CAP[k], g === 1 ? top : Math.max(top + 2, Math.round(top * g)));
}
// Most reps in one go: the best set on record, or a careful estimate from how far the big day has come.
export function most(k, c, now) {
  const n = nums(c)[k] || 5, seed = Math.max(12, Math.round(n * SEED[k]));
  return Math.max(n, best(lift(k, c), c.sessions.filter(x => x.start < now)), Math.floor(n * (volume(k, c, now) / seed) ** (k === 'pull' ? .25 : .35)));
}
const lead = (k, c) => { const was = plainLift(k, c); return { main: true, ...(was !== lift(k, c) && { was }) }; };
const LOADED = ['pushup', 'squat', 'pullup'];
function big(k, c, now) {
  const all = volume(k, c, now), size = Math.max(3, Math.round(most(k, c, now) * .55)), n = Math.max(3, Math.ceil(all / size)), low = Math.floor(all / n);
  const per = Array.from({ length: n }, (_, i) => low + (i < all - low * n ? 1 : 0)); return { id: lift(k, c), sets: n, per, target: per[0], max: true, ...(all >= CAP[k] && LOADED.includes(lift(k, c)) && { load: true }), ...lead(k, c) };
}
// Strength sets are kept apart from everything else, so three hard reps never set the target for a set of twelve.
const HEAVY = WEEK.map(d => d.plan.split(' ').filter(t => t[0] === '!').map(t => t.slice(1).split(':')[0]));
const strong = x => (isMain(x) ? HEAVY[+x.src[4]] || [] : []).map(n => ({ n, e: x.ex.find(e => !e.by && LADDERS[n].rungs.some(r => r.id === e.id)) })).filter(h => h.e);
const only = (name, l) => (/^heavy/.test(name) ? l.map(x => ({ ...x, ex: strong(x).filter(h => h.n === name).map(h => h.e) })).filter(x => x.ex.length) : l.map(x => { const h = strong(x).map(y => y.e); return h.length ? { ...x, ex: x.ex.filter(e => !h.includes(e)) } : x; }));
// The rung last used on a ladder, one up if every set reached the top, one down if it was too hard to get near the bottom.
function rung(name, c, now, used) {
  const { by, rungs } = LADDERS[name], ok = rungs.filter(r => usable(BY_ID[r.id], c.settings)); if (!ok.length) return null;
  let i = Math.max(0, ok.findLastIndex(r => r.need <= nums(c)[by]));
  for (const x of only(name, c.sessions).reverse()) {
    if (x.start >= now || isMorning(x) || isExtra(x) || x.mode === 'test') continue;
    const vol = isMain(x) && WEEK[+x.src[4]].lift, e = x.ex.find(e => !e.by && !(vol && e.id === lift(vol, c)) && ok.some(r => r.id === e.id)); if (!e) continue;
    const j = ok.findIndex(r => r.id === e.id), r = ok[j]; if (!isMain(x) && j < i) break; // an old, easier workout says nothing
    i = e.sets.length >= 3 && e.sets.every(n => n >= r.hi) ? Math.min(ok.length - 1, j + 1) : x.feel === 'hard' && Math.max(...e.sets) < r.lo ? Math.max(0, j - 1) : j; break;
  }
  return [ok[i], ...ok.slice(0, i).reverse(), ...ok.slice(i + 1)].find(r => !used.has(r.id)) || null;
}
// Every fifth week is easier, half the sets of everything, so joints and muscles catch up. Only after at least eight main workouts in the
// four weeks before it, because missed weeks are rest already.
export const easyWeek = (c, t) => { const wk = weekStart(t); return ((weekNo(t) % 5) + 5) % 5 === 4 && c.sessions.filter(x => isMain(x) && x.start >= shiftWeek(wk, -4) && x.start < wk).length >= 8; };
const ease = w => { w.easy = true; for (const it of w.items) { it.sets = Math.ceil(it.sets / 2); if (it.per) it.per = it.per.slice(0, it.sets); delete it.max; delete it.load; } if (w.cardio) w.cardio.spec.rounds = 1; return w; };
// For a day with no time or no will: the two exercises that matter most, and nothing else.
export const quick = w => { const { cardio, out, ...r } = w; return { ...r, items: w.items.slice(0, 2) }; };
const weekNo = now => Math.round((weekStart(now) - new Date(2026, 11, 28)) / (7 * days));
function mixed(name, c, now, used) {
  const l = MIX[name].map(t => { const [id, r] = t.split(':'), [lo, hi] = r.split('-').map(Number); return { id, lo, hi }; }).filter(r => usable(BY_ID[r.id], c.settings) && !used.has(r.id));
  const k = Math.floor(weekNo(now) / 4) + dow(now); return l[((k % l.length) + l.length) % l.length] || null;
}

/* ---------- the workouts ---------- */
// c = { sessions, settings, coach, swaps, skips, kegels }. Returns what the player runs.
export function main(c, now, d = dow(now)) {
  const W = WEEK[d]; if (!W) return null; const used = new Set(W.lift ? [lift(W.lift, c)] : []), items = [];
  const out = [], at = weekStart(now) + d * days + days / 2; // the same all day, and the same when looking ahead
  for (const t of W.plan.split(' ')) {
    if (t[0] === '*') { items.push(big(t.slice(1), c, now)); continue; }
    if (t.startsWith('squats:')) { const id = lift('squat', c); if (!used.has(id)) { used.add(id); items.push({ id, sets: +t.slice(7), target: Math.min(60, Math.round(most('squat', c, now) * .6)), ...lead('squat', c) }); } continue; }
    const hard = t[0] === '!'; let [name, sets] = t.replace('!', '').split(':'), r = null; while (name && !r) { r = MIX[name] ? mixed(name, c, at, used) : rung(name, c, now, used); if (!r) name = INSTEAD[name]; }
    const to = r && stand(r.id, c, used); if (r && !to) { out.push(r.id); continue; }
    if (r && to !== r.id) { used.add(to); items.push({ ...swapIn(to, r.id, c, now), sets: +sets, ...(hard && { hard }) }); continue; }
    if (r) { used.add(r.id); items.push({ id: r.id, sets: +sets, target: target(r.id, only(name, c.sessions.filter(x => !isMorning(x) && !isExtra(x))), now, r.lo, r.hi), ...(hard && { hard }) }); }
  }
  // The strength exercise and its partner take turns, so the same muscles get about three minutes between hard sets.
  if (items[0]?.hard) for (const it of items.slice(0, 2)) it.rest = Math.max(75, c.settings.rest);
  const w = { name: W.name, src: `day:${d}`, focus: 'full', mode: 'sets', rest: c.settings.rest, items, auto: true, ...(out.length && { out }) };
  if (W.cardio) finisher(w, W.cardio.split(' '), c, now);
  // As the big sets grow, the rest makes room for them.
  if (minutes(w) > 48) for (const it of items) if (!it.per && !it.hard) it.sets = 2;
  return easyWeek(c, now) ? ease(w) : w;
}
// What to do in place of an exercise: itself, its swap, the nearest thing if that is already in the workout, or null when it was taken out.
function stand(id, c, used, cardio) { const to = swapped(id, c.swaps); return to === id || !to ? to || null : !used.has(to) ? to : options(id, c, { avoid: [...used], cardio })[0]?.id || null; }
const swapIn = (id, was, c, now) => ({ id, was, target: target(id, c.sessions.filter(x => !isMorning(x) && !isExtra(x)), now, BY_ID[id].lo, BY_ID[id].hi * 2) });
// Cardio to finish: two rounds by the clock. Every four finished, unless they felt too hard, five seconds move from rest to work.
function finisher(w, ids, c, now) {
  const used = new Set(), items = [], done = c.sessions.filter(x => x.start < now && isMain(x) && x.feel !== 'hard' && x.ex.some(e => e.by === 'sec')).length, up = 5 * Math.min(4, Math.floor(done / 4));
  for (const was of ids.map(id => (id === 'burpee' && nums(c).push < 5 ? 'squat-thrust' : id))) { const id = stand(was, c, used, true); if (id) { used.add(id); items.push({ id, ...(id !== was && { was }) }); } else (w.out ||= []).push(was); }
  if (items.length) w.cardio = { items, spec: { rounds: 2, work: 30 + up, rest: 30 - up, roundRest: 45, ready: 20 } };
}
export const cardioMinutes = w => (w.cardio ? Math.round(w.cardio.spec.rounds * w.cardio.items.length * (w.cardio.spec.work + w.cardio.spec.rest) / 60) : 0);
export const minutes = (w, warm) => Math.round((w.items.reduce((t, it) => { const e = BY_ID[it.id]; for (let s = 0; s < it.sets; s++) { const n = it.per?.[s] ?? it.target; t += (e.hold ? n : Math.max(12, n * (e.group === 'pull' ? 3 : 2.2))) * (e.side ? 2 : 1) + 5 + (it.rest ?? w.rest); } return t; }, 0) + (warm ? 300 : 0)) / 60) + cardioMinutes(w);
// Days off. Only 'ill' can be added now; the other reasons are kept for days skipped before mornings became optional.
export const WHY = { slept: 'Overslept', busy: 'Busy', tired: 'Tired', mood: 'Not in the mood', ill: 'Ill or hurt' };
const DATE = /^\d{4}-\d\d-\d\d$/;
export const cleanSkips = l => (Array.isArray(l) ? l.filter(x => x && DATE.test(x.d) && Object.hasOwn(WHY, x.why)).map(x => ({ d: x.d, why: x.why, note: String(x.note || '').slice(0, 5000) })).slice(-60) : null);
// What today is for: a challenge until noon and all of Sunday, and the main workout from noon, Monday to Saturday.
export const NOON = 12;
export function status(c, now) {
  const k = dayKey(now), pm = c.sessions.some(x => isMain(x) && dayKey(x.start) === k), rest = dow(now) > 5, early = new Date(now).getHours() < NOON, ill = !!c.skips?.some(x => x.d === k && x.why === 'ill');
  return { pm, rest, early, ill, kegels: !!c.kegels?.includes(k), next: ill ? null : early || rest ? 'challenge' : pm ? null : 'main' };
}
/* ---------- kegels: kept as a list of days, apart from workouts, so they never show in totals, shared pictures or the email ---------- */
export const cleanKegels = l => (Array.isArray(l) ? [...new Set(l.filter(d => DATE.test(d)))].sort().slice(-1000) : null);
// Three sets of ten. Squeeze and relax for five seconds each, then a second longer after every seven days, up to ten.
export const kegelPlan = days => { const hold = Math.min(10, 5 + Math.floor((days?.length || 0) / 7)); return { sets: 3, reps: 10, hold, rest: 20, minutes: Math.round((60 * hold + 40) / 60) }; };

/* ---------- numbers to aim for ---------- */
// The whole week as planned on its first morning, counted the same way as real workouts.
export function weekPlan(c, wk) {
  const old = { ...c, sessions: c.sessions.filter(x => x.start < wk) }, now = wk + days / 2, ex = w => [...w.items.map(it => ({ id: it.id, sets: it.per || Array(it.sets).fill(it.target) })), ...(w.cardio?.items || []).map(it => ({ id: it.id, sets: Array(w.cardio.spec.rounds).fill(w.cardio.spec.work), by: 'sec' }))];
  const l = []; for (let d = 0; d < 7; d++) { const w = main(old, now, d); if (w) l.push({ start: wk + d * days + 6e7, end: 0, focus: 'full', src: w.src, ex: ex(w) }); }
  return totals(l, wk, shiftWeek(wk, 1) + days);
}
// Reps of one lift: this week, and the most in a single workout.
const KIN = { push: e => e.group === 'push' && !e.hold && !e.iso, pull: e => e.group === 'pull' && !e.hold && e.id !== 'scap-pull', squat: e => /squat/.test(e.id) && !e.hold };
export const reps = (k, x) => sum(x.ex.filter(e => KIN[k](BY_ID[e.id]) && e.by !== 'sec').map(e => sum(e.sets) * (BY_ID[e.id].side ? 2 : 1)));
export const road = sessions => Object.keys(NAMES).map(k => ({ k, name: NAMES[k], goal: CAP[k], n: Math.max(0, ...sessions.map(x => reps(k, x))) }));
