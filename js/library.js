// One exercise: how to do it, and which muscles it works.
import { BY_ID, KIT } from './exercises.js';
import * as L from './logic.js';
import { figure } from './figure.js';
import { muscleMap, loadOf, names } from './muscles.js';
import { main, st, unit, icon, act } from './ui.js';

export const kitText = kit => (kit.length ? kit.map(k => KIT[k]).join(', ') : 'None');
act.goback = () => (history.length > 1 ? history.back() : location.hash = '#today');
export function move(id) {
  const e = BY_ID[id], b = L.best(id, st().sessions);
  main.innerHTML = `<section class="court"><div class="wrap hero"><div><button class="back" data-do="goback">${icon('left')}Back</button><h1>${e.name}</h1>${b ? `<p class="meta">Your best: ${b} ${unit(e)}</p>` : ''}</div>
    ${figure(id, { move: true, label: `${e.name} from start to finish` })}</div></section>
  <div class="wrap"><section class="sec two"><div class="prose"><h2>Technique</h2><p>${e.how}</p><h2>Common mistake</h2><p>${e.watch}</p></div>
    <div><h2 style="margin-bottom:14px">Muscles</h2>${muscleMap(loadOf(e), `Main: ${names(e.main)}. Helping: ${names(e.help) || 'none'}.`)}
    <dl class="facts"><div><dt>Main</dt><dd>${names(e.main)}</dd></div>${e.help.length ? `<div><dt>Helping</dt><dd>${names(e.help)}</dd></div>` : ''}<div><dt>Equipment</dt><dd>${kitText(e.kit)}</dd></div></dl></div></section></div>`;
}
