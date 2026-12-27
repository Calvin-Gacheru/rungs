// Workouts screen: the library, a page for each workout, and the person's own routines.
import { BY_ID } from './exercises.js';
import { WORKOUTS, W_BY_ID, AREA_NAMES, TYPES, LEVELS, build, picks, lengthOf, setsLength, browse, runRoutine, routineFrom, cleanRoutine } from './workouts.js';
import { MODES } from './timers.js';
import { kitText, SWITCH } from './library.js';
import { KIT } from './exercises.js';
import { figure } from './figure.js';
import { start, dose } from './player.js';
import { P_BY_ID } from './programs.js';
import { pick } from './builder.js';
import { $, main, st, cfg, esc, unit, icon, LINES, options, chips, plural, toast, save, act, app } from './ui.js';

let opened = false;
const find = { q: '', time: '', area: '', type: '', kit: '', quiet: '', fav: '' };
const star = x => { const on = st().favs.includes(x.id); return `<button class="icon fav" data-do="fav" data-id="${x.id}" aria-pressed="${on}" aria-label="Favourite: ${x.name}">${icon('star')}</button>`; };
const mins = r => Math.max(1, Math.round(setsLength(r.items.map(i => ({ ...i, target: i.n })), 60) / 60));
let shown = 6;
const tile = (x, note, at = 0) => `<li><a href="#w-${x.id}">${figure(x.levels[cfg().level][at].id)}<div>${note ? `<p class="why">${note}</p>` : ''}<h3>${x.name}</h3><p class="soft small">${x.min} min · ${TYPES[x.type]}${note ? '' : ` · ${AREA_NAMES[x.area]}`}</p></div></a>${note ? '' : star(x)}</li>`;
export function workouts(all) {
  const rs = st().routines, day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Workouts</h1>${SWITCH(all ? 'workouts-all' : 'workouts')}
    ${all ? `<form id="wf"><div class="bar1"><input type="search" name="q" placeholder="Search ${WORKOUTS.length} workouts" aria-label="Search workouts" value="${esc(find.q)}" autocomplete="off"><button type="button" class="btn" data-do="wfilter" aria-expanded="${opened}" aria-controls="wmore">Filter<span id="wn"></span></button></div>
      <div id="wmore" ${opened ? '' : 'hidden'}><div class="find wide"><select name="time" aria-label="Time">${options([['', 'Any time'], ['10', '10 min or less'], ['20', '11 to 20 min'], ['30', 'Over 20 min']], find.time)}</select><select name="area" aria-label="Area">${options([['', 'Any area'], ...Object.entries(AREA_NAMES)], find.area)}</select>
      <select name="type" aria-label="Type">${options([['', 'Any type'], ...Object.entries(TYPES)], find.type)}</select><select name="kit" aria-label="Kit">${options([['', 'Any kit'], ['none', 'No kit'], ['mine', 'Kit I have'], ...Object.entries(KIT)], find.kit)}</select></div>
      <div class="row" style="margin-top:8px"><label class="check"><input type="checkbox" name="quiet" ${find.quiet ? 'checked' : ''}>No jumping</label><label class="check"><input type="checkbox" name="fav" ${find.fav ? 'checked' : ''}>Favourites only</label></div></div></form>
      <form id="wl" style="margin-top:14px"><fieldset><legend class="sr">Difficulty</legend><div class="chips even">${chips('level', LEVELS.map((l, i) => [i, l]), cfg().level)}</div></fieldset></form>
      <div id="wr" style="margin-top:14px"></div></section>` : `<h2>Picked for you</h2><ul class="wlist picks">${picks(cfg(), st().sessions, day).map((p, i) => tile(p.x, p.why, i % p.x.levels[cfg().level].length)).join('')}</ul>
    <a class="promo" href="#programs"><strong>Programs</strong><span>${st().program ? `You’re on ${P_BY_ID[st().program.id].name}` : 'Weeks of training, planned for you'}</span>${icon('right')}</a></section>
    <section class="sec" style="padding-top:0"><div class="head"><h2>Your own</h2><button class="btn" data-do="rnew">New routine</button></div>
    ${rs.length ? `<ul class="wlist">${rs.map(r => `<li><a href="#routine-${r.id}">${figure(r.items[0]?.id || 'pushup')}<div><h3>${esc(r.name)}</h3><p class="soft small">${plural(r.items.length, 'exercise')}${r.items.length ? `, about ${mins(r)} min` : ''}</p></div></a>${r.items.length ? `<button class="btn" data-do="rstart" data-id="${r.id}" aria-label="Start ${esc(r.name)}">Start</button>` : ''}</li>`).join('')}</ul>` : '<p class="soft" style="max-width:60ch">Build a routine from any exercise.</p>'}
    <p style="margin-top:10px"><a href="#timer" class="link" style="display:inline-block">Set up a timer: circuit, Tabata, EMOM or AMRAP</a></p></section>`}</div>`;
  if (!all) return;
  const paint = () => {
    const l = browse(find, cfg(), st().favs), on = ['time', 'area', 'type', 'kit', 'quiet', 'fav'].filter(k => find[k]).length; $('#wn').textContent = on ? ` (${on})` : '';
    $('#wr').innerHTML = `<p class="soft small" role="status" style="margin-bottom:8px">${plural(l.length, 'workout')}</p>${l.length ? `<ul class="wlist">${l.slice(0, shown).map(x => tile(x)).join('')}</ul>${l.length > shown ? '<button class="btn" data-do="wall">Show more</button>' : ''}` : `<div class="empty"><h3>${find.fav && !st().favs.length ? 'No favourites yet' : 'Nothing matches'}</h3><p>${find.fav && !st().favs.length ? 'Tap the star next to a workout to keep it here.' : 'Clear a filter to see more.'}</p><button class="btn" data-do="wclear">Clear filters</button></div>`}`; };
  act.wall = () => { shown += 12; paint(); };
  $('#wf').onsubmit = e => e.preventDefault(); $('#wf').oninput = () => { const f = $('#wf').elements; for (const k in find) find[k] = f[k].type === 'checkbox' ? f[k].checked : f[k].value; shown = 6; paint(); };
  $('#wl').onchange = e => { cfg().level = +e.target.value; save(); app.render(false); $('#wl input:checked').focus(); };
  paint();
}
export function workout(id) {
  const x = W_BY_ID[id]; if (!x) return false;
  const p = build(x, cfg().level, cfg(), st().sessions), swaps = p.items.filter(i => i.was);
  main.innerHTML = `<section class="court brief">${LINES}<div class="wrap hero"><div><a class="link" style="display:inline-block" href="#workouts">All workouts</a><h1>${x.name}</h1><p style="margin-top:8px">${x.about}</p><p style="margin-top:8px"><strong>${x.min} min · ${TYPES[x.type]} · ${AREA_NAMES[x.area]}</strong></p>
    <div class="row" style="margin-top:14px"><button class="btn go" style="margin:0" data-do="wstart" data-id="${id}">Start workout</button><span style="color:#fff">${star(x)}</span></div></div>${figure(p.items[0].id, { move: true, label: BY_ID[p.items[0].id].name })}</div></section>
    <div class="wrap"><section class="sec"><form id="lv"><fieldset><legend>Difficulty</legend><div class="chips">${chips('level', LEVELS.map((l, i) => [i, l]), cfg().level)}</div></fieldset></form>
    <p style="margin-top:18px">${p.mode === 'sets' ? `${plural(p.items[0].sets, 'set')} of each, ${p.rest} seconds of rest, alternating between two exercises.` : p.mode === 'circuit' ? `${plural(p.spec.rounds, 'round')}, ${p.spec.work} seconds on and ${p.spec.rest} off.` : MODES[p.mode].about} About ${Math.round(lengthOf(p) / 60)} minutes${cfg().guide && x.area !== 'mobility' ? ', plus an optional warm-up and cool-down' : ''}.</p>
    <p class="soft small" style="margin-top:4px">Kit: ${kitText([...new Set(p.items.flatMap(i => BY_ID[i.id].kit))])}</p>${swaps.length ? `<p class="small" style="margin-top:8px">Swapped to fit the kit you have: ${swaps.map(i => `${BY_ID[i.id].name} for ${BY_ID[i.was].name.toLowerCase()}`).join(', ')}.</p>` : ''}
    <ol class="plan" style="margin-top:16px">${p.items.map(it => { const e = BY_ID[it.id]; return `<li><a href="#move-${it.id}" tabindex="-1" aria-hidden="true">${figure(it.id)}</a><div><h3><a href="#move-${it.id}">${e.name}</a></h3><p class="dose">${dose(p, it) || (p.mode === 'tabata' ? '20 seconds' : `${p.spec.work} seconds`)}</p></div></li>`; }).join('')}</ol></section></div>`;
  $('#lv').onchange = e => { cfg().level = +e.target.value; save(); app.render(false); $('#lv input:checked').focus(); };
  return true;
}

/* ---------- routine editor: every change is saved straight away ---------- */
let cur;
const getR = id => st().routines.find(r => r.id === +id);
export function routine(id) {
  cur = getR(id); if (!cur) return false; const r = cur, n = r.items.length;
  main.innerHTML = `<div class="wrap"><section class="sec"><a class="link" href="#workouts" style="display:inline-block">All workouts</a><label class="f" style="margin-top:6px">Routine name<input type="text" id="rn" maxlength="60" value="${esc(r.name)}"></label>
    <div class="row" style="margin-top:14px">${n ? `<button class="btn solid" data-do="rstart" data-id="${r.id}">Start</button>` : ''}<button class="btn" data-do="rcopy">Duplicate</button><button class="btn bad" data-do="rdel">Delete</button></div>${n ? `<p class="soft" style="margin-top:12px" id="rlen">About ${mins(r)} minutes, without the warm-up</p>` : ''}</section>
    <section class="sec" style="padding-top:0"><h2>Exercises</h2>${n ? `<ol id="ri">${r.items.map((it, i) => { const e = BY_ID[it.id], join = (it.pair && i < n - 1) || r.items[i - 1]?.pair; return `<li class="rt ${join ? 'join' : ''} ${it.pair && i < n - 1 ? 'pair' : ''}"><div class="head" style="flex-wrap:nowrap;gap:2px"><h3>${e.name}</h3><button class="icon" data-do="rmove" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move ${e.name} up">${icon('up')}</button><button class="icon" data-do="rmove" data-i="${i}" data-d="1" ${i < n - 1 ? '' : 'disabled'} aria-label="Move ${e.name} down">${icon('down')}</button><button class="icon" data-do="rrem" data-i="${i}" aria-label="Remove ${e.name}">${icon('close')}</button></div>
      <div class="nums"><label class="f small">Sets<input type="number" inputmode="numeric" min="1" max="10" data-i="${i}" data-k="sets" value="${it.sets}"></label><label class="f small">${unit(e)[0].toUpperCase() + unit(e).slice(1)}<input type="number" inputmode="numeric" min="1" max="600" data-i="${i}" data-k="n" value="${it.n}"></label><label class="f small">Rest (seconds)<input type="number" inputmode="numeric" min="0" max="300" step="5" data-i="${i}" data-k="rest" value="${it.rest}"></label></div>
      ${i < n - 1 && !r.items[i - 1]?.pair ? `<label class="check small"><input type="checkbox" data-i="${i}" data-k="pair" ${it.pair ? 'checked' : ''}>Superset with ${BY_ID[r.items[i + 1].id].name.toLowerCase()}</label>` : ''}</li>`; }).join('')}</ol>` : '<div class="empty" style="margin-top:14px"><h3>Nothing here yet</h3><p>Add your first exercise, then set the sets, reps and rest.</p></div>'}
    <button class="btn solid" style="margin-top:18px" data-do="radd">Add exercise</button></section></div>`;
  $('#rn').onchange = e => { r.name = e.target.value.trim() || 'My routine'; save(); };
  if (n) $('#ri').onchange = e => { const { i, k } = e.target.dataset; r.items[i][k] = k === 'pair' ? e.target.checked : +e.target.value; tidy(); app.render(false); $(`[data-i="${i}"][data-k="${k}"]`)?.focus(); };
  return true;
}
const tidy = () => { Object.assign(cur, cleanRoutine(cur)); cur.items.forEach((it, i) => { if (cur.items[i - 1]?.pair || i === cur.items.length - 1) it.pair = false; }); save(); };
const fresh = r => { r.id = Math.max(Date.now(), ...st().routines.map(x => x.id + 1)); st().routines.push(r); save(); location.hash = `#routine-${r.id}`; };
Object.assign(act, {
  fav: b => { const id = b.dataset.id, f = st().favs, on = !f.includes(id); on ? f.push(id) : f.splice(f.indexOf(id), 1); save(); b.setAttribute('aria-pressed', on); toast(on ? 'Added to favourites' : 'Removed from favourites'); },
  wfilter: b => { opened = !opened; $('#wmore').hidden = !opened; b.setAttribute('aria-expanded', opened); },
  wclear: () => { for (const k in find) find[k] = ''; workouts(true); },
  wstart: b => start(build(W_BY_ID[b.dataset.id], cfg().level, cfg(), st().sessions)),
  rstart: b => start(runRoutine(getR(b.dataset.id), st().sessions)),
  rnew: () => fresh({ name: 'My routine', items: [] }),
  rcopy: () => { fresh({ ...structuredClone(cur), name: `${cur.name} copy`.slice(0, 60) }); toast('Routine duplicated'); },
  rdel: () => { const r = cur, i = st().routines.indexOf(r); st().routines.splice(i, 1); save(); location.hash = '#workouts'; toast(`${r.name} deleted`, 'Undo', () => { st().routines.splice(i, 0, r); save(); app.render(false); }); },
  radd: () => pick('Add an exercise', id => { const e = BY_ID[id]; cur.items.push({ id, sets: 3, n: Math.round((e.lo + e.hi) / 2), rest: 60, pair: false }); tidy(); app.render(false); }),
  rmove: b => { const i = +b.dataset.i, d = +b.dataset.d, l = cur.items; [l[i], l[i + d]] = [l[i + d], l[i]]; tidy(); app.render(false); const f = $(`[data-do=rmove][data-i="${i + d}"][data-d="${d}"]`); (f?.disabled ? $(`[data-do=rmove][data-i="${i + d}"][data-d="${-d}"]`) : f)?.focus(); },
  rrem: b => { const i = +b.dataset.i, r = cur, [x] = r.items.splice(i, 1); tidy(); app.render(false); toast(`${BY_ID[x.id].name} removed`, 'Undo', () => { r.items.splice(i, 0, x); save(); app.render(false); }); },
  keep: b => { const x = st().sessions.find(s => s.id === +b.dataset.id); fresh(routineFrom(x, cfg().rest)); toast('Saved as a routine. Adjust it here.'); },
});
