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
  const sw = ([k, t, d]) => `<div class="set"><label for="c-${k}"><h3>${t}</h3><span class="soft small">${d}</span></label><input class="sw" type="checkbox" role="switch" id="c-${k}" ${s[k] ? 'checked' : ''}></div>`;
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Settings</h1></section><div class="cfg">
    <div class="set"><label for="c-goal"><h3>Training days a week</h3><span class="soft small">4 or more rotates push, pull and legs</span></label><select id="c-goal">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${n === s.goal ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="set"><label for="c-rest"><h3>Rest between sets</h3></label><select id="c-rest">${[...new Set([30, 45, 60, 90, 120, 180, s.rest])].sort((a, b) => a - b).map(n => `<option value="${n}" ${n === s.rest ? 'selected' : ''}>${n} seconds</option>`).join('')}</select></div>
    ${sw(['bar', 'I have a pull-up bar', 'Off swaps pull-ups for rows'])}${sw(['voice', 'Voice cues', 'Says the exercise, “rest” and the last three seconds'])}</div></div>
  <div class="wrap"><details class="more-opts"><summary>More options</summary><div class="cfg">
    <div class="set" style="display:block"><form id="ckit"><fieldset><legend>Other kit I have</legend><div class="chips">${chips('kit', Object.entries(KIT).filter(([k]) => k !== 'bar'), s.kit, 'checkbox')}</div><p class="soft small" style="margin-top:8px">Workouts only use what’s ticked here.</p></fieldset></form></div>
    ${[['guide', 'Offer a warm-up and cool-down', 'Five minutes each. You can always skip them'], ['body', 'Weight and waist log', 'Adds a chart to Progress, and calorie estimates once you enter a weight'], ['sound', 'Beeps', 'On an iPhone, turn Silent Mode off to hear them'], ['vibrate', 'Vibration', canBuzz() ? 'Buzzes when a timer ends' : 'This phone or browser doesn’t let websites vibrate'], ['awake', 'Keep the screen on', canStayAwake() ? 'While a workout is open' : 'Not supported by this browser. Set Auto-Lock to Never in your phone’s display settings while you train']].map(sw).join('')}</div>
    <section class="sec"><h2>Your data</h2><p style="max-width:60ch">Workouts are saved in this browser and in your account. A backup is your own copy of everything, in a file.</p>
      <div class="row" style="margin-top:16px"><button class="btn" data-do="export">Download backup</button><button class="btn" data-do="import">Restore backup</button><button class="btn" data-do="csv">Export history as CSV</button><input type="file" id="file" accept=".json,application/json" hidden></div>
      <div class="row" style="margin-top:14px"><button class="link" data-do="replace-levels">Redo the starting questions</button><button class="link" style="color:var(--bad)" data-do="wipe">Erase everything</button></div></section></details></div>`;
  main.onchange = e => { if (!e.target.closest('.cfg') || location.hash !== '#settings') return; const s = cfg(); s.kit = new FormData($('#ckit')).getAll('kit'); for (const k of ['bar', 'voice', 'sound', 'vibrate', 'awake', 'guide', 'body']) s[k] = $(`#c-${k}`).checked; if (s.goal !== +$('#c-goal').value) { s.goal = +$('#c-goal').value; s.days = L.spread(s.goal); } s.rest = +$('#c-rest').value; app.changed(); save(); };
  $('#file').onchange = async e => {
    let c = null; try { c = L.clean(JSON.parse(await e.target.files[0].text()), S.DEFAULTS); } catch {}
    e.target.value = ''; if (!c) return toast('That file isn’t a Rungs backup. Choose the .json file you downloaded from Settings.');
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
  wipe: () => confirmBox('Erase everything?', 'All workouts, habits, rungs and settings will be deleted, here and in your account. Progress photos stay until you delete them on the Photos page. Download a backup first if you might want them.', 'Erase', () => { const old = st(); S.reset(); S.replace(swapIn(st(), Date.now(), old)); app.changed(); location.hash = '#today'; render(); toast('Everything erased', 'Undo', () => { S.replace(swapIn(old, Date.now(), st())); app.changed(); render(); }); }),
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
