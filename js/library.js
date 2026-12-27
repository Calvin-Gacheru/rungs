// Exercises screen: ladders, search, filters, and a page for each exercise.
import { EXERCISES, BY_ID, GROUPS, MUSCLES, KIT, isVariant } from './exercises.js';
import * as L from './logic.js';
import { figure } from './figure.js';
import { muscleMap, loadOf, names } from './muscles.js';
import { $, main, st, cfg, esc, unit, range, options, plural, back, act, app, save, toast } from './ui.js';

export const DIFF = ['', 'Easy', 'Moderate', 'Challenging', 'Hard', 'Very hard'];
export const kitText = kit => (kit.length ? kit.map(k => KIT[k]).join(', ') : 'None');
// Workouts and exercises share one tab, with this switch at the top of both.
export const SWITCH = on => `<nav class="switch" style="--n:3" aria-label="Workouts and exercises">${[['workouts', 'For you'], ['workouts-all', 'Workouts'], ['moves', 'Exercises']].map(([k, t]) => `<a href="#${k}" ${k === on ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
let tab = 'push', opened = false;
const find = { q: '', muscle: '', kit: '', level: '' };
const card = e => `<a href="#move-${e.id}">${figure(e.id)}<h3 style="margin-top:8px">${e.name}</h3><p class="soft small">${range(e)}${L.usable(e, cfg()) ? '' : `, needs ${kitText(L.missing(e, cfg())).toLowerCase()}`}</p></a>`;

function groupView() {
  const s = cfg(), lad = L.fullLadder(tab), cur = lad.length ? L.current(tab, st().levels, s) : null, ci = lad.indexOf(cur), vs = EXERCISES.filter(e => e.group === tab && isVariant(e));
  return `<nav class="tabs" aria-label="Movement">${Object.entries(GROUPS).map(([k, g]) => `<a href="#moves-${k}" ${k === tab ? 'aria-current="page"' : ''}>${g.name}</a>`).join('')}</nav>
    <p class="soft small" style="margin:10px 0 12px">${GROUPS[tab].muscles}</p>
    ${lad.length ? `<ol class="ladder" reversed>${[...lad].reverse().map(e => { const i = lad.indexOf(e); return `<li class="${i === ci ? 'now' : i > ci ? 'above' : ''}"><a href="#move-${e.id}">${figure(e.id)}<div>${i === ci ? '<span class="here">Your rung</span>' : ''}<h3>${e.name}</h3><p class="soft small">${range(e)}${L.usable(e, s) ? '' : `, needs ${kitText(L.missing(e, s)).toLowerCase()}`}</p></div></a></li>`; }).join('')}</ol>` : ''}
    ${vs.length ? (lad.length ? `<details class="more-opts vars"><summary>${plural(vs.length, 'variation')}</summary><div class="cards">${vs.map(card).join('')}</div></details>` : `<div class="cards">${vs.map(card).join('')}</div>`) : ''}`;
}
function results() {
  const hits = L.search(find, cfg());
  return `<div class="head" style="margin-bottom:14px"><p class="soft" role="status">${plural(hits.length, 'exercise')}</p><button class="link" data-do="clearfind">Clear</button></div>
    ${hits.length ? `<div class="cards">${hits.map(card).join('')}</div>` : '<div class="empty"><h3>Nothing matches</h3><p>Try a shorter word or fewer filters.</p></div>'}`;
}
act.mfilter = b => { opened = !opened; $('#mmore').hidden = !opened; b.setAttribute('aria-expanded', opened); };
const paint = () => { const on = ['muscle', 'kit', 'level'].filter(k => find[k]).length; $('#mn').textContent = on ? ` (${on})` : ''; $('#found').innerHTML = Object.values(find).some(Boolean) ? results() : groupView(); $('#found .tabs [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); };
export function moves(group) {
  if (GROUPS[group]) tab = group;
  main.innerHTML = `<div class="wrap"><section class="sec" style="padding-bottom:18px"><h1>Exercises</h1>${SWITCH('moves')}
    <form id="find" role="search"><div class="bar1"><input type="search" name="q" placeholder="Search ${EXERCISES.length} exercises" aria-label="Search exercises" value="${esc(find.q)}" autocomplete="off"><button type="button" class="btn" data-do="mfilter" aria-expanded="${opened}" aria-controls="mmore">Filter<span id="mn"></span></button></div>
    <div id="mmore" class="find" ${opened ? '' : 'hidden'}><select name="muscle" aria-label="Muscle">${options([['', 'Muscle'], ...Object.entries(MUSCLES)], find.muscle)}</select>
    <select name="kit" aria-label="Equipment">${options([['', 'Equipment'], ['none', 'No equipment'], ['mine', 'What I have'], ...Object.entries(KIT)], find.kit)}</select>
    <select name="level" aria-label="Difficulty">${options([['', 'Difficulty'], ...DIFF.slice(1).map((d, i) => [i + 1, d])], find.level)}</select></div></form></section><div id="found" style="padding-bottom:30px"></div></div>`;
  const f = $('#find'); f.onsubmit = e => e.preventDefault();
  f.oninput = () => { Object.assign(find, Object.fromEntries(new FormData(f))); paint(); };
  paint();
}
act.clearfind = () => { for (const k in find) find[k] = ''; moves(); $('#find input').focus(); };

export function move(id) {
  const e = BY_ID[id], s = cfg(), v = isVariant(e), lad = L.fullLadder(e.group), i = lad.indexOf(e), here = !v && L.current(e.group, st().levels, s) === e, b = L.best(id, st().sessions), miss = L.missing(e, s); tab = e.group;
  const side = (x, t) => (x ? `<a class="btn step" href="#move-${x.id}"><span>${t}</span>${x.name}</a>` : '');
  main.innerHTML = `<section class="court"><div class="wrap hero"><div>${back(`moves-${e.group}`, GROUPS[e.group].name)}<h1>${e.name}</h1>
    <p class="meta">${GROUPS[e.group].timed ? range(e) : `${v ? 'Variation' : `Rung ${i + 1} of ${lad.length}`}, ${range(e)}`}</p>
    <div class="row" style="margin-top:16px">${miss.length ? `<span>Needs ${kitText(miss).toLowerCase()}</span>` : v ? '' : here ? '<span class="here" style="margin:0;font-size:15px;padding:6px 12px">Your rung</span>' : `<button class="btn go" style="margin:0" data-do="level" data-id="${id}">Set as my rung</button>`}</div></div>
    ${figure(id, { move: true, label: `${e.name} from start to finish` })}</div></section>
  <div class="wrap"><section class="sec two"><div class="prose"><h2>Technique</h2><p>${e.how}</p><h2>Common mistake</h2><p>${e.watch}</p>${b ? `<p><strong>Your best: ${b} ${unit(e)}</strong></p>` : ''}</div>
    <div><h2 style="margin-bottom:14px">Muscles</h2>${muscleMap(loadOf(e), `Main: ${names(e.main)}. Helping: ${names(e.help) || 'none'}.`)}
    <dl class="facts"><div><dt>Main</dt><dd>${names(e.main)}</dd></div>${e.help.length ? `<div><dt>Helping</dt><dd>${names(e.help)}</dd></div>` : ''}<div><dt>Difficulty</dt><dd>${DIFF[e.level]}</dd></div><div><dt>Equipment</dt><dd>${kitText(e.kit)}</dd></div></dl></div></section>
  ${v ? '' : `<section class="sec sides" style="padding-top:0">${side(lad[i - 1], 'Easier')}${side(lad[i + 1], 'Harder')}</section>`}</div>`;
}
act.level = b => { const e = BY_ID[b.dataset.id], old = st().levels[e.group], put = id => { st().levels[e.group] = id; app.changed(); save(); app.render(false); }; put(e.id); toast(`${e.name} is now your rung`, 'Undo', () => put(old)); };
