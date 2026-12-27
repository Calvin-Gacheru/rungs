// First-run questions, ending with a recommended program.
import { KIT } from './exercises.js';
import * as L from './logic.js';
import * as P from './plan.js';
import { P_BY_ID } from './programs.js';
import { AIMS, EXPERIENCE, place, recommend } from './start.js';
import { figure, animate } from './figure.js';
import { $, main, st, cfg, LINES, chips, plural, toast, save, app } from './ui.js';

export const SAFETY = 'Stop any exercise that causes sharp pain. If you have an injury or a heart condition, check with a doctor before you start.';
const ask = (k, t, u) => `<label class="f">${t}<input type="number" inputmode="numeric" min="0" max="${u === 'seconds' ? 3600 : 500}" name="${k}" placeholder="${u}"></label>`;
export function setup() {
  const s = cfg(), first = !st().sessions.length;
  main.innerHTML = `<section class="court">${LINES}<div class="wrap hero"><div><h1>Find your starting rung</h1><p style="margin-top:10px">A minute of questions, then a program that fits. You can change everything later.</p></div>${figure('pushup', { move: true })}</div></section>
  <form class="wrap" id="place" novalidate><section class="sec" style="display:grid;gap:26px">
    <fieldset><legend>What do you want most?</legend><div class="chips">${chips('aim', Object.entries(AIMS), 'lean')}</div></fieldset>
    <fieldset><legend>How often have you trained lately?</legend><div class="chips">${chips('exp', Object.entries(EXPERIENCE), first ? 'some' : 'regular')}</div></fieldset>
    <fieldset><legend>What do you have at home?</legend><div class="chips">${chips('kit', Object.entries(KIT), [...s.kit, ...(s.bar ? ['bar'] : [])], 'checkbox')}</div></fieldset>
    <fieldset><legend>Which days can you train?</legend><div class="chips">${chips('d', P.DAYS.map((d, i) => [i, d.slice(0, 3)]), s.days || L.spread(s.goal), 'checkbox')}</div></fieldset>
    <fieldset><legend>Time for a session</legend><div class="chips">${chips('minutes', [15, 30, 45].map(m => [m, `${m} min`]), s.minutes)}</div></fieldset>
    <fieldset><legend>Your best right now</legend><p class="soft small" style="margin-bottom:10px">Your last honest try. Leave any blank ${first ? 'if you don’t know' : 'to keep the rung you’re on'}.</p><div class="asks">${ask('push', 'Push-ups in a row', 'reps')}${ask('pull', 'Pull-ups in a row', 'reps')}${ask('squat', 'Squats in a row', 'reps')}${ask('plank', 'Longest plank', 'seconds')}</div></fieldset>
    <p class="note">${SAFETY}</p>
    <div class="finish"><p class="err" role="alert" style="color:var(--bad);margin-bottom:10px" hidden>Pick at least one training day.</p><div class="row"><button class="btn solid">See my program</button><button type="button" class="btn" data-do="nosetup">${first ? 'Skip' : 'Keep what I have'}</button></div></div>
  </section></form>`;
  // Data arriving from the account replaces these questions, unless someone has started answering them.
  $('#place').oninput = e => { e.currentTarget.dataset.touched = ''; keep(e.currentTarget); };
  $('#place').onsubmit = e => {
    e.preventDefault(); const a = apply(e.target);
    if (!a) { $('#place .err').hidden = false; $('#place input[name=d]').focus(); return; }
    result(a);
  };
  restore($('#place'));
}
/* ---------- answers are kept as they're given ---------- */
const DRAFT = 'rungs.answers'; // on this device only, until the questions are finished
const draft = () => { try { return JSON.parse(localStorage.getItem(DRAFT)); } catch { return null; } };
export const dropDraft = () => { try { localStorage.removeItem(DRAFT); } catch {} };
const keep = f => { const d = {}; for (const [k, v] of new FormData(f)) (d[k] ??= []).push(v); try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch {} };
function restore(f) {
  const d = draft(); if (!d || typeof d !== 'object') return;
  for (const x of f.elements) if (x.name) { const v = [].concat(d[x.name] ?? []); if (/radio|checkbox/.test(x.type)) x.checked = v.includes(x.value); else x.value = v[0] ?? ''; }
}
function apply(form) {
  const s = cfg(), first = !st().sessions.length, f = new FormData(form), days = f.getAll('d').map(Number), kit = f.getAll('kit'); if (!days.length) return null;
  const n = k => (f.get(k) === '' ? undefined : Math.min(k === 'plank' ? 3600 : 500, Math.max(0, Math.round(+f.get(k)))));
  const a = { aim: f.get('aim'), exp: f.get('exp'), bar: kit.includes('bar'), push: n('push'), pull: n('pull'), squat: n('squat'), plank: n('plank') };
  Object.assign(s, { bar: a.bar, kit: kit.filter(k => k !== 'bar'), days, goal: days.length, minutes: +f.get('minutes'), level: { new: 0, some: 1, regular: 2 }[a.exp] });
  st().levels = place(a, st().levels, first); st().setup = true; st().noted = true; dropDraft(); app.changed(); save(); return a;
}
// Going to another page with questions answered counts as finishing them, so they never have to be filled in twice.
export function settle() {
  const f = $('#place'); if (!f || !draft() || /^#?(today|main)?$/.test(location.hash)) return;
  if (apply(f)) toast('Your answers are saved. Change them any time in Settings.');
}
function result(a) {
  const r = recommend(a), p = P_BY_ID[r.id], g = L.activeGroups(cfg()), s = cfg();
  const w = P.session(P.begin(p.id, P.monday(L.dayKey(Date.now())), { base: a.push || 10 }), { w: 1, i: 0 }, { levels: st().levels, settings: s, sessions: st().sessions, best: a.push || 0 }), mins = w.items && w.mode !== 'circuit' ? L.estimate({ items: w.items, rest: w.rest || s.rest }) : 0;
  main.innerHTML = `<section class="court">${LINES}<div class="wrap hero"><div><p>We suggest</p><h1>${p.name}</h1><p style="margin-top:10px">${r.why}</p><div class="row" style="margin-top:14px"><button class="btn go" style="margin:0" data-do="pbegin" data-id="${p.id}" data-best="${a.push || ''}">Set it up</button><a class="btn" style="text-decoration:none" href="#program-${p.id}">Look inside</a></div></div>${figure(L.current(g[0], st().levels, s).id, { move: true })}</div></section>
  <div class="wrap"><section class="sec"><p>${p.weeks} weeks, up to ${plural(p.days.length, 'day')} a week. ${s.days.length < p.days.length ? `You picked ${s.days.length}, so the least important sessions are left out.` : ''}${mins > s.minutes + 5 ? ` Full sessions take about ${mins} minutes, longer than the ${s.minutes} you asked for. On short days, use a quick workout from Today.` : ''}</p>
    <h2 style="margin:26px 0 12px">Your starting rungs</h2><ol class="plan">${g.map(k => { const e = L.current(k, st().levels, s); return `<li><a href="#move-${e.id}" tabindex="-1" aria-hidden="true">${figure(e.id)}</a><div><h3><a href="#move-${e.id}">${e.name}</a></h3><p class="soft small">${e.lo} to ${e.hi} ${e.hold ? 'seconds' : 'reps'}</p></div></li>`; }).join('')}</ol>
    <div class="row" style="margin-top:20px"><a class="btn" style="text-decoration:none" href="#programs">See all programs</a><button class="btn" data-do="nosetup">Just give me a workout</button></div></section></div>`;
  scrollTo(0, 0); animate(); main.focus({ preventScroll: true });
}
