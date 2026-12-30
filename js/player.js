// The workout player: guided warm-up, sets and reps, timed modes, cool-down and the summary.
// active = { start, name, focus, src, mode, items, spec, rest, own, light, slot, stage, log, idle, pausedAt, ... }
// Sets use phase/until/dur/value. Timed stages use clock = { i, end }, and `did` for the seconds done in each segment.
import { BY_ID } from './exercises.js';
import * as L from './logic.js';
import * as T from './timers.js';
import { ours, isExtra } from './coach.js';
import { swapSheet } from './edit.js';
import * as S from './store.js';
import * as phone from './phone.js';
import { figure, animate } from './figure.js';
import { unlock, beep, buzz, say, hush, stayAwake } from './sound.js';
import { tally, count as tallyUp } from './lively.js';
import { confetti, shareBtn } from './party.js';
import { $, main, dlg, esc, st, cfg, plural, unit, icon, chips, clockText, toast, save, confirmBox, act, app } from './ui.js';

let tickT, lastSec, spoke;
const steps = a => L.order(a.items, a.own), curStep = a => steps(a)[a.log.length], isTimed = a => a.stage === 'warm' || a.stage === 'cool' || a.stage === 'cardio' || (a.stage === 'main' && a.mode !== 'sets');
const lower = s => s[0].toLowerCase() + s.slice(1);
export const dose = (a, it) => { const e = BY_ID[it.id]; return a.mode === 'sets' ? (it.per ? `${it.per.reduce((x, y) => x + y, 0)} ${unit(e)} in ${it.sets} sets` : `${it.sets} × ${it.target} ${unit(e)}`) : a.mode === 'emom' || a.mode === 'amrap' ? `${it.n} ${unit(e)}` : ''; };
const about = a => ({ circuit: () => `${plural(a.spec.rounds, 'round')}: ${a.spec.work} seconds on, ${a.spec.rest} off`, tabata: () => `${plural(a.spec.rounds, 'round')}: 20 seconds on, 10 off`, emom: () => `A new set every minute for ${a.spec.minutes} minutes`, amrap: () => `As many rounds as you can in ${a.spec.minutes} minutes`, sets: () => plural(steps(a).length, 'set') })[a.mode]();

export function start(w) {
  const go = () => { hush(); st().active = { start: Date.now(), mode: 'sets', rest: cfg().rest, log: [], stage: 'intro', phase: 'set', until: 0, dur: 0, idle: 0, pausedAt: 0, ...structuredClone(w) }; if (w.auto) { const a = st().active; unlock(); a.stage = useGuide(a) ? 'warm' : 'main'; if (isTimed(a)) T.startClock(a, T.timeline(a, cfg()), Date.now()); } save(); location.hash === '#workout' ? player() : location.hash = '#workout'; };
  if (st().active) confirmBox('Replace the workout in progress?', `${st().active.name || 'Your current workout'} isn’t finished. It will be discarded.`, 'Replace it', go); else go();
}
// On opening the app, a rest or a timer that is still running carries on. Anything else is paused at the last moment it was on screen.
export function wakeUp() { const a = st().active; if (!a) return; if (!a.stage) Object.assign(a, { stage: a.phase === 'warm' ? 'intro' : 'main', mode: 'sets', idle: 0, phase: a.phase === 'warm' ? 'set' : a.phase }); if (T.alive(a, cfg(), Date.now())) { armed = 1; history.replaceState(null, '', '#workout'); } else if (a.stage !== 'intro' && a.stage !== 'ask') T.pause(a, Math.min(Date.now(), S.seen.get() || Date.now())); save(); }
export function stopPlayer() { clearInterval(tickT); stayAwake(false); disarm(); }
// Alerts from the server, for when the phone puts this page to sleep. A rest is booked as it starts and called off just before
// it ends if the app is still on screen; everything else is booked on the way out. account.js does the sending.
let armed = 0;
const tell = events => dispatchEvent(new CustomEvent('rungs:timer', { detail: events }));
const disarm = () => { if (armed) { armed = 0; tell([]); } };
const arm = a => { const l = T.cues(a, cfg(), Date.now()); if (l.length) { armed = a.until || 1; tell(l); } else disarm(); };
const resting = a => a?.stage === 'main' && a.mode === 'sets' && a.phase === 'rest' && !a.pausedAt;
const hold = () => { const a = st().active; if (a && a.stage !== 'intro' && a.stage !== 'ask') { T.pause(a, Date.now()); save(); } hush(); };
addEventListener('pagehide', () => { if (st().active && !st().active.pausedAt) S.seen.set(Date.now()); });
document.addEventListener('visibilitychange', () => {
  const a = st().active;
  if (document.hidden) { if (a && !a.pausedAt && location.hash === '#workout') arm(a); return; }
  phone.clearAlerts(); if (!resting(a) || a.until - Date.now() < 5000) disarm();
  if (location.hash === '#workout' && st().active && !st().active.pausedAt && document.body.classList.contains('playing')) player();
});

const bar = (n, all, label) => `<div class="bar" role="img" aria-label="${label}">${all > 24 ? `<i class="fill"><b style="width:${(n / all) * 100}%"></b></i>` : Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'd' : i === n ? 'c' : ''}"></i>`).join('')}</div>`;
const page = (top, body, cls = '') => { main.innerHTML = `<section class="court${cls}"><div class="wrap play"><div class="top"><button class="icon" style="color:#fff" data-do="leave" aria-label="Pause and leave">${icon('close')}</button>${top}</div><div class="stage">${body}</div></div></section>`; animate(); };
const nextUp = (id, line) => `<div class="nextup">${figure(id)}<div><p class="small">Next</p><h3>${BY_ID[id].name}</h3><p>${line}</p></div></div>`;

export function player() {
  const a = st().active; clearInterval(tickT);
  if (!a) { if (!$('#feel')) location.replace('#today'); return; }
  document.body.classList.add('playing'); lastSec = null; S.seen.set(Date.now());
  if (resting(a)) { if (armed !== a.until && a.until - Date.now() > 5000) arm(a); } else if (!document.hidden) disarm();
  if (a.stage === 'intro') return intro(a);
  if (a.stage === 'ask') return askCool(a);
  stayAwake(true);
  if (a.pausedAt) return pausedView(a);
  if (isTimed(a)) return timed(a);
  if (!curStep(a)) return mainDone(a);
  setsView(a);
}
const useGuide = a => cfg().guide && a.focus !== 'mobility' && !a.short;
function intro(a) {
  page('', `<div><h1>${esc(a.name || 'Workout')}</h1><p style="margin-top:8px">${about(a)}</p></div>
    <ul class="warm">${a.items.map(it => `<li><b>${BY_ID[it.id].name}</b><span>${dose(a, it)}</span></li>`).join('')}</ul>
    ${useGuide(a) ? '<button class="btn go" data-do="warm">Start with warm-up</button><button class="btn" data-do="begin">Skip warm-up</button>' : '<button class="btn go" data-do="begin">Start</button>'}`);
}
function askCool(a) {
  page('', `<h1>Cool down?</h1><p>Five minutes of easy stretches</p><button class="btn go" data-do="cool">Start cool-down</button><button class="btn" data-do="finish">Save workout</button>`);
}
function enter(a, stage) {
  a.stage = stage; a.clock = null; a.phase = 'set'; spoke = null;
  if (isTimed(a)) T.startClock(a, T.timeline(a, cfg()), Date.now());
  save(); player();
}
function mainDone(a) { if (a.stage === 'main' && a.cardio && a.log.length) { beep(1180, .5); say('Sets done. Cardio to finish.'); return enter(a, 'cardio'); } if (useGuide(a) && T.results(a, cfg()).length) { a.stage = 'ask'; a.clock = null; save(); beep(1180, .5); say('Workout done. Well done.'); return player(); } finish(); }
const stageDone = a => (a.stage === 'warm' ? enter(a, 'main') : a.stage === 'main' || a.stage === 'cardio' ? mainDone(a) : finish());

function pausedView(a) {
  const segs = isTimed(a) && T.timeline(a, cfg()), g = segs && segs[Math.min(a.clock.i, segs.length - 1)], k = !segs && curStep(a);
  const id = segs ? T.roster(a, cfg())[g.i].id : a.items[(k || { i: a.items.length - 1 }).i].id;
  const leftMs = segs ? T.left(a, 0) : a.phase === 'rest' ? Math.max(0, a.until - a.pausedAt) : null;
  page('<strong>Paused</strong>', `<h1>${BY_ID[id].name}</h1>${figure(id)}
    <p>${leftMs !== null ? `${leftMs < 6e4 ? plural(Math.ceil(leftMs / 1000), 'second') : clockText(Math.ceil(leftMs / 1000))} left${a.phase === 'rest' && !segs ? ' of your rest' : ''}. ` : ''}${segs ? `Part ${a.clock.i + 1} of ${segs.length}` : `${a.log.length} of ${plural(steps(a).length, 'set')} logged`}.</p>
    <button class="btn go" data-do="unpause">Resume</button><div class="row"><button class="link" data-do="end">Finish and save</button><button class="link" data-do="discard">Discard</button></div>`);
}

/* ---------- timed stages ---------- */
function timed(a) {
  const segs = T.timeline(a, cfg());
  if (T.sync(a, segs, Date.now())) return stageDone(a);
  const items = T.roster(a, cfg()), live = a.stage === 'main' || a.stage === 'cardio', spec = a.stage === 'cardio' ? a.cardio.spec : a.spec, i = a.clock.i, g = segs[i], it = items[g.i], e = BY_ID[it.id], work = g.k === 'work', nxt = segs.slice(i + 1).find(x => x.k === 'work');
  const label = { ready: a.stage === 'cardio' ? 'Cardio' : live ? 'Get ready' : 'Next stretch', work: a.stage === 'warm' ? 'Warm-up' : a.stage === 'cool' ? 'Cool-down' : a.mode === 'emom' ? `Minute ${g.r + 1} of ${a.spec.minutes}` : `Round ${g.r + 1} of ${spec.rounds}`, rest: 'Rest', round: 'Rest between rounds', amrap: 'As many rounds as you can' }[g.k];
  const nl = nxt ? BY_ID[items[nxt.i].id] : null;
  page(bar(i, segs.length, `Part ${i + 1} of ${segs.length}`), `<p class="tag ${work || g.k === 'amrap' ? 'on' : ''}">${label}</p>
    ${g.k === 'amrap' ? `<div class="big clock" id="clock" role="timer"></div><ul class="rounds">${items.map(x => `<li>${figure(x.id, { move: true, plain: true })}<b>${x.n}${BY_ID[x.id].hold ? ' s' : ''}</b> ${BY_ID[x.id].name}</li>`).join('')}</ul><button class="btn go tap" data-do="round">Round done<span id="rc">${a.rounds || 0}</span></button>${a.rounds ? '<button class="link" data-do="unround">Undo round</button>' : ''}`
    : `${figure(e.id, { move: true, label: e.name })}<div><h1>${work ? '' : '<span class="small" style="display:block;font-weight:600">Next</span>'}${e.name}</h1><p>${a.mode === 'emom' && a.stage === 'main' ? `${it.n} ${unit(e)}, then rest` : e.side && work ? 'Swap sides at halfway' : live && e.id === 'skipping' && !cfg().kit.includes('rope') ? 'No rope? Make the same small jumps.' : ''}</p></div><div class="big clock" id="clock" role="timer"></div>${work && nl ? `<p>Next: ${nl.name}</p>` : work && live ? '<p>Last one</p>' : ''}`}
    <div class="drain"><i id="drain"></i></div>
    <div class="ctl"><button class="icon" data-do="back" aria-label="Back">${icon('left')}</button><button class="icon main" data-do="pause" aria-label="Pause">${icon('pause')}</button><button class="icon" data-do="next" aria-label="Skip">${icon('right')}</button></div>
    ${a.stage === 'main' ? '' : `<button class="link" data-do="skipstage">Skip the ${a.stage === 'warm' ? 'warm-up' : a.stage === 'cardio' ? 'cardio' : 'cool-down'}</button>`}`, live && (g.k === 'rest' || g.k === 'round') ? ' resting' : '');
  // Cues belong to the moment a part starts, so stay quiet if the phone woke up halfway through it.
  const fresh = g.dur - T.left(a, Date.now()) / 1000 < 1.5, key = `${a.start}${a.stage}${i}`;
  if (fresh && spoke !== key) {
    spoke = key;
    if (work) { beep(1180, .35); buzz(250); say(a.mode === 'emom' && a.stage === 'main' ? `${it.n} ${e.name}` : e.name); }
    else if (g.k === 'amrap') { beep(1180, .35); say(`Go. ${plural(a.spec.minutes, 'minute')}.`); } else { if (g.k !== 'ready') { beep(520, .35); buzz([120, 80, 120]); } say(`${g.k === 'ready' ? '' : 'Rest. '}Next, ${e.name}.`); }
  }
  const tick = () => {
    const now = Date.now(); S.seen.set(now);
    if (now >= a.clock.end) { clearInterval(tickT); const over = T.sync(a, segs, now); save(); return over ? stageDone(a) : player(); }
    const s = Math.ceil(T.left(a, now) / 1000); if (!$('#clock')) return clearInterval(tickT);
    $('#clock').textContent = clockText(s); $('#drain').style.width = (T.left(a, now) / g.dur / 10) + '%'; pour(T.left(a, now) / g.dur / 1000);
    if (s !== lastSec) {
      if (s <= 3 && lastSec) { beep(660); say(String(s)); }
      if (g.dur >= 20 && s === Math.floor(g.dur / 2) && lastSec && (work || g.k === 'amrap')) { beep(880); say(e.side && work ? 'Halfway. Swap sides.' : 'Halfway'); }
      lastSec = s;
    }
  };
  tick(); if (st().active === a && a.clock && a.clock.i === i) { clearInterval(tickT); tickT = setInterval(tick, 200); }
}

/* ---------- sets and reps ---------- */
function setsView(a) {
  const all = steps(a), k = curStep(a), it = a.items[k.i], e = BY_ID[it.id], n = a.log.length, goal = L.aim(it, k.s), last = it.max && k.s === it.sets - 1, sided = e.hold && e.side;
  let b;
  if (a.phase === 'rest') b = `<p class="tag">Rest</p><div class="big clock" id="clock" role="timer"></div><div class="drain"><i id="drain"></i></div>
    <div class="row"><button class="btn" data-do="more">+15 seconds</button><button class="btn go" style="margin:0" data-do="skip">Start next set</button></div>
    ${nextUp(e.id, `Set ${k.s + 1} of ${it.sets}, ${goal} ${unit(e)}`)}<div class="row"><button class="link" data-do="undo">Undo last set</button><button class="link" data-do="pause">Pause</button></div><div id="away"></div>`;
  else if (sided && a.phase === 'hold') b = `${figure(e.id, { move: true, label: e.name })}<div><p class="tag on" id="lbl"></p><h1 style="margin-top:10px">${e.name}</h1></div><div class="big clock" id="clock" role="timer"></div><div class="drain"><i id="drain"></i></div><button class="btn" data-do="stopside">Stop</button>`;
  else if (sided && a.side) b = `${figure(e.id, { move: true, label: e.name })}<div><h1>Switch sides</h1><p style="margin-top:6px">${e.name}, set ${k.s + 1} of ${it.sets}</p></div><div class="big clock">${a.side}</div><button class="btn go" data-do="hold">Start other side</button><button class="link" data-do="redo">Redo first side</button>`;
  else {
    a.value ??= goal;
    b = `${figure(e.id, { move: true, label: e.name })}<div><h1>${e.name}</h1><p style="margin-top:6px">Set ${k.s + 1} of ${it.sets}. ${last ? `As many as you can, at least ${goal}.` : ours(a.src) && a.src !== 'morning' && !it.per && !e.hold ? `Aim for ${goal} or more${e.side ? ' each side' : ''}.<br>Stop with 1 to 3 good reps left.` : `Aim for ${goal} ${unit(e)}.`}${it.load ? '<br>Wear a loaded backpack. Start light.' : ''}</p></div>
    ${a.phase === 'hold' ? `<div class="big clock" id="clock" role="timer">0</div><button class="btn go" data-do="stophold">Stop and log</button>` : `
    <div class="count"><button data-do="less" aria-label="One less">−</button><output class="big" id="val" aria-live="polite">${a.value}</output><button data-do="plus" aria-label="One more">+</button></div>
    ${e.hold ? `<div class="row" style="justify-content:center"><button class="btn go" style="margin:0" data-do="hold">${sided ? 'Start first side' : 'Start timer'}</button><button class="btn" data-do="log">Log <span id="lv">${a.value}</span> seconds</button></div>` : `<button class="btn go" data-do="log">Log <span id="lv">${a.value}</span> reps</button>`}
    ${k.s ? '' : `<p class="small soft">${e.how}</p>`}
    <div class="alts">${(ours(a.src) ? [-1] : [-1, 1]).map(d => { const o = L.neighbour(e.id, d, cfg()); return o && !a.items.some(x => x.id === o.id) && !a.log.some(l => l.i === k.i) ? `<button class="btn step" data-do="tune" data-id="${o.id}"><span>${d < 0 ? 'Easier' : 'Harder'}</span>${o.name}</button>` : ''; }).join('')}${ours(a.src) && !it.per && !a.log.some(l => l.i === k.i) ? '<button class="btn step" data-do="swapset"><span>Swap</span>Other exercises</button>' : ''}</div><div class="row">${n ? '<button class="link" data-do="undo">Undo last set</button><button class="link" data-do="end">Finish early</button>' : ''}</div>`}`;
  }
  page(bar(n, all.length, `${n} of ${all.length} sets done`), b, a.phase === 'rest' ? ' resting' : '');
  offerAlerts();
  const key = `${a.start}${n}${a.phase}${a.side || ''}`;
  if (spoke !== key) { spoke = key; if (a.phase === 'rest') { if (a.until - Date.now() > (a.dur - 1.5) * 1000) say(`Rest. Next, ${e.name}.`); } else if (a.phase === 'set') say(a.side ? 'Switch sides.' : `${e.name}. ${goal} ${e.hold ? 'seconds' : 'reps'}.`); }
  if (a.phase === 'rest') { tickRest(a); if (a.phase === 'rest') tickT = setInterval(() => tickRest(a), 200); }
  if (a.phase === 'hold') { const t = sided ? () => tickSide(a) : () => tickHold(a, goal); t(); if (a.phase === 'hold') { clearInterval(tickT); tickT = setInterval(t, 200); } }
}
// Someone resting is about to look at another app: the moment to offer alerts, once per phone.
function offerAlerts() {
  if ($('#away') && phone.able() && !phone.blocked() && matchMedia('(pointer:coarse)').matches) phone.current().then(on => { if (!on && $('#away')) $('#away').innerHTML = '<button class="link" data-do="alerts">Alert me when I switch apps</button>'; }).catch(() => {});
}
// While resting the whole screen is the timer: it empties from cobalt to black.
const pour = f => $('.resting')?.style.setProperty('--left', Math.max(0, Math.min(1, f)).toFixed(3));
function tickRest(a) {
  S.seen.set(Date.now()); const s = Math.ceil((a.until - Date.now()) / 1000);
  if (s <= 4 && !document.hidden) disarm();
  if (s <= 0) { clearInterval(tickT); beep(1180, .4); buzz(300); a.phase = 'set'; save(); return player(); }
  if (!$('#clock')) return clearInterval(tickT);
  $('#clock').textContent = clockText(s); $('#drain').style.width = Math.min(100, (s / a.dur) * 100) + '%'; pour((a.until - Date.now()) / a.dur / 1000);
  if (s !== lastSec && s <= 3 && lastSec) { beep(660); say(String(s)); } lastSec = s;
}
function tickHold(a, goal) {
  const s = Math.floor((Date.now() - a.until) / 1000); S.seen.set(Date.now()); if (!$('#clock')) return clearInterval(tickT); $('#clock').textContent = s;
  if (s !== lastSec) { if (goal >= 20 && s === Math.floor(goal / 2)) say('Halfway'); if (goal - s <= 3 && goal > s) { beep(660); say(String(goal - s)); } if (s === goal) { beep(1180, .4); buzz(300); say('Target reached'); } } lastSec = s;
}
// One side at a time: a few seconds to get into position, a countdown, then the other side waits for a tap.
const LEAD = 5;
function tickSide(a) {
  S.seen.set(Date.now()); if (!$('#clock')) return clearInterval(tickT);
  const goal = a.side || a.value, left = goal - (Date.now() - a.until) / 1000, lead = left > goal, s = Math.ceil(lead ? left - goal : left);
  if (left <= 0) { clearInterval(tickT); beep(1180, .4); buzz(300); return sideDone(a, goal); }
  $('#lbl').textContent = lead ? 'Get into position' : a.side ? 'Other side' : 'First side'; $('#clock').textContent = s; $('#drain').style.width = Math.min(100, (left / goal) * 100) + '%';
  const now = lead ? -s : s; if (now === lastSec) return;
  if (!lead && lastSec < 0) { beep(1180, .35); say('Go'); }
  else if (s <= 3 && lastSec) { beep(660); if (!lead) say(String(s)); }
  else if (!lead && goal >= 20 && s === Math.floor(goal / 2)) say('Halfway');
  lastSec = now;
}
// Both sides count the same, so the shorter one is what gets logged.
function sideDone(a, n) { a.phase = 'set'; if (a.side) return logSet(Math.min(n, a.side)); a.side = n; save(); player(); }
function logSet(n) {
  const a = st().active, k = curStep(a), it = a.items[k.i], e = BY_ID[it.id];
  if (!(n > 0)) return toast('Log at least 1, or finish early.');
  const old = Math.max(L.best(it.id, st().sessions), ...a.log.filter(l => l.i === k.i).map(l => l.n));
  a.log.push({ i: k.i, n }); delete a.value; delete a.side;
  const record = L.best(it.id, st().sessions) && n > old, next = curStep(a);
  if (next && !k.go) { a.phase = 'rest'; a.dur = it.rest ?? a.rest; a.until = Date.now() + a.dur * 1000; if (!a.dur) a.phase = 'set'; } else a.phase = 'set';
  save(); player();
  if (record) { toast(`New best: ${n} ${unit(e)}`); say(`New best! ${n}.`); }
}

/* ---------- summary ---------- */
export function finish() {
  const a = st().active, now = Date.now(); stopPlayer(); hush();
  const ex = T.results(a, cfg()); $('#toast').classList.remove('on');
  if (!ex.length) { st().active = null; save(); toast('Nothing logged, so nothing saved'); location.hash = '#today'; return; }
  const before = st().sessions, end = a.start + T.spent(a, now), count = ex.reduce((n, e) => n + e.sets.length, 0);
  const recs = ex.filter(e => { const o = L.best(e.id, before); return !e.by && o && Math.max(...e.sets) > o; });
  const top = e => `${Math.max(...e.sets)}${BY_ID[e.id].hold || e.by === 'sec' ? ' s' : ''}`;
  const ses = { id: now, start: a.start, end, focus: a.focus, ex, note: '', mode: a.mode, ...(a.name && { name: a.name }), ...(a.src && { src: a.src }), ...(a.rounds && { rounds: a.rounds }), ...(a.light && { light: true }) };
  st().sessions = [...before, ses].sort((x, y) => x.start - y.start); st().active = null; app.changed(); const extra = app.saved?.(ses, a) || '', run = app.streak?.() || 0; save();
  main.innerHTML = `<section class="court"><div class="wrap" style="padding-block:max(32px,env(safe-area-inset-top)) 32px">${recs.length ? `<p class="tag on" style="display:inline-block">New best${recs.length === 1 ? '' : 's'}</p><h1 style="margin-top:12px">${recs.length === 1 ? `${BY_ID[recs[0].id].name}: ${Math.max(...recs[0].sets)} ${unit(BY_ID[recs[0].id])}` : `${recs.length} records in one workout`}</h1>${recs.length === 1 ? '' : `<ul class="warm" style="margin-top:12px">${recs.map(e => `<li><b>${BY_ID[e.id].name}</b><span>${top(e)}</span></li>`).join('')}</ul>`}` : '<h1>Workout saved</h1>'}
    <dl class="stats" style="padding-bottom:0"><div><dt>${Math.round((end - a.start) / 6e4) === 1 ? 'minute' : 'minutes'}</dt><dd class="big">${tally(Math.round((end - a.start) / 6e4))}</dd></div><div><dt>${plural(a.rounds || count, a.rounds ? 'round' : 'set').replace(/^\S+ /, '')}</dt><dd class="big">${tally(a.rounds || count)}</dd></div>${recs.length || !run ? `<div><dt>${recs.length === 1 ? 'new best' : 'new bests'}</dt><dd class="big">${tally(recs.length)}</dd></div>` : `<div><dt>${run === 1 ? 'day' : 'days'} in a row</dt><dd class="big">${tally(run)}</dd></div>`}</dl></div></section>
  <div class="wrap"><section class="sec" style="padding-bottom:0"><form id="feel"><fieldset><legend>How did it feel?</legend><div class="chips">${chips('feel', Object.entries(L.FEEL), '')}</div></fieldset><p class="soft small" id="feelnote" role="status" style="margin-top:10px"></p></form></section>${extra}<div id="ups"></div>
  <section class="sec"><ul class="log"><li>${exList(ses)}</li></ul><label class="f" style="margin-top:16px">Note<textarea id="note" rows="2" maxlength="500"></textarea></label>
  <div class="row" style="margin-top:18px"><a class="btn solid" href="#today">Done</a>${shareBtn({ over: new Date(end).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }), title: recs.length ? 'New personal best' : ses.name || 'Workout done', big: recs.length === 1 ? Math.max(...recs[0].sets) : a.rounds || count, unit: recs.length === 1 ? `${unit(BY_ID[recs[0].id])}, ${BY_ID[recs[0].id].name.toLowerCase()}` : `${a.rounds ? 'rounds' : 'sets'} in ${plural(Math.max(1, Math.round((end - a.start) / 6e4)), 'minute')}`, rows: ex.map(e => [BY_ID[e.id].name, top(e)]) })}<a class="btn" href="#progress-week">This week</a></div></section></div>`;
  // Offer the next rung only from the rung the person is actually on.
  const ups = () => {
    const l = a.light || ours(a.src) || isExtra(a) ? [] : ex.filter(e => st().levels[BY_ID[e.id].group] === e.id && !e.by && (L.ready(e) || ses.feel === 'easy')).map(e => [BY_ID[e.id], L.neighbour(e.id, 1, cfg())]).filter(u => u[1]);
    $('#ups').innerHTML = l.length ? `<section class="sec" style="padding-bottom:0"><h2>Ready to move up</h2>${l.map(([o, u]) => `<div class="set"><div><h3>${u.name}</h3><p class="soft small">From ${lower(o.name)}</p></div><button class="btn solid" data-do="up" data-id="${u.id}">Move up</button></div>`).join('')}</section>` : '';
  };
  ups();
  $('#feel').onchange = e => { ses.feel = e.target.value; app.changed(); save(); ups(); $('#feelnote').textContent = a.src === 'morning' || isExtra(a) ? '' : ours(a.src) ? { easy: 'Next time goes up more.', right: 'Next time goes up a little.', hard: 'Next time stays where it is.' }[ses.feel] : a.mode === 'sets' ? { easy: $('#ups').innerHTML ? 'You can move up a rung.' : 'Next week’s targets go up.', right: 'Next week’s targets go up a little.', hard: 'Next week’s targets stay where they are.' }[ses.feel] : { easy: 'Next time this workout runs a little longer.', right: 'This workout stays the same length.', hard: 'Next time this workout eases off a little.' }[ses.feel]; };
  $('#note').oninput = e => { ses.note = e.target.value; save(); };
  tallyUp(); scrollTo(0, 0); if (!app.rankUp?.(ses) && (recs.length || /Earned today|Moved up/.test(extra))) confetti();
}
export const exList = x => (x.ex.length ? `<ul>${x.ex.map(e => `<li><span>${BY_ID[e.id].name}</span><b>${x.mode === 'amrap' ? `${e.sets.length} × ${e.sets[0]}` : e.sets.join(', ')}${BY_ID[e.id].hold || e.by === 'sec' ? ' s' : ''}</b></li>`).join('')}</ul>` : '');

const A = () => st().active, now = () => Date.now();
const bump = d => { const a = A(); a.value = Math.max(0, a.value + d); $('#val').textContent = $('#lv').textContent = a.value; save(); };
Object.assign(act, {
  warm: () => { unlock(); A().start = now(); enter(A(), 'warm'); }, begin: () => { unlock(); A().start = now(); enter(A(), 'main'); }, cool: () => { unlock(); enter(A(), 'cool'); }, finish: () => finish(),
  alerts: b => { b.disabled = true; dispatchEvent(new CustomEvent('rungs:alerts', { detail: (ok, why) => { b.disabled = false; toast(ok ? 'Alerts are on' : why); if (!ok) return; b.remove(); const a = A(); if (a && resting(a)) arm(a); } })); },
  leave: () => { hold(); location.hash = isExtra(A() || {}) ? '#challenges' : '#today'; }, pause: () => { hold(); player(); },
  unpause: () => { unlock(); T.resume(A(), now()); save(); player(); }, resume: () => { unlock(); T.resume(A(), now()); save(); location.hash = '#workout'; },
  next: () => { const a = A(), over = T.skip(a, T.timeline(a, cfg()), now()); save(); over ? stageDone(a) : player(); },
  back: () => { const a = A(); T.back(a, T.timeline(a, cfg()), now()); spoke = null; save(); player(); }, skipstage: () => stageDone(A()),
  round: () => { const a = A(); a.rounds = (a.rounds || 0) + 1; save(); beep(990, .12); buzz(60); if (a.rounds === 1) player(); else $('#rc').textContent = a.rounds; }, unround: () => { const a = A(); a.rounds = Math.max(0, a.rounds - 1); save(); player(); },
  discard: () => confirmBox('Discard this workout?', 'Logged sets will be lost.', 'Discard', () => { const old = A(); st().active = null; save(); toast('Workout discarded', 'Undo', () => { st().active = old; save(); app.render(); }); location.hash === '#today' ? app.render() : location.hash = '#today'; }),
  up: b => { const e = BY_ID[b.dataset.id]; st().levels[e.group] = e.id; app.changed(); save(); b.textContent = 'Moved up'; b.disabled = true; },
  plus: () => bump(1), less: () => bump(-1), log: () => logSet(A().value),
  hold: () => { const a = A(); unlock(); const e = BY_ID[a.items[curStep(a).i].id]; if (e.side && !(a.side || a.value > 0)) return toast('Set at least 1 second.'); a.phase = 'hold'; a.until = now() + (e.side ? LEAD * 1000 : 0); save(); player(); },
  stopside: () => { const a = A(), n = Math.floor((now() - a.until) / 1000); if (n < 1) { a.phase = 'set'; save(); return player(); } sideDone(a, n); }, redo: () => { const a = A(); delete a.side; save(); player(); },
  stophold: () => { const a = A(), n = Math.floor((now() - a.until) / 1000); a.phase = 'set'; if (n < 1) { save(); return player(); } logSet(n); },
  more: () => { const a = A(); a.until += 15000; a.dur += 15; save(); arm(a); tickRest(a); }, skip: () => { unlock(); A().phase = 'set'; save(); player(); },
  undo: () => { const a = A(), l = a.log.pop(); a.phase = 'set'; a.value = l?.n; delete a.side; save(); player(); },
  tune: b => { const a = A(), it = a.items[curStep(a).i]; it.id = b.dataset.id; delete it.per; it.target = L.target(it.id, st().sessions); delete a.value; spoke = null; save(); player(); },
  swapset: () => { const a = A(), it = a.items[curStep(a).i]; swapSheet(it, { avoid: a.items.map(x => x.id), done: to => {
    const i = a.items.indexOf(it);
    if (to) { if (to === it.was) delete it.was; else it.was ||= it.id; it.id = to; it.target = L.target(to, st().sessions); }
    else if (a.items.length > 1) { a.items.splice(i, 1); for (const l of a.log) if (l.i > i) l.i--; }
    delete a.value; spoke = null; save(); player(); } }); },
  end: () => confirmBox('Finish here?', 'Your sets so far will be saved.', 'Finish', finish),
});
