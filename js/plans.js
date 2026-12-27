// Program list, program page, and starting, pausing or changing a program.
import { BY_ID } from './exercises.js';
import { PROGRAMS, P_BY_ID } from './programs.js';
import * as L from './logic.js';
import * as P from './plan.js';
import { figure } from './figure.js';
import { $, main, dlg, st, cfg, esc, plural, niceDay, icon, chips, sheet, saveFile, toast, back, confirmBox, save, act, app } from './ui.js';

const key = () => L.dayKey(Date.now()), show = k => niceDay(P.dayTime(k));
export const closestBest = () => L.best('pushup', st().sessions);
const card = (p, on) => `<a href="#program-${p.id}">${on ? '<span class="here" style="justify-self:start">Current</span>' : ''}<h2>${p.name}</h2><p class="meta">${p.id === 'foundation' ? '30 days' : `${p.weeks} weeks`}, ${p.days.length} days a week</p><p class="soft">${p.about}</p></a>`;
export function programs() {
  main.innerHTML = `<div class="wrap"><section class="sec">${back('workouts', 'Workouts')}<h1 style="margin-bottom:20px">Programs</h1><div class="progs">${PROGRAMS.map(p => card(p, st().program?.id === p.id)).join('')}</div></section></div>`;
}
const ICON = { done: 'check', skipped: 'right', missed: 'close' };
export function program(id) {
  const p = P_BY_ID[id]; if (!p) return false;
  const pr = st().program?.id === id ? st().program : null, view = pr || P.begin(id, P.monday(key()), { base: closestBest() || 10 }), o = P.overview(view, st().sessions, key()), first = P.session(view, o.all[0], { levels: st().levels, settings: cfg(), sessions: st().sessions, best: closestBest() });
  const btn = (d, t, c = 'btn') => `<button class="${c}" data-do="${d}" data-id="${id}">${t}</button>`;
  main.innerHTML = `<section class="court brief"><div class="wrap hero"><div>${back('programs', 'Programs')}<h1>${p.name}</h1><p style="margin-top:8px">${p.about}</p>${pr ? `<p class="meta">${pr.paused ? 'Paused' : o.over ? 'Finished' : o.notYet ? `Starts ${show(pr.from)}` : `Week ${o.week + 1} of ${p.weeks}`}, ${o.count} of ${o.all.length} done</p>` : ''}
    <div class="row" style="margin-top:14px">${pr ? (pr.paused ? btn('punpause', 'Resume program', 'btn go') : '<a class="btn go" style="margin:0;text-decoration:none" href="#today">Today’s workout</a>') : btn('pbegin', 'Start program', 'btn go')}</div></div>${figure(first.items?.[0].id || 'pushup', { move: true })}</div></section>
  <div class="wrap">${p.needs === 'bar' && !cfg().bar ? '<section class="sec" style="padding-bottom:0"><div class="empty"><h3>Needs a pull-up bar</h3><p>Without one, exercises are swapped for floor and table work.</p></div></section>' : ''}
  ${pr ? `<section class="sec" style="padding-bottom:0"><details class="more-opts"><summary>Manage program</summary><div class="row">${btn('pdays', 'Change days')}${pr.paused || o.over ? '' : btn('ppause', 'Pause')}${pr.paused || o.over ? '' : btn('prepeat', 'Repeat this week')}${btn('prestart', 'Restart')}${btn('pend', 'Leave', 'btn bad')}</div>
    <div class="set" style="margin-top:18px"><div><h3>Add to calendar</h3><p class="soft small">With an alert 15 minutes before</p></div><div class="row"><input type="time" id="ptime" value="07:00" aria-label="Time of day">${btn('pics', 'Add')}</div></div></details></section>` : ''}
  <section class="sec"><h2>Schedule</h2>${(() => { const week = w => { const l = o.all.filter(x => x.w === w); const cur = pr && !pr.paused && !o.over ? w === o.week : !w; return `<li class="${pr && cur && !pr.paused && !o.over ? 'cur' : ''}"><details ${cur ? 'open' : ''}><summary><h3>Week ${w + 1}${l.some(x => x.light) ? ' <span class="soft small">Lighter</span>' : ''}</h3><span class="soft small">${pr ? `${l.filter(x => x.done).length} of ${l.length}` : plural(l.length, 'session')}</span></summary><ul>${l.map(x => `<li><span class="soft">${P.DAYS[(new Date(P.dayTime(x.date)).getDay() + 6) % 7].slice(0, 3)}</span><span>${x.name}</span>${pr && ICON[x.state] ? (x.done ? icon('check') : `<span class="soft small">${x.state[0].toUpperCase() + x.state.slice(1)}</span>`) : ''}</li>`).join('')}</ul></details></li>`; }, all = Array.from({ length: p.weeks }, (_, w) => w), from = pr && !pr.paused && !o.over ? o.week : 0, near = all.slice(from, from + 3), rest = all.filter(w => !near.includes(w)); return `<ol class="sched">${near.map(week).join('')}</ol>${rest.length ? `<details class="more-opts"><summary>${from ? 'Other weeks' : rest.length === 1 ? 'Week 4' : `Weeks 4 to ${p.weeks}`}</summary><ol class="sched">${rest.map(week).join('')}</ol></details>` : ''}`; })()}</section></div>`;
  return true;
}
// Used to start, restart and change days.
function form(id, mode, best = 0) {
  const p = P_BY_ID[id], pr = st().program, mine = cfg().days, days = mode === 'days' ? pr.days : mine && mine.length <= p.days.length ? mine : p.days, next = P.addDays(P.monday(key()), 7), isMon = P.monday(key()) === key();
  sheet(mode === 'days' ? 'Change training days' : `Start ${p.name}`, `<form id="pf" style="margin-top:16px"><fieldset><legend>Training days</legend><div class="chips">${chips('d', P.DAYS.map((d, i) => [i, d.slice(0, 3)]), days, 'checkbox')}</div><p class="soft small" style="margin-top:8px">With fewer than ${p.days.length}, the least important sessions are left out.</p></fieldset>
    ${mode === 'days' ? '' : `<fieldset><legend>Start</legend><div class="chips">${chips('from', [[key(), 'Today'], [next, `Monday, ${new Date(P.dayTime(next)).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`]], isMon ? key() : next)}</div></fieldset>`}
    ${p.asksBest && mode !== 'days' ? `<label class="f">Most push-ups in one set<input type="number" inputmode="numeric" name="best" min="1" max="500" required value="${Math.max(closestBest(), pr?.base || 0, best) || ''}"></label>` : ''}<p class="err" role="alert" style="color:var(--bad)" hidden></p><button class="btn solid">${mode === 'days' ? 'Save days' : 'Start program'}</button></form>`);
  $('#pf').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target), d = f.getAll('d').map(Number); if (!d.length) { const m = $('#pf .err'); m.hidden = false; m.textContent = 'Pick at least one day.'; return; }
    dlg.close();
    if (mode === 'days') { pr.days = d; for (const k in pr.moved) if (!(k in pr.done)) delete pr.moved[k]; if (pr.from < key()) pr.from = key(); save(); app.render(false); toast('Training days changed'); return; }
    const old = st().program; st().program = P.begin(id, key(), { start: f.get('from'), days: d, base: +f.get('best') || 0 }); save();
    location.hash === '#today' ? app.render() : location.hash = '#today'; toast(`${p.name} started`, old ? 'Undo' : '', () => { st().program = old; save(); app.render(); });
  };
}
const change = (msg, fn) => { const old = structuredClone(st().program); fn(st().program); save(); app.render(false); toast(msg, 'Undo', () => { st().program = old; save(); app.render(false); }); };
Object.assign(act, {
  pbegin: b => (st().program ? confirmBox(`Switch from ${P_BY_ID[st().program.id].name}?`, 'Your saved workouts stay.', 'Switch', () => form(b.dataset.id)) : form(b.dataset.id, '', +b.dataset.best || 0)),
  prestart: () => form(st().program.id), pdays: () => form(st().program.id, 'days'),
  pearly: () => change('Started today', p => { P.moveTo(p, P.slots(p, new Set())[0].key, key()); p.from = key(); }),
  ppause: () => change('Program paused', p => P.pause(p, key())), punpause: () => change('Program resumed', p => P.unpause(p, key())),
  prepeat: () => change('Next week repeats this one', p => P.repeatWeek(p, P.overview(p, st().sessions, key()).week)),
  pend: () => confirmBox(`Leave ${P_BY_ID[st().program.id].name}?`, 'Your workouts stay in your history.', 'Leave', () => { const old = st().program; st().program = null; save(); app.render(); toast('Program ended', 'Undo', () => { st().program = old; save(); app.render(); }); }),
  pics: () => { const t = $('#ptime').value || '07:00'; saveFile('rungs-program.ics', 'text/calendar', P.ics(st().program, st().sessions, key(), t)).then(ok => ok && toast('Open the file to add it')); },
});
// Ticks off the program day when its workout is saved.
export function tick(ses, a) {
  const p = st().program; if (!p || !a?.slot || a.program !== p.id) return ''; p.done[a.slot] = ses.id; p.skip = p.skip.filter(k => k !== a.slot);
  const o = P.overview(p, st().sessions, key()); return `<section class="sec" style="padding-bottom:0"><h2>${o.over ? `${o.prog.name} complete` : `${o.prog.name}: ${o.count} of ${o.all.length} done`}</h2><p class="soft">${o.over ? '' : o.next ? `Next: ${o.next.name}, ${show(o.next.date)}.` : ''}</p></section>`;
}
