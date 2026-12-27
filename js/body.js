// Fitness test, and the optional weight and waist log.
import * as L from './logic.js';
import * as N from './stats.js';
import { figure } from './figure.js';
import { chart, mount } from './charts.js';
import { unlock, beep, say } from './sound.js';
import { $, main, dlg, st, cfg, clockText, niceDay, sheet, toast, save, act, app } from './ui.js';

export const burned = list => { if (!cfg().body) return 0; return list.reduce((n, x) => n + (N.kcal(x, N.weightOn(st().body, x.start)) || 0), 0); };
const series = k => st().body.filter(b => b[k]).map(b => ({ t: new Date(`${b.d}T12:00`).getTime(), v: b[k] })), KINDS = [['kg', 'Weight', 'kg'], ['waist', 'Waist', 'cm']];
export function bodyLog() {
  const has = KINDS.filter(([k]) => series(k).length), last = [...st().body].reverse().slice(0, 5);
  return `<section class="sec" style="padding-top:0"><div class="head"><h2>Weight and waist</h2><button class="btn" data-do="weigh">Add an entry</button></div>${has.length ? `<div class="multi">${has.map(([k, t, u]) => `<div><h3>${t}</h3>${chart(`b-${k}`, series(k), { name: t, unit: u, h: 170 })}</div>`).join('')}</div><ul class="log pb" style="margin-top:12px">${last.map(b => `<li><span>${niceDay(new Date(`${b.d}T12:00`))}</span><strong>${[b.kg && `${b.kg} kg`, b.waist && `${b.waist} cm`].filter(Boolean).join(', ')}</strong><button class="link" data-do="weigh" data-d="${b.d}" aria-label="Edit entry for ${b.d}">Edit</button></li>`).join('')}</ul>` : '<div class="empty"><h3>Nothing logged</h3><p>Once a week, at the same time of day, is plenty. Weight moves up and down daily, so watch the trend.</p></div>'}</section>`;
}
bodyLog.mount = () => { for (const [k, , u] of KINDS) if (series(k).length) mount(`b-${k}`, series(k), { unit: u, zero: false }); };

const STEPS = { pushup: ['Full reps, chest near the floor. Stop when your form goes.', ''], pullup: ['From a dead hang, chin over the bar. Leave it empty if you can’t do one yet.', ''], squat: ['Hips to knee height. Count your reps until the beep.', 'Start 60 seconds'], plank: ['Straight line from head to heels. Stop the clock when your hips drop.', 'Start the clock'] };
let run = null;
export const stopTest = () => { if (run) clearInterval(run.id); run = null; };
export function test() {
  const list = N.TESTS.filter(t => t[0] !== 'pullup' || cfg().bar), old = id => N.testHistory(id, st().sessions).at(-1);
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Fitness test</h1><p style="margin-top:10px;max-width:60ch">Warm up first, then rest two or three minutes between checks. Skip any you like. The results don’t change your workout targets.</p></section><form id="ft">${list.map(([id, t, u]) => `<div class="trial"><div>${figure(id)}</div><div><h2>${t}</h2><p class="soft">${STEPS[id][0]}${old(id) ? ` Last time: ${old(id).v}.` : ''}</p><div class="row"><label class="f">${u === 'reps' ? 'Reps' : 'Seconds'}<input type="number" inputmode="numeric" min="0" max="9999" name="${id}"></label>${STEPS[id][1] ? `<button type="button" class="btn" data-do="clock" data-id="${id}">${STEPS[id][1]}</button>` : ''}</div></div></div>`).join('')}
    <p class="err" role="alert" style="color:var(--bad)" hidden>Fill in at least one result.</p><section class="sec"><button class="btn solid">Save results</button></section></form></div>`;
  $('#ft').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target), ex = list.map(([id]) => ({ id, sets: [Math.round(+f.get(id))], ...(id === 'squat' && { by: 'rep' }) })).filter(x => x.sets[0] > 0);
    if (!ex.length) { $('#ft .err').hidden = false; return; }
    const now = Date.now(), s = { id: now, start: now - 6e5, end: now, focus: 'full', mode: 'test', light: true, name: 'Fitness test', note: '', ex }, was = N.bests(st().sessions);
    st().sessions = [...st().sessions, s].sort((a, b) => a.start - b.start); app.changed(); save(); location.hash = '#progress-strength';
    const best = ex.filter(x => !x.by && was.find(b => b.id === x.id)?.n < x.sets[0]).length; toast(best ? `Test saved, with ${best === 1 ? 'a new best' : `${best} new bests`}` : 'Test saved', 'Undo', () => { st().sessions = st().sessions.filter(x => x !== s); app.changed(); save(); app.render(); });
  };
}
Object.assign(act, {
  clock: b => {
    unlock(); const id = b.dataset.id, inp = $(`#ft [name=${id}]`);
    if (run) { const same = run.b === b, s = Math.floor((Date.now() - run.t) / 1e3); run.b.textContent = STEPS[run.b.dataset.id][1]; if (run.b.dataset.id === 'plank') $('#ft [name=plank]').value = s; stopTest(); if (same) return; }
    const t = Date.now(), down = id === 'squat', tick = () => { const s = Math.floor((Date.now() - t) / 1e3); if (down && s >= 60) { stopTest(); beep(1180, .6); say('Time'); b.textContent = STEPS[id][1]; inp.focus(); return; } b.textContent = `${clockText(down ? 60 - s : s)}  Stop`; };
    beep(880, .15); run = { b, t, id: setInterval(tick, 200) }; tick();
  },
  weigh: b => {
    const d = b.dataset.d, old = st().body.find(x => x.d === d), today = L.dayKey(Date.now());
    sheet(old ? 'Edit entry' : 'Weight and waist', `<form id="wf" style="margin-top:12px"><label class="f">Date<input type="date" name="d" required max="${today}" value="${d || today}"></label><div class="row two-in"><label class="f">Weight, kg<input type="number" inputmode="decimal" step="0.1" min="25" max="350" name="kg" value="${old?.kg || ''}"></label><label class="f">Waist, cm<input type="number" inputmode="decimal" step="0.1" min="40" max="250" name="waist" value="${old?.waist || ''}"></label></div><p class="err" role="alert" style="color:var(--bad)" hidden>Enter a weight, a waist size, or both.</p><div class="row"><button class="btn solid">Save entry</button>${old ? '<button type="button" class="btn bad" id="wdel">Delete entry</button>' : ''}</div></form>`);
    const f = $('#wf'), put = (l, msg, undo) => { const was = st().body; st().body = l.sort((a, b) => (a.d < b.d ? -1 : 1)); save(); dlg.close(); app.render(false); toast(msg, undo && 'Undo', () => { st().body = was; save(); app.render(false); }); };
    f.onsubmit = e => { e.preventDefault(); const x = N.cleanBody({ d: f.d.value, kg: +f.kg.value || undefined, waist: +f.waist.value || undefined }); if (!x) { $('#wf .err').hidden = false; return; } const same = st().body.find(o => o.d === x.d && o !== old); put([...st().body.filter(o => o !== old && o.d !== x.d), old ? x : { ...same, ...x }], 'Entry saved'); };
    if (old) $('#wdel').onclick = () => put(st().body.filter(o => o !== old), 'Entry deleted', true);
  },
});
