// Ready-made workouts. One entry each:
// id, name, minutes, area, type, kit, about, then the exercises for beginner, intermediate and advanced.
// Sets, rounds and rest are worked out from the minutes, so the label is the real length (warm-up and cool-down are extra).
// Add ":12" after an exercise to fix its reps or seconds.
import { BY_ID, EXERCISES } from './exercises.js';
import { target, shift, usable, suggest, AREA } from './logic.js';
import { segments, total } from './timers.js';

export const AREA_NAMES = { full: 'Full body', push: 'Chest and arms', pull: 'Back and pull', legs: 'Legs and glutes', abs: 'Abs and core', cardio: 'Conditioning', mobility: 'Mobility' };
export const TYPES = { strength: 'Strength', circuit: 'Circuit', tabata: 'Tabata', emom: 'EMOM', amrap: 'AMRAP', stretch: 'Stretching' };
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const w = (id, name, min, area, type, kit, about, ...levels) => ({ id, name, min, area, type, kit: kit ? kit.split(' ') : [], about, levels: levels.map(l => l.split(' ').map(x => { const [id, n] = x.split(':'); return n ? { id, n: +n } : { id }; })) });

export const WORKOUTS = [
  // Full body strength
  w('full-15', 'Quarter-hour strength', 15, 'full', 'strength', 'chair', 'One push, one squat, one pull and one core exercise. Short rests, no fuss.', 'incline-pushup squat superman-hold dead-bug', 'pushup split-squat prone-y leg-raise', 'decline-pushup bulgarian-squat prone-swimmer v-up'),
  w('full-30', 'Whole-body half hour', 30, 'full', 'strength', 'chair table', 'A balanced session you can repeat three times a week.', 'knee-pushup squat bent-row glute-bridge plank', 'diamond-pushup bulgarian-squat table-row single-bridge leg-raise', 'archer-pushup pistol-squat raised-row nordic-negative hollow-rock'),
  w('full-45', 'The long climb', 45, 'full', 'strength', 'bar chair', 'Six big movements with time to rest and do each one well.', 'incline-pushup squat scap-pull reverse-lunge bent-dip dead-bug', 'decline-pushup bulgarian-squat chinup single-deadlift raised-dip leg-raise', 'one-arm-pushup pistol-squat l-pullup nordic-negative chair-dip hanging-leg-raise'),
  w('full-20-floor', 'Floor space only', 20, 'full', 'strength', '', 'No kit at all. Works in a hotel room.', 'knee-pushup squat superman-hold glute-bridge', 'pushup split-squat snow-angel bicycle-crunch', 'archer-pushup shrimp-squat prone-swimmer v-up'),
  // Chest and arms
  w('chest-10', 'Ten-minute press', 10, 'push', 'strength', 'chair', 'Two push-ups and a dip for a quick upper-body session.', 'incline-pushup bent-dip shoulder-tap', 'pushup straight-dip staggered-pushup', 'archer-pushup chair-dip planche-pushup'),
  w('chest-20', 'Press and dip', 20, 'push', 'strength', 'chair', 'Chest first, then triceps, then shoulders.', 'incline-pushup knee-pushup bent-dip shoulder-tap', 'decline-pushup wide-pushup raised-dip pike-pushup', 'archer-pushup clap-pushup chair-dip planche-pushup'),
  w('chest-30', 'Push-up workshop', 30, 'push', 'strength', 'chair', 'Five ways to press, from hardest to easiest.', 'knee-pushup incline-pushup bent-dip shoulder-tap plank', 'decline-pushup diamond-pushup hindu-pushup raised-dip wide-pushup', 'one-arm-pushup planche-pushup chair-dip pike-pushup clap-pushup'),
  w('shoulders-15', 'Upside-down shoulders', 15, 'push', 'strength', 'wall', 'Builds toward the wall handstand.', 'wall-pushup shoulder-tap pike-pushup:5', 'pike-pushup wall-handstand:20 hindu-pushup', 'handstand-pushup wall-handstand planche-pushup'),
  w('arms-emom', 'Every minute, press', 12, 'push', 'emom', 'chair', 'A small set at the top of every minute. Quality over speed.', 'incline-pushup:6 bent-dip:6 shoulder-tap:6', 'pushup:10 straight-dip:10 pike-pushup:6', 'archer-pushup:5 raised-dip:12 clap-pushup:6'),
  // Back and pull, with a bar
  w('bar-10', 'Bar basics', 10, 'pull', 'strength', 'bar', 'Hang, pull, repeat.', 'dead-hang scap-pull superman-hold', 'chinup dead-hang prone-y', 'l-pullup commando-pullup prone-swimmer'),
  w('bar-20', 'Chin over bar', 20, 'pull', 'strength', 'bar', 'Pull-up strength with enough rest to stay strong.', 'dead-hang scap-pull negative-pullup superman-hold', 'pullup close-chinup negative-pullup hanging-knee-raise', 'archer-pullup wide-pullup l-pullup hanging-leg-raise'),
  w('bar-30', 'Full pull session', 30, 'pull', 'strength', 'bar', 'Every angle your back needs, finishing with core on the bar.', 'negative-pullup scap-pull dead-hang prone-y dead-bug', 'pullup chinup wide-pullup snow-angel hanging-knee-raise', 'muscle-up archer-pullup commando-pullup prone-swimmer hanging-leg-raise'),
  // Back and pull, no bar
  w('back-10', 'Posture ten', 10, 'pull', 'strength', '', 'Face-down work for the muscles that hold you upright.', 'superman-hold prone-y bird-dog', 'snow-angel prone-y superman-hold', 'prone-swimmer snow-angel hollow-rock'),
  w('back-20', 'Table rows', 20, 'pull', 'strength', 'table towel door chair', 'Rows for a strong back when you have no bar.', 'towel-row bent-row:6 superman-hold prone-y', 'table-row towel-row snow-angel prone-y', 'raised-row table-row prone-swimmer snow-angel'),
  w('back-30', 'Back without a bar', 30, 'pull', 'strength', 'table towel door chair', 'Rows, rear shoulders and lower back.', 'bent-row towel-row prone-y superman-hold bird-dog', 'table-row bent-row snow-angel superman-hold side-plank', 'raised-row table-row prone-swimmer snow-angel hollow-hold'),
  // Legs and glutes
  w('legs-10', 'Leg express', 10, 'legs', 'strength', 'wall', 'Three moves, no waiting around.', 'squat glute-bridge calf-raise', 'reverse-lunge pulse-squat single-calf', 'shrimp-squat jumping-lunge wall-sit'),
  w('legs-20', 'Legs and glutes twenty', 20, 'legs', 'strength', 'chair', 'One leg at a time to even out left and right.', 'squat step-up glute-bridge calf-raise', 'bulgarian-squat lateral-lunge single-bridge sumo-squat', 'pistol-squat single-deadlift jump-squat single-bridge'),
  w('legs-30', 'Lower-body build', 30, 'legs', 'strength', 'chair towel', 'Thighs, glutes and the hamstrings most home workouts miss.', 'split-squat squat glute-bridge sumo-squat calf-raise', 'bulgarian-squat walking-lunge hamstring-curl curtsy-lunge calf-raise', 'pistol-squat nordic-negative shrimp-squat skater-jump hamstring-curl'),
  w('glutes-15', 'Glute focus', 15, 'legs', 'strength', '', 'Bridges, hinges and curtsies.', 'glute-bridge sumo-squat reverse-lunge', 'single-bridge curtsy-lunge single-deadlift', 'single-deadlift shrimp-squat single-bridge skater-jump'),
  w('legs-tabata', 'Four-minute legs', 4, 'legs', 'tabata', '', 'Eight short rounds. Harder than it sounds.', 'squat reverse-lunge', 'jump-squat reverse-lunge', 'jumping-lunge jump-squat'),
  w('legs-emom', 'Squat clock', 12, 'legs', 'emom', '', 'New minute, new set. Rest with whatever time is left.', 'squat:12 glute-bridge:12 reverse-lunge:5', 'jump-squat:10 split-squat:8 single-bridge:8', 'shrimp-squat:5 jump-squat:14 jumping-lunge:8'),
  // Abs and core
  w('core-5', 'Five-minute core', 5, 'abs', 'circuit', '', 'A short finisher for the end of any day.', 'dead-bug crunch bird-dog heel-tap plank', 'bicycle-crunch leg-raise side-plank russian-twist hollow-hold', 'v-up hollow-rock scissor-kick side-dip up-down-plank'),
  w('core-10', 'Core ten', 10, 'abs', 'circuit', '', 'Front, sides and lower back.', 'plank heel-tap dead-bug bird-dog reverse-crunch', 'leg-raise russian-twist plank-tap flutter-kick side-dip', 'v-up side-dip hollow-rock scissor-kick up-down-plank'),
  w('core-15', 'Strong middle', 15, 'abs', 'strength', '', 'Slower, stronger sets for your abs.', 'reverse-crunch plank heel-tap', 'leg-raise hollow-hold side-dip', 'hollow-rock v-up scissor-kick'),
  w('core-20', 'Core and control', 20, 'abs', 'strength', 'blocks chair', 'The road to the L-sit and dragon flag.', 'dead-bug reverse-crunch side-plank toe-touch', 'hollow-hold leg-raise up-down-plank russian-twist', 'l-sit dragon-negative hollow-rock v-up'),
  w('core-bar', 'Hanging core', 10, 'abs', 'strength', 'bar', 'Abs from the bar, with grip work thrown in.', 'dead-hang reverse-crunch hanging-knee-raise:5', 'hanging-knee-raise leg-raise dead-hang', 'hanging-leg-raise hollow-rock hanging-knee-raise'),
  w('core-tabata', 'Core sparks', 8, 'abs', 'tabata', '', 'Sixteen quick rounds on the floor.', 'crunch heel-tap plank dead-bug', 'mountain-climber bicycle-crunch plank-tap flutter-kick', 'v-up mountain-climber hollow-hold up-down-plank'),
  // Conditioning
  w('cond-7', 'Seven-minute spark', 7, 'cardio', 'circuit', '', 'One time through. Good before breakfast.', 'jumping-jack squat shadow-boxing knee-pushup butt-kick plank', 'jumping-jack jump-squat mountain-climber pushup high-knees reverse-lunge plank-tap', 'burpee jumping-lunge mountain-climber clap-pushup skater-jump high-knees up-down-plank'),
  w('cond-12', 'Dozen', 12, 'cardio', 'circuit', '', 'Five moves, two times round.', 'jumping-jack squat fast-feet shadow-boxing dead-bug', 'high-knees jump-squat mountain-climber skater-jump squat-thrust', 'burpee-pushup jumping-lunge high-knees bear-crawl skater-jump'),
  w('cond-20', 'Court circuit', 20, 'cardio', 'circuit', '', 'Sprints, jumps and floor work without leaving the room.', 'jumping-jack squat shadow-boxing butt-kick glute-bridge', 'lateral-shuffle burpee high-knees mountain-climber jump-squat', 'burpee-pushup lateral-shuffle jumping-lunge mountain-climber skater-jump'),
  w('cond-30', 'Half-time engine', 30, 'cardio', 'circuit', '', 'A long, steady circuit. Pace yourself in round one.', 'jumping-jack reverse-lunge shadow-boxing fast-feet squat plank', 'burpee skater-jump bear-crawl high-knees jump-squat mountain-climber', 'burpee-pushup jumping-lunge bear-crawl skater-jump squat-thrust high-knees'),
  w('boxing-15', 'Shadow rounds', 15, 'cardio', 'circuit', '', 'Boxing rounds with bodyweight work between them.', 'shadow-boxing squat shadow-boxing shoulder-tap', 'shadow-boxing burpee shadow-boxing russian-twist', 'shadow-boxing burpee-pushup shadow-boxing jumping-lunge'),
  w('rope-12', 'Rope and floor', 12, 'cardio', 'circuit', 'rope', 'Skipping broken up with floor work.', 'skipping glute-bridge skipping plank', 'skipping pushup skipping jump-squat', 'skipping burpee skipping clap-pushup'),
  w('tabata-8', 'Double Tabata', 8, 'cardio', 'tabata', '', 'Sixteen rounds of 20 seconds on and 10 off.', 'jumping-jack squat fast-feet mountain-climber', 'burpee high-knees jump-squat mountain-climber', 'burpee-pushup jumping-lunge skater-jump high-knees'),
  w('emom-10', 'On the minute', 10, 'full', 'emom', '', 'Push, squat, core, engine, repeat.', 'knee-pushup:6 squat:10 crunch:10 jumping-jack:20 glute-bridge:12', 'pushup:12 jump-squat:10 leg-raise:10 burpee:30 split-squat:7', 'archer-pushup:5 jumping-lunge:8 v-up:12 burpee-pushup:35 shrimp-squat:5'),
  w('emom-20', 'Twenty minutes, twenty sets', 20, 'full', 'emom', 'bar chair', 'Strength sets on a clock.', 'incline-pushup:8 squat:12 scap-pull:6 dead-bug:6', 'decline-pushup:8 bulgarian-squat:7 chinup:4 leg-raise:10', 'archer-pushup:5 pistol-squat:4 pullup:7 hanging-leg-raise:8'),
  w('amrap-8', 'Eight-minute chase', 8, 'full', 'amrap', '', 'Three moves. How many rounds?', 'knee-pushup:5 squat:10 crunch:10', 'pushup:8 jump-squat:10 v-up:6', 'archer-pushup:4 jumping-lunge:6 hollow-rock:12'),
  w('amrap-12', 'Ladder dash', 12, 'full', 'amrap', 'chair', 'Steady rounds beat a fast start.', 'incline-pushup:6 step-up:6 dead-bug:5 bent-dip:6', 'decline-pushup:6 step-up:10 leg-raise:8 straight-dip:8', 'clap-pushup:6 pistol-squat:3 v-up:8 raised-dip:10'),
  w('amrap-20', 'The twenty', 20, 'full', 'amrap', 'bar', 'A classic mix of pull, push and squat.', 'scap-pull:5 knee-pushup:8 squat:12', 'pullup:4 pushup:10 squat:15', 'pullup:6 diamond-pushup:12 jump-squat:18'),
  // Quiet: no jumping
  w('quiet-10', 'Sleeping baby', 10, 'full', 'circuit', '', 'No jumping and no thumps.', 'squat shadow-boxing glute-bridge dead-bug plank', 'split-squat pushup bear-crawl leg-raise shadow-boxing', 'shrimp-squat archer-pushup bear-crawl hollow-rock up-down-plank'),
  w('quiet-20', 'Downstairs neighbours', 20, 'full', 'circuit', '', 'Raises your heart rate without your feet leaving the floor.', 'reverse-lunge shadow-boxing knee-pushup glute-bridge bird-dog', 'walking-lunge pushup bear-crawl pulse-squat plank-tap', 'spiderman-pushup shrimp-squat bear-crawl t-pushup hollow-rock'),
  w('quiet-legs', 'Silent legs', 15, 'legs', 'circuit', 'wall', 'Slow leg work for thin floors.', 'squat glute-bridge calf-raise wall-sit', 'split-squat pulse-squat single-bridge wall-sit', 'shrimp-squat single-deadlift curtsy-lunge wall-sit'),
  // Mobility and recovery
  w('mob-5', 'Five-minute reset', 5, 'mobility', 'stretch', '', 'Undo a day in a chair.', 'cat-cow childs-pose cobra hip-flexor hamstring-stretch', 'cat-cow thoracic-rotation hip-flexor cobra deep-squat', 'greatest-stretch deep-squat thoracic-rotation cobra figure-four'),
  w('mob-10', 'Loosen up', 10, 'mobility', 'stretch', '', 'Hips, spine and shoulders.', 'cat-cow childs-pose hip-flexor hamstring-stretch figure-four cobra', 'cat-cow greatest-stretch hip-flexor deep-squat figure-four wrist-stretch', 'greatest-stretch thoracic-rotation deep-squat wrist-stretch hip-flexor cobra'),
  w('mob-20', 'Recovery day', 20, 'mobility', 'stretch', 'towel door', 'Every stretch in the app, unhurried.', 'cat-cow childs-pose cobra hip-flexor hamstring-stretch figure-four doorway-stretch dislocate', 'cat-cow greatest-stretch thoracic-rotation hip-flexor deep-squat figure-four doorway-stretch dislocate', 'greatest-stretch thoracic-rotation dislocate deep-squat wrist-stretch hip-flexor hamstring-stretch doorway-stretch'),
  w('mob-hips', 'Hips and hamstrings', 12, 'mobility', 'stretch', '', 'For tight hips after leg day.', 'hip-flexor hamstring-stretch figure-four childs-pose', 'greatest-stretch deep-squat hip-flexor figure-four hamstring-stretch', 'greatest-stretch deep-squat hip-flexor figure-four hamstring-stretch thoracic-rotation'),
];
export const W_BY_ID = Object.fromEntries(WORKOUTS.map(x => [x.id, x]));
const WORK = [[30, 30], [40, 20], [45, 15]], HOLD = [[30, 8], [40, 8], [50, 8]];

// Seconds one set takes: about three seconds a rep, both sides, plus getting into position.
export const setSecs = (id, n) => (BY_ID[id].hold ? n : n * 3) * (BY_ID[id].side ? 2 : 1) + 8;
// Length in seconds of a sets workout, as the player runs it.
export const setsLength = (items, rest) => items.reduce((t, it) => t + it.sets * (setSecs(it.id, it.target) + (it.rest ?? rest)), 0) - (items.at(-1)?.rest ?? rest);
export const reps = (id, level) => { const e = BY_ID[id], n = e.lo + (e.hi - e.lo) * [.2, .5, .9][level]; return e.hold ? Math.round(n / 5) * 5 : Math.round(n); };
export const lengthOf = p => (p.mode === 'sets' ? setsLength(p.items, p.rest) : total(segments(p.mode, p.items, p.spec)));

// The closest exercise the person has the kit for.
export function substitute(id, s, avoid = []) {
  const e = BY_ID[id]; if (usable(e, s)) return id;
  const near = l => l.filter(x => usable(x, s) && !avoid.includes(x.id)).sort((a, b) => Math.abs(a.level - e.level) - Math.abs(b.level - e.level))[0];
  return (near(EXERCISES.filter(x => x.group === e.group)) || near(EXERCISES.filter(x => AREA[x.group] === AREA[e.group])) || e).id;
}
const range = (a, b, step) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
function fit(goal, tries, length, cost) { let best = null, low = Infinity; for (const t of tries) { const c = Math.abs(length(t) - goal) / goal * 12 + cost(t); if (c < low) { low = c; best = t; } } return best; }

// Turn an entry into something the player can run.
export function build(x, level, s = null, sessions = []) {
  const used = x.levels[level].map(it => it.id), src = `w:${x.id}:${level}`, items = x.levels[level].map(it => { const id = s ? substitute(it.id, s, used) : it.id; used.push(id); const n = id === it.id && it.n ? it.n : reps(id, level); return { id, n, ...(id !== it.id && { was: it.id }) }; });
  const out = { name: x.name, focus: x.area, src, items }, goal = x.min * 60, bend = shift(src, sessions);
  if (x.type === 'strength') {
    for (const it of items) it.target = it.n;
    const t = fit(goal, [2, 3, 4, 5].flatMap(sets => range(20, 120, 5).map(rest => ({ sets, rest }))), t => setsLength(items.map(i => ({ ...i, sets: t.sets })), t.rest), t => Math.abs(t.sets - 3) * .35 + Math.abs(t.rest - 60) / 90);
    return { ...out, mode: 'sets', rest: t.rest, items: items.map(it => ({ ...it, sets: t.sets, target: sessions.length && sessions.some(z => z.ex.some(e => e.id === it.id && !e.by)) ? target(it.id, sessions) : it.n })) };
  }
  if (x.type === 'circuit' || x.type === 'stretch') {
    const [work, rest] = (x.type === 'stretch' ? HOLD : WORK)[level], len = v => total(segments('circuit', items, v));
    const spec = fit(goal, range(1, 10, 1).flatMap(rounds => (x.type === 'stretch' ? [rest] : rounds === 1 ? [0] : range(30, 90, 15)).flatMap(roundRest => [-5, 0, 5].map(k => ({ work: work + k, rest, rounds, roundRest })))), len, v => Math.abs(v.work - work) / 50 + Math.abs(v.roundRest - 60) / 400);
    return { ...out, mode: 'circuit', spec: bend ? { ...spec, work: Math.max(15, spec.work + bend), rest: Math.max(5, spec.rest - bend) } : spec };
  }
  const k = 1 + bend / 50; if (bend) for (const it of items) it.n = Math.max(1, Math.round(it.n * k));
  return { ...out, mode: x.type, spec: x.type === 'tabata' ? { rounds: x.min * 2 } : { minutes: x.min } };
}
export const isQuiet = x => x.levels.every(l => l.every(it => !BY_ID[it.id].loud));
export function browse({ q = '', time, area, type, kit, quiet, fav }, s, favs = []) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return WORKOUTS.filter(x => {
    const text = `${x.name} ${x.about} ${AREA_NAMES[x.area]} ${TYPES[x.type]} ${x.min} min`.toLowerCase();
    return words.every(v => text.includes(v)) && (!time || (time === '10' ? x.min <= 10 : time === '20' ? x.min > 10 && x.min <= 20 : x.min > 20)) && (!area || x.area === area) && (!type || x.type === type)
      && (!kit || (kit === 'none' ? !x.kit.length : kit === 'mine' ? x.kit.every(k => (k === 'bar' ? s.bar : s.kit.includes(k))) : x.kit.includes(kit))) && (!quiet || isQuiet(x)) && (!fav || favs.includes(x.id));
  });
}

// Three suggestions for the top of the Workouts screen: the area that has waited longest, some conditioning, and something short.
// Only workouts the person has the kit for. They change each day, and stay put within one.
export function picks(s, sessions, day) {
  const can = browse({ kit: 'mine' }, s), last = src => sessions.findLast?.(x => x.src?.startsWith(`w:${src}:`))?.start || 0, out = [];
  const add = (why, l) => { l = l.filter(x => !out.some(o => o.x === x)); if (!l.length) return; const fresh = Math.min(...l.map(x => last(x.id))); l = l.filter(x => last(x.id) === fresh); out.push({ why, x: l[day % l.length] }); };
  const near = l => { const gap = x => Math.abs(x.min - s.minutes), m = Math.min(...l.map(gap)); return l.filter(x => gap(x) <= m + 5); }, area = suggest(sessions, s);
  add(area === 'full' ? 'For your whole body' : `Your ${{ push: 'chest and arms', pull: 'back', legs: 'legs' }[area]} have rested longest`.replace('back have', 'back has'), near(can.filter(x => x.area === area && x.type === 'strength')));
  add('To burn more', near(can.filter(x => x.area === 'cardio' || ['circuit', 'tabata', 'amrap'].includes(x.type) && x.area === 'full')));
  add('When time is short', can.filter(x => x.min <= 10 && x.area !== 'mobility' && x.type !== 'stretch'));
  return out;
}

/* ---------- the person's own routines ---------- */
export function cleanRoutine(r) {
  if (!r || !Array.isArray(r.items)) return null;
  const num = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : d);
  return { id: Number.isFinite(r.id) ? r.id : Date.now(), name: String(r.name || '').trim().slice(0, 60) || 'My routine', items: r.items.filter(it => it && BY_ID[it.id]).slice(0, 30).map(it => ({ id: it.id, sets: num(it.sets, 1, 10, 3), n: num(it.n, 1, 600, BY_ID[it.id].lo), rest: num(it.rest, 0, 300, 60), pair: it.pair === true })) };
}
export function runRoutine(r, sessions = []) {
  const src = `r:${r.id}`, k = shift(src, sessions) / 5, areas = new Set(r.items.map(it => AREA[BY_ID[it.id].group]));
  return { name: r.name, src, mode: 'sets', own: true, focus: areas.size === 1 ? [...areas][0] : 'full', items: r.items.map((it, i) => ({ id: it.id, sets: it.sets, target: Math.max(1, it.n + k * (BY_ID[it.id].hold ? 5 : 1)), rest: it.rest, ...(it.pair && i < r.items.length - 1 && { pair: true }) })) };
}
export function routineFrom(x, rest) {
  return { id: Date.now(), name: x.name || 'Saved workout', items: x.ex.map(e => ({ id: e.id, sets: Math.min(10, e.sets.length), n: Math.max(...e.sets), rest, pair: false })) };
}
