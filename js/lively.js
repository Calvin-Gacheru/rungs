// What makes the app feel alive: big figures that fill their space, rings, numbers that count up, and pages that slide.
// Everything here is still for people who ask their phone for less motion.
import { FRAMES } from './frames.js';
import { figure } from './figure.js';

export const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: true };
// A figure as large as its space allows, with a pool of light on the floor below it. fit() sizes it, because each clip leaves a different margin around the body.
export const stage = (id, label) => `<div class="lit" data-fit="${id}">${figure(id, { move: true, label })}</div>`;
export function fit() {
  for (const box of document.querySelectorAll('.lit[data-fit]')) {
    const v = box.firstElementChild, W = box.clientWidth, H = box.clientHeight, [l, t, r, b] = FRAMES[box.dataset.fit] || [0, 0, 1, 1]; if (!W || !H) continue;
    const w = Math.min(W * .97 / (r - l), H * .9 / (b - t) * 4 / 3, 620), h = w * 3 / 4; // no wider than the clip stays sharp
    Object.assign(v.style, { width: `${w}px`, height: `${h}px`, left: `${W / 2 - w * (l + r) / 2}px`, top: `${H * .46 - h * (t + b) / 2}px` });
    const pool = Math.min(W * .94, Math.max(w * (r - l) * 1.15, 220)); box.style.setProperty('--w', `${pool}px`); box.style.setProperty('--y', `${Math.min(H - pool * .1, H * .46 + h * (b - t) / 2)}px`);
  }
}
globalThis.addEventListener?.('resize', fit);
// A ring that fills to `part` (0 to 1), with anything inside it.
export const ring = (part, inner, cls = '') => `<div class="fill-ring ${cls}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" pathLength="100"/><circle class="on" cx="50" cy="50" r="44" pathLength="100" style="--to:${(100 - Math.min(1, part) * 100).toFixed(1)}"${part > 0 ? '' : ' hidden'}/></svg><div>${inner}</div></div>`;
export const tally = n => `<span data-count="${n}">${n.toLocaleString('en')}</span>`;
// Count every new number up from nothing, once.
export function count() {
  if (calm.matches) return;
  for (const el of document.querySelectorAll('[data-count]')) {
    const to = +el.dataset.count, t0 = performance.now(), dur = 500 + Math.min(500, to * 4); delete el.dataset.count; if (!to) continue;
    const step = now => { const f = Math.min(1, (now - t0) / dur); el.textContent = Math.round(to * (1 - (1 - f) ** 3)).toLocaleString('en'); if (f < 1 && el.isConnected) requestAnimationFrame(step); }; step(t0);
  }
}
// Pages slide in from the side they sit on: tabs in their order, and anything deeper from the right.
const TABS = ['today', 'challenges', 'habits', 'progress', 'settings']; let was = null;
export function slide(el, sec, deep) {
  const at = Math.max(0, TABS.indexOf(sec)) + (deep ? .5 : 0), from = was; was = at; if (from === null || from === at || calm.matches || !el.animate) return;
  el.animate([{ transform: `translateX(${at > from ? 28 : -28}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 230, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
