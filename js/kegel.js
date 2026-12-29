// Kegels: the list, a page for each, and a quiet timer. The circle closes as you squeeze and opens as you relax. Beeps only, never the voice.
import * as C from './coach.js';
import * as K from './squeezes.js';
import { dayKey } from './logic.js';
import { $, main, st, plural, icon, back, save, act, app } from './ui.js';
import { tabs } from './arena.js';
import { figure } from './figure.js';
import { unlock, beep, stayAwake } from './sound.js';

const today = () => dayKey(Date.now()), days = () => st().kegels?.length || 0;
const ring = () => '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" class="out"/><circle cx="100" cy="100" r="46" class="in"/></svg>';
export function inRow(sessions = st().kegels) { let k = today(), n = 0; const on = new Set(sessions || []), prev = k => { const d = new Date(`${k}T12:00`); d.setDate(d.getDate() - 1); return dayKey(d.getTime()); }; if (!on.has(k)) k = prev(k); while (on.has(k)) { n++; k = prev(k); } return n; }
// The rhythm of an exercise as a line: up is squeezing, along is time.
function wave(x, span = 34) {
  const l = K.steps(x, days()).slice(1); let d = 'M0 34', t = 0; const X = v => (v / span * 120).toFixed(1);
  for (const s of l) { if (t >= span) break; const y = (34 - s.e * 28).toFixed(1), end = Math.min(span, t + s.d), up = s.ease ? s.d : Math.min(.6, s.d); d += `L${X(Math.min(span, t + up))} ${y}L${X(end)} ${y}`; t = end; }
  return `<svg class="wave" viewBox="-2 0 124 40" aria-hidden="true"><path d="${d}"/></svg>`;
}
let live = null; // { x, list, start, held, id, at }
export const stopKegels = () => { if (live) { clearInterval(live.id); live = null; stayAwake(false); } };
const FIND = '<ol class="howto"><li><b>Find the muscle.</b> Squeeze as if you’re holding in wind and stopping your pee. The base of your penis pulls in slightly.</li><li><b>Only that muscle.</b> Keep your abs, bum and thighs loose, and keep breathing.</li><li><b>Let go fully.</b> Relaxing all the way counts as much as the squeeze.</li></ol><p class="soft small" style="margin-top:14px">Start lying down with an empty bladder. If it hurts, stop and see a doctor.</p>';
export function kegels() {
  const [d, ...rest] = K.KEGELS, done = st().kegels?.includes(today()), n = inRow();
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Challenges</h1>${tabs('kegels')}
    <a class="daycard${done ? ' full' : ''}" href="#kegel-${d.id}"><div><strong>${done ? 'Done today' : d.name}</strong><p>${done ? `${plural(n, 'day')} in a row` : `${K.minutes(d, days())} minutes${n ? `, ${plural(n, 'day')} in a row` : ''}`}</p></div>${wave(d, 30)}</a>
    <ul class="tilegrid" style="margin-top:10px">${rest.map(x => `<li><a class="tile beat" href="#kegel-${x.id}">${wave(x)}<span><b>${x.name}</b><small>${x.about}</small></span></a></li>`).join('')}</ul>
    <details class="more-opts" style="margin-top:14px"><summary>Finding the muscle</summary>${FIND}</details></section></div>`;
}
export function kegel(id) {
  const x = K.K_BY_ID[id]; if (!x) return false; const w = K.line(x, days());
  main.innerHTML = `<div class="wrap"><section class="sec">${back('kegels', 'Kegels')}<h1 style="margin-bottom:8px">${x.name}</h1><p class="soft">${w}. About ${plural(K.minutes(x, days()), 'minute')}.</p>
    ${x.fig ? `<div class="kfig">${figure(x.fig, { move: true, label: x.name })}</div>` : `<div class="wavebig">${wave(x)}</div>`}
    <ul class="howto">${x.how.map(t => `<li>${t}</li>`).join('')}</ul>${id === 'daily' ? `<details class="more-opts" style="margin-top:14px"${days() ? '' : ' open'}><summary>Finding the muscle</summary>${FIND}</details>` : ''}</section>
    <div class="finish"><button class="btn solid" data-do="kstart" data-k="${id}">Start</button></div></div>`;
  return true;
}
function paint() {
  const L = live, s = ((L.held ?? Date.now()) - L.start) / 1000; if (s >= L.list.total) return finish();
  const i = L.list.findLastIndex(x => x.t <= s), x = L.list[i], was = i ? L.list[i - 1].e : 0, b = L.list.blocks, q = b[x.set], f = Math.min(1, (s - x.t) / (x.ease ? x.d : Math.min(x.d, .8)));
  if (i !== L.at) { L.at = i; if (L.held === null) x.e > was ? beep(880, .18) : beep(440, .25); $('#kword').textContent = x.k; $('.kegel').dataset.e = x.e;
    $('#kset').textContent = x.rest ? (b[x.set + 1].of ? `Next: ${b[x.set + 1].reps} ${b[x.set + 1].of}` : `Set ${x.set + 2} of ${b.length} is next`) : `${q.of ? `${q.of[0].toUpperCase() + q.of.slice(1)}, ` : b.length > 1 ? `Set ${x.set + 1} of ${b.length}, ` : ''}${Math.max(0, x.rep) + 1} of ${q.reps}`; }
  $('#kleft').textContent = Math.max(1, Math.ceil(x.t + x.d - s)); $('.kegel .in').style.transform = `scale(${2 - (was + (x.e - was) * f)})`;
}
function finish() {
  const x = live.x, was = K.holdFor(days()); stopKegels(); beep(1180, .5); st().kegels = C.cleanKegels([...(st().kegels || []), today()]); app.changed(); save(); document.body.classList.remove('playing');
  const hold = K.holdFor(days());
  main.innerHTML = `<div class="wrap kdone">${ring()}<h1>${x.name} done</h1><p class="soft">${plural(inRow(), 'day')} in a row.${hold > was ? ` Slow holds go up to ${hold} seconds.` : ''}</p><a class="btn go" href="#kegels">Done</a></div>`;
}
Object.assign(act, {
  kstart: b => { unlock(); stopKegels(); const x = K.K_BY_ID[b.dataset.k]; document.body.classList.add('playing'); stayAwake(true); scrollTo(0, 0);
    main.innerHTML = `<div class="kegel"><button class="icon" data-do="kstop" aria-label="Stop">${icon('close')}</button><p class="soft num" id="kset"></p><div class="kring">${ring()}<div><b id="kword" aria-live="polite"></b><strong id="kleft"></strong></div></div><button class="btn" data-do="kpause">Pause</button></div>`;
    live = { x, list: K.steps(x, days()), start: Date.now(), held: null, at: -1 }; live.id = setInterval(() => live && paint(), 100); paint(); },
  kpause: b => { if (!live) return; if (live.held === null) { live.held = Date.now(); b.textContent = 'Resume'; } else { live.start += Date.now() - live.held; live.held = null; b.textContent = 'Pause'; } },
  kstop: () => { stopKegels(); app.render(); },
});
document.addEventListener('visibilitychange', () => { if (document.hidden && live && live.held === null) $('[data-do=kpause]')?.click(); }); // the timer waits while the app is away
