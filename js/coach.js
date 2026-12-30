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
  row: L('pull', 'towel-row:0:10-20 bent-row:0:8-15 table-row:4:8-15 raised-row:14:8-15'),
  over: L('push', 'knee-pushup:0:8-14 hindu-pushup:14:6-14 planche-pushup:45:5-12'),
  rear: L('pull', 'snow-angel:0:8-15 prone-y:5:10-20 prone-swimmer:20:10-20'),
  single: L('squat', 'assisted-squat:0:10-15 split-squat:15:8-15 bulgarian-squat:30:10-18 shrimp-squat:100:5-10 pistol-squat:150:4-10'),
  hinge: L('squat', 'glute-bridge:0:12-20 single-bridge:20:10-16 hamstring-curl:30:6-12 nordic-negative:120:3-8'),
  hang: L('pull', 'reverse-crunch:0:8-15 leg-raise:3:8-15 hanging-knee-raise:8:8-15 hanging-leg-raise:15:6-14'),
  brace: L('push', 'dead-bug:0:6-12 plank:8:30-60 hollow-hold:15:20-50 hollow-rock:35:10-25'),
};
// Exercises outside the ladders. Ones with a choice stay for four weeks, then change.
const MIX = { side: ['side-dip:8-18', 'bicycle-crunch:12-25', 'side-plank:20-60'], raise: ['side-raise:12-25'], lunge: ['reverse-lunge:8-16', 'walking-lunge:8-16', 'curtsy-lunge:8-16'], glute: ['single-bridge:10-20'], core: ['leg-raise:8-16', 'toe-touch:12-25', 'reverse-crunch:10-20'], calf: ['single-calf:10-20', 'calf-raise:15-40'] };
const SPARE = { push: 'over', squat: 'single', pull: 'rear' }; // when someone has no other kind of the big lift yet
const INSTEAD = { heavypull: 'row', chin: 'row', row: 'rear', rear: 'row', hang: 'brace' }; // with no bar or table
// The big lift of the week comes in three kinds that share its reps, so no one movement fills the evening. `id:f` is how many
// reps a set gets next to the main movement. Counted per side for one-sided ones. Which kinds changes every four weeks.
const KINDS = {
  push: [['wide-pushup:.9', 'incline-pushup:1'], ['decline-pushup:.7', 'staggered-pushup:.4', 'incline-pushup:1', 'wall-pushup:1.3']],
  squat: [['sumo-squat:.9', 'pulse-squat:.8'], ['split-squat:.4', 'bulgarian-squat:.35']],
  pull: [['chinup:1', 'close-chinup:1']],
};
const FAMILY = Object.fromEntries(Object.entries(KINDS).map(([k, l]) => [k, l.flat().map(t => t.split(':')[0])]));
export const family = { push: ['pushup', ...FAMILY.push], pull: ['pullup', ...FAMILY.pull], legs: ['squat', ...FAMILY.squat] }; // for ranks

// Push, pull, push, pull, push, pull. Front of the legs goes with push and back of the legs with pull, so each gets a day off between.
// A block is `sets a b`: its exercises take turns until the sets are done, so the same one never comes twice in a row and one part
// rests while the other works. `*1 *2 *3` are the kinds of the big lift, and `!` marks a strength exercise with long rests.
export const WEEK = [
  { name: 'Push: chest', plan: '4 *1 lunge | 4 *2 raise | 4 *3 hang', lift: 'push' },
  { name: 'Pull: strength', plan: '4 !heavypull hinge | 3 chin side | 3 row hang', cardio: 'shadow-boxing jump-squat skipping burpee' },
  { name: 'Push: shoulders', plan: '4 *1 shoulders | 3 *2 raise | 3 *3 over side', lift: 'squat' },
  { name: 'Pull: arms', plan: '4 chin glute | 3 row core | 3 rear calf', cardio: 'skipping burpee shadow-boxing jump-squat' },
  { name: 'Push: strength', plan: '4 !heavypush !heavyleg | 4 shoulders side | 4 narrow core' },
  { name: 'Pull: back', plan: '4 *1 hinge | 3 *2 side | 3 row calf', lift: 'pull', cardio: 'shadow-boxing burpee skipping high-knees' },
];
const blocks = W => W.plan.split(' | ').map(b => { const [n, ...l] = b.split(' '); return { n: +n, l }; });
const SHARE = Object.fromEntries(WEEK.filter(W => W.lift).map(W => [W.lift, blocks(W).flatMap(b => b.l.filter(t => t[0] === '*').map(() => b.n))])); // sets of each kind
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
const SEED = { push: 5, squat: 4, pull: 2.5 }, GROW = { easy: 1.08, hard: 1 };
// The three kinds for this month: the lift itself first. `w` is the weight of a set in the total, so the reps can be shared out.
function kinds(k, c, now) {
  const used = new Set([lift(k, c)]), out = [{ id: lift(k, c), f: 1, w: 1 }], m = Math.floor(weekNo(now) / 4);
  for (const l of KINDS[k]) {
    const ok = l.map(t => { const [id, f] = t.split(':'); return { id, f: +f }; }).filter(x => usable(BY_ID[x.id], c.settings) && !used.has(x.id) && (k !== 'push' || (lift(k, c) === 'knee-pushup' ? BY_ID[x.id].level < 2 : BY_ID[x.id].level > 1)) && (k !== 'pull' || lift(k, c) !== 'negative-pullup'));
    if (ok.length) { const x = ok[((m % ok.length) + ok.length) % ok.length]; used.add(x.id); out.push({ ...x, w: x.f * (BY_ID[x.id].side ? 2 : 1) }); }
  }
  return out;
}
// Reps of the big lift in one workout, over all its kinds. A short evening holds only the first kind, and counts as if the rest had been done.
function counted(k, c, x) {
  const main = lift(k, c), kin = new Set([...FAMILY[k], ...FAMILY[k].map(id => swapped(id, c.swaps))]), l = x.ex.filter(e => !e.by && (e.id === main || kin.has(e.id))), n = sum(l.map(e => sum(e.sets) * (BY_ID[e.id].side ? 2 : 1)));
  if (!l.some(e => e.id === main)) return 0;
  const K = kinds(k, c, x.start), alone = l.length === 1 && K.length > 1 && l[0].sets.length <= 4; return alone ? Math.round(1.06 * n * sum(K.map((y, i) => y.w * SHARE[k][i])) / SHARE[k][0]) : n;
}
export function volume(k, c, now) {
  const day = `day:${WEEK.findIndex(d => d.lift === k)}`, seed = Math.min(CAP[k], Math.max(12, Math.round((nums(c)[k] || 5) * SEED[k])));
  const done = c.sessions.filter(x => x.src === day && x.start < now).map(x => ({ x, n: counted(k, c, x) })).filter(p => p.n), past = done.filter(p => !easyWeek(c, p.x.start)).slice(-3); if (!past.length) return seed;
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
// The day's reps shared between the kinds. The last set of the first kind is for as many as possible.
function big(k, c, now, when) {
  const K = kinds(k, c, when), sets = SHARE[k], all = volume(k, c, now), one = all / sum(K.map((x, i) => x.w * sets[i])), full = all >= CAP[k];
  const n = K.map(x => Math.max(BY_ID[x.id].side ? 4 : 3, Math.round(one * x.f))), rest = Math.max(3 * sets[0], all - sum(K.slice(1).map((x, i) => n[i + 1] * sets[i + 1] * (BY_ID[x.id].side ? 2 : 1)))), low = Math.floor(rest / sets[0]);
  const per = Array.from({ length: sets[0] }, (_, i) => low + (i < rest - low * sets[0] ? 1 : 0)), load = full && { load: true }; // the first kind takes up what rounding leaves
  return K.map((x, i) => (i ? { id: x.id, sets: sets[i], target: n[i], kind: k, ...load } : { id: x.id, sets: sets[0], per, target: per[0], max: true, kind: k, ...(LOADED.includes(x.id) && load), ...lead(k, c) }));
}
// Strength sets are kept apart from everything else, so three hard reps never set the target for a set of twelve.
const HEAVY = WEEK.map(d => blocks(d).flatMap(b => b.l).filter(t => t[0] === '!').map(t => t.slice(1)));
const strong = x => (isMain(x) ? HEAVY[+x.src[4]] || [] : []).map(n => ({ n, e: x.ex.find(e => !e.by && LADDERS[n].rungs.some(r => r.id === e.id)) })).filter(h => h.e);
const only = (name, l) => (/^heavy/.test(name) ? l.map(x => ({ ...x, ex: strong(x).filter(h => h.n === name).map(h => h.e) })).filter(x => x.ex.length) : l.map(x => { const h = strong(x).map(y => y.e); return h.length ? { ...x, ex: x.ex.filter(e => !h.includes(e)) } : x; }));
// The rung last used on a ladder, one up if every set reached the top, one down if it was too hard to get near the bottom.
function rung(name, c, now, used) {
  const { by, rungs } = LADDERS[name], ok = rungs.filter(r => usable(BY_ID[r.id], c.settings)); if (!ok.length) return null;
  let i = Math.max(0, ok.findLastIndex(r => r.need <= nums(c)[by]));
  for (const x of only(name, c.sessions).reverse()) {
    if (x.start >= now || isMorning(x) || isExtra(x) || x.mode === 'test') continue;
    const vol = isMain(x) && WEEK[+x.src[4]].lift, e = x.ex.find(e => !e.by && !(vol && (e.id === lift(vol, c) || FAMILY[vol].includes(e.id))) && ok.some(r => r.id === e.id)); if (!e) continue;
    const j = ok.findIndex(r => r.id === e.id), r = ok[j]; if (!isMain(x) && j < i) break; // an old, easier workout says nothing
    i = e.sets.length >= 3 && e.sets.every(n => n >= r.hi) ? Math.min(ok.length - 1, j + 1) : x.feel === 'hard' && Math.max(...e.sets) < r.lo ? Math.max(0, j - 1) : j; break;
  }
  return [ok[i], ...ok.slice(0, i).reverse(), ...ok.slice(i + 1)].find(r => !used.has(r.id)) || null;
}
// Every fifth week is easier, half the sets of everything, so joints and muscles catch up. Only after at least eight main workouts in the
// four weeks before it, because missed weeks are rest already.
export const easyWeek = (c, t) => { const wk = weekStart(t); return ((weekNo(t) % 5) + 5) % 5 === 4 && c.sessions.filter(x => isMain(x) && x.start >= shiftWeek(wk, -4) && x.start < wk).length >= 8; };
const ease = w => { w.easy = true; for (const it of w.items) { it.sets = Math.ceil(it.sets / 2); if (it.per) it.per = it.per.slice(0, it.sets); delete it.max; delete it.load; } if (w.cardio) w.cardio.spec.rounds = 1; return w; };
// For a day with no time or no will: the first block, which matters most, and nothing else.
export const quick = w => { const { cardio, out, ...r } = w; return { ...r, items: w.items.filter(x => x.block === w.items[0].block) }; };
const weekNo = now => Math.round((weekStart(now) - new Date(2026, 11, 28)) / (7 * days));
function mixed(name, c, now, used) {
  const l = MIX[name].map(t => { const [id, r] = t.split(':'), [lo, hi] = r.split('-').map(Number); return { id, lo, hi }; }).filter(r => usable(BY_ID[r.id], c.settings) && !used.has(r.id));
  const k = Math.floor(weekNo(now) / 4) + dow(now); return l[((k % l.length) + l.length) % l.length] || null;
}

/* ---------- the workouts ---------- */
// c = { sessions, settings, coach, swaps, skips, kegels }. Returns what the player runs.
export function main(c, now, d = dow(now)) {
  const W = WEEK[d]; if (!W) return null; const at = weekStart(now) + d * days + days / 2, B = blocks(W); // the same all day, and the same when looking ahead
  const lifts = W.lift ? big(W.lift, c, now, at) : [], used = new Set(lifts.map(x => x.id)), items = [], out = [], past = c.sessions.filter(x => !isMorning(x) && !isExtra(x));
  B.forEach((b, block) => { for (const t of b.l) {
    const x = t[0] === '*' && lifts[t[1] - 1];
    if (x) {
      if (x.main) { items.push({ ...x, block }); continue; }
      used.delete(x.id); const to = stand(x.id, c, used); if (!to) { out.push(x.id); continue; }
      used.add(to); items.push({ ...x, id: to, ...(to !== x.id && { was: x.id }), block }); continue;
    }
    const hard = t[0] === '!'; let name = t[0] === '*' ? SPARE[W.lift] : t.replace('!', ''), r = null; const tried = new Set();
    while (name && !r && !tried.has(name)) { tried.add(name); r = MIX[name] ? mixed(name, c, at, used) : rung(name, c, now, used); if (!r) name = INSTEAD[name]; }
    const to = r && stand(r.id, c, used); if (r && !to) { out.push(r.id); continue; }
    if (r) { used.add(to); items.push({ ...(to !== r.id ? swapIn(to, r.id, c, now) : { id: r.id, target: target(r.id, only(name, past), now, r.lo, r.hi) }), sets: b.n, ...(hard && { hard }), block }); }
  } });
  // The strength exercise and its partner take turns, so the same muscles get about three minutes between hard sets.
  if (items[0]?.hard) for (const it of items.filter(x => x.block === items[0].block)) it.rest = Math.max(75, c.settings.rest);
  const w = { name: W.name, src: `day:${d}`, focus: 'full', mode: 'sets', rest: c.settings.rest, items, auto: true, ...(out.length && { out }) };
  if (W.cardio) finisher(w, W.cardio.split(' '), c, now);
  // As the big sets grow, the rest makes room for them.
  if (minutes(w) > 48) for (const it of items) if (!items.some(x => x.block === it.block && (x.kind || x.hard))) it.sets = 2;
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
