// Today: the program's workout, the week behind the date, and a quick workout built from your rungs.
import { EXERCISES, BY_ID } from './exercises.js';
import * as L from './logic.js';
import * as P from './plan.js';
import { figure } from './figure.js';
import { start, dose } from './player.js';
import { closestBest } from './plans.js';
import { $, main, dlg, esc, st, cfg, plural, unit, range, niceDay, icon, chips, sheet, options, toast, save, act, app } from './ui.js';

let plan = null, pick = null, seed = 0, week = false;
export const forget = () => { plan = pick = null; };
addEventListener('hashchange', () => { week = false; });
export const todayKey = () => L.dayKey(Date.now());
function makePlan() {
  const s = cfg(); pick ??= L.suggest(st().sessions, s);
  plan = L.generate({ focus: pick, minutes: s.minutes, levels: st().levels, settings: s, sessions: st().sessions, seed: st().sessions.length + seed });
}
export const slotWorkout = x => P.session(st().program, x, { levels: st().levels, settings: cfg(), sessions: st().sessions, best: closestBest() });
const dayName = k => (k === P.addDays(todayKey(), 1) ? 'tomorrow' : P.daysBetween(todayKey(), k) < 7 ? P.DAYS[(new Date(P.dayTime(k)).getDay() + 6) % 7] : niceDay(P.dayTime(k)));

function strip(o) {
  const t = todayKey(), first = P.monday(t), trained = new Set(st().sessions.map(x => L.dayKey(x.start)));
  return `<div class="week" id="week" role="group" aria-label="This week"${week ? '' : ' hidden'}>${P.DAYS.map((d, i) => {
    const k = P.addDays(first, i), l = o ? o.all.filter(x => x.date === k) : [], did = trained.has(k), main = l.find(x => !x.done) || l[0];
    const s = main ? (l.every(x => x.done) ? 'done' : main.state) : did ? 'done' : 'rest', words = { done: 'done', due: 'to do today', ahead: 'planned', missed: 'missed', skipped: 'skipped', before: 'before you started', rest: 'rest' }[s];
    return `<button class="${s} ${k === t ? 'now' : ''}" data-do="day" data-day="${k}" aria-label="${d}: ${main ? `${main.name}, ` : ''}${words}"><span>${d[0]}${d[1]}</span><i>${s === 'done' ? icon('check') : ''}</i></button>`; }).join('')}</div>`;
}
const link = (t, h) => `<a class="btn" href="#${h}">${t}</a>`;
// The whole day on one phone screen: today's workout and one button. Tapping the date shows the week.
const hero = (o, title, text, button, links, id) => `<section class="court day"><div class="wrap"><div class="head date"><button data-do="week" aria-expanded="${week}" aria-controls="week">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}${icon('right')}</button><span><button class="icon" data-do="bell" aria-label="Reminders">${icon('bell')}</button><a class="icon" href="#settings" aria-label="Settings">${icon('settings')}</a></span></div>${strip(o)}
  <div class="hero"><div class="t"><h1>${title}</h1><p>${text}</p></div>${figure(id, { move: true, label: BY_ID[id].name })}<div class="do">${button}<div class="row">${links}</div></div></div></div></section>`;
const go = (t, d, x = '') => `<button class="btn go" data-do="${d}" ${x}>${t}</button>`, others = link('Other workouts', 'quick');
const minsOf = w => (w.mode === 'sets' ? L.estimate({ items: w.items, rest: w.rest ?? cfg().rest }) : Math.round((w.spec.rounds * w.items.length * (w.spec.work + w.spec.rest) + (w.spec.rounds - 1) * w.spec.roundRest) / 60));

function programHero(o) {
  const p = o.prog, wk = `${p.name}, week ${o.week + 1} of ${p.weeks}`, x = o.due, next = o.next ? `Next: ${o.next.name}, ${dayName(o.next.date)}.` : '', whole = link('My program', `program-${p.id}`);
  if (st().program.paused) return hero(null, `${p.name} is paused`, 'You’ll carry on from the same week.', go('Carry on', 'punpause'), others, 'deep-squat');
  if (o.over) return hero(o, `${p.name} complete`, `You finished ${o.count} of ${plural(o.all.length, 'session')}. ${p.repeat ? 'Go again from a higher rung, or try something new.' : 'Pick what’s next.'}`, go('Start it again', 'prestart'), link('Other programs', 'programs') + others, 'jump-squat');
  if (o.notYet) return hero(o, `${p.name} starts ${dayName(st().program.from)}`, `First up: ${o.next?.name || o.due?.name}.`, go('Do the first one today', 'pearly'), whole + others, 'deep-squat');
  if (!x) return hero(o, o.doneToday.length ? 'Done for today' : 'Rest day', next || wk, '', whole + others, o.doneToday.length ? 'jumping-jack' : 'childs-pose');
  if (x.kind === 'walk') return hero(o, 'Brisk walk', '30 to 45 minutes, fast enough that talking takes a little effort.', go('Tick it off', 'walk', `data-key="${x.key}"`), whole + others, 'walking-lunge');
  const w = slotWorkout(x);
  return hero(o, x.name, `${plural(w.items.length, 'exercise')}, about ${minsOf(w)} minutes. ${x.light ? 'A lighter week on purpose' : `Week ${o.week + 1} of ${p.weeks}`}.`, go('Start workout', 'pstart', `data-key="${x.key}"`), link('See exercises', 'session') + others, w.items[0].id);
}
const itemList = w => `<ol class="plan">${w.items.map(it => `<li><a href="#move-${it.id}" tabindex="-1" aria-hidden="true">${figure(it.id)}</a><div><h3><a href="#move-${it.id}">${BY_ID[it.id].name}</a></h3><p class="dose">${dose(w, it) || `${w.spec.work} seconds`}</p></div></li>`).join('')}</ol>`;
const current = () => st().program && P.overview(st().program, st().sessions, todayKey());

export function today() {
  if (!plan) makePlan();
  const now = Date.now(), done = L.daysIn(st().sessions, L.weekStart(now), now + 1), running = st().active, prog = st().program, o = current();
  const did = st().sessions.some(x => L.dayKey(x.start) === L.dayKey(now));
  const top = running ? hero(o && !prog.paused ? o : null, 'Workout in progress', `${esc(running.name || 'Your workout')} is paused.`, go('Resume workout', 'resume'), '<button class="btn" data-do="discard">Discard it</button>', BY_ID[running.items[0].id] ? running.items[0].id : 'pushup')
    : o ? programHero(o) : hero(null, L.FOCUS[plan.focus], did ? 'You’ve already trained today. Rest is fine too.' : `${plural(plan.items.length, 'exercise')}, about ${L.estimate(plan)} minutes. ${done} of ${plural(cfg().goal, 'day')} done this week.`, go('Start workout', 'start'), link('See or change it', 'quick') + link('Programs', 'programs'), plan.items[0].id);
  const missed = o && !prog.paused && !o.notYet && !o.over ? o.missed.slice(-3) : [];
  const below = (running ? '' : `${app.notices?.() || ''}
  ${missed.length ? `<details class="more-opts"><summary>${plural(missed.length, 'missed session')}, not lost</summary>${missed.map(x => `<div class="set"><div><h3>${x.name}</h3><p class="soft small">${niceDay(P.dayTime(x.date))}</p></div><div class="row"><button class="btn" data-do="pmove" data-key="${x.key}" aria-label="Do ${x.name} today">Do it today</button><button class="link" data-do="pskip" data-key="${x.key}" aria-label="Skip ${x.name}">Skip</button></div></div>`).join('')}</details>` : ''}`).trim();
  main.innerHTML = below ? `${top}<div class="wrap">${below}</div>` : top;
}
const backLink = '<a class="link" style="display:inline-block" href="#today">Back to today</a>';
// The exercises in today's program session.
export function session() {
  const o = current(), w = o?.due && !st().program.paused && o.due.kind !== 'walk' ? slotWorkout(o.due) : null; if (!w) return false;
  main.innerHTML = `<div class="wrap"><section class="sec">${backLink}<h1 style="margin-bottom:8px">${w.name}</h1><p class="soft" style="margin-bottom:14px">${w.mode === 'circuit' ? `${plural(w.spec.rounds, 'round')}, ${w.spec.work} seconds on, ${w.spec.rest} off, ${w.spec.roundRest} seconds between rounds.` : `About ${minsOf(w)} minutes, plus an optional warm-up and cool-down.`}</p>${itemList(w)}</section><div class="finish"><button class="btn solid" data-do="pstart" data-key="${o.due.key}">Start workout</button></div></div>`;
  return true;
}
// A workout built from your rungs, to adjust before starting.
export function quick() {
  if (!plan) makePlan();
  main.innerHTML = `<div class="wrap"><section class="sec">${backLink}<div class="head" style="flex-wrap:nowrap"><h1 style="font-size:clamp(26px,7.4vw,44px)">Quick workout</h1><button class="btn" style="flex:none;padding-inline:14px" data-do="shuffle">Shuffle</button></div>
    <form class="opts" id="opts" style="margin:20px 0"><fieldset><legend>Train</legend><div class="chips">${chips('focus', Object.entries(L.FOCUS), plan.focus)}</div></fieldset>
    <fieldset><legend>Time</legend><div class="chips">${chips('minutes', [15, 30, 45].map(m => [m, `${m} min`]), cfg().minutes)}</div></fieldset></form>
    <ol class="plan">${plan.items.map((it, i) => { const e = BY_ID[it.id]; return `<li><a href="#move-${e.id}" tabindex="-1" aria-hidden="true">${figure(e.id)}</a>
      <div><h3><a href="#move-${e.id}">${e.name}</a></h3><p class="dose">${it.sets} × ${it.target} <span class="soft" style="font-weight:400">${unit(e)}</span></p></div>
      <button class="icon" data-do="swap" data-i="${i}" aria-label="Swap ${e.name}" title="Swap">${icon('swap')}</button></li>`; }).join('')}</ol>
    <p class="soft small" style="margin-top:14px">You’ll alternate between two exercises at a time, with ${plan.rest} seconds of rest after each set.</p></section>
    <div class="finish"><button class="btn solid" data-do="start">Start, about ${L.estimate(plan)} minutes</button></div></div>`;
  $('#opts').onchange = e => {
    if (e.target.name === 'focus') pick = e.target.value; else { cfg().minutes = +e.target.value; save(); }
    const id = [e.target.name, e.target.value]; makePlan(); app.render(false); $(`input[name=${id[0]}][value="${id[1]}"]`)?.focus();
  };
}
function swapItem(i) {
  const it = plan.items[i], e = BY_ID[it.id], used = plan.items.map(x => x.id), opts = EXERCISES.filter(x => x.group === e.group && L.usable(x, cfg()) && (x.id === e.id || !used.includes(x.id)));
  sheet(`Swap ${e.name}`, `<ul class="plan one" style="margin-top:12px">${opts.map(x => `<li>${figure(x.id)}<div><h3>${x.name}</h3><p class="soft small">${range(x)}</p></div>${x.id === e.id ? '<span class="soft small">Current</span>' : `<button class="btn" data-pick="${x.id}" aria-label="Use ${x.name}">Use</button>`}</li>`).join('')}</ul>`);
  dlg.onclick = ev => { const b = ev.target.closest('[data-pick]'); if (!b) return; plan.items[i] = { id: b.dataset.pick, sets: it.sets, target: L.target(b.dataset.pick, st().sessions) }; dlg.close(); app.render(false); };
}
const slotOf = key => P.overview(st().program, st().sessions, todayKey()).all.find(x => x.key === key);
function markWalk(mins, key) {
  const now = Date.now(), s = { id: now, start: now - mins * 6e4, end: now, focus: 'walk', mode: 'walk', name: 'Brisk walk', note: '', ex: [] };
  const pr = st().program, before = pr?.done[key]; st().sessions = [...st().sessions, s].sort((a, b) => a.start - b.start); if (pr && key) pr.done[key] = s.id;
  app.saved?.(s); app.changed(); save(); app.render(); toast(`${mins}-minute walk saved`, 'Undo', () => { st().sessions = st().sessions.filter(x => x !== s); if (key) before ? pr.done[key] = before : delete pr.done[key]; save(); app.render(); });
}
Object.assign(act, {
  week: b => { week = !week; $('#week').hidden = !week; b.setAttribute('aria-expanded', week); },
  start: () => start({ name: `${L.FOCUS[plan.focus]}, ${cfg().minutes} min`, src: `g:${plan.focus}`, focus: plan.focus, items: plan.items, rest: plan.rest }),
  shuffle: () => { seed++; makePlan(); app.render(false); }, swap: b => swapItem(+b.dataset.i),
  pstart: b => { if (dlg.open) dlg.close(); start(slotWorkout(slotOf(b.dataset.key))); },
  walk: b => { sheet('How long was your walk?', `<form id="wk" style="margin-top:16px"><label class="f">Minutes<select name="m">${options([20, 30, 35, 40, 45, 60, 90].map(n => [n, `${n} minutes`]), 40)}</select></label><button class="btn solid">Save walk</button></form>`); const key = b.dataset.key; $('#wk').onsubmit = e => { e.preventDefault(); const m = +new FormData(e.target).get('m'); dlg.close(); markWalk(m, key); }; },
  pmove: b => { const k = b.dataset.key, pr = st().program, old = pr.moved[k], due = slotOf(k).name; P.moveTo(pr, k, todayKey()); pr.skip = pr.skip.filter(x => x !== k); save(); if (dlg.open) dlg.close(); app.render(); toast(`${due} moved to today`, 'Undo', () => { old ? pr.moved[k] = old : delete pr.moved[k]; save(); app.render(); }); },
  pskip: b => { const k = b.dataset.key, pr = st().program; pr.skip.push(k); save(); if (dlg.open) dlg.close(); app.render(false); toast('Skipped', 'Undo', () => { pr.skip = pr.skip.filter(x => x !== k); save(); app.render(false); }); },
  day: b => { const k = b.dataset.day, o = st().program && !st().program.paused && P.overview(st().program, st().sessions, todayKey()), l = o ? o.all.filter(x => x.date === k) : [], ss = st().sessions.filter(x => L.dayKey(x.start) === k);
    sheet(niceDay(P.dayTime(k)), `${l.map(x => { const w = x.kind === 'walk' ? null : slotWorkout(x); return `<div class="set"><div><h3>${x.name}</h3><p class="soft small">${{ done: 'Done', due: 'To do today', ahead: 'Planned', missed: 'Missed', skipped: 'Skipped', before: 'Before you started' }[x.state]}${w ? ` · ${w.items.map(i => BY_ID[i.id].name).join(', ')}` : ''}</p></div>${x.done ? '' : x.date === todayKey() ? `<button class="btn solid" data-do="${w ? 'pstart' : 'walk'}" data-key="${x.key}">${w ? 'Start' : 'Tick off'}</button>` : `<button class="btn" data-do="pmove" data-key="${x.key}">Move to today</button>`}</div>`; }).join('')}
      ${ss.length ? app.dayList(ss) : l.length ? '' : `<p style="margin-top:14px">${k > todayKey() ? 'Nothing planned.' : 'No workout saved on this day.'}</p>`}`); },
});
