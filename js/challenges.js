// Challenges: extras to do on top of the daily workouts. No DOM code. Tested in test/challenges.test.js.
// Nothing about progress is stored except which 30-day challenges were started and when: it all follows from saved workouts, whose
// `src` is `c:<challenge>:<day>:<level>` (day 0 for the ones done in one go). They never change the coach's plan or targets.
import { BY_ID } from './exercises.js';
import { dayKey, usable } from './logic.js';
import { substitute } from './workouts.js';

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'], DAYS = 30;
const list = s => s.split(' ').map(t => { const [id, r = ''] = t.split(':'), [lo, hi] = r.split('-').map(Number); return { id, lo, hi: hi || lo }; });
// A rest day every fourth day, so 23 days of work. Each day's list comes round again harder: `lo` on the first day, `hi` on the last.
const month = (id, name, area, about, sets, rest, levels, o = {}) => ({ id, name, area, about, sets, rest, levels: levels.map(l => l.map(list)), ...o });

export const MONTHS = [
  month('abs', 'Abs', 'abs', 'Front, sides and lower abs in turn.', [[2, 3], [3, 4], [3, 4]], 20, [
    ['crunch:10-22 reverse-crunch:8-15 plank:20-45', 'heel-tap:12-24 dead-bug:6-12 side-plank:15-30', 'toe-touch:10-20 flutter-kick:15-30 plank:20-45'],
    ['bicycle-crunch:12-24 leg-raise:8-16 plank:40-75', 'russian-twist:12-24 reverse-crunch:12-20 side-plank:25-45', 'mountain-climber:15-30 toe-touch:12-25 hollow-hold:20-40'],
    ['v-up:10-20 leg-raise:12-22 hollow-hold:30-60', 'hanging-leg-raise:8-14 bicycle-crunch:20-35 up-down-plank:8-16', 'hollow-rock:12-25 scissor-kick:16-30 dragon-negative:3-6']], { short: true }),
  month('pushups', 'Push-ups', 'push', 'A new mix every day, for chest and triceps.', [[3, 4], [3, 4], [4, 5]], 60, [
    ['incline-pushup:8-15 knee-pushup:6-14', 'wall-pushup:12-20 incline-pushup:8-15', 'knee-pushup:6-14 shoulder-tap:8-16'],
    ['pushup:10-20 diamond-pushup:6-12', 'wide-pushup:10-18 decline-pushup:8-15', 'pushup:12-22 staggered-pushup:5-10'],
    ['decline-pushup:14-25 archer-pushup:4-8', 'diamond-pushup:12-22 clap-pushup:6-12', 'pushup:20-35 planche-pushup:5-10']]),
  month('plank', 'Plank', 'abs', 'Longer holds, and more ways to hold.', [[2, 3], [2, 3], [3, 3]], 30, [
    ['plank:20-75', 'side-plank:15-35 bird-dog:6-12', 'plank:20-60 shoulder-tap:8-14'],
    ['plank:45-120', 'side-plank:30-60 plank-tap:10-18', 'plank:40-90 up-down-plank:6-12'],
    ['plank:90-240', 'side-plank:45-90 plank-tap:16-30', 'plank:75-150 up-down-plank:10-20']], { short: true }),
  month('pullups', 'Pull-ups', 'pull', 'Grip, slow lowering, then more full reps.', [[3, 4], [3, 4], [4, 5]], 90, [
    ['dead-hang:15-40 scap-pull:5-10', 'negative-pullup:2-6 bent-row:8-12', 'dead-hang:20-45 negative-pullup:3-6'],
    ['pullup:4-8 dead-hang:30-60', 'chinup:5-9 hanging-knee-raise:8-14', 'wide-pullup:3-7 negative-pullup:4-8'],
    ['pullup:8-14 towel-pullup:3-7', 'l-pullup:4-8 commando-pullup:5-10', 'archer-pullup:2-5 chinup:8-14']]),
  month('arms', 'Arms and shoulders', 'push', 'Biceps, triceps and all sides of the shoulder.', [[2, 3], [3, 4], [3, 4]], 45, [
    ['side-raise:10-20 bent-dip:6-14', 'knee-pushup:6-14 towel-row:8-15', 'shoulder-tap:8-16 side-raise:10-20'],
    ['diamond-pushup:6-14 chinup:4-8', 'pike-pushup:6-12 side-raise:15-25', 'straight-dip:8-15 close-chinup:4-8'],
    ['diamond-pushup:12-22 close-chinup:7-12', 'handstand-pushup:3-7 side-raise:20-35', 'planche-pushup:5-10 towel-pullup:4-8']]),
  month('squats', 'Squats', 'legs', 'Quads and glutes, then one leg at a time.', [[2, 3], [3, 4], [3, 5]], 45, [
    ['squat:12-25 glute-bridge:12-20', 'sumo-squat:10-20 calf-raise:12-25', 'squat:15-30 reverse-lunge:6-12'],
    ['squat:25-45 split-squat:8-14', 'sumo-squat:20-35 walking-lunge:10-18', 'jump-squat:8-16 single-bridge:8-15'],
    ['squat:40-70 bulgarian-squat:10-18', 'jump-squat:15-25 shrimp-squat:4-8', 'jumping-lunge:8-16 pistol-squat:3-8']]),
  month('full', 'Full body', 'full', 'Push, pull, legs and core every day.', [[2, 3], [3, 4], [3, 4]], 45, [
    ['knee-pushup:6-12 squat:12-22 superman-hold:15-30 crunch:10-20', 'incline-pushup:8-15 glute-bridge:12-20 towel-row:8-15 plank:20-45'],
    ['pushup:10-20 split-squat:8-12 table-row:6-12 leg-raise:8-15', 'decline-pushup:8-15 squat:20-35 prone-y:8-15 plank:40-75'],
    ['archer-pushup:4-8 bulgarian-squat:10-15 pullup:6-10 v-up:10-18', 'diamond-pushup:12-20 jump-squat:12-20 commando-pullup:5-9 hollow-hold:30-60']]),
  month('cardio', 'Cardio', 'cardio', 'By the clock, with less rest as you go.', [[2, 3], [3, 4], [4, 5]], 60, [
    ['jumping-jack squat shadow-boxing', 'butt-kick shadow-boxing mountain-climber', 'fast-feet jumping-jack squat-thrust'],
    ['high-knees jump-squat mountain-climber', 'burpee shadow-boxing skipping', 'skater-jump squat-thrust high-knees'],
    ['burpee jump-squat high-knees mountain-climber', 'burpee-pushup skipping jumping-lunge shadow-boxing', 'skater-jump bear-crawl burpee fast-feet']], { timed: [[20, 35], [30, 45], [40, 50]] }),
  month('stretch', 'Flexibility', 'mobility', 'Hips, back and shoulders. Good before bed.', [[1, 1], [1, 2], [2, 2]], 10, [
    ['cat-cow hip-flexor childs-pose hamstring-stretch', 'doorway-stretch cobra figure-four thoracic-rotation'],
    ['greatest-stretch hip-flexor hamstring-stretch cobra', 'deep-squat thoracic-rotation figure-four doorway-stretch'],
    ['greatest-stretch deep-squat hip-flexor hamstring-stretch dislocate', 'thoracic-rotation figure-four cobra doorway-stretch deep-squat']], { timed: [[30, 45], [35, 60], [45, 75]], gap: 5, short: true }),
];
// Done in one go, to beat your last score. `by` says what the score is: rounds, time, best (reps or seconds in one set), or none.
export const ONCE = [
  { id: 'seven', name: '7-minute workout', area: 'full', by: 'none', short: true, about: 'Twelve exercises, 30 seconds each, 10 seconds to change over.', mode: 'circuit', spec: { work: 30, rest: 10, rounds: 1, roundRest: 0 }, levels: ['jumping-jack wall-sit pushup crunch step-up squat chair-dip plank high-knees reverse-lunge t-pushup side-plank'] },
  { id: 'rounds', name: 'Max rounds', area: 'full', by: 'rounds', about: 'Pull-ups, push-ups and squats for 20 minutes. Count your rounds.', mode: 'amrap', spec: { minutes: 20 }, levels: ['scap-pull:5 knee-pushup:8 squat:12', 'pullup:5 pushup:10 squat:15', 'pullup:7 diamond-pushup:12 jump-squat:15'] },
  { id: 'hundred', name: 'The hundreds', area: 'full', by: 'time', about: 'The same number of pull-ups, push-ups, leg raises and squats, as fast as you can.', rest: 20, chunk: 10, levels: ['pullup:25 pushup:25 leg-raise:25 squat:25', 'pullup:50 pushup:50 leg-raise:50 squat:50', 'pullup:100 pushup:100 leg-raise:100 squat:100'] },
  { id: 'countdown', name: '10 down to 1', area: 'full', by: 'time', about: 'Ten of each, then nine, then eight, all the way to one.', rest: 10, down: true, levels: ['knee-pushup squat', 'pushup jump-squat', 'archer-pushup jump-squat'] },
  { id: 'abs', name: 'Abs blaster', area: 'abs', by: 'time', about: 'Four ab exercises, no hiding.', rest: 15, chunk: 25, short: true, levels: ['crunch:25 heel-tap:25 reverse-crunch:25 toe-touch:25', 'bicycle-crunch:50 leg-raise:50 russian-twist:50 toe-touch:50', 'bicycle-crunch:75 leg-raise:75 russian-twist:75 v-up:75'] },
  { id: 'tabata', name: 'Double Tabata', area: 'cardio', by: 'none', about: '20 seconds flat out, 10 off, for 8 minutes.', mode: 'tabata', spec: { rounds: 16 }, levels: ['jumping-jack squat fast-feet mountain-climber', 'burpee high-knees jump-squat mountain-climber', 'burpee-pushup jumping-lunge skater-jump mountain-climber'] },
  { id: 'boxer', name: 'Boxing rounds', area: 'cardio', by: 'none', about: 'Shadow boxing, with a minute between rounds.', mode: 'circuit', levels: ['shadow-boxing', 'shadow-boxing', 'shadow-boxing'], specs: [[4, 90], [6, 120], [8, 180]].map(([rounds, work]) => ({ work, rest: 0, rounds, roundRest: 60 })) },
  { id: 'minute', name: 'Every minute', area: 'full', by: 'none', about: 'A new set each minute for 12 minutes. Finish early and you rest longer.', mode: 'emom', spec: { minutes: 12 }, levels: ['knee-pushup:6 squat:10 crunch:10', 'pushup:12 jump-squat:12 leg-raise:12', 'pullup:8 decline-pushup:15 jump-squat:20'] },
  { id: 'maxpush', name: 'Most push-ups', area: 'push', by: 'best', about: 'One set, no stopping.', levels: ['pushup'] },
  { id: 'maxpull', name: 'Most pull-ups', area: 'pull', by: 'best', about: 'One set, from a full hang.', levels: ['pullup'] },
  { id: 'maxplank', name: 'Longest plank', area: 'abs', by: 'best', short: true, about: 'Stop when your hips drop.', levels: ['plank'] },
  { id: 'maxhang', name: 'Longest hang', area: 'pull', by: 'best', short: true, about: 'Two hands on the bar, for grip and shoulders.', levels: ['dead-hang'] },
];
export const C_BY_ID = Object.fromEntries([...MONTHS, ...ONCE].map(x => [`${MONTHS.includes(x) ? 'm' : 'o'}-${x.id}`, x])), keyOf = x => `${MONTHS.includes(x) ? 'm' : 'o'}-${x.id}`;
const srcOf = (x, day, level) => `c:${keyOf(x)}:${day}:${level}`;
export const parse = src => { const m = /^c:([mo]-[a-z]+):(\d+):([0-2])$/.exec(src || ''); return m && C_BY_ID[m[1]] ? { x: C_BY_ID[m[1]], key: m[1], day: +m[2], level: +m[3] } : null; };

/* ---------- 30 days ---------- */
export const isRest = n => n % 4 === 0 && n < DAYS;
export const WORKDAYS = Array.from({ length: DAYS }, (_, i) => i + 1).filter(n => !isRest(n));
// One day as something the player can run. Without the kit for an exercise, the closest one takes its place.
export function day(x, level, n, s = null) {
  const k = WORKDAYS.indexOf(n); if (k < 0) return null;
  const p = k / (WORKDAYS.length - 1), mid = (lo, hi) => lo + (hi - lo) * p, l = x.levels[level][k % x.levels[level].length], used = l.map(i => i.id), [a, b] = x.sets[level], sets = Math.round(mid(a, b));
  const items = l.map(({ id, lo, hi }) => { const to = s && !usable(BY_ID[id], s) ? substitute(id, s, used) : id, e = BY_ID[to]; used.push(to); const v = to === id ? mid(lo, hi) : mid(e.lo, e.hi); return { id: to, sets, target: e.hold ? Math.max(10, Math.round(v / 5) * 5) : Math.max(1, Math.round(v)), ...(to !== id && { was: id }) }; });
  const out = { name: `${x.name}, day ${n}`, src: srcOf(x, n, level), focus: x.area, auto: true, ...(x.short && { short: true }) };
  if (!x.timed) return { ...out, mode: 'sets', rest: x.rest, items };
  const work = Math.round(mid(...x.timed[level]) / 5) * 5; return { ...out, mode: 'circuit', items: items.map(({ id }) => ({ id, n: 1 })), spec: { work, rest: x.gap || Math.max(10, 60 - work > 30 ? 30 : 60 - work), rounds: sets, roundRest: x.rest } };
}
// A day counts once about two thirds of it is done, so stopping after a set or two doesn't tick it off.
const setsIn = l => l.reduce((n, e) => n + e.sets.length, 0);
export function dayDone(ses) { const c = parse(ses.src), w = c && c.day && day(c.x, c.level, c.day); return !!w && setsIn(ses.ex) >= (w.mode === 'sets' ? w.items.reduce((n, i) => n + i.sets, 0) : w.items.length * w.spec.rounds) * .65; }
// Where someone is. Being late never resets anything. `open` is the day the next one opens: rest days are real days.
export function progress(run, sessions, today) {
  const done = {}; for (const s of sessions) { const c = parse(s.src); if (c?.key === run.id && s.start >= run.from && c.day && dayDone(s)) done[c.day] = dayKey(s.start); }
  const next = WORKDAYS.find(n => !done[n]) || null, before = WORKDAYS.filter(n => done[n] && (!next || n < next)).at(-1); let open = today;
  if (next && before) { const d = new Date(`${done[before]}T12:00`); d.setDate(d.getDate() + next - before); open = dayKey(d.getTime()); }
  return { done, next, count: Object.keys(done).length, open, ready: !!next && open <= today, over: !next };
}
export const cleanRuns = l => { if (!Array.isArray(l)) return null; const seen = new Set(); return l.filter(r => r && /^m-/.test(r.id) && C_BY_ID[r.id] && Number.isFinite(r.from) && [0, 1, 2].includes(r.level) && !seen.has(r.id) && seen.add(r.id)).map(({ id, level, from }) => ({ id, level, from })); };

/* ---------- in one go ---------- */
export function once(x, level, s = null, best = 0) {
  level = Math.min(level, x.levels.length - 1); const l = list(x.levels[level]), used = l.map(i => i.id), get = id => { const to = s && !usable(BY_ID[id], s) ? substitute(id, s, used) : id; used.push(to); return to; };
  const out = { name: x.name, src: srcOf(x, 0, level), focus: x.area, auto: true, ...(x.short && { short: true }) };
  if (x.by === 'best') return { ...out, mode: 'sets', rest: 60, items: l.map(({ id }) => ({ id, sets: 1, target: best || BY_ID[id].lo, max: true })) };
  if (x.mode) return { ...out, mode: x.mode, spec: x.specs ? x.specs[level] : x.spec, items: l.map(({ id, lo }) => ({ id: get(id), n: lo || 1 })) };
  return { ...out, mode: 'sets', rest: x.rest, items: l.map(({ id, lo }) => {
    const per = x.down ? Array.from({ length: 10 }, (_, i) => 10 - i) : (() => { const size = BY_ID[id].group === 'pull' ? Math.min(5, x.chunk) : x.chunk, n = Math.ceil(lo / size); return Array.from({ length: n }, (_, i) => Math.min(size, lo - i * size)); })();
    return { id: get(id), sets: per.length, per, target: per[0] }; }) };
}
// The score of one try, or null when it wasn't finished. Lower is better for time.
export function score(ses) {
  const c = parse(ses.src); if (!c || c.day) return null; const { x, level } = c;
  if (x.by === 'rounds') return ses.rounds || null;
  if (x.by === 'best') return ses.ex[0] && ses.ex[0].id === x.levels[0] ? Math.max(...ses.ex[0].sets) : null;
  const w = once(x, level), all = ses.ex.reduce((n, e) => n + e.sets.reduce((a, b) => a + b, 0), 0);
  if (x.by === 'time') return all >= w.items.reduce((n, i) => n + i.per.reduce((a, b) => a + b, 0), 0) ? Math.round((ses.end - ses.start) / 1000) : null;
  return setsIn(ses.ex) >= (w.mode === 'circuit' ? w.items.length * w.spec.rounds : w.spec.rounds || w.spec.minutes) * .65 ? 1 : null;
}
// Every finished try at one level, and the best of them.
export function tries(x, level, sessions) {
  const l = sessions.map(s => ({ s, c: parse(s.src) })).filter(({ c }) => c?.x === x && !c.day && c.level === level).map(({ s }) => score(s)).filter(n => n !== null);
  return { n: l.length, best: !l.length || x.by === 'none' ? null : x.by === 'time' ? Math.min(...l) : Math.max(...l) };
}
