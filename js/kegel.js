// Kegels: how to do them, and a quiet timer. Squeeze as the ring closes, relax as it opens. Beeps only, never the voice.
import * as C from './coach.js';
import { dayKey } from './logic.js';
import { $, main, st, plural, icon, save, act, app } from './ui.js';
import { tabs } from './arena.js';
import { unlock, beep, stayAwake } from './sound.js';

const today = () => dayKey(Date.now()), READY = 5;
export const ring = () => '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" class="out"/><circle cx="100" cy="100" r="46" class="in"/></svg>';
// Every squeeze, relax and rest in order, with the second each one starts.
export function steps(p) {
  const l = []; let t = 0; const add = (k, d, set, rep) => { l.push({ k, t, d, set, rep }); t += d; };
  add('ready', READY, 0, 0);
  for (let s = 0; s < p.sets; s++) { for (let r = 0; r < p.reps; r++) { add('squeeze', p.hold, s, r); add('relax', p.hold, s, r); } if (s < p.sets - 1) add('rest', p.rest, s, p.reps); }
  return Object.assign(l, { total: t });
}
export function inRow(sessions = st().kegels) { let k = today(), n = 0; const on = new Set(sessions || []), prev = k => { const d = new Date(`${k}T12:00`); d.setDate(d.getDate() - 1); return dayKey(d.getTime()); }; if (!on.has(k)) k = prev(k); while (on.has(k)) { n++; k = prev(k); } return n; }

let live = null; // { list, start, held, id, at }
export const stopKegels = () => { if (live) { clearInterval(live.id); live = null; stayAwake(false); } };
const SAY = { ready: 'Get ready', squeeze: 'Squeeze', relax: 'Relax', rest: 'Rest' };
export function kegels() {
  const p = C.kegelPlan(st().kegels), done = st().kegels?.includes(today());
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Challenges</h1>${tabs('kegels')}<p class="soft">${p.sets} sets of ${p.reps}: squeeze ${p.hold} seconds, relax ${p.hold}. About ${p.minutes} minutes.${done ? ` Done today, ${plural(inRow(), 'day')} in a row.` : ''}</p>
    <ol class="howto"><li><b>Find the muscle.</b> Squeeze as if you’re holding in wind and stopping your pee. The base of your penis pulls in slightly.</li><li><b>Only that muscle.</b> Keep your abs, bum and thighs loose, and keep breathing.</li><li><b>Let go fully.</b> Relaxing all the way counts as much as the squeeze.</li></ol>
    <p class="soft small" style="margin-top:14px">Lie down with an empty bladder at first. Later, sit or stand. If it hurts, stop and see a doctor.</p></section>
    <div class="finish"><button class="btn solid" data-do="kstart">Start</button></div></div>`;
}
function paint() {
  const L = live, s = ((L.held ?? Date.now()) - L.start) / 1000; if (s >= L.list.total) return finish();
  const i = L.list.findLastIndex(x => x.t <= s), x = L.list[i], left = Math.max(1, Math.ceil(x.t + x.d - s)), f = (s - x.t) / x.d;
  if (i !== L.at) { L.at = i; if (L.held === null) x.k === 'squeeze' ? beep(880, .18) : beep(440, .3); $('#kword').textContent = SAY[x.k]; $('.kegel').dataset.k = x.k; $('#kset').textContent = x.k === 'ready' ? `Set 1 of ${L.p.sets}` : x.k === 'rest' ? `Set ${x.set + 2} of ${L.p.sets} is next` : `Set ${x.set + 1} of ${L.p.sets}, ${x.rep + 1} of ${L.p.reps}`; }
  $('#kleft').textContent = left; $('.kegel .in').style.transform = `scale(${x.k === 'squeeze' ? 2 - Math.min(1, f * 4) : x.k === 'relax' ? 1 + Math.min(1, f * 3) : 2})`;
}
function finish() {
  stopKegels(); beep(1180, .5); st().kegels = C.cleanKegels([...(st().kegels || []), today()]); app.changed(); save(); document.body.classList.remove('playing');
  const n = inRow(), p = C.kegelPlan(st().kegels);
  main.innerHTML = `<div class="wrap kdone">${ring()}<h1>Kegels done</h1><p class="soft">${plural(n, 'day')} in a row.${p.hold > C.kegelPlan(st().kegels.slice(0, -1)).hold ? ` Next time, hold for ${p.hold} seconds.` : ''}</p><a class="btn go" href="#today">Done</a></div>`;
}
Object.assign(act, {
  kstart: () => { unlock(); stopKegels(); const p = C.kegelPlan(st().kegels); document.body.classList.add('playing'); stayAwake(true); scrollTo(0, 0);
    main.innerHTML = `<div class="kegel" data-k="ready"><button class="icon" data-do="kstop" aria-label="Stop">${icon('close')}</button><p class="soft num" id="kset"></p><div class="kring">${ring()}<div><b id="kword" aria-live="polite"></b><strong id="kleft"></strong></div></div><button class="btn" data-do="kpause">Pause</button></div>`;
    live = { list: steps(p), p, start: Date.now(), held: null, at: -1 }; live.id = setInterval(() => live && paint(), 100); paint(); },
  kpause: b => { if (!live) return; if (live.held === null) { live.held = Date.now(); b.textContent = 'Resume'; } else { live.start += Date.now() - live.held; live.held = null; b.textContent = 'Pause'; } },
  kstop: () => { stopKegels(); app.render(); },
});
document.addEventListener('visibilitychange', () => { if (document.hidden && live && live.held === null) $('[data-do=kpause]')?.click(); }); // the timer waits while the app is away
