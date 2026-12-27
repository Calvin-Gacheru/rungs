// Habits: a ring for each habit. Tap the ring to tick it, tap its name for the calendar and to change it.
import * as H from './habits.js';
import { dayKey } from './logic.js';
import { allClosed } from './party.js';
import { section, small, milestone, canBreak } from './free.js';
import { $, main, dlg, esc, st, cfg, plural, niceDay, icon, chips, options, sheet, toast, save, act, app } from './ui.js';

const ART = {
  workout: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10', water: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', protein: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16 3c-2 2-2 6 0 8v10',
  stretch: 'M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 10h16M12 10v5M12 15l-4 6M12 15l4 6', sleep: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z', nodrink: 'M7 4h10l-1.500 16h-7zM4 4l16 16',
  book: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14', walk: 'M13 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 8l-1 6 4 3 1 5M11 14l-2 4-3 3M12 9l-4 2-1 3M12 9l3 3 3 1',
  fruit: 'M12 8c-2-2-7-1-7 4 0 4 3 9 5 9 1 0 1-.500 2-.500s1 .500 2 .500c2 0 5-5 5-9 0-5-5-6-7-4zM12 8c0-3 1-5 4-5', calm: 'M12 20c-5-4-8-7-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 4-3 7-8 11z', pill: 'M8 21a5 5 0 0 1-4-8l8-8a5 5 0 0 1 7 7l-8 8a5 5 0 0 1-3 1zM8 9l7 7', check: 'M5 12l5 5 9-10',
};
const WORDS = { workout: 'Dumbbell', water: 'Water', protein: 'Cutlery', stretch: 'Person stretching', sleep: 'Moon', nodrink: 'No drinks', book: 'Book', walk: 'Person walking', fruit: 'Apple', calm: 'Heart', pill: 'Tablet', check: 'Tick' };
const art = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ART[k]}"/></svg>`;
const now = () => dayKey(Date.now()), trained = () => H.trainedDays(st().sessions), find = id => st().habits.find(h => h.id === +id);
const R = 54, C = 2 * Math.PI * R;
let shownDay = '', month = 0;

function words(h, k, tr) {
  const n = H.count(h, k, tr), s = H.stats(h, k, tr);
  if (h.goal > 1 && n < h.goal) return `${n} of ${h.goal}`;
  if (h.per < 7) { const w = H.inWeek(h, k, tr); return w < h.per || !s.streak ? `${w} of ${h.per} this week` : `${plural(s.streak, 'week')} in a row`; }
  return s.streak ? `${plural(s.streak, 'day')} in a row` : 'Start today';
}
const short = (h, k, tr) => { const s = H.stats(h, k, tr); return words(h, k, tr).includes(' of ') && !H.isDone(h, k, tr) && (h.goal > 1 || h.per < 7) ? words(h, k, tr).replace(' this week', '') : s.streak ? plural(s.streak, s.unit) : 'Not yet'; };
const ringBtn = h => `<button class="ring" data-do="htick" data-id="${h.id}"><svg viewBox="0 0 124 124" aria-hidden="true"><circle class="track" cx="62" cy="62" r="${R}"/><circle class="fill" cx="62" cy="62" r="${R}" transform="rotate(-90 62 62)"/></svg>${art(h.icon)}</button>`;
// Rings are updated in place, so they can fill smoothly.
function dress(li, h, k, tr) {
  const small = li.closest('.mini');
  const n = H.count(h, k, tr), full = n >= h.goal, b = $('.ring', li), text = small ? short(h, k, tr) : words(h, k, tr);
  li.classList.toggle('full', full); $('.fill', li).style.strokeDasharray = `${C * Math.min(1, n / h.goal)} ${C}`; $('.fill', li).style.opacity = n ? 1 : 0;
  $('.how', li).textContent = text;
  b.setAttribute('aria-label', `${h.name}: ${full ? 'done today' : h.goal > 1 ? `${n} of ${h.goal} today` : 'not done today'}`); b.setAttribute('aria-pressed', full);
}
function head() {
  const s = H.summary(st().habits, now(), trained());
  $('#hsum').textContent = !st().habits.length ? 'One day at a time' : !s.of ? 'Nothing left for this week' : s.open.length ? `${s.done.length} of ${s.of} done today` : 'All done today';
}
export function habits() {
  const l = st().habits; shownDay = now();
  if (!l.length && !st().breaks.length) return first();
  main.innerHTML = `<section class="court rings ${Math.ceil(l.length / 2) + Math.ceil(st().breaks.length / 2) > 3 ? 'small' : ''}"><div class="wrap"><div class="head"><div><h1>Habits</h1><p id="hsum"></p></div><button class="icon add" data-do="hnew" aria-label="Add a habit">${icon('plus')}</button></div>
    ${st().breaks.length && l.length ? '<h2 class="part">Building</h2>' : ''}<ul class="todo">${l.map(h => `<li data-id="${h.id}">${ringBtn(h)}
      <button class="name" data-do="hopen" data-id="${h.id}"><b>${esc(h.name)}</b><span class="how"></span><span class="sr">Open calendar</span></button></li>`).join('')}</ul>
    ${l.length ? '<p class="tipline">Tap a ring to tick it, or a name to change it.</p>' : ''}${section()}</div></section>`;
  dressAll(); milestone();
}
function first() {
  main.innerHTML = `<section class="court"><div class="wrap" style="padding-block:28px"><h1>Habits</h1><p style="margin-top:10px;max-width:46ch">Pick a few to start with. Each gets a ring that fills when you tap it.</p></div></section>
  <form class="wrap" id="hstart"><section class="sec"><fieldset><legend>Your first habits</legend><div class="chips">${chips('h', H.IDEAS.map((x, i) => [i, x[0]]), [0, 1, 2, 3, 4, 5], 'checkbox')}</div></fieldset>
    <p class="soft small" style="margin:14px 0 20px;max-width:60ch">Finishing a workout in Rungs ticks Workout for you. You can change any habit later, or add your own.</p>
    <div class="row"><button class="btn solid" style="min-height:56px;font-size:18px">Start tracking</button><button type="button" class="btn" style="min-height:56px" data-do="hadd">Write my own</button></div><button type="button" class="link" style="margin-top:14px" data-do="badd">Or break a bad habit</button></section></form>`;
  $('#hstart').onsubmit = e => {
    e.preventDefault(); const t = Date.now(), pick = new FormData(e.target).getAll('h'); if (!pick.length) return toast('Tick at least one habit, or write your own.');
    st().habits = pick.map((i, n) => { const h = H.make(H.IDEAS[i], t + n); if (h.auto) h.per = cfg().goal; return h; }); save(); app.render();
  };
}
function put(h, k, n) {
  const was = h.log[k] || 0; H.set(h, k, n, Date.now()); save();
  return () => { const x = find(h.id); if (x) { H.set(x, k, was, Date.now()); save(); app.render(false); } };
}
/* ---------- one habit ---------- */
function detail(id) {
  const h = find(id); if (!h) return; const tr = trained(), k = now(), s = H.stats(h, k, tr), n = H.count(h, k, tr), M = new Date(); M.setDate(1); M.setMonth(M.getMonth() + month);
  const y = M.getFullYear(), m = M.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, len = new Date(y, m + 1, 0).getDate();
  sheet(h.name, `<p class="soft">${h.goal > 1 ? `${h.goal} times a day, ` : ''}${h.per === 7 ? (h.goal > 1 ? 'every day' : 'Every day') : `${plural(h.per, 'day')} a week`}${h.auto ? '. Workouts you save in Rungs tick it for you' : ''}.</p>
    <dl class="tiles three"><div><dt>In a row</dt><dd>${s.streak}</dd><dd class="soft small">${s.unit}${s.streak === 1 ? '' : 's'}</dd></div><div><dt>Best run</dt><dd>${s.best}</dd><dd class="soft small">${s.unit}${s.best === 1 ? '' : 's'}</dd></div><div><dt>Done</dt><dd>${s.total}</dd><dd class="soft small">${s.total === 1 ? 'day' : 'days'} in all</dd></div></dl>
    ${h.goal > 1 ? `<div class="set" style="border:0"><h3>Today</h3><div class="stepper"><button class="icon" id="hless" aria-label="One less" ${n ? '' : 'disabled'}>${icon('minus')}</button><span aria-live="polite">${n} of ${h.goal}</span><button class="icon" id="hmore" aria-label="One more" ${n < 99 ? '' : 'disabled'}>${icon('plus')}</button></div></div>` : ''}
    <div class="head" style="margin-top:14px"><h3>${M.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3><div class="stepper"><button class="icon" id="hprev" aria-label="Month before">${icon('left')}</button><button class="icon" id="hnext" aria-label="Month after" ${month >= 0 ? 'disabled' : ''}>${icon('right')}</button></div></div>
    <div class="month"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span>${'<i></i>'.repeat(lead)}${Array.from({ length: len }, (_, i) => { const d = new Date(y, m, i + 1), x = dayKey(d), c = H.count(h, x, tr), on = c >= h.goal, locked = h.auto && tr.has(x);
      return `<button data-day="${x}" class="${on ? 'on' : c ? 'part' : ''} ${x === k ? 'today' : ''}" ${x > k ? 'disabled' : ''} aria-pressed="${on}" aria-label="${niceDay(d)}: ${on ? 'done' : c ? `${c} of ${h.goal}` : 'not done'}${locked ? ', from your workout' : ''}">${i + 1}</button>`; }).join('')}</div>
    <p class="soft small" style="margin-top:10px">Forgot to tick a day? Tap it.</p>
    <div class="row" style="margin-top:16px"><button class="btn" id="hedit">Change habit</button><button class="btn bad" id="hdel">Delete</button></div>${canBreak(h) ? `<button class="link" data-do="bchange" data-id="${h.id}">Count days free instead of ticking</button>` : ''}`);
  const again = focus => { app.render(false); detail(id); if (focus) $(focus, dlg)?.focus(); };
  const go = d => { month = Math.min(0, month + d); detail(id); $(d < 0 ? '#hprev' : month ? '#hnext' : '#hprev').focus(); };
  $('#hprev').onclick = () => go(-1); $('#hnext').onclick = () => go(1);
  if (h.goal > 1) { $('#hless').onclick = () => { put(h, k, n - 1); again(n > 1 ? '#hless' : '#hmore'); }; $('#hmore').onclick = () => { put(h, k, n + 1); again('#hmore'); }; }
  $('.month', dlg).onclick = e => { const x = e.target.closest('[data-day]')?.dataset.day; if (!x) return; if (h.auto && tr.has(x)) return toast('A saved workout ticks this day.'); put(h, x, H.isDone(h, x, tr) ? 0 : h.goal); again(`[data-day="${x}"]`); };
  $('#hedit').onclick = () => form(h);
  $('#hdel').onclick = () => {
    const at = st().habits.indexOf(h); st().habits = st().habits.filter(x => x !== h); st().habitsGone = [...st().habitsGone, h.id]; save(); dlg.close(); app.render();
    toast(`${h.name} deleted`, 'Undo', () => { const l = [...st().habits]; l.splice(at, 0, { ...h, id: Date.now() }); st().habits = l; save(); app.render(); }); // a new id, because the old one now counts as deleted everywhere
  };
}
function form(old) {
  if (!old && st().habits.length >= H.MAX) return toast(`${H.MAX} habits is the most Rungs can hold. Delete one first.`);
  const h = old || { name: '', icon: 'check', goal: 1, per: 7 };
  sheet(old ? 'Change habit' : 'Add a habit', `<form id="hf" style="margin-top:12px"><label class="f">Name<input type="text" name="name" maxlength="40" required autocomplete="off" value="${esc(h.name)}"></label>
    <fieldset><legend>Picture</legend><div class="chips pics">${H.ICONS.map(k => `<label><input type="radio" name="icon" value="${k}" aria-label="${WORDS[k]}" ${k === h.icon ? 'checked' : ''}><span>${art(k)}</span></label>`).join('')}</div></fieldset>
    <div class="row two-in"><label class="f">Times a day<select name="goal">${options(Array.from({ length: 20 }, (_, i) => [i + 1, i ? `${i + 1} times` : 'Once']), h.goal)}</select></label>
    <label class="f">How often<select name="per">${options([[7, 'Every day'], ...[6, 5, 4, 3, 2, 1].map(n => [n, `${plural(n, 'day')} a week`])], h.per)}</select></label></div>
    <label class="check"><input type="checkbox" name="auto" ${h.auto ? 'checked' : ''}> Tick it when I finish a workout</label><div class="row"><button class="btn solid">${old ? 'Save' : 'Add habit'}</button></div></form>`);
  $('#hf').onsubmit = e => {
    e.preventDefault(); const f = e.target, name = f.elements.name.value.trim(); if (!name) return f.elements.name.focus();
    const x = { ...H.retarget(old || { id: Date.now(), goal: 1, log: {}, at: {} }, +f.elements.goal.value, now()), name, icon: f.elements.icon.value, per: +f.elements.per.value }; if (f.elements.auto.checked) x.auto = 'workout'; else delete x.auto;
    st().habits = old ? st().habits.map(o => (o.id === old.id ? x : o)) : [...st().habits, x]; save(); dlg.close(); app.render(false); toast(old ? 'Habit saved' : `${name} added`);
  };
}
Object.assign(act, {
  hadd: () => form(), hopen: b => { month = 0; detail(b.dataset.id); },
  htick: b => {
    const h = find(b.dataset.id), k = now(), tr = trained(); if (!h) return; if (k !== shownDay) return app.render(false); // midnight passed: show the new day first
    if (h.auto && tr.has(k)) return toast('Today’s workout ticked this for you.');
    const n = H.count(h, k, tr), full = n >= h.goal, undo = put(h, k, full ? 0 : n + 1);
    if (cfg().vibrate) navigator.vibrate?.(15);
    dress(b.closest('li'), h, k, tr); head();
    const s = H.summary(st().habits, k, tr);
    if (!full && s.done.length > 1 && !s.open.length) return setTimeout(() => allClosed(k, niceDay(Date.now()), s.done.map(x => { const q = H.stats(x, k, tr); return [x.name, plural(q.streak || 1, q.unit)]; })), 450);
    if (full && h.goal > 1) toast(`${h.name} cleared for today`, 'Undo', undo);
  },
});
// Left open overnight, the rings start the new day empty.
document.addEventListener('visibilitychange', () => { if (!document.hidden && /^#?(habits|today)?$/.test(location.hash) && shownDay && shownDay !== now() && !dlg.open) app.render(false); });
// The rings on the Today screen: the same rings, small, in a row that scrolls sideways.
export function row() {
  const l = st().habits; shownDay = now();
  if (!l.length && !st().breaks.length) return `<a class="promo" href="#habits"><strong>Add your habits</strong><span>Water, sleep, protein, or anything you like</span>${icon('right')}</a>`;
  const open = [...l].sort((a, b) => H.isDone(a, shownDay, trained()) - H.isDone(b, shownDay, trained()));
  return `<section class="mini"><div class="head"><h2>Habits</h2><a class="link" href="#habits" id="hsum"></a></div><ul class="rings">${open.map(h => `<li data-id="${h.id}">${ringBtn(h)}<span class="name" aria-hidden="true">${esc(h.name)}</span><span class="how"></span></li>`).join('')}${small()}</ul></section>`;
}
export function dressAll() { const tr = trained(); for (const li of main.querySelectorAll('.rings li[data-id]')) dress(li, find(li.dataset.id), shownDay, tr); if ($('#hsum')) head(); }
