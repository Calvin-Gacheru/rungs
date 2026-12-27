// First-run questions.
import { PLACEMENT } from './exercises.js';
import * as L from './logic.js';
import { figure, animate } from './figure.js';
import { $, main, st, cfg, LINES, chips, save, app } from './ui.js';

export function setup() {
  const s = cfg(), g = L.activeGroups(s).filter(k => PLACEMENT[k]);
  main.innerHTML = `<section class="court">${LINES}<div class="wrap hero"><div><h1>Find your starting rung</h1><p style="margin-top:10px">Answer from your last honest try. You can move up or down at any time.</p></div>${figure('pushup', { move: true })}</div></section>
  <form class="wrap" id="place"><section class="sec" style="display:grid;gap:26px">
    <fieldset><legend>Do you have a pull-up bar?</legend><div class="chips">${chips('bar', [[1, 'Yes'], [0, 'No, floor and furniture only']], s.bar ? 1 : 0)}</div></fieldset>
    ${g.map(k => { const p = PLACEMENT[k], cur = Math.max(0, p.a.findIndex(a => a[1] === st().levels[k])); return `<fieldset><legend>${p.q}</legend><div class="chips">${chips(k, p.a.map((a, i) => [i, a[0]]), cur)}</div></fieldset>`; }).join('')}
    <fieldset><legend>Days a week you want to train</legend><div class="chips">${chips('goal', [2, 3, 4, 5, 6].map(n => [n, n]), s.goal)}</div></fieldset>
    <div><button class="btn solid" style="min-height:56px;font-size:18px">Build my first workout</button><p class="soft small" style="margin-top:12px;max-width:60ch">Stop any exercise that causes sharp pain. If you have an injury or a heart condition, check with a doctor before you start.</p></div>
  </section></form>`;
  const f = $('#place'), read = () => { const d = new FormData(f); for (const k of g) st().levels[k] = PLACEMENT[k].a[+d.get(k)][1]; s.goal = +d.get('goal'); s.bar = d.get('bar') === '1'; };
  f.onchange = e => { if (e.target.name === 'bar') { read(); setup(); animate(); $(`input[name=bar]:checked`).focus(); } };
  f.onsubmit = e => { e.preventDefault(); read(); st().setup = true; app.changed(); save(); location.hash = '#today'; app.render(); };
}

