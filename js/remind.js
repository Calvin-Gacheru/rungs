// What a phone reminder should say, or nothing. Used by the reminders function on the server, and tested here.
// `now` is already the person's own clock, and so are the start times of `sessions`.
import { cleanHabits, summary, trainedDays, isOpen, count } from './habits.js';
const keyOf = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const list = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
// The main workout, Monday to Saturday. The morning one and challenges don't count as done, and a rest day for being ill or hurt is left alone.
export function train(data, sessions, now) {
  if (new Date(now).getDay() === 0 || sessions.some(x => !/^(morning$|c:)/.test(x.src || '') && keyOf(x.start) === keyOf(now)) || (Array.isArray(data?.skips) && data.skips.some(x => x?.d === keyOf(now) && x.why === 'ill'))) return null;
  return { title: 'Time to train', body: 'Your workout is ready. Short on time? Two exercises are enough.', url: '#today', tag: 'train' };
}
export function habits(data, sessions, now) {
  const l = cleanHabits(data).habits, k = keyOf(now), { open } = summary(l, k, trainedDays(sessions)); if (!open.length) return null;
  return { title: open.length === 1 ? 'One habit left today' : `${open.length} habits left today`, body: `${list(open.slice(0, 4).map(h => h.name))}${open.length > 4 ? ` and ${open.length - 4} more` : ''}.`.replace(/ and (.*) and (\d+ more)/, ', $1 and $2'), url: '#habits', tag: 'habits' };
}
// Habits with a time of their own. `ids` are the ones whose time has just come.
export function habit(data, sessions, now, ids) {
  const k = keyOf(now), tr = trainedDays(sessions), l = cleanHabits(data).habits.filter(h => ids?.includes(h.id) && isOpen(h, k, tr)); if (!l.length) return null;
  const n = count(l[0], k, tr), one = l.length === 1;
  return { title: one ? l[0].name : `${l.length} habits to do`, body: !one ? `${list(l.map(h => h.name))}.` : l[0].goal > 1 ? `${n} of ${l[0].goal} so far today.` : 'It’s time. Tick it in Rungs when you’re done.', url: '#habits', tag: `habit-${l[0].id}` };
}
