// The daily review as data, plain text and email. Used by the app and by the evening email function.
import { AREAS, UNITS, totals, goals, weekStart, shiftWeek, daysIn, dayKey } from './logic.js';
import { BY_ID } from './exercises.js';
import { cleanHabits, summary, trainedDays } from './habits.js';

export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const amount = a => [a.reps && plural(a.reps, 'rep'), a.secs && `${a.secs} s held`, a.timed && `${a.timed} s timed`, a.mins && plural(a.mins, 'minute')].filter(Boolean).join(', ');
// The unit an area's goal is measured in: whichever it has first.
export const unitOf = g => UNITS.find(u => g?.[u]);
const day = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

// The server runs on UTC, so shift times to read as the person's own clock.
export function wallTime(t, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(t).map(x => [x.type, +x.value]));
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second).getTime();
}
export function build(all, levels, now, saved) {
  // Skip exercises this copy doesn't know yet, so a newer app can't break an older email function.
  const sessions = all.map(x => ({ ...x, ex: x.ex.filter(e => BY_ID[e.id] && Array.isArray(e.sets) && e.sets.every(Number.isFinite)) })).filter(x => x.ex.length || x.mode === 'walk');
  const start = new Date(now).setHours(0, 0, 0, 0), wk = weekStart(now), end = shiftWeek(wk, 1);
  const today = totals(sessions, start, now + 1), week = totals(sessions, wk, now + 1), goal = goals(sessions, wk, levels);
  const tr = trainedDays(all), hs = summary(cleanHabits({ habits: saved }).habits, dayKey(now), tr);
  const trained = Object.values(week).some(a => a.sets);
  return {
    date: day(now), trainedToday: sessions.some(x => x.start >= start && x.start <= now), days: daysIn(sessions, wk, now + 1),
    areas: Object.entries(AREAS).map(([k, name]) => { const g = goal?.[k], u = unitOf(g); return { name, today: amount(today[k]), week: amount(week[k]), goal: u ? amount({ [u]: g[u] }) : '', pct: u ? Math.min(100, Math.round((week[k][u] / g[u]) * 100)) : null }; }),
    habits: hs.of ? { done: hs.done.map(h => h.name), open: hs.open.map(h => h.name), of: hs.of } : null,
    next: new Date(now).getDay() === 0 && trained ? Object.entries(goals(sessions, end, levels)).map(([k, g]) => [AREAS[k], amount(g)]).filter(x => x[1]) : null,
  };
}
export function text(r) {
  const t = r.areas.filter(a => a.today).map(a => `${a.name}: ${a.today}`), w = r.areas.filter(a => a.week || a.goal).map(a => `${a.name}: ${a.week || 'none yet'}${a.goal ? ` (goal ${a.goal})` : ''}`);
  return [`Rungs review, ${r.date}`, '', 'Today', ...(t.length ? t : [r.trainedToday ? 'Mobility work' : 'No workout logged']), '', 'This week', ...(w.length ? w : ['Nothing logged yet']),
    ...(r.habits ? ['', `Habits: ${r.habits.done.length} of ${r.habits.of} done`, ...(r.habits.open.length ? [`Still open: ${r.habits.open.join(', ')}`] : [])] : []),
    ...(r.next?.length ? ['', 'Next week’s goals', ...r.next.map(([n, a]) => `${n}: ${a}`)] : [])].join('\n');
}
export const subject = r => (r.trainedToday ? `Today: ${r.areas.filter(a => a.today).map(a => `${a.name.toLowerCase()} ${a.today}`).join(', ') || 'mobility work'}` : 'No workout logged today');
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Habit names are the only text a person typed. Everything else is a number or a fixed name from this app.
export function html(r, url) {
  const row = a => `<tr><td style="padding:12px 0 4px;font-weight:700">${a.name}</td><td align="right" style="padding:12px 0 4px">${a.week || 'None yet'}</td></tr>${a.pct === null ? '' : `<tr><td colspan="2"><table width="100%" cellpadding="0" cellspacing="0" style="background:#e3e9fb;border-radius:4px"><tr><td style="height:12px;line-height:12px;font-size:0"><div style="width:${a.pct}%;height:12px;background:#1746c7;border-radius:4px">&nbsp;</div></td></tr></table><div style="font-size:14px;color:#4c587d;padding-top:4px">${a.pct >= 100 ? 'Goal reached' : 'Goal'}: ${a.goal}</div></td></tr>`}`;
  const today = r.areas.filter(a => a.today);
  return `<!doctype html><html lang="en"><body style="margin:0;background:#fff"><table width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0c1738"><tr><td align="center"><table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="background:#1746c7;color:#fff;padding:26px 22px"><div style="font-size:28px;font-weight:800;line-height:1.1">${r.trainedToday ? 'Today’s review' : 'No workout logged today'}</div><div style="padding-top:6px">${r.date}. ${plural(r.days, 'day')} trained this week.</div>${today.map(a => `<div style="padding-top:12px"><span style="font-size:22px;font-weight:800;color:#ffe14a">${a.today}</span><br>${a.name}</div>`).join('')}${r.trainedToday ? '' : '<div style="padding-top:12px">A rest day counts too.</div>'}</td></tr>
<tr><td style="padding:22px"><div style="font-size:20px;font-weight:800">This week</div><table width="100%" cellpadding="0" cellspacing="0">${r.areas.filter(a => a.week || a.goal).map(row).join('') || '<tr><td style="padding-top:8px">Nothing logged yet.</td></tr>'}</table>
${r.habits ? `<div style="font-size:20px;font-weight:800;padding-top:26px">Habits: ${r.habits.done.length} of ${r.habits.of} done</div>${r.habits.done.length ? `<div style="padding-top:8px">Done: ${esc(r.habits.done.join(', '))}</div>` : ''}${r.habits.open.length ? `<div style="padding-top:8px">Still open: ${esc(r.habits.open.join(', '))}</div>` : ''}` : ''}
${r.next?.length ? `<div style="font-size:20px;font-weight:800;padding-top:26px">Next week’s goals</div><table width="100%" cellpadding="0" cellspacing="0">${r.next.map(([n, a]) => `<tr><td style="padding-top:8px">${n}</td><td align="right" style="padding-top:8px;font-weight:700">${a}</td></tr>`).join('')}</table>` : ''}
<div style="padding-top:26px"><a href="${url}#review" style="background:#ffe14a;color:#0c1738;font-weight:800;text-decoration:none;padding:14px 22px;border-radius:10px;display:inline-block">Open Rungs</a></div><div style="padding-top:22px;font-size:14px;color:#4c587d">You asked for this email in Rungs. Turn it off under Settings.</div></td></tr></table></td></tr></table></body></html>`;
}
