import { BY_ID, KIT, EXERCISES } from './exercises.js';
import * as L from './logic.js';
import * as S from './store.js';
import { animate, clipFiles } from './figure.js';
import { moves, move } from './library.js';
import { player, stopPlayer, wakeUp } from './player.js';
import { timer } from './builder.js';
import { today, quick, session, forget } from './today.js';
import { programs, program, tick } from './plans.js';
import { setup, settle, dropDraft, SAFETY } from './setup.js';
import { workouts, workout, routine } from './browse.js';
import { progress, entry, notices, announce } from './progress.js';
import { stopCharts } from './charts.js';
import { habits } from './rings.js';
import { swapIn } from './habits.js';
import { test, stopTest } from './body.js';
import { canBuzz, canStayAwake } from './sound.js';
import { $, main, dlg, st, cfg, plural, icon, chips, toast, save, confirmBox, saveFile, act, app } from './ui.js';

/* ---------- settings ---------- */
function settings() {
  const s = cfg();
  const sw = ([k, t, d]) => `<div class="set"><label for="c-${k}"><h3>${t}</h3>${d ? `<span class="soft small">${d}</span>` : ''}</label><input class="sw" type="checkbox" role="switch" id="c-${k}" ${s[k] ? 'checked' : ''}></div>`;
  const pick = (k, t, l, w = n => n) => `<div class="set"><label for="c-${k}"><h3>${t}</h3></label><select id="c-${k}">${l.map(n => `<option value="${n}" ${n === s[k] ? 'selected' : ''}>${w(n)}</option>`).join('')}</select></div>`;
  const fold = (t, body) => `<details class="more-opts"><summary>${t}</summary>${body}</details>`;
  main.innerHTML = `<div class="wrap"><section class="sec" style="padding-bottom:18px"><h1>Settings</h1></section>
    <div class="cfg group">${pick('goal', 'Training days a week', [1, 2, 3, 4, 5, 6, 7])}${pick('rest', 'Rest between sets', [...new Set([30, 45, 60, 90, 120, 180, s.rest])].sort((a, b) => a - b), n => `${n} sec`)}${sw(['guide', 'Warm-up and cool-down'])}${sw(['body', 'Weight and waist log'])}</div>
    <div class="cfg group">${fold('Equipment', `${sw(['bar', KIT.bar])}<form id="ckit"><fieldset><legend class="sr">Other equipment</legend><div class="chips">${chips('kit', Object.entries(KIT).filter(([k]) => k !== 'bar'), s.kit, 'checkbox')}</div></fieldset></form>`)}
    ${fold('Sound and screen', `${sw(['voice', 'Voice cues'])}${sw(['sound', 'Beeps', 'Muted by Silent Mode'])}${canBuzz() ? sw(['vibrate', 'Vibration']) : ''}${canStayAwake() ? sw(['awake', 'Keep screen on']) : ''}`)}</div></div>
  <div class="wrap"><div class="group">${fold('Your data', `<div class="list"><button data-do="export">Download backup</button><button data-do="import">Restore backup</button><button data-do="csv">Export history (CSV)</button><button data-do="replace-levels">Redo starting questions</button><button class="bad" data-do="wipe">Erase everything</button></div><input type="file" id="file" accept=".json,application/json" hidden>`)}</div></div>`;
  main.onchange = e => { if (!e.target.closest('.cfg') || location.hash !== '#settings') return; const s = cfg(); s.kit = new FormData($('#ckit')).getAll('kit'); for (const k of ['bar', 'voice', 'sound', 'vibrate', 'awake', 'guide', 'body']) if ($(`#c-${k}`)) s[k] = $(`#c-${k}`).checked; if (s.goal !== +$('#c-goal').value) { s.goal = +$('#c-goal').value; s.days = L.spread(s.goal); } s.rest = +$('#c-rest').value; app.changed(); save(); };
  $('#file').onchange = async e => {
    let c = null; try { c = L.clean(JSON.parse(await e.target.files[0].text()), S.DEFAULTS); } catch {}
    e.target.value = ''; if (!c) return toast('That isn’t a Rungs backup file');
    confirmBox(`Restore ${plural(c.sessions.length, 'workout')}?`, 'This replaces what’s saved on this device.', 'Restore', () => { const old = st(); S.replace(swapIn(c, Date.now(), old)); app.changed(); render(); toast('Backup restored', 'Undo', () => { S.replace(swapIn(old, Date.now(), st())); app.changed(); render(); }); });
  };
}
/* ---------- actions ---------- */
Object.assign(act, {
  bell: () => dispatchEvent(new Event('rungs:bell')),
  export: () => saveFile(`rungs-backup-${L.dayKey(Date.now())}.json`, 'application/json', JSON.stringify({ ...st(), active: null }, null, 1)).then(ok => { if (!ok) return; st().backupAt = st().sessions.length; save(); toast('Backup saved'); render(false); }),
  noted: () => { st().noted = true; save(); render(false); }, nosetup: () => { dropDraft(); st().setup = true; save(); location.hash = '#today'; render(); },
  import: () => $('#file').click(),
  'replace-levels': () => { st().setup = false; save(); location.hash = '#today'; },
  wipe: () => confirmBox('Erase everything?', 'This deletes your workouts, habits and settings, here and in your account. Progress photos stay on this phone.', 'Erase', () => { const old = st(); S.reset(); S.replace(swapIn(st(), Date.now(), old)); app.changed(); location.hash = '#today'; render(); toast('Everything erased', 'Undo', () => { S.replace(swapIn(old, Date.now(), st())); app.changed(); render(); }); }),
});

/* ---------- routes ---------- */
function render(top = true) {
  settle();
  stopPlayer(); stopCharts(); stopTest(); document.body.classList.remove('playing');
  const h = location.hash.slice(1) || 'today'; let sec = h.split('-')[0];
  if (h.startsWith('move-') && BY_ID[h.slice(5)]) move(h.slice(5));
  else if (sec === 'moves') moves(h.slice(6));
  else if (h === 'workout') player();
  else if (h === 'timer') { timer(); sec = 'workouts'; }
  else if (h === 'workouts' || h === 'workouts-all') workouts(h !== 'workouts');
  else if (h.startsWith('w-') && workout(h.slice(2))) sec = 'workouts';
  else if (h.startsWith('routine-') && routine(h.slice(8))) sec = 'workouts';
  else if (h === 'programs') { programs(); sec = 'workouts'; }
  else if (h.startsWith('program-') && program(h.slice(8))) sec = 'workouts';
  else if (h === 'review') { progress('', top); sec = 'progress'; }
  else if (h === 'quick' && st().setup) { quick(); sec = 'today'; }
  else if (h === 'session' && st().setup && session()) sec = 'today';
  else if (h === 'test') { test(); sec = 'progress'; }
  else if (sec === 'progress') progress(h.slice(9), top);
  else if (h === 'habits') habits();
  else if (h === 'settings') settings();
  else { sec = 'today'; st().setup ? today() : setup(); }
  if (sec === 'move' || sec === 'moves') sec = 'workouts';
  $('#nav').innerHTML = `<nav aria-label="Main"><span class="logo">Rungs</span>${[['today', 'Today'], ['habits', 'Habits'], ['workouts', 'Workouts'], ['progress', 'Progress'], ['settings', 'Settings']].map(([k, t]) => `<a href="#${k}" class="n-${k}" ${k === sec ? 'aria-current="page"' : ''}>${icon(k)}${t}</a>`).join('')}</nav>`;
  document.title = `${$('h1', main)?.textContent || 'Today'} · Rungs`;
  if (top) scrollTo(0, 0);
  animate();
}
app.render = render; app.changed = forget; app.saved = (ses, a) => tick(ses, a) + announce(ses); app.notices = () => (st().noted ? '' : `<section class="sec" style="padding-bottom:0"><div class="note"><p><strong>Before you train.</strong> ${SAFETY}</p><button class="btn" data-do="noted">Got it</button></div></section>`) + notices();
app.dayList = l => `<ul class="log" style="margin-top:8px">${l.map(entry).join('')}</ul>`;
wakeUp();
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); if (location.hash !== '#main') { render(); main.focus({ preventScroll: true }); } });
render();
if (S.damaged) toast('Your saved data couldn’t be read. A copy was kept, and you can restore a backup in Settings.');
S.follow(() => { if (location.hash !== '#workout') { app.changed(); render(false); } });
if (st().sessions.length) navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear workouts to free up space
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => { if (/^[a-z]+$/.test(e.data?.go) && location.hash !== '#workout') location.hash = e.data.go; }); // a reminder was tapped
  // Save every clip for training offline, stills first. Skipped when the phone is set to save data.
  if (!navigator.connection?.saveData) navigator.serviceWorker.ready.then(r => setTimeout(() => r.active?.postMessage({ clips: clipFiles(EXERCISES.map(e => e.id)) }), 4000)).catch(() => {});
}
