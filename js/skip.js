// Skipping the morning workout: pick a reason, then explain it in 200 words. Doing the workout is meant to be easier.
import * as C from './coach.js';
import { dayKey } from './logic.js';
import { $, main, st, chips, back, toast, confirmBox, save, act, app } from './ui.js';
import { coached } from './today.js';

const KEY = 'rungs.excuse', today = () => dayKey(Date.now()); // kept on this phone while it is being written
const draft = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return x?.d === today() ? x : {}; } catch { return {}; } };
const keep = x => { try { x ? localStorage.setItem(KEY, JSON.stringify({ d: today(), ...x })) : localStorage.removeItem(KEY); } catch {} };
const add = (why, note) => { st().skips = C.cleanSkips([...(st().skips || []).filter(x => x.d !== today()), { d: today(), why, note }]); keep(null); app.changed(); save(); location.hash = '#today'; };
act.unskip = () => { st().skips = (st().skips || []).filter(x => x.d !== today()); app.changed(); save(); app.render(); };

export function skip() {
  if (st().active || !C.status(coached(), Date.now()).shut) return false;
  const old = draft();
  main.innerHTML = `<div class="wrap"><section class="sec">${back('today', 'Today')}<h1 style="margin-bottom:8px">Why are you skipping?</h1><p class="soft">Explain it in ${C.WORDS} words, or just do it in ${C.minutes(C.morning(coached(), Date.now()))} minutes.</p>
    <button class="btn go" style="width:100%;margin:18px 0" data-do="coach" data-k="morning">Do the workout</button>
    <form id="excuse" style="display:grid;gap:18px"><fieldset><legend>Reason</legend><div class="chips">${chips('why', Object.entries(C.WHY), old.why)}</div></fieldset>
    <label class="f">Explanation<textarea name="note" rows="9" maxlength="5000">${(old.note || '').replace(/[&<]/g, c => (c === '&' ? '&amp;' : '&lt;'))}</textarea></label>
    <p class="soft" id="count" role="status"></p><button class="btn" disabled>Skip this morning</button></form></section></div>`;
  const f = $('#excuse'), go = $('button', f), read = () => ({ why: new FormData(f).get('why') || '', note: f.note.value });
  const show = () => { const { why, note } = read(), n = C.words(note); f.note.closest('label').hidden = why === 'ill'; $('#count').textContent = why === 'ill' ? 'No explanation needed. Your evening workout stays closed too, so you can rest.' : `${Math.min(n, C.WORDS)} of ${C.WORDS} words`; go.textContent = why === 'ill' ? 'Rest today' : 'Skip this morning'; go.disabled = why !== 'ill' && (!why || n < C.WORDS); };
  f.oninput = () => { keep(read()); show(); };
  f.note.onpaste = f.note.ondrop = e => { e.preventDefault(); toast('Type it yourself'); };
  f.onsubmit = e => { e.preventDefault(); const { why, note } = read(); if (go.disabled) return; if (why === 'ill') confirmBox('Rest today?', 'No more workouts today.', 'Rest', () => add('ill', '')); else { add(why, note.trim()); toast('Fine. Your evening workout is open.'); } };
  show(); return true;
}
