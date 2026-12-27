// Timed workouts, with no DOM code. Everything runs on timestamps, so a sleeping phone can't upset a timer.
import { BY_ID } from './exercises.js';
import { usable, order, aim } from './logic.js';

export const MODES = {
  sets: { name: 'Sets and reps' },
  circuit: { name: 'Circuit', about: '' },
  tabata: { name: 'Tabata', about: '20 seconds on, 10 seconds off, 8 rounds.' },
  emom: { name: 'EMOM', about: 'Start a set every minute, then rest until the next.' },
  amrap: { name: 'AMRAP', about: 'As many rounds as you can before time runs out.' },
};
export const READY = 10, EACH = 45, SWITCH = 5;
const WARM = ['cat-cow', 'wrist-stretch', 'thoracic-rotation', 'greatest-stretch', 'dislocate', 'deep-squat', 'hip-flexor'];
const COOL = ['childs-pose', 'cobra', 'hip-flexor', 'hamstring-stretch', 'figure-four', 'doorway-stretch', 'thoracic-rotation'];
// Six stretches of 45 seconds with 5 seconds to change over: five minutes.
export const guide = (stage, s) => (stage === 'warm' ? WARM : COOL).filter(id => usable(BY_ID[id], s)).slice(0, 6).map(id => ({ id }));

// The whole workout as a list of timed segments: k = ready, work, rest, round (rest between rounds) or amrap.
export function segments(mode, items, spec) {
  const out = [], n = items.length, add = (k, dur, i, r = 0) => dur > 0 && out.push({ k, dur, i, r });
  if (mode === 'guide') { items.forEach((_, i) => { add('ready', SWITCH, i); add('work', EACH, i); }); return out; }
  add('ready', spec.ready || READY, 0);
  if (mode === 'circuit') for (let r = 0; r < spec.rounds; r++) for (let i = 0; i < n; i++) {
    add('work', spec.work, i, r);
    if (i < n - 1) add('rest', spec.rest, i + 1, r); else if (r < spec.rounds - 1) add('round', spec.roundRest, 0, r + 1);
  }
  if (mode === 'tabata') for (let r = 0; r < spec.rounds; r++) { add('work', 20, r % n, r); if (r < spec.rounds - 1) add('rest', 10, (r + 1) % n, r + 1); }
  if (mode === 'emom') for (let r = 0; r < spec.minutes; r++) add('work', 60, r % n, r);
  if (mode === 'amrap') add('amrap', spec.minutes * 60, 0);
  return out;
}
export const total = segs => segs.reduce((t, s) => t + s.dur, 0);
// What the active workout is timing right now.
export const roster = (a, s) => (a.stage === 'main' ? a.items : a.stage === 'cardio' ? a.cardio.items : guide(a.stage, s));
export const timeline = (a, s) => (a.stage === 'main' ? segments(a.mode, a.items, a.spec) : a.stage === 'cardio' ? segments('circuit', a.cardio.items, a.cardio.spec) : segments('guide', guide(a.stage, s)));

// The moment the timers should show: frozen while paused.
export const at = (a, now) => a.pausedAt || now;
export function pause(a, now) { if (!a.pausedAt) a.pausedAt = Math.max(a.start, now); }
export function resume(a, now) {
  if (!a.pausedAt) return;
  const gap = Math.max(0, now - a.pausedAt); a.pausedAt = 0; a.idle = (a.idle || 0) + gap;
  if (a.until) a.until += gap; if (a.clock) a.clock.end += gap;
}
export const startClock = (a, segs, now) => { a.clock = { i: 0, end: now + segs[0].dur * 1000 }; };
export const left = (a, now) => Math.max(0, a.clock.end - at(a, now));
const did = (a, i, secs) => { if (a.stage === 'main' || a.stage === 'cardio') { a.did ||= {}; a.did[i] = Math.max(a.did[i] || 0, Math.round(secs)); } };
// Catch the clock up with the time. Returns true once every segment is over.
export function sync(a, segs, now) {
  if (a.pausedAt) return false;
  while (a.clock.i < segs.length && now >= a.clock.end) { did(a, a.clock.i, segs[a.clock.i].dur); a.clock.i++; if (segs[a.clock.i]) a.clock.end += segs[a.clock.i].dur * 1000; }
  return a.clock.i >= segs.length;
}
export function skip(a, segs, now) {
  const s = segs[a.clock.i], t = at(a, now); did(a, a.clock.i, s.dur - left(a, now) / 1000);
  a.clock.i++; if (segs[a.clock.i]) a.clock.end = t + segs[a.clock.i].dur * 1000;
  return a.clock.i >= segs.length;
}
// Back restarts this segment, or goes to the one before if it has only just begun.
export function back(a, segs, now) {
  const t = at(a, now), s = segs[a.clock.i]; if (s.dur - left(a, now) / 1000 < 3 && a.clock.i > 0) a.clock.i--;
  a.clock.end = t + segs[a.clock.i].dur * 1000;
}
// What to save from a timed workout. `by` marks numbers that aren't a normal set, so they never change targets or bests.
export function results(a, s) {
  if (a.mode === 'sets') return [...a.items.map((it, i) => ({ id: it.id, sets: a.log.filter(l => l.i === i).map(l => l.n) })).filter(e => e.sets.length), ...(a.cardio && a.did ? results({ ...a.cardio, mode: 'circuit', did: a.did }, s) : [])];
  if (a.mode === 'amrap') return a.rounds ? a.items.map(it => ({ id: it.id, sets: Array(a.rounds).fill(it.n), by: 'rep' })) : [];
  const segs = segments(a.mode, a.items, a.spec), reps = a.mode === 'emom';
  return a.items.map((it, i) => ({ id: it.id, by: reps ? 'rep' : 'sec', sets: segs.flatMap((g, j) => (g.k === 'work' && g.i === i && (a.did?.[j] || 0) >= (reps ? 10 : 3) ? [reps ? it.n : a.did[j]] : [])) })).filter(e => e.sets.length);
}
// Time actually spent, without pauses, in ms.
export const spent = (a, now) => Math.max(6e4, at(a, now) - a.start - (a.idle || 0));
// What to announce while the app is asleep: [{ in: ms from now, title, body }]. Nothing while paused or during an open-ended set.
export function cues(a, s, now) {
  if (!a || a.pausedAt) return [];
  const some = (n, e) => `${n} ${e.hold ? 'seconds' : 'reps'}`;
  if (a.stage === 'main' && a.mode === 'sets') {
    const k = order(a.items, a.own)[a.log.length]; if (a.phase !== 'rest' || !k) return [];
    const it = a.items[k.i], e = BY_ID[it.id]; return a.until < now ? [] : [{ in: a.until - now, title: 'Rest over', body: `${e.name}, set ${k.s + 1} of ${it.sets}. Aim for ${some(aim(it, k.s), e)}.` }];
  }
  if (!a.clock || !['warm', 'main', 'cardio', 'cool'].includes(a.stage)) return [];
  const segs = timeline(a, s), items = roster(a, s), out = []; let t = a.clock.end;
  for (let i = a.clock.i + 1; i < segs.length; t += segs[i++].dur * 1000) {
    const g = segs[i], it = items[g.i], e = BY_ID[it.id]; if (t < now || g.k === 'ready') continue;
    out.push({ in: t - now, ...(g.k === 'work' ? { title: e.name, body: a.stage === 'main' && a.mode === 'emom' ? `Minute ${g.r + 1} of ${a.spec.minutes}: ${some(it.n, e)}` : `Go, ${g.dur} seconds` } : g.k === 'amrap' ? { title: 'Go', body: `As many rounds as you can in ${a.spec.minutes} minutes` } : { title: 'Rest', body: `${g.dur} seconds. Next: ${e.name}` }) });
  }
  if (t >= now) out.push({ in: t - now, ...{ warm: { title: 'Warm-up done', body: 'Open Rungs to start your workout.' }, main: { title: 'Time’s up', body: 'Workout done. Open Rungs to finish.' }, cardio: { title: 'Cardio done', body: 'Open Rungs to finish.' }, cool: { title: 'Cool-down done', body: 'Open Rungs to save your workout.' } }[a.stage] });
  return out.slice(0, 100);
}
// After the phone closed the app: is the timer still worth following, or was the workout left?
export function alive(a, s, now) {
  if (!a || a.pausedAt) return false;
  if (a.stage === 'main' && a.mode === 'sets') return a.phase === 'rest' && now < a.until + 6e5;
  if (!a.clock || !['warm', 'main', 'cardio', 'cool'].includes(a.stage)) return false;
  return now < a.clock.end + total(timeline(a, s).slice(a.clock.i + 1)) * 1000;
}
