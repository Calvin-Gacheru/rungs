// Build your own timed workout, and the exercise picker shared with routines.
import { EXERCISES, BY_ID, GROUPS } from './exercises.js';
import * as L from './logic.js';
import * as T from './timers.js';
import { figure } from './figure.js';
import { start } from './player.js';
import { $, main, dlg, cfg, range, unit, icon, chips, options, sheet, act, toast } from './ui.js';

export function pick(title, done) {
  sheet(title, `<input type="search" id="pq" placeholder="Search exercises" aria-label="Search exercises" style="width:100%;margin-top:14px" autocomplete="off"><ul class="plan one" id="pl"></ul>`);
  const paint = () => { const l = L.search({ q: $('#pq').value, kit: 'mine' }, cfg()); $('#pl').innerHTML = l.map(e => `<li>${figure(e.id)}<div><h3>${e.name}</h3><p class="soft small">${GROUPS[e.group].name} · ${range(e)}</p></div><button class="btn" data-pick="${e.id}" aria-label="Add ${e.name}">Add</button></li>`).join('') || '<li style="display:block">Nothing matches that search with the kit you have.</li>'; };
  $('#pq').oninput = paint; paint();
  dlg.onclick = ev => { const b = ev.target.closest('[data-pick]'); if (b) { dlg.close(); done(b.dataset.pick); } };
}
const pickN = id => { const e = BY_ID[id]; return Math.round((e.lo + e.hi) / 2); };
const d = { mode: 'circuit', items: ['jump-squat', 'mountain-climber', 'burpee', 'high-knees', 'bicycle-crunch'].map(id => ({ id, n: pickN(id) })), work: 40, rest: 20, rounds: 4, roundRest: 60, minutes: 10 };
const spec = () => ({ work: d.work, rest: d.rest, rounds: d.mode === 'tabata' ? 8 : d.rounds, roundRest: d.roundRest, minutes: d.minutes });
const secs = n => [n, n ? `${n} seconds` : 'None'];
export function timer() {
  const reps = d.mode === 'emom' || d.mode === 'amrap', f = (k, t, o) => `<label class="f">${t}<select name="${k}">${options([...new Set([...o, d[k]])].sort((a, b) => a - b).map(n => (k === 'rounds' ? [n, n] : k === 'minutes' ? [n, `${n} minutes`] : secs(n))), d[k])}</select></label>`;
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Timed workout</h1><form id="tm" style="display:grid;gap:22px;margin-top:20px">
    <fieldset><legend>Type</legend><div class="chips">${chips('mode', Object.entries(T.MODES).filter(([k]) => k !== 'sets').map(([k, m]) => [k, m.name]), d.mode)}</div><p class="soft" style="margin-top:10px">${T.MODES[d.mode].about}</p></fieldset>
    ${d.mode === 'circuit' ? `<div class="grid2">${f('work', 'Work', [15, 20, 30, 40, 45, 50, 60, 90])}${f('rest', 'Rest', [0, 10, 15, 20, 30, 45, 60])}${f('rounds', 'Rounds', [1, 2, 3, 4, 5, 6, 8, 10])}${f('roundRest', 'Rest between rounds', [0, 30, 45, 60, 90, 120])}</div>` : reps ? `<div class="grid2">${f('minutes', 'Length', [4, 5, 6, 8, 10, 12, 15, 20, 30])}</div>` : ''}</form></section>
    <section class="sec" style="padding-top:0"><div class="head"><h2>Exercises</h2><button class="btn" data-do="tadd">Add exercise</button></div>
    <ul class="plan one">${d.items.map((it, i) => { const e = BY_ID[it.id]; return `<li>${figure(it.id)}<div><h3>${e.name}</h3>${reps ? `<label class="small soft"><input type="number" inputmode="numeric" min="1" max="200" data-n="${i}" value="${it.n}" aria-label="${e.name}, ${unit(e)}" style="width:72px"> ${unit(e)}</label>` : ''}</div><button class="icon" data-do="tdel" data-i="${i}" aria-label="Remove ${e.name}">${icon('close')}</button></li>`; }).join('')}</ul>
    <p style="margin:16px 0"><strong>${Math.round(T.total(T.segments(d.mode, d.items, spec())) / 60)} minutes</strong> <span class="soft">without the warm-up and cool-down</span></p><button class="btn solid" style="min-height:56px;font-size:18px" data-do="tstart">Start</button></section></div>`;
  $('#tm').onchange = e => { d[e.target.name] = e.target.name === 'mode' ? e.target.value : +e.target.value; timer(); $(`#tm [name=${e.target.name}]${e.target.name === 'mode' ? ':checked' : ''}`).focus(); };
  for (const x of main.querySelectorAll('[data-n]')) x.onchange = () => { d.items[x.dataset.n].n = Math.max(1, Math.min(200, Math.round(+x.value) || 1)); timer(); };
}
const area = items => { const g = new Set(items.map(i => L.AREA[BY_ID[i.id].group])); return g.has('cardio') || g.size > 1 ? 'cardio' : [...g][0]; };
Object.assign(act, {
  tadd: () => pick('Add an exercise', id => { d.items.push({ id, n: pickN(id) }); timer(); }),
  tdel: b => { const [x] = d.items.splice(+b.dataset.i, 1); timer(); toast(`${BY_ID[x.id].name} removed`, 'Undo', () => { d.items.splice(+b.dataset.i, 0, x); timer(); }); },
  tstart: () => { if (!d.items.length) return toast('Add at least one exercise first.'); start({ name: T.MODES[d.mode].name, focus: area(d.items), mode: d.mode, items: d.items, spec: spec() }); },
});
