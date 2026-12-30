// Today: the workout the coach has picked, one button to start it, and the week behind the date.
import { BY_ID } from './exercises.js';
import * as L from './logic.js';
import * as C from './coach.js';
import { figure } from './figure.js';
import { start, dose } from './player.js';
import { swapSheet, swap } from './edit.js';
import { streakBtn, rankChip, rankBig } from './rankview.js';
import { stage, tally } from './lively.js';
import { morning, lengthOf } from './arena.js';
import { $, main, dlg, esc, st, cfg, plural, niceDay, icon, sheet, back, save, confirmBox, act, app } from './ui.js';

let week = false;
addEventListener('hashchange', () => { week = false; });
export const todayKey = () => L.dayKey(Date.now());
export const coached = () => ({ sessions: st().sessions, settings: cfg(), coach: st().coach, swaps: st().swaps, skips: st().skips, kegels: st().kegels });
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], noon = k => new Date(`${k}T12:00`).getTime();
const shift = (k, n) => { const d = new Date(noon(k)); d.setDate(d.getDate() + n); return L.dayKey(d); };
const build = () => C.main(coached(), Date.now());
const total = it => (it.per ? it.per.reduce((a, b) => a + b, 0) : 0);

function strip() {
  const t = todayKey(), first = L.dayKey(L.weekStart(Date.now())), by = {}; for (const x of st().sessions) (by[L.dayKey(x.start)] ??= []).push(x);
  return `<div class="week" id="week" role="group" aria-label="This week"${week ? '' : ' hidden'}>${DAYS.map((d, i) => {
    const k = shift(first, i), s = by[k] ? 'done' : k === t ? 'due' : k > t ? 'ahead' : 'rest';
    return `<button class="${s} ${k === t ? 'now' : ''}" data-do="day" data-day="${k}" aria-label="${d}: ${{ done: 'trained', due: 'to do today', ahead: 'planned', rest: 'no workout' }[s]}"><span>${d.slice(0, 2)}</span><i>${s === 'done' ? icon('check') : ''}</i></button>`; }).join('')}</div>`;
}
// The whole day on one phone screen. Tapping the date shows the week.
const hero = (title, text, button, links, id) => `<section class="court day"><div class="wrap"><div class="head date"><button data-do="week" aria-expanded="${week}" aria-controls="week">${new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}${icon('right')}</button><span>${rankChip()}${streakBtn()}<button class="icon" data-do="bell" aria-label="Reminders">${icon('bell')}</button><a class="icon" href="#settings" aria-label="Settings">${icon('settings')}</a></span></div>${strip()}
  <div class="hero"><div class="t"><h1>${title}</h1><p>${text}</p></div>${id ? stage(id, BY_ID[id].name) : doneToday()}<div class="do">${button}<div class="row">${links}</div></div></div></div></section>`;
const go = (t, d, x = '') => `<button class="btn go" data-do="${d}" ${x}>${t}</button>`;
const mins = w => C.minutes(w, cfg().guide && !w.short);
function sum(w) {
  const l = w.items.filter(it => it.kind), b = l[0], n = w.items.length, reps = l.reduce((a, it) => a + (it.per ? total(it) : it.sets * it.target) * (BY_ID[it.id].side ? 2 : 1), 0);
  return `${w.easy ? 'Easier week, half the sets. ' : ''}${b ? `${reps} ${C.NAMES[b.kind]}${l.length > 1 ? ` in ${l.length} kinds` : ''} and ${n - l.length} more exercises` : plural(n, 'exercise')}${w.cardio ? ' plus cardio' : ''}, about ${mins(w)} minutes`;
}
export function today() {
  const running = st().active, s = C.status(coached(), Date.now()); let top;
  if (running) top = hero(esc(running.name || 'Your workout'), 'Paused', go('Resume workout', 'resume'), '<button class="btn" data-do="discard">Discard</button>', BY_ID[running.items[0].id] ? running.items[0].id : 'pushup');
  else if (s.ill) top = hero('Rest today', 'Get well. Your next workout opens tomorrow.', '', '<button class="btn" data-do="unrest">Train after all</button>', 'childs-pose');
  else if (s.next === 'main') { const w = build(); top = hero(w.name, sum(w), go('Start', 'coach'), '<a class="btn" href="#session">View and edit</a><button class="btn" data-do="quick">Short on time</button>', w.items[0].id); }
  else top = extra(s);
  part = now();
  const below = running ? '' : (app.notices?.() || '').trim();
  main.innerHTML = below ? `${top}<div class="wrap">${below}</div>` : top;
}
// What today added up to, in place of a figure, once the work is done.
function doneToday() {
  const t = todayKey(), all = st().sessions, l = all.filter(x => L.dayKey(x.start) === t), old = all.filter(x => L.dayKey(x.start) < t), by = {};
  for (const x of l) for (const e of x.ex) if (!e.by && x.mode) by[e.id] = Math.max(by[e.id] || 0, ...e.sets);
  const reps = l.reduce((n, x) => n + x.ex.filter(e => e.by !== 'sec' && !BY_ID[e.id].hold).reduce((a, e) => a + e.sets.reduce((p, q) => p + q, 0) * (BY_ID[e.id].side ? 2 : 1), 0), 0), min = Math.round(l.reduce((n, x) => n + x.end - x.start, 0) / 6e4), best = Object.entries(by).filter(([id, n]) => { const b = L.best(id, old); return b && n > b; }).length;
  const sets = l.reduce((n, x) => n + x.ex.reduce((a, e) => a + e.sets.length, 0), 0);
  return `<div class="won">${rankBig()}<dl>${[[reps, reps === 1 ? 'rep' : 'reps'], [min, min === 1 ? 'minute' : 'minutes'], best ? [best, best === 1 ? 'new best' : 'new bests'] : [sets, sets === 1 ? 'set' : 'sets']].map(([n, k]) => `<div><dt>${k}</dt><dd>${tally(n)}</dd></div>`).join('')}</dl></div>`;
}
// Mornings and Sundays: the challenge that is due. Once the day's work is done, what comes next.
function extra(s) {
  const m = morning(), see = '<a class="btn" href="#challenges">Challenges</a>', keg = s.kegels ? '' : '<a class="btn" href="#kegels">Kegels</a>', sat = new Date().getDay() === 6;
  if (s.next !== 'challenge') return hero('Done for today', m.kind !== 'go' && !m.line ? 'Pick a challenge for tomorrow morning' : /tomorrow|ready/.test(m.line) ? `Tomorrow morning: ${m.kind === 'go' ? `${m.name}, day ${m.n}` : m.line.replace(/ (opens|is) .*/, '')}` : `Next workout: ${sat ? 'Monday' : 'tomorrow'} evening`, '', keg + see, null);
  const later = s.rest ? 'Next workout: Monday evening' : 'Your workout opens at noon';
  if (m.kind === 'go') return hero(`${m.name}, day ${m.n}`, `${m.of[0].toUpperCase() + m.of.slice(1)}, about ${lengthOf(m.w)} minutes`, go('Start', 'cday', `data-k="${m.key}"`), `<a class="btn" href="#challenge-${m.key}">See the day</a>${see}`, m.w.items[0].id);
  if (m.kind === 'pick') return hero('Pick a challenge', 'Something short for the morning', '<a class="btn go" href="#challenges">Choose</a>', '', 'bicycle-crunch');
  return hero(m.kind === 'done' ? (s.rest ? 'Done for today' : 'Done for this morning') : 'Rest day', m.kind === 'done' ? later : m.line, '', keg + see, m.kind === 'done' ? null : 'childs-pose');
}
// Left open past noon or midnight, the page moves on to the workout for now.
let part; const now = () => todayKey() + (new Date().getHours() < C.NOON);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !dlg.open && part && part !== now() && /^(#(today|session))?$/.test(location.hash)) app.render(false); });
// The workout for now, to look through and to change what doesn't suit. The others stay a surprise until their time.
let shown = null;
export function session() {
  if (st().active || C.status(coached(), Date.now()).next !== 'main') return false;
  const w = shown = build(); part = now();
  const row = (it, i, line) => `<li><a href="#move-${it.id}" tabindex="-1" aria-hidden="true">${figure(it.id)}</a><div><h3><a href="#move-${it.id}">${BY_ID[it.id].name}</a></h3><p class="dose">${line}</p>${it.load ? '<p class="soft small">Wear a loaded backpack</p>' : ''}${it.was ? `<p class="soft small">Instead of ${BY_ID[it.was].name}</p>` : ''}</div><button class="btn" data-do="swap" data-i="${i}" aria-label="Swap ${BY_ID[it.id].name}">Swap</button></li>`;
  main.innerHTML = `<div class="wrap"><section class="sec">${back('today', 'Today')}<h1 style="margin-bottom:8px">${w.name}</h1><p class="soft" style="margin-bottom:14px">About ${mins(w)} minutes</p>
    <ol class="plan">${w.items.map((it, i) => row(it, i, dose(w, it))).join('')}</ol>
    ${w.cardio ? `<h2 style="margin:26px 0 10px">Cardio</h2><ol class="plan">${w.cardio.items.map((it, i) => row(it, `c${i}`, `${w.cardio.spec.rounds} × ${w.cardio.spec.work} seconds`)).join('')}</ol>` : ''}
    ${w.out ? `<h2 style="margin:26px 0 4px">Removed</h2>${w.out.map(id => `<div class="set"><h3>${BY_ID[id].name}</h3><button class="btn" data-do="putback" data-id="${id}">Put back</button></div>`).join('')}` : ''}
    <button class="link" style="margin-top:14px" data-do="rest">Ill or hurt? Rest today</button></section>
    <div class="finish"><button class="btn solid" data-do="coach">Start</button></div></div>`;
  return true;
}
Object.assign(act, {
  week: b => { week = !week; $('#week').hidden = !week; b.setAttribute('aria-expanded', week); },
  swap: b => { const c = b.dataset.i[0] === 'c', l = c ? shown.cardio.items : shown.items; swapSheet(l[+b.dataset.i.replace('c', '')], { cardio: c, avoid: l.map(x => x.id), done: () => app.render(false) }); },
  putback: b => { swap(b.dataset.id, b.dataset.id); app.render(false); },
  coach: () => start(build()),
  quick: () => { const w = C.quick(build()); confirmBox('Short on time?', `${w.items.map(it => BY_ID[it.id].name).join(' and ')}, about ${mins(w)} minutes. It counts as today’s workout.`, 'Start', () => start(w)); },
  rest: () => confirmBox('Rest today?', 'Your streak stays as it is. You can change your mind.', 'Rest', () => { const d = todayKey(); st().skips = C.cleanSkips([...(st().skips || []).filter(x => x.d !== d), { d, why: 'ill' }]); app.changed(); save(); location.hash = '#today'; }),
  unrest: () => { st().skips = (st().skips || []).filter(x => x.d !== todayKey()); app.changed(); save(); app.render(); },
  day: b => { const k = b.dataset.day, ss = st().sessions.filter(x => L.dayKey(x.start) === k);
    const skip = st().skips?.find(x => x.d === k);
    sheet(niceDay(noon(k)), `${skip ? `<div class="prose" style="margin-top:14px"><h3>${skip.why === 'ill' ? 'Rested, ill or hurt' : `Morning skipped: ${C.WHY[skip.why].toLowerCase()}`}</h3>${skip.note ? `<p class="soft" style="white-space:pre-wrap">${esc(skip.note)}</p>` : ''}</div>` : ''}${st().kegels?.includes(k) ? '<p style="margin-top:14px">Kegels done</p>' : ''}${ss.length ? app.dayList(ss) : skip || st().kegels?.includes(k) ? '' : `<p style="margin-top:14px">${k > todayKey() ? 'Opens on the day' : k === todayKey() ? 'Nothing logged yet' : 'No workout on this day'}</p>`}`); },
});
