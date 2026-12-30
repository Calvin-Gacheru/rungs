import { BY_ID, KIT, EXERCISES } from './exercises.js';
import * as L from './logic.js';
import * as S from './store.js';
import { animate, clipFiles } from './figure.js';
import { fit, count, slide } from './lively.js';
import { move } from './library.js';
import { player, stopPlayer, wakeUp } from './player.js';
import { today, session } from './today.js';
import { challenges, challenge, news } from './arena.js';
import { kegels, kegel, stopKegels } from './kegel.js';
import { START } from './coach.js';
import { setup, settle, dropDraft, guess, SAFETY } from './setup.js';
import { progress, entry, notices, announce } from './progress.js';
import { rankUp, streak } from './rankview.js';
import { stopCharts } from './charts.js';
import { habits } from './rings.js';
import { swapIn } from './habits.js';
import { test, stopTest } from './body.js';
import { canBuzz, canStayAwake } from './sound.js';
import { $, main, dlg, st, cfg, plural, icon, back, toast, save, confirmBox, saveFile, act, app } from './ui.js';

/* ---------- settings ---------- */
// One short page. Anything with more than a switch behind it opens its own screen; account.js fills in the account and reminders ones.
const PAGES = { account: 'Account', reminders: 'Reminders', numbers: 'Your numbers', equipment: 'Equipment', sound: 'Sound and screen', data: 'Backup' };
function settings(page) {
  const s = cfg(), title = PAGES[page];
  const sw = ([k, t, d, i]) => `<div class="set${i ? ' ic' : ''}">${i ? icon(i) : ''}<label for="c-${k}"><h3>${t}</h3>${d ? `<span class="soft small">${d}</span>` : ''}</label><input class="sw" type="checkbox" role="switch" id="c-${k}" ${s[k] ? 'checked' : ''}></div>`;
  const pick = (k, t, l, w, i) => `<div class="set ic">${icon(i)}<label for="c-${k}"><h3>${t}</h3></label><select id="c-${k}">${l.map(n => `<option value="${n}" ${n === s[k] ? 'selected' : ''}>${w(n)}</option>`).join('')}</select></div>`;
  const go = (to, i, t, v = '') => `<a class="go-row" href="#settings-${to}">${icon(i)}<h3>${t}</h3><span class="soft" id="v-${to}">${v}</span>${icon('right')}</a>`;
  const kit = Object.entries(KIT).filter(([k]) => k !== 'bar'), n = s.kit.length + !!s.bar;
  const body = {
    equipment: () => `<div class="cfg group">${sw(['bar', KIT.bar])}<form id="ckit" aria-label="Other equipment">${kit.map(([k, t]) => `<div class="set"><label for="k-${k}"><h3>${t}</h3></label><input class="sw" type="checkbox" role="switch" id="k-${k}" name="kit" value="${k}" ${s.kit.includes(k) ? 'checked' : ''}></div>`).join('')}</form></div><p class="foot">Your workouts only use what’s switched on.</p>`,
    numbers: () => `<div class="group">${[['push', 'Push-ups'], ['pull', 'Pull-ups'], ['squat', 'Squats']].map(([k, t]) => `<div class="set"><label for="n-${k}"><h3>${t}</h3></label><div class="num"><button data-do="num" data-k="${k}" data-by="-1" aria-label="One fewer">${icon('minus')}</button><input type="number" inputmode="numeric" min="0" max="500" id="n-${k}" data-k="${k}" value="${(st().coach || START)[k]}"><button data-do="num" data-k="${k}" data-by="1" aria-label="One more">${icon('plus')}</button></div></div>`).join('')}</div><p class="foot">The most you can do in one go. Your workouts are built from these.</p>`,
    sound: () => `<div class="cfg group">${sw(['voice', 'Voice cues'])}${sw(['sound', 'Beeps', 'Muted by Silent Mode'])}${canBuzz() ? sw(['vibrate', 'Vibration']) : ''}${canStayAwake() ? sw(['awake', 'Keep screen on']) : ''}</div>`,
    data: () => `<div class="group list"><button data-do="export">Save a backup</button><button data-do="import">Restore a backup</button><button data-do="csv">Export history as a spreadsheet</button></div><div class="group list"><button class="bad" data-do="wipe">Erase everything</button></div><input type="file" id="file" accept=".json,application/json" hidden>`,
  };
  main.innerHTML = title ? `<div class="wrap"><section class="sec">${back('settings', 'Settings')}<h1>${title}</h1></section>${body[page]?.() ?? ''}</div>`
    : `<div class="wrap"><section class="sec"><span class="phone-only">${back('progress', 'Progress')}</span><h1>Settings</h1></section>
    <div class="group"><a class="go-row who" href="#settings-account"><i class="face" id="v-face">${icon('person')}</i><span><h3 id="v-mail">Account</h3><small class="soft" id="v-sync"></small></span>${icon('right')}</a></div>
    <h2 class="cap">Training</h2>
    <div class="cfg group">${pick('rest', 'Rest between sets', [...new Set([30, 45, 60, 90, 120, 180, s.rest])].sort((a, b) => a - b), n => `${n} sec`, 'clock')}${sw(['guide', 'Warm-up and cool-down', '', 'flame'])}${sw(['body', 'Weight and waist log', '', 'body'])}${go('equipment', 'today', 'Equipment', plural(n, 'item'))}${go('numbers', 'progress', 'Your numbers')}</div>
    <h2 class="cap">App</h2>
    <div class="group">${go('reminders', 'bell', 'Reminders')}${go('sound', 'sound', 'Sound and screen')}${go('data', 'disk', 'Backup')}</div></div>`;
  main.onchange = e => { if (e.target.dataset.k) return setNum(e.target.dataset.k, e.target.value === '' ? null : +e.target.value); if (!e.target.closest('.cfg') || !location.hash.startsWith('#settings')) return; const s = cfg(); if ($('#ckit')) s.kit = new FormData($('#ckit')).getAll('kit'); for (const k of ['bar', 'voice', 'sound', 'vibrate', 'awake', 'guide', 'body']) if ($(`#c-${k}`)) s[k] = $(`#c-${k}`).checked; if ($('#c-rest')) s.rest = +$('#c-rest').value; app.changed(); save(); };
  if ($('#file')) $('#file').onchange = async e => {
    let c = null; try { c = L.clean(JSON.parse(await e.target.files[0].text()), S.DEFAULTS); } catch {}
    e.target.value = ''; if (!c) return toast('That isn’t a Rungs backup file');
    confirmBox(`Restore ${plural(c.sessions.length, 'workout')}?`, 'This replaces what’s saved on this device.', 'Restore', () => { const old = st(); S.replace(swapIn(c, Date.now(), old)); app.changed(); render(); toast('Backup restored', 'Undo', () => { S.replace(swapIn(old, Date.now(), st())); app.changed(); render(); }); });
  };
}
function setNum(k, v) {
  const c = st().coach || { ...START }, n = v === null || !Number.isFinite(v) ? c[k] : Math.min(500, Math.max(0, Math.round(v)));
  $(`#n-${k}`).value = n; if (n === c[k]) return;
  st().coach = { ...c, [k]: n }; app.changed(); save();
}
/* ---------- actions ---------- */
Object.assign(act, {
  bell: () => dispatchEvent(new Event('rungs:bell')),
  export: () => saveFile(`rungs-backup-${L.dayKey(Date.now())}.json`, 'application/json', JSON.stringify({ ...st(), active: null }, null, 1)).then(ok => { if (!ok) return; st().backupAt = st().sessions.length; save(); toast('Backup saved'); render(false); }),
  noted: () => { st().noted = true; save(); render(false); }, nosetup: () => { dropDraft(); guess(); st().setup = true; save(); location.hash = '#today'; render(); },
  import: () => $('#file').click(),
  num: b => setNum(b.dataset.k, (+$(`#n-${b.dataset.k}`).value || 0) + +b.dataset.by),
  wipe: () => confirmBox('Erase everything?', 'This deletes your workouts, habits and settings, here and in your account. Progress photos stay on this phone.', 'Erase', () => { const old = st(); S.reset(); S.replace(swapIn(st(), Date.now(), old)); app.changed(); location.hash = '#today'; render(); toast('Everything erased', 'Undo', () => { S.replace(swapIn(old, Date.now(), st())); app.changed(); render(); }); }),
});

/* ---------- routes ---------- */
function render(top = true) {
  if (st().coach && !st().setup) { st().setup = true; save(); } // answered before, on this device or another
  settle(); $('.confetti')?.remove();
  stopPlayer(); stopCharts(); stopTest(); stopKegels(); document.body.classList.remove('playing');
  const h = location.hash.slice(1) || 'today'; let sec = h.split('-')[0];
  if (h.startsWith('move-') && BY_ID[h.slice(5)]) { move(h.slice(5)); sec = 'today'; }
  else if (h === 'workout') player();
  else if (h === 'review') { progress('week', top); sec = 'progress'; }
  else if (h === 'kegels' && st().setup) { kegels(); sec = 'challenges'; }
  else if (sec === 'kegel' && st().setup && kegel(h.slice(6))) sec = 'challenges';
  else if (sec === 'challenge' && st().setup && challenge(h.slice(10))) sec = 'challenges';
  else if (sec === 'challenges' && st().setup) challenges(h.slice(11));
  else if (h === 'session' && st().setup && session()) sec = 'today';
  else if (h === 'test') { test(); sec = 'progress'; }
  else if (sec === 'progress') progress(h.slice(9), top);
  else if (h === 'habits') habits();
  else if (sec === 'settings') settings(h.slice(9));
  else { sec = 'today'; st().setup ? today() : setup(); }
  $('#nav').innerHTML = `<nav aria-label="Main"><span class="logo">Rungs</span>${[['today', 'Today'], ['challenges', 'Challenges'], ['habits', 'Habits'], ['progress', 'Progress'], ['settings', 'Settings']].map(([k, t]) => `<a href="#${k}" class="n-${k}" ${k === sec ? 'aria-current="page"' : ''}>${icon(k)}${t}</a>`).join('')}</nav>`;
  document.title = `${$('h1', main)?.textContent || 'Today'} · Rungs`;
  if (top) scrollTo(0, 0);
  fit(); animate(); count(); if (top && h !== 'workout') slide(main, sec, h !== sec && !/^challenges-|^kegels$|^progress-/.test(h));
}
app.render = render; app.rankUp = rankUp; app.streak = () => streak().n; app.changed = () => {}; app.saved = (ses, a) => news(ses) + announce(ses, a); app.notices = () => (st().noted ? '' : `<section class="sec" style="padding-bottom:0"><div class="note"><p><strong>Before you train.</strong> ${SAFETY}</p><button class="btn" data-do="noted">Got it</button></div></section>`) + notices();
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
