// First-run questions: what someone has, and what they can do now. The coach takes it from there.
import { KIT } from './exercises.js';
import { figure } from './figure.js';
import { START } from './coach.js';
import { $, main, st, cfg, chips, toast, save, app } from './ui.js';

export const SAFETY = 'Stop any exercise that causes sharp pain. If you have an injury or a heart condition, check with a doctor before you start.';
const ask = (k, t, v) => `<label class="f">${t}<input type="number" inputmode="numeric" min="0" max="500" name="${k}" value="${v ?? ''}" placeholder="0"></label>`;
export function setup() {
  const s = cfg(), old = st().coach || (st().sessions.length ? START : {}), again = st().sessions.length || st().coach;
  main.innerHTML = `<section class="court"><div class="wrap hero"><div><h1>${again ? 'Your numbers' : 'Find your starting rung'}</h1><p style="margin-top:10px">Every workout is built from these.</p></div>${figure('pushup', { move: true })}</div></section>
  <form class="wrap" id="place" novalidate><section class="sec" style="display:grid;gap:26px">
    <fieldset><legend>Most you can do in one go</legend><div class="asks" style="margin-top:10px">${ask('push', 'Push-ups', old.push)}${ask('pull', 'Pull-ups', old.pull)}${ask('squat', 'Squats', old.squat)}</div></fieldset>
    <fieldset><legend>Equipment</legend><div class="chips">${chips('kit', Object.entries(KIT), [...s.kit, ...(s.bar ? ['bar'] : [])], 'checkbox')}</div></fieldset>
    <p class="note">${SAFETY}</p>
    <div class="finish"><div class="row"><button class="btn solid">Save</button><button type="button" class="btn" data-do="nosetup">${again ? 'Cancel' : 'Skip'}</button></div></div>
  </section></form>`;
  // Data arriving from the account replaces these questions, unless someone has started answering them.
  $('#place').oninput = e => { e.currentTarget.dataset.touched = ''; keep(e.currentTarget); };
  $('#place').onsubmit = e => {
    e.preventDefault(); apply(e.target); app.render();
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
const BLANK = { push: 8, pull: 0, squat: 20 }; // a careful guess
export const guess = () => { if (!st().coach && !st().sessions.length) { st().coach = { ...BLANK }; cfg().goal = 7; } };
function apply(form) {
  const s = cfg(), f = new FormData(form), kit = f.getAll('kit'), had = st().coach || (st().sessions.length ? START : BLANK), n = k => (f.get(k) === '' ? had[k] : Math.min(500, Math.max(0, Math.round(+f.get(k)) || 0)));
  Object.assign(s, { bar: kit.includes('bar'), kit: kit.filter(k => k !== 'bar'), goal: 7 });
  st().coach = { push: n('push'), pull: n('pull'), squat: n('squat') }; st().setup = true; st().noted = true; dropDraft(); app.changed(); save(); return true;
}
// Going to another page with questions answered counts as finishing them, so they never have to be filled in twice.
export function settle() {
  const f = $('#place'); if (!f || !draft() || /^#?(today|main)?$/.test(location.hash)) return;
  if (apply(f)) toast('Answers saved');
}
