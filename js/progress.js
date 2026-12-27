// Progress: four pages (overview, strength, goals, history), and the workout editor.
import { EXERCISES, BY_ID, GROUPS, MUSCLES } from './exercises.js';
import * as L from './logic.js';
import * as N from './stats.js';
import { muscleMap } from './muscles.js';
import { exList } from './player.js';
import { chart, mount } from './charts.js';
import { bodyLog, burned } from './body.js';
import { photos, photoDue } from './photos.js';
import { weekGoals } from './daily.js';
import { $, main, dlg, esc, st, cfg, plural, unit, niceDay, icon, chips, options, sheet, saveFile, toast, save, act, app } from './ui.js';

const TABS = [['', 'Overview'], ['strength', 'Strength'], ['goals', 'Goals'], ['history', 'History'], ['photos', 'Photos']];
// Each page shows one part at a time, so it fits a phone screen.
const more = { goals: false, badges: false }; act.showmore = b => { more[b.dataset.k] = true; app.render(false); };
const at = { week: 'goals', strength: 'sets', goals: 'goals' };
const parts = (k, l) => `<div class="switch" style="--n:${l.length}" role="group" aria-label="Show">${l.map(([v, t]) => `<button data-do="part" data-k="${k}" data-v="${v}" aria-pressed="${at[k] === v}">${t}</button>`).join('')}</div>`;
act.part = b => { const { k, v } = b.dataset; at[k] = v; app.render(false); $(`[data-do=part][data-v="${v}"]`)?.focus({ preventScroll: true }); };
let kind = 'week', back = 0, month = 0, chartId = null, shown = 10, allBests = false;
const num = n => (+n.toFixed(1)).toLocaleString(), blank = (h, p) => `<div class="empty"><h3>${h}</h3><p>${p}</p><a class="btn solid" style="text-decoration:none" href="#today">Go to today’s workout</a></div>`;

export function progress(tab = '', top) {
  if (top) { back = 0; month = 0; }
  if (!TABS.some(t => t[0] === tab)) tab = '';
  const ss = st().sessions, now = Date.now(), s = cfg();
  main.innerHTML = `<section class="court"><div class="wrap"><div class="head" style="padding-top:28px"><h1>Progress</h1><a class="icon gear" href="#settings" aria-label="Settings">${icon('settings')}</a></div>${tab ? '' : `<dl class="stats">
    <div><dt>of ${plural(s.goal, 'day')} this week</dt><dd class="big">${L.daysIn(ss, L.weekStart(now), now + 1)}</dd></div><div><dt>weeks on goal in a row</dt><dd class="big">${L.weekStreak(ss, s.goal, now)}</dd></div><div><dt>workouts in total</dt><dd class="big">${ss.length}</dd></div></dl>`}
    <nav class="subnav" aria-label="Progress pages">${TABS.map(([k, t]) => `<a href="#progress${k && `-${k}`}" ${k === tab ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav></div></section><div class="wrap" id="page"></div>`;
  ({ '': overview, strength, goals, history, photos })[tab](ss, now, s);
  $('.subnav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
/* ---------- overview ---------- */
function overview(ss, now) {
  const page = $('#page'), sum = N.summary(ss, kind, now), kcal = burned(N.between(ss, ...N.period(kind, now))), [from, to] = N.period('week', now, back), wk = N.between(ss, from, to), load = N.muscleSets(wk), top = load[0]?.[1] || 1, rest = Object.keys(MUSCLES).filter(m => !load.some(l => l[0] === m));
  const M = new Date(now); M.setDate(1); M.setMonth(M.getMonth() + month); const y = M.getFullYear(), m = M.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, len = new Date(y, m + 1, 0).getDate(), by = {};
  for (const x of ss) (by[L.dayKey(x.start)] ??= []).push(x);
  const move = (act, d, off, label) => `<button class="icon" data-do="${act}" data-d="${d}" ${off ? 'disabled' : ''} aria-label="${label}">${icon(d < 0 ? 'left' : 'right')}</button>`;
  const v = at.week;
  page.innerHTML = `<section class="sec">${parts('week', [['goals', 'Goals'], ['muscles', 'Muscles'], ['month', 'Calendar']])}
    ${v === 'month' ? `<div class="head"><h2>${M.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><div class="stepper">${move('mmonth', -1, !ss.some(x => x.start < new Date(y, m, 1).getTime()), 'Month before')}${move('mmonth', 1, month >= 0, 'Month after')}</div></div>
    <div class="month"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span>${'<i></i>'.repeat(lead)}${Array.from({ length: len }, (_, i) => { const d = new Date(y, m, i + 1), k = L.dayKey(d), l = by[k]; return `<button data-do="day" data-day="${k}" class="${l ? 'on' : ''} ${k === L.dayKey(now) ? 'today' : ''}" ${d > now ? 'disabled' : ''} aria-label="${niceDay(d)}: ${l ? plural(l.length, 'workout') : 'no workout'}">${i + 1}</button>`; }).join('')}</div>`
    : `<div class="head"><h2>${back ? (back === 1 ? 'Last week' : `${back} weeks ago`) : 'This week'}</h2><div class="stepper">${move('mweek', -1, !ss.some(x => x.start < from), 'Week before')}${move('mweek', 1, !back, 'Week after')}</div></div>${v === 'goals' ? weekGoals(from, now) : `${load.length ? `<div class="vol"><div>${muscleMap(Object.fromEntries(load.map(([k, v]) => [k, v / top])), 'Muscles trained this week, darker for more sets')}</div><ul class="bars">${load.map(([k, v]) => `<li><span>${MUSCLES[k]}</span><i><b style="width:${v / top * 100}%"></b></i><strong>${num(v)}</strong></li>`).join('')}</ul></div><p class="soft small" style="margin-top:12px">A main muscle counts 1 per set and a helping muscle counts half.${rest.length ? ` Not trained: ${rest.map(k => MUSCLES[k].toLowerCase()).join(', ')}.` : ''}</p>` : blank('Nothing trained in this week', 'Finish a workout and each muscle’s sets add up here.')}`}`}</section>${v === 'month' ? `<section class="sec" style="padding-top:0"><div class="head"><h2>Summary</h2><fieldset id="kind"><legend class="sr">Period</legend><div class="chips">${chips('kind', [['week', 'Week'], ['month', 'Month']], kind)}</div></fieldset></div>
    <dl class="tiles">${['workouts', 'minutes', 'sets', 'reps'].map(k => `<div><dt>${k[0].toUpperCase() + k.slice(1)}</dt><dd>${num(sum.now[k])}</dd><dd class="soft small">${num(sum.before[k])} last ${kind}</dd></div>`).join('')}${kcal ? `<div><dt>Calories (estimate)</dt><dd>${num(kcal)}</dd><dd class="soft small">From type, time and weight</dd></div>` : ''}</dl></section>` : ''}`;
  if (v === 'month') $('#kind').onchange = e => { kind = e.target.value; app.render(false); $('#kind input:checked').focus(); };
}
/* ---------- strength ---------- */
function strength(ss, now, s) {
  const used = EXERCISES.filter(e => ss.some(x => x.ex.some(y => y.id === e.id && !y.by))), count = id => ss.filter(x => x.ex.some(y => y.id === id && !y.by)).length;
  if (!used.some(e => e.id === chartId)) chartId = [...used].sort((a, b) => count(b.id) - count(a.id))[0]?.id;
  const best = N.bests(ss), due = N.testIn(ss, now), tests = N.TESTS.map(t => [...t, N.testHistory(t[0], ss)]).filter(t => t[3].length), e = BY_ID[chartId];
  const tabs2 = `<section class="sec" style="padding-bottom:0">${parts('strength', [['sets', 'Best sets'], ['ladders', 'Your ladders']])}</section>`;
  if (at.strength === 'ladders') { $('#page').innerHTML = `${tabs2}<section class="sec" style="padding-top:0"><ul class="climb">${L.activeGroups(s).map(g => { const lad = L.fullLadder(g), c = L.current(g, st().levels, s), i = lad.indexOf(c); return `<li><div class="head"><h3><a href="#moves-${g}" style="color:inherit">${GROUPS[g].name}</a></h3><span class="small">${c.name}, ${i + 1} of ${lad.length}</span></div><div class="track">${lad.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div></li>`; }).join('')}</ul></section>`; return; }
  $('#page').innerHTML = `${tabs2}${used.length ? `<section class="sec" style="padding-top:0"><div class="head"><h2>Best set per workout</h2><select id="which" aria-label="Exercise">${options([...used].sort((a, b) => a.name.localeCompare(b.name)).map(x => [x.id, x.name]), chartId)}</select></div>${chart('c-best', N.history(chartId, ss), { name: e.name, unit: unit(e) })}</section>` : `<section class="sec">${blank('No sets yet', 'Your best sets are charted here after your first workout.')}</section>`}
  <section class="sec" style="padding-top:0"><div class="head"><h2>Fitness test</h2><a class="btn ${due === null || due <= 0 ? 'solid' : ''}" style="text-decoration:none" href="#test">${due === null ? 'Take the first test' : 'Take the test'}</a></div><p class="soft">${due === null ? 'Four quick checks every four weeks: push-ups, pull-ups, squats in 60 seconds and a plank.' : due <= 0 ? 'Your four-week test is due.' : `Next test in ${plural(due, 'day')}.`}</p>
    ${tests.length ? `<div class="multi">${tests.map(([id, t, u, p]) => `<div><h3>${t}</h3>${chart(`t-${id}`, p, { name: t, unit: u, h: 150 })}</div>`).join('')}</div>` : ''}</section>
  ${best.length ? `<section class="sec" style="padding-top:0"><h2 style="margin-bottom:12px">Personal bests</h2><ul class="log pb">${best.slice(0, allBests ? 200 : 3).map(b => `<li><a href="#move-${b.id}">${BY_ID[b.id].name}</a><span class="soft small">${niceDay(b.t)}</span><strong>${b.n} ${unit(BY_ID[b.id])}</strong></li>`).join('')}</ul>${best.length > 3 && !allBests ? `<button class="btn" data-do="allbests">Show all ${best.length}</button>` : ''}</section>` : ''}`;
  if (e) mount('c-best', N.history(chartId, ss), { unit: unit(e), goal: e.hi, goalName: 'Top of range' }); for (const [id, , u, p] of tests) mount(`t-${id}`, p, { unit: u });
  const w = $('#which'); if (w) w.onchange = () => { chartId = w.value; app.render(false); $('#which').focus(); };
}
/* ---------- goals and achievements ---------- */
const amount = g => `${g.sets > 1 ? `${g.sets} × ` : ''}${g.n} ${g.n === 1 ? unit(BY_ID[g.ex]).replace(/^(rep|second)s/, '$1') : unit(BY_ID[g.ex])}`, lower = t => t[0].toLowerCase() + t.slice(1);
function goals(ss, now, s) {
  const list = [...st().goals].sort((a, b) => (a.by < b.by ? -1 : a.by > b.by ? 1 : a.id - b.id)), got = N.earned(ss), n = got.filter(b => b.t).length;
  if (at.goals === 'body' && !s.body) at.goals = 'goals'; const v = at.goals, all = k => `<button class="btn" style="margin-top:12px" data-do="showmore" data-k="${k}">Show all</button>`;
  $('#page').innerHTML = `<section class="sec" style="padding-bottom:0">${parts('goals', [['goals', 'Goals'], ['badges', 'Achievements'], ...(s.body ? [['body', 'Weight']] : [])])}</section>${v === 'body' ? bodyLog() : v === 'badges' ? `<section class="sec" style="padding-top:0"><p class="soft" style="margin-bottom:14px">${n} of ${got.length}. </p><ul class="badges">${[...got].sort((a, b) => !!b.t - !!a.t || b.t - a.t).slice(0, more.badges ? 99 : Math.max(8, n + 4)).map(b => `<li class="${b.t ? 'on' : ''}"><i>${b.t ? icon('check') : ''}</i><div><h3>${b.name}</h3><p class="small soft">${b.how}${b.t ? `<br>${niceDay(b.t)}` : ''}</p></div></li>`).join('')}</ul>${more.badges ? '' : all('badges')}</section>` : `<section class="sec" style="padding-top:0"><div class="head"><h2>Goals</h2><button class="btn" data-do="goal">Add a goal</button></div>${list.length ? `<ul class="goals">${list.slice(0, more.goals ? 99 : 5).map(g => { const p = N.goalAt(g, ss), pc = Math.floor(p.done * 100), e = BY_ID[g.ex], late = !p.met && g.by < L.dayKey(now); return `<li><div class="head"><h3>${e.name}, ${amount(g)}</h3><button class="link" data-do="goal" data-id="${g.id}" aria-label="Edit goal: ${e.name}">Edit</button></div><div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}" aria-label="${e.name}"><i style="width:${pc}%"></i></div><p class="soft small">${p.met ? `${icon('check')} Reached ${niceDay(p.met)}` : `${p.sets.length ? `Best so far: ${p.sets.join(', ')}` : 'Not tried yet'} · ${late ? 'was due' : 'by'} ${niceDay(new Date(`${g.by}T12:00`))}`}</p></li>`; }).join('')}</ul>` : '<div class="empty"><h3>No goals set</h3><p>Pick an exercise, a number and a date. Your workouts fill in the bar.</p></div>'}${list.length > 5 && !more.goals ? all('goals') : ''}</section>`}`;
  if (v === 'body') bodyLog.mount();
}
function goalForm(id) {
  const old = st().goals.find(g => g.id === id), g = old || { ex: 'pushup', sets: 3, n: 20, by: `${new Date().getFullYear() + (new Date().getMonth() > 8 ? 1 : 0)}-12-31` };
  sheet(old ? 'Edit goal' : 'Add a goal', `<form id="gf" style="margin-top:12px"><label class="f">Exercise<select name="ex">${Object.entries(GROUPS).map(([k, G]) => `<optgroup label="${G.name}">${options(EXERCISES.filter(e => e.group === k).map(e => [e.id, e.name]), g.ex)}</optgroup>`).join('')}</select></label>
    <div class="row two-in"><label class="f">Sets<input name="sets" type="number" inputmode="numeric" min="1" max="10" required value="${g.sets}"></label><label class="f"><span id="gu">Reps</span><input name="n" type="number" inputmode="numeric" min="1" max="9999" required value="${g.n}"></label></div><label class="f">By<input name="by" type="date" required value="${g.by}"></label>
    <div class="row"><button class="btn solid">Save goal</button>${old ? '<button type="button" class="btn bad" id="gdel">Delete goal</button>' : ''}</div></form>`);
  const f = $('#gf'), u = () => { const t = unit(BY_ID[f.ex.value]); $('#gu').textContent = t[0].toUpperCase() + t.slice(1); }; u(); f.ex.onchange = u;
  const put = (l, msg, undo) => { const was = st().goals; st().goals = l; save(); dlg.close(); app.render(false); toast(msg, undo && 'Undo', () => { st().goals = was; save(); app.render(false); }); };
  f.onsubmit = e => { e.preventDefault(); const x = { id: old?.id ?? Date.now(), ex: f.ex.value, sets: +f.sets.value, n: +f.n.value, by: f.by.value }; put([...st().goals.filter(o => o !== old), x], 'Goal saved'); };
  if (old) $('#gdel').onclick = () => put(st().goals.filter(o => o !== old), 'Goal deleted', true);
}
/* ---------- history ---------- */
function history(ss) {
  $('#page').innerHTML = `<section class="sec"><div class="head"><h2>History</h2><button class="btn" data-do="add">Add a past workout</button></div>
  ${ss.length ? `<ul class="log hist">${[...ss].reverse().slice(0, shown).map(x => `<li><details><summary><b>${niceDay(x.start)}</b><span>${esc(x.name || L.KINDS[x.focus])}</span></summary>${entry(x).replace(/^<li>|<\/li>$/g, '')}</details></li>`).join('')}</ul>${ss.length > shown ? '<button class="btn" data-do="older">Show older</button>' : ''}` : blank('No workouts yet', 'Finish one and it shows up here with your sets, bests and streak.')}</section>`;
}
/* ---------- messages ---------- */
export function notices() {
  const ss = st().sessions, due = N.testIn(ss, Date.now()), out = [];
  if (N.backupDue(st())) out.push(`<div class="note"><p><strong>Time to back up.</strong> Your ${plural(ss.length, 'workout')} aren’t in a backup file yet.</p><div class="row"><button class="btn" data-do="export">Download backup</button><button class="link" data-do="nobackup">Not now</button></div></div>`);
  if (due !== null && due <= 0) out.push('<div class="note"><p><strong>Your fitness test is due.</strong> Ten minutes, best done fresh.</p><a class="btn" style="text-decoration:none" href="#test">Take the test</a></div>');
  if (photoDue()) out.push('<div class="note"><p><strong>Time for a progress photo.</strong> It’s been a month since the last one.</p><a class="btn" style="text-decoration:none" href="#progress-photos">Add a photo</a></div>');
  return out.length ? `<section class="sec" style="padding-bottom:0">${out.join('')}</section>` : '';
}
// Shown on the summary after a workout: achievements and goals that this workout reached.
export function announce(ses) {
  const all = st().sessions, before = all.filter(x => x !== ses), was = new Set(N.earned(before).filter(b => b.t).map(b => b.id));
  const l = [...N.earned(all).filter(b => b.t && !was.has(b.id)).map(b => [b.name, b.how]), ...st().goals.filter(g => N.goalAt(g, all).met && !N.goalAt(g, before).met).map(g => ['Goal reached', `${BY_ID[g.ex].name}, ${amount(g)}`])], c = burned([ses]);
  return `${c ? `<section class="sec" style="padding-bottom:0"><p class="soft">About ${c} calories (estimate).</p></section>` : ''}${l.length ? `<section class="sec" style="padding-bottom:0"><h2>Earned today</h2><ul class="badges" style="margin-top:12px">${l.map(([a, b]) => `<li class="on"><i>${icon('check')}</i><div><h3>${a}</h3><p class="small soft">${b}</p></div></li>`).join('')}</ul></section>` : ''}`;
}
/* ---------- one saved workout, and its editor ---------- */
export const entry = x => `<li><div class="head"><h3>${niceDay(x.start)} · ${L.KINDS[x.focus]}</h3><button class="link" style="padding-block:0" data-do="edit" data-id="${x.id}" aria-label="Edit workout from ${niceDay(x.start)}">Edit</button></div>${x.name || x.feel ? `<p class="soft small">${[x.name && esc(x.name), x.rounds && plural(x.rounds, 'round'), x.feel && `Felt: ${L.FEEL[x.feel].toLowerCase()}`].filter(Boolean).join(' · ')}</p>` : ''}${exList(x)}${x.mode === 'walk' ? `<p class="small">${plural(N.minutes(x), 'minute')}</p>` : ''}${x.note ? `<p class="soft note">${esc(x.note)}</p>` : ''}${x.ex.length ? `<button class="link small" data-do="keep" data-id="${x.id}" aria-label="Save the workout from ${niceDay(x.start)} as a routine">Save as routine</button>` : ''}</li>`;
function editor(id) {
  const old = st().sessions.find(x => x.id === id);
  let rows = old ? structuredClone(old.ex) : [{ id: L.current('push', st().levels, cfg()).id, sets: [] }];
  dlg.onclick = null;
  dlg.innerHTML = `<form id="ed"><div class="head"><h2>${old ? 'Edit workout' : 'Add a past workout'}</h2><button type="button" class="icon" data-do="close" aria-label="Close">${icon('close')}</button></div>
    <label class="f">Date<input type="date" id="ed-date" required max="${L.dayKey(Date.now())}" value="${L.dayKey(old ? old.start : Date.now())}"></label><label class="f">Minutes<input type="number" inputmode="numeric" id="ed-min" min="0" max="600" value="${old ? N.minutes(old) || '' : ''}"></label><div id="rows" style="display:grid;gap:14px"></div>
    <label class="f">Add an exercise<select id="ed-add"><option value="">Choose…</option>${Object.entries(GROUPS).map(([g, G]) => `<optgroup label="${G.name}">${EXERCISES.filter(e => e.group === g).map(e => `<option value="${e.id}">${e.name}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label class="f">Note<textarea id="ed-note" rows="2" maxlength="500"></textarea></label>
    <div class="row"><button class="btn solid">Save</button>${old ? '<button type="button" class="btn bad" id="ed-del">Delete workout</button>' : ''}</div></form>`;
  $('#ed-note').value = old?.note || '';
  const read = () => { rows = rows.map((r, i) => ({ ...r, sets: [...dlg.querySelectorAll(`[data-r="${i}"]`)].map(x => Math.round(+x.value)) })); };
  const paint = () => { $('#rows').innerHTML = rows.map((r, i) => `<div class="ed"><div class="head"><h3>${BY_ID[r.id].name}</h3><button type="button" class="link" data-rm="${i}" aria-label="Remove ${BY_ID[r.id].name}">Remove</button></div><div class="row">${Array.from({ length: Math.max(3, r.sets.length + (r.sets.length < 10 ? 1 : 0)) }, (_, j) => `<input type="number" inputmode="numeric" min="0" max="9999" data-r="${i}" value="${r.sets[j] || ''}" aria-label="${BY_ID[r.id].name} set ${j + 1}, ${unit(BY_ID[r.id])}">`).join('')}</div></div>`).join(''); };
  paint();
  $('#ed-add').onchange = e => { if (!e.target.value) return; read(); rows.push({ id: e.target.value, sets: [] }); e.target.value = ''; paint(); };
  $('#rows').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { read(); rows.splice(+b.dataset.rm, 1); paint(); } };
  $('#ed').onsubmit = e => {
    e.preventDefault(); read();
    const ex = rows.map(r => ({ ...r, sets: r.sets.filter(n => n > 0) })).filter(r => r.sets.length);
    if (!ex.length && old?.mode !== 'walk') return toastIn('Enter at least one set.');
    const [y, m, d] = $('#ed-date').value.split('-').map(Number);
    const base = new Date(old ? old.start : Date.now()); base.setFullYear(y, m - 1, d); const start = base.getTime();
    const x = { ...old, id: old?.id ?? Date.now(), start, end: old && +$('#ed-min').value === N.minutes(old) ? start + (old.end - old.start) : start + $('#ed-min').value * 6e4, focus: old?.focus ?? guess(ex), ex, note: $('#ed-note').value.trim() };
    st().sessions = [...st().sessions.filter(o => o !== old), x].sort((a, b) => a.start - b.start); app.changed(); save(); dlg.close(); app.render(false); toast('Workout saved');
  };
  const del = $('#ed-del');
  if (del) del.onclick = () => { st().sessions = st().sessions.filter(o => o !== old); app.changed(); save(); dlg.close(); app.render(false); toast('Workout deleted', 'Undo', () => { st().sessions = [...st().sessions, old].sort((a, b) => a.start - b.start); app.changed(); save(); app.render(false); }); };
  dlg.showModal();
}
const toastIn = m => { let p = $('#ed .err'); if (!p) { p = document.createElement('p'); p.className = 'err'; p.setAttribute('role', 'alert'); p.style.color = 'var(--bad)'; $('#ed').append(p); } p.textContent = m; };
const guess = ex => { const g = new Set(ex.map(e => L.AREA[BY_ID[e.id].group])); return g.size === 1 ? [...g][0] : 'full'; };

Object.assign(act, {
  add: () => editor(), edit: b => editor(+b.dataset.id), older: () => { shown += 20; app.render(false); }, goal: b => goalForm(+b.dataset.id), allbests: () => { allBests = true; app.render(false); },
  mweek: b => { back = Math.max(0, back - +b.dataset.d); app.render(false); ($(`[data-do=mweek][data-d="${b.dataset.d}"]:enabled`) || $('[data-do=mweek]:enabled'))?.focus(); },
  mmonth: b => { month = Math.min(0, month + +b.dataset.d); app.render(false); ($(`[data-do=mmonth][data-d="${b.dataset.d}"]:enabled`) || $('[data-do=mmonth]:enabled'))?.focus(); },
  csv: () => (st().sessions.length ? saveFile(`rungs-history-${L.dayKey(Date.now())}.csv`, 'text/csv', N.csv(st().sessions)) : toast('There’s no history to export yet.')),
  nobackup: () => { const old = st().backupAt; st().backupAt = st().sessions.length; save(); app.render(false); toast('Asking again after 20 more workouts', 'Undo', () => { st().backupAt = old; save(); app.render(false); }); },
});
