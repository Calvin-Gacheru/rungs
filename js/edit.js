// Changing an exercise that doesn't suit: swap it for something close, take it out, or put the original back.
import { BY_ID } from './exercises.js';
import * as C from './coach.js';
import { figure } from './figure.js';
import { dlg, st, cfg, sheet, toast, save, app } from './ui.js';

export function swap(from, to) { st().swaps = C.setSwap(st().swaps, from, to); app.changed(); save(); }
// `done` gets the exercise now in place, or '' if it was taken out.
export function swapSheet(it, { avoid = [], cardio = false, done }) {
  const from = it.was || it.id, was = BY_ID[from], list = C.options(from, { settings: cfg(), swaps: st().swaps }, { avoid, cardio, main: it.main });
  sheet(`Swap ${BY_ID[it.id].name}`, `<p class="soft small" style="margin:4px 0 12px">This changes every workout that uses it.</p>
    <div class="swaps">${list.map(o => `<button data-to="${o.id}">${figure(o.id)}<span><b>${BY_ID[o.id].name}</b><small>${{ '-1': 'Easier', 0: 'Similar', 1: 'Harder' }[o.step]}</small></span></button>`).join('')}</div>
    <div class="row" style="margin-top:16px">${it.was ? `<button class="btn" data-to="${from}">Back to ${was.name}</button>` : ''}${it.main ? '' : '<button class="btn bad" data-to="">Remove</button>'}</div>`);
  for (const b of dlg.querySelectorAll('[data-to]')) b.onclick = () => {
    const to = b.dataset.to; swap(from, to); dlg.close(); done(to);
    toast(to === from ? `${was.name} is back` : to ? `Swapped for ${BY_ID[to].name}` : `${BY_ID[it.id].name} removed`);
  };
}
