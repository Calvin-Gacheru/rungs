// The coach: decides every workout, so there is nothing to choose. A short morning workout every day, a main workout
// Monday to Saturday, and numbers that rise as they are met. No DOM, no saved plan: it all follows from past workouts.
// Tested in test/coach.test.js.
import { BY_ID } from './exercises.js';
import { AREA, usable, target, best, totals, weekStart, shiftWeek, dayKey } from './logic.js';

export const START = { push: 20, pull: 12, squat: 40 }; // most reps in one go, until someone says otherwise
export const GOAL = 500, NAMES = { push: 'push-ups', squat: 'squats', pull: 'pull-ups' };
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
  dip: L('push', 'bent-dip:0:8-15 straight-dip:8:10-18 raised-dip:16:10-20 chair-dip:45:6-15'),
  pull: L('pull', 'negative-pullup:0:3-8 chinup:2:3-8 wide-pullup:8:5-10 l-pullup:16:4-10 archer-pullup:22:3-8'),
  chin: L('pull', 'negative-pullup:0:3-8 chinup:2:3-10 close-chinup:9:6-12 commando-pullup:16:5-12 towel-pullup:22:4-10'),
  row: L('pull', 'towel-row:0:10-15 bent-row:0:8-15 table-row:4:8-15 raised-row:14:8-15'),
  rear: L('pull', 'superman-hold:0:15-40 prone-y:2:10-15 snow-angel:5:8-15 prone-swimmer:9:10-20'),
  single: L('squat', 'assisted-squat:0:10-15 split-squat:15:8-15 bulgarian-squat:30:10-18 shrimp-squat:100:5-10 pistol-squat:150:4-10'),
  lunge: L('squat', 'reverse-lunge:0:8-14 walking-lunge:25:10-18 jumping-lunge:80:6-14'),
  hinge: L('squat', 'glute-bridge:0:12-20 single-bridge:20:10-16 single-deadlift:35:8-15 hamstring-curl:80:6-12 nordic-negative:150:3-8'),
  calf: L('squat', 'calf-raise:0:15-25 single-calf:25:12-20'),
  hang: L('pull', 'reverse-crunch:0:8-15 leg-raise:3:8-15 hanging-knee-raise:8:8-15 hanging-leg-raise:15:6-14'),
  brace: L('push', 'dead-bug:0:6-12 plank:8:30-60 hollow-hold:15:20-50 hollow-rock:35:10-25'),
};
// These change every week, to keep it interesting.
const MIX = {
  pushmix: ['wide-pushup:10-20', 'staggered-pushup:6-12', 'hindu-pushup:6-15', 'spiderman-pushup:5-10', 't-pushup:5-10'],
  side: ['side-dip:8-18', 'bicycle-crunch:12-25', 'russian-twist:12-25', 'scissor-kick:10-20'],
  legmix: ['step-up:10-18', 'lateral-lunge:8-14', 'curtsy-lunge:8-14', 'sumo-squat:15-30'],
}, EASY = { pushmix: 'knee-pushup:6-12' };
const INSTEAD = { heavypull: 'row', pull: 'row', chin: 'row', row: 'rear', hang: 'brace' }; // with no bar or table

// Monday to Saturday. `*push` is the big set of the week for that lift, and `!` marks a strength exercise with long rests. Exercises run in pairs, so one part rests while the other works.
export const WEEK = [
  { name: 'Push-up day', plan: '*push row:3 single:3 shoulders:3 rear:3 hinge:3 hang:3 brace:2', lift: 'push' },
  { name: 'Pull strength', plan: '!heavypull:4 side:3 row:3 dip:3 chin:3 hang:3 brace:2', cardio: 'shadow-boxing jump-squat skipping burpee' },
  { name: 'Squat day', plan: '*squat chin:3 shoulders:3 rear:3 pushmix:3 side:3 calf:3 brace:2', lift: 'squat' },
  { name: 'Push and core', plan: 'press:4 row:3 narrow:3 hang:3 dip:3 side:3 brace:2', cardio: 'skipping burpee shadow-boxing jump-squat' },
  { name: 'Pull-up day', plan: '*pull pushmix:3 row:3 hinge:3 calf:3 hang:3 brace:2', lift: 'pull', cardio: 'shadow-boxing burpee skipping high-knees' },
  { name: 'Push and leg strength', plan: '!heavypush:4 !heavyleg:4 shoulders:3 row:3 legmix:3 hinge:3 calf:3' },
];
export const dow = t => (new Date(t).getDay() + 6) % 7;
const isMorning = x => x.src === 'morning', isMain = x => /^day:\d$/.test(x.src || '');
export const ours = src => src === 'morning' || /^day:\d$/.test(src || '');

/* ---------- exercises someone has swapped or taken out ---------- */
// swaps = { exercise: what to do instead, or '' to leave it out }. It holds in every workout until it is put back.
export const cleanSwaps = s => (s && typeof s === 'object' && !Array.isArray(s) ? Object.fromEntries(Object.entries(s).filter(([a, b]) => BY_ID[a] && (b === '' || BY_ID[b]) && a !== b).slice(0, 200)) : null);
export function swapped(id, swaps) { const seen = new Set(); while (id && swaps && Object.hasOwn(swaps, id) && !seen.has(id)) { seen.add(id); id = swaps[id]; } return id; }
export function setSwap(swaps, from, to) { const s = { ...swaps }; if (to === from) delete s[from]; else { s[from] = to; delete s[to]; } return s; }
const LOUD = ['jump-squat', 'skater-jump', 'jumping-lunge', 'mountain-climber'], isCardio = e => e.group === 'cardio' || LOUD.includes(e.id);
// What could stand in for an exercise: the closest few that are easier, about the same, and harder. The day's main lift only trades with its own kind.
export function options(id, c, { avoid = [], main: lead = false, cardio = false } = {}) {
  const e = BY_ID[id]; cardio ||= e.group === 'cardio';
  const l = Object.values(BY_ID).filter(x => x.id !== id && !avoid.includes(x.id) && !['mobility', 'cardio'].includes(cardio ? '' : x.group) && x.id !== 'scap-pull' && (cardio ? isCardio(x) : AREA[x.group] === AREA[e.group]) && (usable(x, c.settings) || x.id === 'skipping') && swapped(x.id, c.swaps) === x.id
    && (!lead || x.group === e.group && !x.side && !x.hold && x.level <= e.level && (e.group !== 'legs' || /squat/.test(x.id))));
  const score = x => 2 * x.main.filter(m => e.main.includes(m)).length + (x.group === e.group ? 2 : 0) + (x.hold === e.hold ? 1 : 0) - Math.abs(x.level - e.level);
  const same = l.filter(x => cardio || x.main.some(m => e.main.includes(m))), near = (same.length ? same : l).sort((a, b) => score(b) - score(a));
  return [-1, 0, 1].flatMap(step => near.filter(x => Math.sign(x.level - e.level) === step).slice(0, step > 0 ? 2 : 3).map(x => ({ id: x.id, step })));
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
const SEED = { push: 4, squat: 2.5, pull: 2.5 }, GROW = { easy: 1.08, hard: 1 };
export function volume(k, c, now) {
  const id = lift(k, c), day = `day:${WEEK.findIndex(d => d.lift === k)}`, seed = Math.max(12, Math.round((nums(c)[k] || 5) * SEED[k]));
  const past = c.sessions.filter(x => x.src === day && x.start < now).map(x => ({ x, n: sum(x.ex.find(e => e.id === id && !e.by)?.sets || []) })).filter(p => p.n).slice(-3); if (!past.length) return seed;
  const last = past.at(-1), top = Math.max(...past.map(p => p.n));
  if (now - last.x.start > 16 * days) return Math.max(12, Math.round(top * .85));
  const g = last.n < top * .85 ? 1 : GROW[last.x.feel] || 1.05;
  return Math.min(GOAL, g === 1 ? top : Math.max(top + 2, Math.round(top * g)));
}
// Most reps in one go: the best set on record, or a careful estimate from how far the big day has come.
export function most(k, c, now) {
  const n = nums(c)[k] || 5, seed = Math.max(12, Math.round(n * SEED[k]));
  return Math.max(n, best(lift(k, c), c.sessions.filter(x => x.start < now)), Math.floor(n * (volume(k, c, now) / seed) ** (k === 'pull' ? .25 : .35)));
}
const lead = (k, c) => { const was = plainLift(k, c); return { main: true, ...(was !== lift(k, c) && { was }) }; };
function big(k, c, now) {
  const all = volume(k, c, now), size = Math.max(3, Math.round(most(k, c, now) * .55)), n = Math.max(3, Math.ceil(all / size)), low = Math.floor(all / n);
  const per = Array.from({ length: n }, (_, i) => low + (i < all - low * n ? 1 : 0)); return { id: lift(k, c), sets: n, per, target: per[0], max: true, ...lead(k, c) };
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
    if (x.start >= now || isMorning(x) || x.mode === 'test') continue;
    const vol = isMain(x) && WEEK[+x.src[4]].lift, e = x.ex.find(e => !e.by && !(vol && e.id === lift(vol, c)) && ok.some(r => r.id === e.id)); if (!e) continue;
    const j = ok.findIndex(r => r.id === e.id), r = ok[j]; if (!isMain(x) && j < i) break; // an old, easier workout says nothing
    i = e.sets.length >= 3 && e.sets.every(n => n >= r.hi) ? Math.min(ok.length - 1, j + 1) : x.feel === 'hard' && Math.max(...e.sets) < r.lo ? Math.max(0, j - 1) : j; break;
  }
  return [ok[i], ...ok.slice(0, i).reverse(), ...ok.slice(i + 1)].find(r => !used.has(r.id)) || null;
}
const weekNo = now => Math.round((weekStart(now) - new Date(2026, 11, 28)) / (7 * days));
function mixed(name, c, now, used) {
  if (EASY[name] && nums(c).push < 8) { const [id, r] = EASY[name].split(':'), [lo, hi] = r.split('-').map(Number); if (!used.has(id)) return { id, lo, hi }; }
  const l = MIX[name].map(t => { const [id, r] = t.split(':'), [lo, hi] = r.split('-').map(Number); return { id, lo, hi }; }).filter(r => usable(BY_ID[r.id], c.settings) && !used.has(r.id));
  const k = weekNo(now) * (name === 'side' ? 3 : 1) + (name === 'side' ? dow(now) : name === 'pushmix' ? dow(now) / 2 | 0 : 0); return l[((k % l.length) + l.length) % l.length] || null;
}

/* ---------- the workouts ---------- */
// c = { sessions, settings, coach, swaps, skips }. Returns what the player runs.
export function main(c, now, d = dow(now)) {
  const W = WEEK[d]; if (!W) return null; const used = new Set(W.lift ? [lift(W.lift, c)] : []), items = [];
  const out = [], at = weekStart(now) + d * days + days / 2; // the same all day, and the same when looking ahead
  for (const t of W.plan.split(' ')) {
    if (t[0] === '*') { items.push(big(t.slice(1), c, now)); continue; }
    const hard = t[0] === '!'; let [name, sets] = t.replace('!', '').split(':'), r = null; while (name && !r) { r = MIX[name] ? mixed(name, c, at, used) : rung(name, c, now, used); if (!r) name = INSTEAD[name]; }
    const to = r && stand(r.id, c, used); if (r && !to) { out.push(r.id); continue; }
    if (r && to !== r.id) { used.add(to); items.push({ ...swapIn(to, r.id, c, now), sets: +sets, ...(hard && { hard }) }); continue; }
    if (r) { used.add(r.id); items.push({ id: r.id, sets: +sets, target: target(r.id, only(name, c.sessions.filter(x => !isMorning(x))), now, r.lo, r.hi), ...(hard && { hard }) }); }
  }
  // The strength exercise and its partner take turns, so the same muscles get about three minutes between hard sets.
  if (items[0]?.hard) for (const it of items.slice(0, 2)) it.rest = Math.max(75, c.settings.rest);
  const w = { name: W.name, src: `day:${d}`, focus: 'full', mode: 'sets', rest: c.settings.rest, items, auto: true, ...(out.length && { out }) };
  if (W.cardio) finisher(w, W.cardio.split(' '), c, now);
  // As the big sets grow, the rest makes room for them.
  if (minutes(w) > 48) for (const it of items) if (!it.per && !it.hard) it.sets = 2;
  return w;
}
// What to do in place of an exercise: itself, its swap, the nearest thing if that is already in the workout, or null when it was taken out.
function stand(id, c, used, cardio) { const to = swapped(id, c.swaps); return to === id || !to ? to || null : !used.has(to) ? to : options(id, c, { avoid: [...used], cardio })[0]?.id || null; }
const swapIn = (id, was, c, now) => ({ id, was, target: target(id, c.sessions.filter(x => !isMorning(x)), now, BY_ID[id].lo, BY_ID[id].hi * 2) });
// Cardio to finish: two rounds by the clock. Every four finished, unless they felt too hard, five seconds move from rest to work.
function finisher(w, ids, c, now) {
  const used = new Set(), items = [], done = c.sessions.filter(x => x.start < now && isMain(x) && x.feel !== 'hard' && x.ex.some(e => e.by === 'sec')).length, up = 5 * Math.min(4, Math.floor(done / 4));
  for (const was of ids.map(id => (id === 'burpee' && nums(c).push < 5 ? 'squat-thrust' : id))) { const id = stand(was, c, used, true); if (id) { used.add(id); items.push({ id, ...(id !== was && { was }) }); } else (w.out ||= []).push(was); }
  if (items.length) w.cardio = { items, spec: { rounds: 2, work: 30 + up, rest: 30 - up, roundRest: 45, ready: 20 } };
}
export const cardioMinutes = w => (w.cardio ? Math.round(w.cardio.spec.rounds * w.cardio.items.length * (w.cardio.spec.work + w.cardio.spec.rest) / 60) : 0);
// Short, and easy enough to leave the evening alone: three rounds at about half of what someone can do. Each one has legs, a push, a
// pull or back exercise and core. `exercise:lift*share` is sized from a main lift, `exercise:number` is fixed.
const DAWN = [
  ['First light', 'reverse-lunge:squat*.25 wide-pushup:push*.6 superman-hold:30 plank:30'],
  ['Daybreak', 'squat:squat*.5 pushup:push*.6 chinup:pull*.35 side-plank:20'],
  ['Sunrise', 'glute-bridge:squat*.45 staggered-pushup:push*.3 pullup:pull*.35 dead-bug:8'],
  ['Early bird', 'sumo-squat:squat*.5 pushup:push*.6 prone-y:12 bicycle-crunch:12'],
  ['Wake-up call', 'lateral-lunge:squat*.2 hindu-pushup:push*.45 pullup:pull*.35 mountain-climber:15'],
  ['Rise and shine', 'squat:squat*.5 pushup:push*.6 close-chinup:pull*.3 reverse-crunch:12'],
], SUNDAY = ['Slow Sunday', 'jumping-jack:30 squat:squat*.5 pushup:push*.7 pullup:pull*.35 plank:30'];
const EDGE = { squat: [6, 60], push: [3, 40], pull: [2, 12] };
export function morning(c, now, d = dow(now)) {
  // Every week starts one further along, so no weekday always gets the same one. Sunday, with no evening, has its own.
  const [name, plan] = d > 5 ? SUNDAY : DAWN[(((d + weekNo(now)) % 6) + 6) % 6], used = new Set(), items = [], out = [];
  for (const t of plan.split(' ')) {
    let [id, n] = t.split(':'); const [k, share] = n.split('*'), main = share && lift(k, c);
    // Variations are for people who have the plain movement. Everyone else, and anyone without a bar, does their own version of it.
    const plain = share && (id === plainLift(k, c) || (k === 'push' && nums(c).push < 8) || (k === 'pull' && (!c.settings.bar || nums(c).pull < 3)));
    const reps = share && Math.min(EDGE[k][1], Math.max(EDGE[k][0], Math.round(most(k, c, now) * (plain && id !== plainLift(k, c) ? { squat: .5, push: .6, pull: .35 }[k] : share))));
    if (plain) { used.add(main); items.push({ id: main, sets: 3, target: reps, ...lead(k, c) }); continue; }
    const to = stand(id, c, used); if (!to) { out.push(id); continue; }
    used.add(to); items.push(to === id ? { id, sets: 3, target: reps || +n } : { ...swapIn(to, id, c, now), sets: 3 });
  }
  return { name, src: 'morning', focus: 'full', mode: 'sets', rest: 20, short: true, auto: true, items, ...(out.length && { out }) };
}
export const minutes = (w, warm) => Math.round((w.items.reduce((t, it) => { const e = BY_ID[it.id]; for (let s = 0; s < it.sets; s++) { const n = it.per?.[s] ?? it.target; t += (e.hold ? n : Math.max(12, n * (e.group === 'pull' ? 3 : 2.2))) * (e.side ? 2 : 1) + 5 + (it.rest ?? w.rest); } return t; }, 0) + (warm ? 300 : 0)) / 60) + cardioMinutes(w);
// Skipping a morning takes a reason and 200 words, so that doing it is easier. Being ill or hurt takes none, but closes the evening too.
export const WHY = { slept: 'Overslept', busy: 'Busy', tired: 'Tired', mood: 'Not in the mood', ill: 'Ill or hurt' }, WORDS = 200;
// The same word counts ten times at most, so one word over and over doesn't get there.
export function words(text) { const n = {}; let all = 0; for (const w of String(text).toLowerCase().match(/[\p{L}\p{N}’']+/gu) || []) if ((n[w] = (n[w] || 0) + 1) <= 10) all++; return all; }
export const cleanSkips = l => (Array.isArray(l) ? l.filter(x => x && /^\d{4}-\d\d-\d\d$/.test(x.d) && Object.hasOwn(WHY, x.why)).map(x => ({ d: x.d, why: x.why, note: String(x.note || '').slice(0, 5000) })).slice(-60) : null);
// Only the workout for now: the morning one, then from noon the main one, which stays shut until the morning is done or skipped.
// Sunday has no main workout, so its morning one stays all day.
export const NOON = 12;
export function status(c, now) {
  const k = dayKey(now), t = c.sessions.filter(x => dayKey(x.start) === k), am = t.some(isMorning), pm = t.some(isMain), rest = dow(now) > 5, early = new Date(now).getHours() < NOON;
  const skip = c.skips?.find(x => x.d === k) || null, ill = skip?.why === 'ill', shut = !early && !rest && !am && !pm && !skip;
  return { am, pm, rest, early, skip, ill, shut, next: ill ? null : early || rest ? (am || skip ? null : 'morning') : pm ? null : shut ? 'morning' : 'main' };
}

/* ---------- numbers to aim for ---------- */
// The whole week as planned on its first morning, counted the same way as real workouts.
export function weekPlan(c, wk) {
  const old = { ...c, sessions: c.sessions.filter(x => x.start < wk) }, now = wk + days / 2, ex = w => [...w.items.map(it => ({ id: it.id, sets: it.per || Array(it.sets).fill(it.target) })), ...(w.cardio?.items || []).map(it => ({ id: it.id, sets: Array(w.cardio.spec.rounds).fill(w.cardio.spec.work), by: 'sec' }))];
  const l = []; for (let d = 0; d < 7; d++) for (const w of [morning(old, now, d), main(old, now, d)]) if (w) l.push({ start: wk + d * days + 6e7, end: 0, focus: 'full', src: w.src, ex: ex(w) });
  return totals(l, wk, shiftWeek(wk, 1) + days);
}
// Reps of one lift: this week, and the most in a single workout.
const KIN = { push: e => e.group === 'push' && !e.hold, pull: e => e.group === 'pull' && !e.hold && e.id !== 'scap-pull', squat: e => /squat/.test(e.id) && !e.hold };
export const reps = (k, x) => sum(x.ex.filter(e => KIN[k](BY_ID[e.id]) && e.by !== 'sec').map(e => sum(e.sets) * (BY_ID[e.id].side ? 2 : 1)));
export const road = sessions => Object.keys(NAMES).map(k => ({ k, name: NAMES[k], n: Math.max(0, ...sessions.map(x => reps(k, x))) }));
