// Today: the week strip, the program's workout, and a quick workout built from your rungs.
import { EXERCISES, BY_ID } from './exercises.js';
import * as L from './logic.js';
import * as P from './plan.js';
import { figure } from './figure.js';
import { start, dose } from './player.js';
import { line } from './rings.js';
import { closestBest } from './plans.js';
import { $, main, dlg, esc, st, cfg, plural, unit, range, niceDay, icon, LINES, chips, sheet, options, toast, save, act, app } from './ui.js';

let plan = null, pick = null, seed = 0;
export const forget = () => { plan = pick = null; };
export const todayKey = () => L.dayKey(Date.now());
function makePlan() {
  const s = cfg(); pick ??= L.suggest(st().sessions, s);
  plan = L.generate({ focus: pick, minutes: s.minutes, levels: st().levels, settings: s, sessions: st().sessions, seed: st().sessions.length + seed });
}
export const slotWorkout = x => P.session(st().program, x, { levels: st().levels, settings: cfg(), sessions: st().sessions, best: closestBest() });
const dayName = k => (k === P.addDays(todayKey(), 1) ? 'tomorrow' : P.daysBetween(todayKey(), k) < 7 ? P.DAYS[(new Date(P.dayTime(k)).getDay() + 6) % 7] : niceDay(P.dayTime(k)));

function strip(o) {
  const t = todayKey(), first = P.monday(t), trained = new Set(st().sessions.map(x => L.dayKey(x.start)));
  return `<div class="week" role="group" aria-label="This week">${P.DAYS.map((d, i) => {
    const k = P.addDays(first, i), l = o ? o.all.filter(x => x.date === k) : [], did = trained.has(k), main = l.find(x => !x.done) || l[0];
    const s = main ? (l.every(x => x.done) ? 'done' : main.state) : did ? 'done' : 'rest', words = { done: 'done', due: 'to do today', ahead: 'planned', missed: 'missed', skipped: 'skipped', before: 'before you started', rest: 'rest' }[s];
    return `<button class="${s} ${k === t ? 'now' : ''}" data-do="day" data-day="${k}" aria-label="${d}: ${main ? `${main.name}, ` : ''}${words}"><span>${d[0]}${d[1]}</span><i>${s === 'done' ? icon('check') : ''}</i></button>`; }).join('')}</div>`;
}
const hero = (o, title, text, buttons, id) => `<section class="court">${LINES}<div class="wrap">${strip(o)}<div class="hero" style="padding-top:14px"><div><h1>${title}</h1><p style="margin-top:10px">${text}</p><div class="row" style="margin-top:14px">${buttons}</div></div>${figure(id, { move: true, label: BY_ID[id].name })}</div></div></section>`;
const go = (t, d, x = '') => `<button class="btn go" style="margin:0" data-do="${d}" ${x}>${t}</button>`;

function programHero(o) {
  const p = o.prog, wk = `${p.name} · week ${o.week + 1} of ${p.weeks}`, x = o.due, next = o.next ? `Next: ${o.next.name}, ${dayName(o.next.date)}.` : '';
  if (st().program.paused) return hero(null, `${p.name} is paused`, 'Pick it up whenever you’re ready. You’ll carry on from the same week.', go('Carry on', 'punpause'), 'deep-squat');
  if (o.over) return hero(o, `${p.name} complete`, `You finished ${o.count} of ${plural(o.all.length, 'session')}. ${p.repeat ? 'Go again from a higher rung, or try something new.' : 'Pick what’s next.'}`, `${go('Start it again', 'prestart')}<a class="btn" style="text-decoration:none" href="#programs">Other programs</a>`, 'jump-squat');
  if (o.notYet) return hero(o, `${p.name} starts ${dayName(st().program.from)}`, `First up: ${o.next?.name || o.due?.name}. Rest, or do something light until then.`, go('Do the first one today', 'pearly'), 'deep-squat');
  if (!x) return hero(o, o.doneToday.length ? 'Done for today' : 'Rest day', `${wk}. ${next}`, '', o.doneToday.length ? 'jumping-jack' : 'childs-pose');
  if (x.kind === 'walk') return hero(o, 'Brisk walk', `${wk}. 30 to 45 minutes, fast enough that talking takes a little effort.`, go('Tick it off', 'walk', `data-key="${x.key}"`), 'walking-lunge');
  const w = slotWorkout(x);
  return hero(o, x.name, `${wk}${x.light ? ', a lighter week on purpose' : ''}.`, go('Start workout', 'pstart', `data-key="${x.key}"`), w.items[0].id);
}
const itemList = w => `<ol class="plan">${w.items.map(it => `<li><a href="#move-${it.id}" tabindex="-1" aria-hidden="true">${figure(it.id)}</a><div><h3><a href="#move-${it.id}">${BY_ID[it.id].name}</a></h3><p class="dose">${dose(w, it) || `${w.spec.work} seconds`}</p></div></li>`).join('')}</ol>`;

export function today() {
  if (!plan) makePlan();
  const now = Date.now(), wk = L.weekStart(now), done = L.daysIn(st().sessions, wk, now + 1), goal = cfg().goal, running = st().active, prog = st().program, o = prog && P.overview(prog, st().sessions, todayKey());
  const did = st().sessions.some(x => L.dayKey(x.start) === L.dayKey(now)), quickFig = plan.items[0].id, w = o?.due && !prog.paused && !o.notYet && !o.over && o.due.kind !== 'walk' ? slotWorkout(o.due) : null;
  const top = running ? hero(o && !prog.paused ? o : null, 'Workout in progress', `${esc(running.name || 'Your workout')} is paused. Pick up where you left off.`, `${go('Resume workout', 'resume')}<button class="link" data-do="discard">Discard it</button>`, BY_ID[running.items[0].id] ? running.items[0].id : 'pushup')
    : o ? programHero(o) : hero(null, `${L.FOCUS[plan.focus]}, about ${L.estimate(plan)} minutes`, did ? 'You’ve already trained today. Rest is fine too.' : `${plural(done, 'day')} trained this week, out of a goal of ${goal}.`, go('Start workout', 'start'), quickFig);
  const missed = o && !prog.paused && !o.notYet && !o.over ? o.missed.slice(-3) : [];
  main.innerHTML = `${top}${running ? '' : `<div class="wrap">
  ${app.notices?.() || ''}
  ${missed.length ? `<section class="sec" style="padding-bottom:0"><h2>Missed, not lost</h2><p class="soft">Your place is safe. Do one today or let it go.</p>${missed.map(x => `<div class="set"><div><h3>${x.name}</h3><p class="soft small">${niceDay(P.dayTime(x.date))}</p></div><div class="row"><button class="btn" data-do="pmove" data-key="${x.key}" aria-label="Do ${x.name} today">Do it today</button><button class="link" data-do="pskip" data-key="${x.key}" aria-label="Skip ${x.name}">Skip</button></div></div>`).join('')}</section>` : ''}
  ${w ? `<section class="sec" style="padding-bottom:0"><div class="head"><h2>In this session</h2><a class="link" href="#program-${prog.id}">See the whole program</a></div>${w.mode === 'circuit' ? `<p class="soft" style="margin-bottom:8px">${plural(w.spec.rounds, 'round')}, ${w.spec.work} seconds on, ${w.spec.rest} off, ${w.spec.roundRest} seconds between rounds.</p>` : ''}${itemList(w)}</section>` : o ? `<section class="sec" style="padding-bottom:0"><a class="link" href="#program-${prog.id}">See the whole program</a></section>` : `<a class="promo" href="#programs"><strong>Follow a program</strong><span>Lean 2027 plans every day for 12 weeks</span>${icon('right')}</a>`}
  <p style="margin-top:18px"><a class="link" style="display:inline-block" href="#review">Daily review and weekly goals</a>${line() ? `<br><a class="link" style="display:inline-block" href="#habits">${line()}</a>` : ''}</p>
  <section class="sec"><div class="head"><h2>${o ? 'Or a quick workout' : 'Your workout'}</h2><button class="link" data-do="shuffle">Shuffle extras</button></div>
    <form class="opts" id="opts" style="margin-bottom:20px"><fieldset><legend>Train</legend><div class="chips">${chips('focus', Object.entries(L.FOCUS), plan.focus)}</div></fieldset>
    <fieldset><legend>Time</legend><div class="chips">${chips('minutes', [15, 30, 45].map(m => [m, `${m} min`]), cfg().minutes)}</div></fieldset></form>
    <ol class="plan">${plan.items.map((it, i) => { const e = BY_ID[it.id]; return `<li><a href="#move-${e.id}" tabindex="-1" aria-hidden="true">${figure(e.id)}</a>
      <div><h3><a href="#move-${e.id}">${e.name}</a></h3><p class="dose">${it.sets} × ${it.target} <span class="soft" style="font-weight:400">${unit(e)}</span></p></div>
      <button class="icon" data-do="swap" data-i="${i}" aria-label="Swap ${e.name}" title="Swap">${icon('swap')}</button></li>`; }).join('')}</ol>
    <p class="soft small" style="margin-top:14px">You’ll alternate between two exercises at a time, with ${plan.rest} seconds of rest after each set.</p>
    ${o ? '<button class="btn solid" style="margin-top:14px" data-do="start">Start quick workout</button>' : ''}</section></div>`}`;
  const f = $('#opts');
  if (f) f.onchange = e => {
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
