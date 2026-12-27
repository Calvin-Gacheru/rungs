// Program calendar and rung-swapping rules. No DOM code. Tested in test/plan.test.js.
// The saved program: { id, start (a Monday), from (first day that counts), days, done: {slot: workout id}, skip, moved: {slot: day}, paused, base }
import { BY_ID, EXERCISES, isVariant } from './exercises.js';
import * as L from './logic.js';
import { P_BY_ID } from './programs.js';
import { substitute, reps } from './workouts.js';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return L.dayKey(d); };
export const monday = k => L.dayKey(L.weekStart(toDate(k)));
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const dayTime = k => toDate(k).getTime();

// If more than half of this week's training days have gone, week 1 is next week, so nothing is lost.
export function begin(id, today, { start = today, days = P_BY_ID[id].days, base = 0 } = {}) {
  const dow = daysBetween(monday(start), start); if (days.filter(d => d >= dow).length * 2 < days.length) start = addDays(monday(start), 7);
  return { id, start: monday(start), from: start, days: [...days].sort(), done: {}, skip: [], moved: {}, paused: null, base };
}
// Every session with its date. `ids` is the set of saved workout ids, so deleting a workout un-ticks its day.
export function slots(P, ids) {
  const prog = P_BY_ID[P.id], out = [];
  for (let w = 0; w < prog.weeks; w++) {
    const all = prog.week(w), cut = new Set(prog.drop.filter(i => i < all.length).slice(0, Math.max(0, all.length - P.days.length)));
    const keep = all.map((_, i) => i).filter(i => !cut.has(i)).slice(0, P.days.length);
    keep.forEach((i, j) => { const key = `${w}-${i}`; out.push({ key, w, i, name: all[i].name, kind: all[i].kind, light: !!all[i].light, date: P.moved[key] || addDays(P.start, w * 7 + P.days[j]), done: key in P.done && ids.has(P.done[key]), skipped: P.skip.includes(key) }); });
  }
  return out;
}
export const state = (x, today, from) => (x.done ? 'done' : x.skipped ? 'skipped' : x.date === today ? 'due' : x.date > today ? 'ahead' : x.date < from ? 'before' : 'missed');
// Everything the Today screen needs. Being late never resets anything: today shows today's session, and missed ones wait below it.
export function overview(P, sessions, today) {
  const prog = P_BY_ID[P.id], all = slots(P, new Set(sessions.map(x => x.id))).map(x => ({ ...x, state: state(x, today, P.from) }));
  const w = Math.floor(daysBetween(P.start, today) / 7), open = all.filter(x => x.state === 'due' || x.state === 'ahead').sort((a, b) => (a.date < b.date ? -1 : 1));
  return { prog, all, week: Math.max(0, Math.min(prog.weeks - 1, w)), due: all.find(x => x.state === 'due') || null, doneToday: all.filter(x => x.done && L.dayKey(sessions.find(s => s.id === P.done[x.key]).start) === today),
    missed: all.filter(x => x.state === 'missed'), next: open.find(x => x.date > today) || null, notYet: P.from > today, over: !open.length, count: all.filter(x => x.done).length };
}
export const pause = (P, today) => { P.paused = today; };
// Coming back carries on from the same week of the program, on the same weekdays.
export function unpause(P, today) { const wk = Math.max(0, daysBetween(monday(P.paused), monday(today))); P.start = addDays(P.start, wk); for (const k in P.moved) if (!(k in P.done)) delete P.moved[k]; if (P.from < today) P.from = today; P.paused = null; }
export function repeatWeek(P, w) { P.start = addDays(P.start, 7); for (const m of [P.done, P.moved]) for (const k in m) if (parseInt(k) >= w) delete m[k]; P.skip = P.skip.filter(k => parseInt(k) < w); }
export const moveTo = (P, key, day) => { P.moved[key] = day; };

/* ---------- the right exercise for this person ---------- */
const rung = (g, id) => L.fullLadder(g).findIndex(e => e.id === id);
function level(g, levels, s) {
  const cur = L.current(g, levels, s), n = cur ? rung(g, cur.id) : -1;
  // People with a bar are never asked about rows, so take a sensible guess from their pull-ups.
  if (g === 'row' && s.bar) { const p = rung('pull', levels.pull), guess = p >= 3 ? 2 : p >= 2 ? 1 : 0; return Math.max(n, guess); }
  return n;
}
export function adapt(it, prog, levels, s, used = []) {
  let id = it.noBar && !s.bar ? it.noBar : it.id; const free = x => x && L.usable(x, s) && !used.includes(x.id);
  if (!prog.fixed) {
    const e = BY_ID[id], g = e.group, lad = L.fullLadder(g), n = lad.length ? level(g, levels, s) : -1;
    if (n >= 0 && (isVariant(e) ? e.from > n : prog.base?.[g])) {
      let want = isVariant(e) ? n - 1 : n + rung(g, id) - rung(g, prog.base[g]); want = Math.max(0, Math.min(lad.length - 1, want));
      const order = [...lad.slice(0, want + 1).reverse(), ...lad.slice(want + 1)];
      id = (order.find(free) || EXERCISES.find(x => x.group === g && isVariant(x) && x.from <= n && free(x)) || e).id;
    }
  }
  return used.includes(id) || !L.usable(BY_ID[id], s) ? substitute(id, { ...s, kit: s.kit || L.HOME_KIT }, used) : id;
}
// A session as something the player can run.
export function session(P, slot, { levels, settings: s, sessions, best = 0 }) {
  const prog = P_BY_ID[P.id], x = prog.week(slot.w)[slot.i], used = [], src = `p:${P.id}:${x.name}`, list = x.byLevel ? x.byLevel[s.level ?? 1] : x.items || [];
  const out = { name: x.name, src, slot: slot.key, program: P.id, focus: 'full', ...(x.light && { light: true }) };
  if (x.kind === 'walk') return { ...out, mode: 'walk', focus: 'walk', mins: x.mins };
  const items = list.map(it => { const id = adapt(it, prog, levels, s, used); used.push(id); return { it, id }; });
  if (x.kind === 'circuit') { const k = L.shift(src, sessions); return { ...out, mode: 'circuit', focus: P.id === 'core28' ? 'abs' : 'cardio', items: items.map(({ id }) => ({ id, n: reps(id, 1) })), spec: { work: Math.max(15, x.work + k), rest: Math.max(5, x.rest - k), rounds: x.rounds, roundRest: x.roundRest } }; }
  return { ...out, mode: 'sets', rest: x.rest ?? s.rest, items: items.map(({ it, id }) => {
    if (it.share) { const top = Math.max(P.base || 0, best, 1), knee = top < 5, per = it.share.map(k => Math.max(1, Math.round(k * (knee ? 8 : top)))); return { id: knee ? 'knee-pushup' : id, sets: x.sets, per, target: per[0], max: it.max }; }
    const e = BY_ID[id], same = (id === it.id || id === it.noBar) && it.lo, lo = same ? it.lo : e.lo, hi = same ? it.hi : e.hi;
    return { id, sets: x.sets, target: Math.max(1, Math.round(L.target(id, sessions, undefined, lo, hi) * (x.ease || 1))) };
  }) };
}

/* ---------- calendar file ---------- */
const escText = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
const fold = l => { const out = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } return [...out, cur].join('\r\n'); };
export function ics(P, sessions, today, time = '07:00', now = Date.now()) {
  const { prog, all } = overview(P, sessions, today), t = time.replace(':', '') + '00', stamp = new Date(now).toISOString().replace(/[-:]|\.\d+/g, '');
  const ev = all.filter(x => x.state === 'due' || x.state === 'ahead').flatMap(x => ['BEGIN:VEVENT', `UID:rungs-${P.id}-${P.start}-${x.key}@rungs`, `DTSTAMP:${stamp}`, `DTSTART:${x.date.replace(/-/g, '')}T${t}`, 'DURATION:PT45M', `SUMMARY:${escText(`${x.name} (${prog.name})`)}`, `DESCRIPTION:${escText(`Week ${x.w + 1} of ${prog.weeks}${x.light ? ', a lighter week' : ''}. Open Rungs to start.`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escText(x.name)}`, 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT']);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rungs//Program//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escText(prog.name)}`, ...ev, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export function cleanProgram(p) {
  const day = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(dayTime(v)), key = k => /^\d+-\d+$/.test(k), pick = (o, ok) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => key(k) && ok(v)));
  if (!p || !P_BY_ID[p.id] || !day(p.start) || !Array.isArray(p.days)) return null;
  const days = [...new Set(p.days.filter(d => Number.isInteger(d) && d >= 0 && d < 7))].sort(); if (!days.length) return null;
  return { id: p.id, start: monday(p.start), from: day(p.from) ? p.from : p.start, days, done: pick(p.done, Number.isFinite), skip: (Array.isArray(p.skip) ? p.skip : []).filter(key), moved: pick(p.moved, day), paused: day(p.paused) ? p.paused : null, base: Number.isFinite(p.base) ? p.base : 0 };
}
