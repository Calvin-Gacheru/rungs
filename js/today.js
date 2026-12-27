// Today: the workout the coach has picked, one button to start it, and the week behind the date.
import { BY_ID } from './exercises.js';
import * as L from './logic.js';
import * as C from './coach.js';
import { figure } from './figure.js';
import { start, dose } from './player.js';
import { $, main, dlg, esc, st, cfg, plural, niceDay, icon, sheet, back, act, app } from './ui.js';

let week = false;
addEventListener('hashchange', () => { week = false; });
export const todayKey = () => L.dayKey(Date.now());
export const coached = () => ({ sessions: st().sessions, settings: cfg(), coach: st().coach });
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], noon = k => new Date(`${k}T12:00`).getTime();
const shift = (k, n) => { const d = new Date(noon(k)); d.setDate(d.getDate() + n); return L.dayKey(d); };
const build = (k, t = Date.now()) => (k === 'morning' ? C.morning : C.main)(coached(), t);
const total = it => (it.per ? it.per.reduce((a, b) => a + b, 0) : 0);

function strip() {
  const t = todayKey(), first = L.dayKey(L.weekStart(Date.now())), by = {}; for (const x of st().sessions) (by[L.dayKey(x.start)] ??= []).push(x);
  return `<div class="week" id="week" role="group" aria-label="This week"${week ? '' : ' hidden'}>${DAYS.map((d, i) => {
    const k = shift(first, i), s = by[k] ? 'done' : k === t ? 'due' : k > t ? 'ahead' : 'rest';
    return `<button class="${s} ${k === t ? 'now' : ''}" data-do="day" data-day="${k}" aria-label="${d}: ${{ done: 'trained', due: 'to do today', ahead: 'planned', rest: 'no workout' }[s]}"><span>${d.slice(0, 2)}</span><i>${s === 'done' ? icon('check') : ''}</i></button>`; }).join('')}</div>`;
}
// The whole day on one phone screen. Tapping the date shows the week.
const hero = (title, text, button, links, id) => `<section class="court day"><div class="wrap"><div class="head date"><button data-do="week" aria-expanded="${week}" aria-controls="week">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}${icon('right')}</button><span><button class="icon" data-do="bell" aria-label="Reminders">${icon('bell')}</button><a class="icon" href="#settings" aria-label="Settings">${icon('settings')}</a></span></div>${strip()}
  <div class="hero"><div class="t"><h1>${title}</h1><p>${text}</p></div>${figure(id, { move: true, label: BY_ID[id].name })}<div class="do">${button}<div class="row">${links}</div></div></div></div></section>`;
const go = (t, d, x = '') => `<button class="btn go" data-do="${d}" ${x}>${t}</button>`;
const mins = w => C.minutes(w, cfg().guide && !w.short);
function sum(w) {
  const b = w.items.find(it => it.per), n = w.items.length;
  return `${b ? `${total(b)} ${BY_ID[b.id].name.toLowerCase()}s and ${n - 1} more exercises` : plural(n, 'exercise')}, about ${mins(w)} minutes`;
}
export function today() {
  const running = st().active, s = C.status(coached(), Date.now()); let top;
  if (running) top = hero(esc(running.name || 'Your workout'), 'Paused', go('Resume workout', 'resume'), '<button class="btn" data-do="discard">Discard</button>', BY_ID[running.items[0].id] ? running.items[0].id : 'pushup');
  else if (s.next) {
    const w = build(s.next), o = s.other && build(s.other);
    top = hero(w.name, sum(w), go('Start', 'coach', `data-k="${s.next}"`), `<a class="btn" href="#session">Exercises</a>${o ? `<button class="btn" data-do="coach" data-k="${s.other}">${o.name}</button>` : ''}`, w.items[0].id);
  } else top = hero('Done for today', s.rest ? 'Tomorrow: Push-up day' : C.WEEK[C.dow(Date.now()) + 1] ? `Tomorrow: ${C.WEEK[C.dow(Date.now()) + 1].name}` : 'Tomorrow: morning workout only', '', '<a class="btn" href="#progress">See progress</a>', 'jumping-jack');
  const below = running ? '' : (app.notices?.() || '').trim();
  main.innerHTML = below ? `${top}<div class="wrap">${below}</div>` : top;
}
// The exercises in the workout that is up next.
export function session() {
  const k = !st().active && C.status(coached(), Date.now()).next; if (!k) return false; const w = build(k);
  main.innerHTML = `<div class="wrap"><section class="sec">${back('today', 'Today')}<h1 style="margin-bottom:8px">${w.name}</h1><p class="soft" style="margin-bottom:14px">About ${mins(w)} minutes</p>
    <ol class="plan">${w.items.map(it => `<li><a href="#move-${it.id}" tabindex="-1" aria-hidden="true">${figure(it.id)}</a><div><h3><a href="#move-${it.id}">${BY_ID[it.id].name}</a></h3><p class="dose">${dose(w, it)}${BY_ID[it.id].side ? ' each side' : ''}</p></div></li>`).join('')}</ol></section><div class="finish"><button class="btn solid" data-do="coach" data-k="${k}">Start</button></div></div>`;
  return true;
}
Object.assign(act, {
  week: b => { week = !week; $('#week').hidden = !week; b.setAttribute('aria-expanded', week); },
  coach: b => start(build(b.dataset.k)),
  day: b => { const k = b.dataset.day, ss = st().sessions.filter(x => L.dayKey(x.start) === k), ahead = k >= todayKey(), l = ahead ? [build('morning', noon(k)), build('main', noon(k))].filter(w => w && !ss.some(x => x.src === w.src)) : [];
    sheet(niceDay(noon(k)), `${l.map(w => `<div class="set"><div><h3>${w.name}</h3><p class="soft small">${w.items.map(i => BY_ID[i.id].name).join(', ')}</p></div></div>`).join('')}${ss.length ? app.dayList(ss) : ahead ? '' : '<p style="margin-top:14px">No workout on this day</p>'}`); },
});
