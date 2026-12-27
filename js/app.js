import { EXERCISES, BY_ID, GROUPS, WARMUP, PLACEMENT, isVariant } from './exercises.js';
import * as L from './logic.js';
import * as S from './store.js';
import { figure, animate } from './figure.js';

const $ = (q, r = document) => r.querySelector(q);
const main = $('#main'), dlg = $('#dlg');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const st = () => S.state, cfg = () => S.state.settings;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const unit = e => (e.hold ? 'seconds' : 'reps') + (e.side ? ' each side' : '');
const range = e => `${e.lo} to ${e.hi} ${unit(e)}`;
const niceDay = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', ...(new Date(t).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
const I = {
  today: '<path d="M4 12h2M18 12h2M7 7v10M17 7v10M7 12h10"/>', moves: '<path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10"/>',
  progress: '<path d="M4 19h16M6 15l4-5 3 3 5-7"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  swap: '<path d="M4 9h14l-3-3M20 15H6l3 3"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const LINES = '<svg class="lines" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M520 -10V410"/><circle cx="520" cy="200" r="120"/><path d="M-10 60H810M-10 350H810"/></svg>';

let toastT;
function toast(msg, act, fn) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button class="link">${esc(act)}</button>` : ''}`;
  if (act) $('button', t).onclick = () => { t.classList.remove('on'); fn(); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), act ? 7000 : 3500);
}
function save() { S.save(); if (S.saveFailed) toast('This browser is blocking saved data, so this won’t be kept.'); }

/* ---------- today ---------- */
let plan = null, pick = null, seed = 0;
function makePlan() {
  const s = cfg();
  pick ??= L.suggest(st().sessions, s);
  plan = L.generate({ focus: pick, minutes: s.minutes, levels: st().levels, settings: s, sessions: st().sessions, seed: st().sessions.length + seed });
}
const chips = (name, opts, val) => opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${String(v) === String(val) ? 'checked' : ''}><span>${t}</span></label>`).join('');

function today() {
  if (!st().setup) return setup();
  if (!plan) makePlan();
  const now = Date.now(), wk = L.weekStart(now), done = L.daysIn(st().sessions, wk, now + 1), goal = cfg().goal;
  const did = st().sessions.some(x => L.dayKey(x.start) === L.dayKey(now)), act = st().active;
  main.innerHTML = `
  <section class="court">${LINES}<div class="wrap hero">
    <div><h1>${act ? 'Workout in progress' : `${L.FOCUS[plan.focus]}, about ${L.estimate(plan)} minutes`}</h1>
      <p style="margin-top:10px">${act ? `You’ve logged ${plural(act.log.length, 'set')}. Pick up where you left off.` : did ? 'You’ve already trained today. Rest is fine too.' : `${plural(done, 'day')} trained this week, out of a goal of ${goal}.`}</p>
      <button class="btn go" data-do="${act ? 'resume' : 'start'}">${act ? 'Resume workout' : 'Start workout'}</button>
      ${act ? '<button class="link" data-do="discard">Discard it</button>' : '<a class="link" style="display:inline-block;margin-left:12px" href="#review">Daily review</a>'}</div>
    ${figure(plan.items[0].id, { move: true, label: BY_ID[plan.items[0].id].name })}
  </div></section>
  ${act ? '' : `<div class="wrap"><form class="sec opts" id="opts">
    <fieldset><legend>Train</legend><div class="chips">${chips('focus', Object.entries(L.FOCUS), plan.focus)}</div></fieldset>
    <fieldset><legend>Time</legend><div class="chips">${chips('minutes', [15, 30, 45].map(m => [m, `${m} min`]), cfg().minutes)}</div></fieldset></form>
  <section class="sec" style="padding-top:0"><div class="head"><h2>Your workout</h2><button class="link" data-do="shuffle">Shuffle extras</button></div>
    <ol class="plan">${plan.items.map((it, i) => { const e = BY_ID[it.id]; return `<li><a href="#move-${e.id}" tabindex="-1" aria-hidden="true">${figure(e.id)}</a>
      <div><h3><a href="#move-${e.id}">${e.name}</a></h3><p class="dose">${it.sets} × ${it.target} <span class="soft" style="font-weight:400">${unit(e)}</span></p></div>
      <button class="icon" data-do="swap" data-i="${i}" aria-label="Swap ${e.name}" title="Swap">${icon('swap')}</button></li>`; }).join('')}</ol>
    <p class="soft small" style="margin-top:14px">You’ll alternate between two exercises at a time, with ${plan.rest} seconds of rest after each set.</p></section></div>`}`;
  const f = $('#opts');
  if (f) f.onchange = e => {
    if (e.target.name === 'focus') pick = e.target.value; else { cfg().minutes = +e.target.value; save(); }
    const id = [e.target.name, e.target.value]; makePlan(); render(false);
    $(`input[name=${id[0]}][value="${id[1]}"]`)?.focus();
  };
}
function swapItem(i) {
  const it = plan.items[i], e = BY_ID[it.id], used = plan.items.map(x => x.id);
  const opts = EXERCISES.filter(x => x.group === e.group && L.usable(x, cfg()) && (x.id === e.id || !used.includes(x.id)));
  dlg.innerHTML = `<div class="head"><h2>Swap ${esc(e.name)}</h2><button class="icon" data-do="close" aria-label="Close">${icon('close')}</button></div>
    <ul class="plan" style="display:block;margin-top:12px">${opts.map(x => `<li>${figure(x.id)}<div><h3>${x.name}</h3><p class="soft small">${range(x)}</p></div>${x.id === e.id ? '<span class="soft small">Current</span>' : `<button class="btn" data-pick="${x.id}" aria-label="Use ${x.name}">Use</button>`}</li>`).join('')}</ul>`;
  dlg.onclick = ev => { const b = ev.target.closest('[data-pick]'); if (!b) return; plan.items[i] = { id: b.dataset.pick, sets: it.sets, target: L.target(b.dataset.pick, st().sessions) }; dlg.close(); render(false); };
  dlg.showModal();
}

/* ---------- first run / placement ---------- */
function setup() {
  const s = cfg(), g = L.activeGroups(s);
  main.innerHTML = `<section class="court">${LINES}<div class="wrap hero"><div><h1>Find your starting rung</h1><p style="margin-top:10px">Answer from your last honest try. You can move up or down at any time.</p></div>${figure('pushup', { move: true })}</div></section>
  <form class="wrap" id="place"><section class="sec" style="display:grid;gap:26px">
    <fieldset><legend>Do you have a pull-up bar?</legend><div class="chips">${chips('bar', [[1, 'Yes'], [0, 'No, floor and furniture only']], s.bar ? 1 : 0)}</div></fieldset>
    ${g.map(k => { const p = PLACEMENT[k], cur = Math.max(0, p.a.findIndex(a => a[1] === st().levels[k])); return `<fieldset><legend>${p.q}</legend><div class="chips">${chips(k, p.a.map((a, i) => [i, a[0]]), cur)}</div></fieldset>`; }).join('')}
    <fieldset><legend>Days a week you want to train</legend><div class="chips">${chips('goal', [2, 3, 4, 5, 6].map(n => [n, n]), s.goal)}</div></fieldset>
    <div><button class="btn solid" style="min-height:56px;font-size:18px">Build my first workout</button><p class="soft small" style="margin-top:12px;max-width:60ch">Stop any exercise that causes sharp pain. If you have an injury or a heart condition, check with a doctor before you start.</p></div>
  </section></form>`;
  const f = $('#place'), read = () => { const d = new FormData(f); for (const k of g) st().levels[k] = PLACEMENT[k].a[+d.get(k)][1]; s.goal = +d.get('goal'); s.bar = d.get('bar') === '1'; };
  f.onchange = e => { if (e.target.name === 'bar') { read(); setup(); animate(); $(`input[name=bar]:checked`).focus(); } };
  f.onsubmit = e => { e.preventDefault(); read(); st().setup = true; plan = pick = null; save(); location.hash = '#today'; render(); };
}

/* ---------- moves ---------- */
let tab = 'push';
function moves() {
  const s = cfg(), lad = L.fullLadder(tab), cur = L.current(tab, st().levels, s), ci = lad.indexOf(cur), vs = EXERCISES.filter(e => e.group === tab && isVariant(e));
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Exercises</h1><nav class="tabs" style="margin-top:18px" aria-label="Movement">${Object.entries(GROUPS).map(([k, g]) => `<a href="#moves-${k}" ${k === tab ? 'aria-current="page"' : ''}>${g.name}</a>`).join('')}</nav>
    <p class="soft" style="margin-top:14px">${GROUPS[tab].muscles}. The hardest version is at the top.${tab === 'row' ? ' These replace pull-ups when you have no bar.' : ''}</p></section>
    <ol class="ladder" reversed>${[...lad].reverse().map(e => { const i = lad.indexOf(e); return `<li class="${i === ci ? 'now' : i > ci ? 'above' : ''}"><a href="#move-${e.id}">${figure(e.id)}<div>${i === ci ? '<span class="here">You are here</span>' : ''}<h3>${e.name}</h3><p class="soft small">${range(e)}${L.usable(e, s) ? '' : ' · needs a bar'}</p></div></a></li>`; }).join('')}</ol>
    ${vs.length ? `<section class="sec"><h2>Variations</h2><div class="cards">${vs.map(e => `<a href="#move-${e.id}">${figure(e.id)}<h3 style="margin-top:8px">${e.name}</h3><p class="soft small">${range(e)}</p></a>`).join('')}</div></section>` : ''}</div>`;
}
function move(id) {
  const e = BY_ID[id]; tab = e.group;
  const s = cfg(), v = isVariant(e), here = L.current(e.group, st().levels, s) === e, b = L.best(id, st().sessions), lad = L.fullLadder(e.group), i = lad.indexOf(e);
  main.innerHTML = `<section class="court">${LINES}<div class="wrap hero"><div><a class="link" style="display:inline-block" href="#moves-${e.group}">All ${GROUPS[e.group].name.toLowerCase()}</a><h1>${e.name}</h1>
    <p style="margin:10px 0 0">${v ? 'Variation' : `Rung ${i + 1} of ${lad.length}`} · 3 sets of ${range(e)}</p>
    <div class="row" style="margin-top:16px">${v ? '' : here ? '<span class="here" style="margin:0;font-size:15px;padding:6px 12px">Your current rung</span>' : L.usable(e, s) ? `<button class="btn go" style="margin:0" data-do="level" data-id="${id}">Make this my rung</button>` : '<span>Needs a pull-up bar</span>'}</div></div>
    ${figure(id, { move: true, label: `${e.name} from start to finish` })}</div></section>
  <div class="wrap"><section class="sec two"><div class="prose"><h2>How to do it</h2><p>${e.how}</p></div><div class="prose"><h2>Watch for</h2><p>${e.watch}</p>${b ? `<p><strong>Your best set: ${b} ${unit(e)}</strong></p>` : ''}</div></section>
  ${v ? '' : `<section class="sec row" style="padding-top:0">${lad[i - 1] ? `<a class="btn" style="text-decoration:none;color:inherit" href="#move-${lad[i - 1].id}">Easier: ${lad[i - 1].name}</a>` : ''}${lad[i + 1] ? `<a class="btn" style="text-decoration:none;color:inherit" href="#move-${lad[i + 1].id}">Harder: ${lad[i + 1].name}</a>` : ''}</section>`}</div>`;
}

/* ---------- workout player ---------- */
// active = {start, focus, items, rest, log:[{i,n}], phase, until, dur, value}
let tickT, ac, lock;
const steps = a => L.order(a.items);
const curStep = a => steps(a)[a.log.length];
function begin() {
  st().active = { start: Date.now(), focus: plan.focus, items: structuredClone(plan.items), rest: plan.rest, log: [], phase: 'warm', until: 0, dur: 0 };
  save(); wake(); location.hash = '#workout';
}
function wake() { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && location.hash === '#workout' && st().active) wake(); });
function beep(f = 880, d = .16) {
  if (!cfg().sound || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
function player() {
  const a = st().active; clearInterval(tickT);
  if (!a) { location.replace('#today'); return; }
  document.body.classList.add('playing');
  const all = steps(a), k = curStep(a);
  if (!k) return finish();
  const it = a.items[k.i], e = BY_ID[it.id], n = a.log.length;
  const head = `<div class="top"><button class="icon" style="color:#fff" data-do="leave" aria-label="Pause and leave">${icon('close')}</button><div class="bar" role="img" aria-label="${n} of ${all.length} sets done">${all.map((_, i) => `<i class="${i < n ? 'd' : i === n ? 'c' : ''}"></i>`).join('')}</div></div>`;
  let b;
  if (a.phase === 'warm') b = `<h1>Warm up first</h1><ul class="warm">${WARMUP.map(w => `<li><b>${w[0]}</b><span>${w[1]}</span></li>`).join('')}</ul><button class="btn go" data-do="warmed">I’m warm, start</button>`;
  else if (a.phase === 'rest') b = `<p>Rest</p><div class="big clock" id="clock" role="timer"></div><div class="drain"><i id="drain"></i></div>
    <div class="row"><button class="btn" data-do="more">Add 15 seconds</button><button class="btn go" style="margin:0" data-do="skip">Start next set</button></div>
    <div class="nextup">${figure(e.id)}<div><p class="small">Next</p><h3>${e.name}</h3><p>Set ${k.s + 1} of ${it.sets}, ${it.target} ${unit(e)}</p></div></div><button class="link" data-do="undo">Undo last set</button>`;
  else {
    a.value ??= it.target;
    b = `${figure(e.id, { move: true, label: e.name })}<div><h1>${e.name}</h1><p style="margin-top:6px">Set ${k.s + 1} of ${it.sets}. Aim for ${it.target} ${unit(e)}.</p></div>
    ${a.phase === 'hold' ? `<div class="big clock" id="clock" role="timer">0</div><button class="btn go" data-do="stophold">Stop and log</button>` : `
    <div class="count"><button data-do="less" aria-label="One less">−</button><output class="big" id="val" aria-live="polite">${a.value}</output><button data-do="plus" aria-label="One more">+</button></div>
    ${e.hold ? `<div class="row" style="justify-content:center"><button class="btn go" style="margin:0" data-do="hold">Start timer</button><button class="btn" data-do="log">Log <span id="lv">${a.value}</span> seconds</button></div>` : `<button class="btn go" data-do="log">Log <span id="lv">${a.value}</span> reps</button>`}
    <p class="small">${e.how}</p>
    <div class="row" style="justify-content:center">${[-1, 1].map(d => { const o = L.neighbour(e.id, d, cfg()); return o && !a.items.some(x => x.id === o.id) && !a.log.some(l => l.i === k.i) ? `<button class="link" data-do="tune" data-id="${o.id}">${d < 0 ? 'Too hard' : 'Too easy'}: ${o.name.toLowerCase()}</button>` : ''; }).join('')}${n ? '<button class="link" data-do="undo">Undo last set</button><button class="link" data-do="end">Finish early</button>' : ''}</div>`}`;
  }
  main.innerHTML = `<section class="court"><div class="wrap play">${head}<div class="stage">${b}</div></div></section>`;
  if (a.phase === 'rest') { tickRest(a); tickT = setInterval(() => tickRest(a), 200); }
  if (a.phase === 'hold') tickT = setInterval(() => tickHold(a, it), 200);
  animate();
}
let lastSec;
function tickRest(a) {
  const left = Math.ceil((a.until - Date.now()) / 1000);
  if (left <= 0) { clearInterval(tickT); beep(1180, .4); navigator.vibrate?.(300); a.phase = 'set'; save(); return player(); }
  $('#clock').textContent = left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : left;
  $('#drain').style.width = Math.min(100, (left / a.dur) * 100) + '%';
  if (left !== lastSec && left <= 3) beep(660); lastSec = left;
}
function tickHold(a, it) {
  const s = Math.floor((Date.now() - a.until) / 1000); $('#clock').textContent = s;
  if (s !== lastSec && s === it.target) { beep(1180, .4); navigator.vibrate?.(300); } lastSec = s;
}
function logSet(n) {
  const a = st().active, k = curStep(a);
  if (n > 0) a.log.push({ i: k.i, n }); else return toast('Log at least 1, or finish early.');
  delete a.value;
  if (curStep(a)) { a.phase = 'rest'; a.dur = a.rest; a.until = Date.now() + a.rest * 1000; } else a.phase = 'set';
  save(); player();
}
function finish() {
  const a = st().active; clearInterval(tickT); lock?.release().catch(() => {});
  const ex = a.items.map((it, i) => ({ id: it.id, sets: a.log.filter(l => l.i === i).map(l => l.n) })).filter(e => e.sets.length);
  if (!ex.length) { st().active = null; save(); location.hash = '#today'; return; }
  const before = st().sessions, end = Date.now();
  const recs = ex.filter(e => { const o = L.best(e.id, before); return o && Math.max(...e.sets) > o; });
  // Only suggest moving up from the rung the person is actually on.
  const ups = ex.filter(e => L.ready(e) && st().levels[BY_ID[e.id].group] === e.id).map(e => [BY_ID[e.id], L.neighbour(e.id, 1, cfg())]).filter(u => u[1]);
  const ses = { id: end, start: a.start, end, focus: a.focus, ex, note: '' };
  st().sessions = [...before, ses].sort((x, y) => x.start - y.start); st().active = null; plan = pick = null; seed = 0; save();
  main.innerHTML = `<section class="court">${LINES}<div class="wrap" style="padding-block:max(32px,env(safe-area-inset-top)) 32px"><h1>Workout saved</h1>
    <dl class="stats" style="padding-bottom:0"><div><dt>minutes</dt><dd class="big">${Math.max(1, Math.round((end - a.start) / 6e4))}</dd></div><div><dt>sets</dt><dd class="big">${a.log.length}</dd></div><div><dt>${recs.length === 1 ? 'new best' : 'new bests'}</dt><dd class="big">${recs.length}</dd></div></dl></div></section>
  <div class="wrap">${ups.length ? `<section class="sec" style="padding-bottom:0"><h2>Ready to move up</h2>${ups.map(([o, u]) => `<div class="set"><div><h3>${u.name}</h3><p class="soft small">You hit the top of the range on every set of ${o.name.toLowerCase()}.</p></div><button class="btn solid" data-do="up" data-id="${u.id}">Move up</button></div>`).join('')}</section>` : ''}
  <section class="sec"><ul class="log"><li>${exList(ses)}</li></ul><label class="f" style="margin-top:16px">Note (optional)<textarea id="note" rows="2" maxlength="500" placeholder="How did it feel?"></textarea></label>
  <div class="row" style="margin-top:18px"><a class="btn solid" style="text-decoration:none" href="#today">Done</a><a class="btn" style="text-decoration:none;color:inherit" href="#review">See today’s review</a></div></section></div>`;
  $('#note').oninput = e => { ses.note = e.target.value; save(); };
  scrollTo(0, 0);
}
const exList = x => `<ul>${x.ex.map(e => `<li><span>${BY_ID[e.id].name}</span><b>${e.sets.join(', ')}${BY_ID[e.id].hold ? ' s' : ''}</b></li>`).join('')}</ul>`;

/* ---------- progress ---------- */
let chartId = null, shown = 10;
function progress() {
  const ss = st().sessions, now = Date.now(), s = cfg(), wk = L.weekStart(now);
  const weeks = 16, first = new Date(wk); first.setDate(first.getDate() - 7 * (weeks - 1));
  const on = new Set(ss.map(x => L.dayKey(x.start)));
  const cells = Array.from({ length: weeks * 7 }, (_, i) => { const d = new Date(first); d.setDate(d.getDate() + i); const k = L.dayKey(d); return `<i class="${on.has(k) ? 'on' : ''} ${k === L.dayKey(now) ? 'today' : ''} ${d > now ? 'fut' : ''}" title="${niceDay(d)}${on.has(k) ? ': trained' : ''}"></i>`; }).join('');
  const used = EXERCISES.filter(e => ss.some(x => x.ex.some(y => y.id === e.id)));
  if (!used.some(e => e.id === chartId)) chartId = [...used].sort((a, b) => ss.filter(x => x.ex.some(y => y.id === b.id)).length - ss.filter(x => x.ex.some(y => y.id === a.id)).length)[0]?.id;
  main.innerHTML = `<section class="court"><div class="wrap"><h1 style="padding-top:28px">Progress</h1><dl class="stats">
    <div><dt>of ${goalText(s.goal)} this week</dt><dd class="big">${L.daysIn(ss, wk, now + 1)}</dd></div><div><dt>weeks on goal in a row</dt><dd class="big">${L.weekStreak(ss, s.goal, now)}</dd></div><div><dt>workouts in total</dt><dd class="big">${ss.length}</dd></div></dl><p style="padding-bottom:24px"><a class="btn" style="display:inline-block;text-decoration:none" href="#review">Daily review and weekly summary</a></p></div></section>
  <div class="wrap"><section class="sec two"><div><h2 style="margin-bottom:14px">Last 16 weeks</h2><div class="cal" role="img" aria-label="${on.size} training days recorded">${cells}</div></div>
    <div><h2 style="margin-bottom:8px">Your ladders</h2><ul class="climb">${L.activeGroups(s).map(g => { const lad = L.fullLadder(g), c = L.current(g, st().levels, s), i = lad.indexOf(c); return `<li><div class="head"><h3><a href="#moves-${g}" style="color:inherit">${GROUPS[g].name}</a></h3><span class="small">${c.name}, ${i + 1} of ${lad.length}</span></div><div class="track">${lad.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div></li>`; }).join('')}</ul></div></section>
  ${used.length ? `<section class="sec" style="padding-top:0"><div class="head"><h2>Best set per workout</h2><select id="which" aria-label="Exercise">${used.map(e => `<option value="${e.id}" ${e.id === chartId ? 'selected' : ''}>${e.name}</option>`).join('')}</select></div><svg class="chart" id="chart"></svg></section>` : ''}
  <section class="sec" style="padding-top:0"><div class="head"><h2>History</h2><button class="btn" data-do="add">Add a past workout</button></div>
  ${ss.length ? `<ul class="log">${[...ss].reverse().slice(0, shown).map(x => `<li><div class="head"><h3>${niceDay(x.start)} · ${L.FOCUS[x.focus]}</h3><button class="link" style="padding-block:0" data-do="edit" data-id="${x.id}" aria-label="Edit workout from ${niceDay(x.start)}">Edit</button></div>${exList(x)}${x.note ? `<p class="soft note">${esc(x.note)}</p>` : ''}</li>`).join('')}</ul>${ss.length > shown ? '<button class="btn" data-do="older">Show older</button>' : ''}` : '<div class="empty"><h3>No workouts yet</h3><p>Finish one and it shows up here with your sets, bests and streak.</p><a class="btn solid" style="text-decoration:none" href="#today">Go to today’s workout</a></div>'}</section></div>`;
  const w = $('#which'); if (w) { w.onchange = () => { chartId = w.value; draw(); }; ro.disconnect(); ro.observe($('#chart')); }
}
const goalText = g => `${g} ${g === 1 ? 'day' : 'days'}`;
const ro = new ResizeObserver(() => draw());
function draw() {
  const svg = $('#chart'); if (!svg || !chartId) return;
  const e = BY_ID[chartId], pts = st().sessions.flatMap(x => x.ex.filter(y => y.id === chartId).map(y => ({ t: x.start, v: Math.max(...y.sets) }))).slice(-30);
  const W = svg.clientWidth, H = 210, l = 34, r = 18, t = 24, b = 28, max = Math.max(e.hi, ...pts.map(p => p.v)) * 1.1;
  const X = i => (pts.length < 2 ? (l + W - r) / 2 : l + (i / (pts.length - 1)) * (W - l - r)), Y = v => t + (1 - v / max) * (H - t - b);
  const top = pts.reduce((m, p, i) => (p.v >= pts[m].v ? i : m), 0), anchor = i => (i === 0 && pts.length > 1 ? 'start' : i === pts.length - 1 && pts.length > 1 ? 'end' : 'middle');
  const d = p => new Date(p.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `${e.name}: best ${pts[top].v} ${unit(e)} over ${plural(pts.length, 'workout')}`);
  svg.innerHTML = `<path class="g" d="M${l} ${Y(0)}H${W - r}"/><path class="g goal" d="M${l} ${Y(e.hi)}H${W - r}"/><text x="${l - 6}" y="${Y(e.hi) + 4}" text-anchor="end">${e.hi}</text><text x="${l - 6}" y="${Y(0) + 4}" text-anchor="end">0</text>
    <path class="l" d="M${pts.map((p, i) => `${X(i)} ${Y(p.v)}`).join('L')}"/>${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4.5"><title>${d(p)}: ${p.v}</title></circle>`).join('')}
    <text class="t" x="${X(top)}" y="${Y(pts[top].v) - 11}" text-anchor="${anchor(top)}">${pts[top].v}</text><text x="${pts.length < 2 ? X(0) : l}" y="${H - 6}" text-anchor="${pts.length < 2 ? 'middle' : 'start'}">${d(pts[0])}</text>${pts.length > 1 ? `<text x="${W - r}" y="${H - 6}" text-anchor="end">${d(pts.at(-1))}</text>` : ''}`;
}
function editor(id) {
  const old = st().sessions.find(x => x.id === id);
  let rows = old ? structuredClone(old.ex) : [{ id: L.current('push', st().levels, cfg()).id, sets: [] }];
  dlg.onclick = null;
  dlg.innerHTML = `<form id="ed"><div class="head"><h2>${old ? 'Edit workout' : 'Add a past workout'}</h2><button type="button" class="icon" data-do="close" aria-label="Close">${icon('close')}</button></div>
    <label class="f">Date<input type="date" id="ed-date" required max="${L.dayKey(Date.now())}" value="${L.dayKey(old ? old.start : Date.now())}"></label><div id="rows" style="display:grid;gap:14px"></div>
    <label class="f">Add an exercise<select id="ed-add"><option value="">Choose…</option>${Object.entries(GROUPS).map(([g, G]) => `<optgroup label="${G.name}">${EXERCISES.filter(e => e.group === g).map(e => `<option value="${e.id}">${e.name}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label class="f">Note<textarea id="ed-note" rows="2" maxlength="500"></textarea></label>
    <div class="row"><button class="btn solid">Save</button>${old ? '<button type="button" class="btn bad" id="ed-del">Delete workout</button>' : ''}</div></form>`;
  $('#ed-note').value = old?.note || '';
  const read = () => { rows = rows.map((r, i) => ({ id: r.id, sets: [...dlg.querySelectorAll(`[data-r="${i}"]`)].map(x => Math.round(+x.value)) })); };
  const paint = () => { $('#rows').innerHTML = rows.map((r, i) => `<div class="ed"><div class="head"><h3>${BY_ID[r.id].name}</h3><button type="button" class="link" data-rm="${i}" aria-label="Remove ${BY_ID[r.id].name}">Remove</button></div><div class="row">${Array.from({ length: Math.max(3, r.sets.length + (r.sets.length < 10 ? 1 : 0)) }, (_, j) => `<input type="number" inputmode="numeric" min="0" max="9999" data-r="${i}" value="${r.sets[j] || ''}" aria-label="${BY_ID[r.id].name} set ${j + 1}, ${unit(BY_ID[r.id])}">`).join('')}</div></div>`).join(''); };
  paint();
  $('#ed-add').onchange = e => { if (!e.target.value) return; read(); rows.push({ id: e.target.value, sets: [] }); e.target.value = ''; paint(); };
  $('#rows').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { read(); rows.splice(+b.dataset.rm, 1); paint(); } };
  $('#ed').onsubmit = e => {
    e.preventDefault(); read();
    const ex = rows.map(r => ({ id: r.id, sets: r.sets.filter(n => n > 0) })).filter(r => r.sets.length);
    if (!ex.length) return toastIn('Enter at least one set.');
    const [y, m, d] = $('#ed-date').value.split('-').map(Number);
    const base = new Date(old ? old.start : Date.now()); base.setFullYear(y, m - 1, d); const start = base.getTime();
    const x = { id: old?.id ?? Date.now(), start, end: old ? start + (old.end - old.start) : start, focus: old?.focus ?? guess(ex), ex, note: $('#ed-note').value.trim() };
    st().sessions = [...st().sessions.filter(o => o !== old), x].sort((a, b) => a.start - b.start); plan = pick = null; save(); dlg.close(); render(false); toast('Workout saved');
  };
  const del = $('#ed-del');
  if (del) del.onclick = () => { st().sessions = st().sessions.filter(o => o !== old); plan = pick = null; save(); dlg.close(); render(false); toast('Workout deleted', 'Undo', () => { st().sessions = [...st().sessions, old].sort((a, b) => a.start - b.start); plan = pick = null; save(); render(false); }); };
  dlg.showModal();
}
const toastIn = m => { let p = $('#ed .err'); if (!p) { p = document.createElement('p'); p.className = 'err'; p.setAttribute('role', 'alert'); p.style.color = 'var(--bad)'; $('#ed').append(p); } p.textContent = m; };
const guess = ex => { const g = new Set(ex.map(e => (BY_ID[e.id].group === 'row' ? 'pull' : BY_ID[e.id].group))); return g.size === 1 ? [...g][0] : 'full'; };

/* ---------- daily review and weekly summary ---------- */
let back = 0; // weeks before this one
const amount = a => [a.reps && plural(a.reps, 'rep'), a.secs && `${a.secs} s held`].filter(Boolean).join(', ');
function reviewText() {
  const now = Date.now(), day = new Date(now).setHours(0, 0, 0, 0), wk = L.weekStart(now), t = L.totals(st().sessions, day, now + 1), w = L.totals(st().sessions, wk, now + 1), g = L.goals(st().sessions, wk, st().levels);
  const list = (x, goal) => Object.entries(L.AREAS).filter(([k]) => x[k].sets || (goal && (goal[k].reps || goal[k].secs))).map(([k, n]) => `${n}: ${amount(x[k]) || 'none yet'}${goal && amount(goal[k]) ? ` (goal ${amount(goal[k])})` : ''}`).join('\n');
  return `Rungs review, ${niceDay(now)}\n\nToday\n${list(t) || 'No workout logged'}\n\nThis week\n${list(w, g) || 'Nothing logged yet'}`;
}
function review() {
  const ss = st().sessions, now = Date.now(), day = new Date(now).setHours(0, 0, 0, 0), todays = ss.filter(x => x.start >= day), t = L.totals(ss, day, now + 1);
  const cur = L.weekStart(now), wk = L.shiftWeek(cur, -back), end = L.shiftWeek(wk, 1), w = L.totals(ss, wk, end), prev = L.totals(ss, L.shiftWeek(wk, -1), wk);
  const g = L.goals(ss, wk, back ? null : st().levels), trained = Object.values(w).some(a => a.sets);
  const next = !back && new Date(now).getDay() === 0 && trained ? L.goals(ss, end, st().levels) : null;
  const first = ss.length ? L.weekStart(ss[0].start) : cur, last = new Date(end); last.setDate(last.getDate() - 1);
  const mins = todays.reduce((m, x) => m + Math.round((x.end - x.start) / 6e4), 0);
  main.innerHTML = `<section class="court">${LINES}<div class="wrap" style="padding-block:28px"><h1>Today’s review</h1>
    <p style="margin-top:8px">${niceDay(now)}. ${todays.length ? `You trained${mins ? ` for ${plural(mins, 'minute')}` : ''}.` : 'No workout logged today. A rest day counts too.'}</p>
    <dl class="stats four">${Object.entries(L.AREAS).map(([k, n]) => `<div><dt>${n}</dt><dd class="big">${t[k].reps || (t[k].secs ? `${t[k].secs}<small> s</small>` : 0)}</dd></div>`).join('')}</dl>
    <button class="btn" data-do="share">Send this review</button></div></section>
  <div class="wrap"><section class="sec"><div class="head"><h2>${back ? (back === 1 ? 'Last week' : 'Week') : 'This week'}</h2><div class="row"><button class="btn" data-do="wkback" ${wk <= first ? 'disabled' : ''}>Earlier</button><button class="btn" data-do="wknext" ${back ? '' : 'disabled'}>Later</button></div></div>
    <p class="soft">${niceDay(wk)} to ${niceDay(last)}, ${plural(L.daysIn(ss, wk, end), 'day')} trained</p>
    <ul class="climb" style="margin-top:12px">${Object.entries(L.AREAS).map(([k, n]) => {
      const a = w[k], q = g?.[k], u = q ? (q.reps ? 'reps' : 'secs') : null, pct = q?.[u] ? Math.min(100, Math.round((a[u] / q[u]) * 100)) : 0, d = a.reps - prev[k].reps;
      return `<li><div class="head"><h3>${n}</h3><b class="num">${amount(a) || '0 reps'}</b></div>${q?.[u] ? `<div class="meter" role="img" aria-label="${pct}% of goal"><i style="width:${pct}%"></i></div><p class="soft small">${a[u] >= q[u] ? 'Goal reached' : 'Goal'}: ${amount({ [u]: q[u] })}${q.moved ? '. Lower this week because you moved up a rung' : ''}${back && prev[k].reps && d ? `. ${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} reps than the week before` : ''}</p>` : ''}</li>`; }).join('')}</ul>
    ${g ? '' : '<p class="soft">Your first week sets the starting point. Goals begin the week after.</p>'}</section>
  ${next ? `<section class="sec" style="padding-top:0"><h2>Next week’s goals</h2><p class="soft">About 10% more than this week.</p><ul class="log" style="margin-top:8px"><li><ul>${Object.entries(L.AREAS).filter(([k]) => amount(next[k])).map(([k, n]) => `<li><span>${n}</span><b>${amount(next[k])}</b></li>`).join('')}</ul></li></ul></section>` : ''}
  <section class="sec" style="padding-top:0"><h2>Evening reminder</h2><p style="max-width:60ch">Add a daily event to Google Calendar. It notifies you each evening with a link to this page.</p>
    <div class="row" style="margin-top:14px"><label for="at">Time</label><input type="time" id="at" value="20:00"><a class="btn" id="cal" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">Add to Google Calendar</a></div></section></div>`;
  const link = () => {
    const d = L.dayKey(now).replaceAll('-', ''), [h, m] = ($('#at').value || '20:00').split(':').map(Number), at = n => `${d}T${String(Math.floor(n / 60)).padStart(2, '0')}${String(n % 60).padStart(2, '0')}00`, s = Math.min(h * 60 + m, 1429);
    $('#cal').href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: 'Rungs: daily workout review', details: `Open your review: ${location.href.split('#')[0]}#review`, dates: `${at(s)}/${at(s + 10)}`, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone, recur: 'RRULE:FREQ=DAILY' });
  };
  $('#at').oninput = link; link();
}

/* ---------- settings ---------- */
function settings() {
  const s = cfg();
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Settings</h1></section><form id="cfg">
    <div class="set"><label for="c-bar"><h3>I have a pull-up bar</h3><span class="soft small">Off swaps pull-ups for table and towel rows</span></label><input class="sw" type="checkbox" role="switch" id="c-bar" ${s.bar ? 'checked' : ''}></div>
    <div class="set"><label for="c-goal"><h3>Training days a week</h3><span class="soft small">Up to 3 suggests full body. 4 or more rotates push, pull and legs</span></label><select id="c-goal">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${n === s.goal ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="set"><label for="c-rest"><h3>Rest between sets</h3><span class="soft small">15-minute workouts rest 60 seconds at most</span></label><select id="c-rest">${[...new Set([30, 45, 60, 90, 120, 180, s.rest])].sort((a, b) => a - b).map(n => `<option value="${n}" ${n === s.rest ? 'selected' : ''}>${n} seconds</option>`).join('')}</select></div>
    <div class="set"><label for="c-sound"><h3>Timer sounds</h3></label><input class="sw" type="checkbox" role="switch" id="c-sound" ${s.sound ? 'checked' : ''}></div></form>
    <section class="sec"><h2>Your data</h2><p style="max-width:60ch">Workouts are saved in this browser, on this device only. Download a backup before you clear your browser or change phones.</p>
      <div class="row" style="margin-top:16px"><button class="btn" data-do="export">Download backup</button><button class="btn" data-do="import">Restore backup</button><input type="file" id="file" accept=".json,application/json" hidden></div>
      <div class="row" style="margin-top:14px"><button class="link" data-do="replace-levels">Redo the starting questions</button><button class="link" style="color:var(--bad)" data-do="wipe">Erase everything</button></div></section></div>`;
  $('#cfg').onchange = () => { s.bar = $('#c-bar').checked; s.sound = $('#c-sound').checked; s.goal = +$('#c-goal').value; s.rest = +$('#c-rest').value; plan = pick = null; save(); };
  $('#file').onchange = async e => {
    let c = null; try { c = L.clean(JSON.parse(await e.target.files[0].text()), S.DEFAULTS); } catch {}
    e.target.value = ''; if (!c) return toast('That file isn’t a Rungs backup.');
    confirmBox(`Restore ${plural(c.sessions.length, 'workout')}?`, 'This replaces what’s saved on this device.', 'Restore', () => { S.replace(c); plan = pick = null; render(); toast('Backup restored'); });
  };
}
function confirmBox(title, text, yes, fn) {
  dlg.innerHTML = `<h2>${esc(title)}</h2><p style="margin:12px 0 20px">${esc(text)}</p><div class="row"><button class="btn solid" id="yes">${esc(yes)}</button><button class="btn" data-do="close">Cancel</button></div>`;
  dlg.onclick = null; $('#yes').onclick = () => { dlg.close(); fn(); }; dlg.showModal();
}

/* ---------- actions ---------- */
const act = {
  start: begin, resume: () => { wake(); location.hash = '#workout'; }, leave: () => { location.hash = '#today'; },
  discard: () => confirmBox('Discard this workout?', 'The sets you logged in it will be lost.', 'Discard', () => { st().active = null; save(); render(); }),
  shuffle: () => { seed++; makePlan(); render(false); }, swap: b => swapItem(+b.dataset.i), close: () => dlg.close(),
  level: b => { const e = BY_ID[b.dataset.id]; st().levels[e.group] = e.id; plan = null; save(); render(false); toast(`${e.name} is now your rung`); },
  up: b => { const e = BY_ID[b.dataset.id]; st().levels[e.group] = e.id; plan = null; save(); b.textContent = 'Moved up'; b.disabled = true; },
  warmed: () => { wake(); st().active.phase = 'set'; save(); player(); },
  plus: () => bump(1), less: () => bump(-1), log: () => logSet(st().active.value),
  hold: () => { const a = st().active; a.phase = 'hold'; a.until = Date.now(); save(); player(); },
  stophold: () => { const a = st().active, n = Math.floor((Date.now() - a.until) / 1000); a.phase = 'set'; if (n < 1) { save(); return player(); } logSet(n); },
  more: () => { const a = st().active; a.until += 15000; a.dur += 15; save(); tickRest(a); }, skip: () => { st().active.phase = 'set'; save(); player(); },
  undo: () => { const a = st().active, l = a.log.pop(); a.phase = 'set'; a.value = l?.n; save(); player(); },
  tune: b => { const a = st().active, it = a.items[curStep(a).i]; it.id = b.dataset.id; it.target = L.target(it.id, st().sessions); delete a.value; save(); player(); },
  end: () => confirmBox('Finish here?', 'The sets you’ve done will be saved.', 'Finish', finish),
  wkback: () => { back++; render(false); }, wknext: () => { back = Math.max(0, back - 1); render(false); },
  share: async () => {
    const text = reviewText();
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Review copied. Paste it anywhere.'); } } catch (e) { if (e.name !== 'AbortError') toast('Couldn’t send the review from this browser.'); }
  },
  add: () => editor(), edit: b => editor(+b.dataset.id), older: () => { shown += 20; render(false); },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...st(), active: null }, null, 1)], { type: 'application/json' })); a.download = `rungs-backup-${L.dayKey(Date.now())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  import: () => $('#file').click(),
  'replace-levels': () => { st().setup = false; save(); location.hash = '#today'; },
  wipe: () => confirmBox('Erase everything?', 'All workouts, rungs and settings on this device will be deleted. This can’t be undone.', 'Erase', () => { S.reset(); plan = pick = null; location.hash = '#today'; render(); }),
};
function bump(d) { const a = st().active; a.value = Math.max(0, a.value + d); $('#val').textContent = $('#lv').textContent = a.value; save(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) act[b.dataset.do](b); });

/* ---------- routes ---------- */
function render(top = true) {
  clearInterval(tickT); ro.disconnect(); document.body.classList.remove('playing');
  const h = location.hash.slice(1) || 'today'; let sec = h.split('-')[0];
  if (h.startsWith('move-') && BY_ID[h.slice(5)]) move(h.slice(5));
  else if (sec === 'moves') { const g = h.slice(6); if (GROUPS[g]) tab = g; moves(); }
  else if (h === 'workout') player();
  else if (h === 'progress') progress();
  else if (h === 'review') { if (top) back = 0; review(); }
  else if (h === 'settings') settings();
  else { sec = 'today'; today(); }
  if (sec === 'move') sec = 'moves';
  if (sec === 'review') sec = 'progress';
  $('#nav').innerHTML = `<nav aria-label="Main"><span class="logo">Rungs</span>${[['today', 'Today'], ['moves', 'Exercises'], ['progress', 'Progress'], ['settings', 'Settings']].map(([k, t]) => `<a href="#${k}" ${k === sec ? 'aria-current="page"' : ''}>${icon(k)}${t}</a>`).join('')}</nav>`;
  if (top) scrollTo(0, 0);
  animate();
}
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); if (location.hash !== '#main') render(); });
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
