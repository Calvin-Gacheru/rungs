// One line chart, used everywhere: time across, one measure up, a crosshair on touch, hover or arrow keys, and a table underneath.
import { esc } from './ui.js';
const day = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const nice = v => { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
const live = new Map(), ro = new ResizeObserver(l => l.forEach(x => draw(x.target)));
export function stopCharts() { ro.disconnect(); live.clear(); }
// points: [{ t, v }]. zero: start the scale at 0 (counts) or fit it to the data (body weight).
export const chart = (id, points, { name, unit, goal, zero = true, h = 200 }) => `<figure class="plot"><div class="plotbox" id="${id}" style="height:${h}px" tabindex="0" role="img" aria-label="${esc(`${name}: ${points.length} ${points.length === 1 ? 'entry' : 'entries'}, latest ${points.at(-1).v} ${unit} on ${day(points.at(-1).t)}. Use the arrow keys to read each one.`)}"></div>
  <p class="sr" aria-live="polite" id="${id}-say"></p><details><summary>Show as a table</summary><table><thead><tr><th scope="col">Date</th><th scope="col">${esc(unit[0].toUpperCase() + unit.slice(1))}</th></tr></thead><tbody>${[...points].reverse().map(p => `<tr><td>${new Date(p.t).toLocaleDateString()}</td><td>${p.v}</td></tr>`).join('')}</tbody></table></details></figure>`;
export function mount(id, points, opt) {
  const box = document.getElementById(id); if (!box) return; live.set(box, { points, ...opt, at: null });
  const move = i => { const c = live.get(box); if (!c || c.at === i) return; c.at = i; draw(box); };
  box.onpointermove = box.onpointerdown = e => { const c = live.get(box), x = e.clientX - box.getBoundingClientRect().left; if (c?.X) move(c.points.reduce((m, p, i) => (Math.abs(c.X(p.t) - x) < Math.abs(c.X(c.points[m].t) - x) ? i : m), 0)); };
  box.onpointerleave = box.onblur = () => move(null);
  box.onkeydown = e => { const c = live.get(box), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); move(Math.max(0, Math.min(c.points.length - 1, c.at === null ? c.points.length - 1 : c.at + d))); const p = c.points[c.at]; document.getElementById(`${id}-say`).textContent = `${day(p.t)}: ${p.v} ${c.unit}`; };
  ro.observe(box); draw(box);
}
function draw(box) {
  const c = live.get(box), W = box.clientWidth, H = box.clientHeight; if (!c || !W) return;
  const P = c.points, vs = P.map(p => p.v).concat(c.goal || []), hi = Math.max(...vs), lo = c.zero === false ? Math.min(...vs) : 0;
  const step = nice(Math.max(hi - lo, c.zero === false ? 2 : 4) / 3), a = Math.floor(lo / step) * step, b = Math.max(a + step, Math.ceil(hi / step) * step);
  const l = 36, r = 44, t = 22, f = 26, t0 = P[0].t, t1 = P.at(-1).t, X = c.X = v => (t1 === t0 ? (l + W - r) / 2 : l + (v - t0) / (t1 - t0) * (W - l - r)), Y = v => t + (b - v) / (b - a) * (H - t - f), fix = v => String(+v.toFixed(1));
  const ticks = []; for (let v = a; v <= b + step / 1e3; v += step) ticks.push(v);
  const end = P.length - 1, dot = (i, big) => `<circle cx="${X(P[i].t)}" cy="${Y(P[i].v)}" r="${big ? 6 : 4.5}"/>`, at = c.at;
  box.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${ticks.map(v => `<path class="g" d="M${l} ${Y(v)}H${W - r}"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${fix(v)}</text>`).join('')}
    ${c.goal ? `<path class="ref" d="M${l} ${Y(c.goal)}H${W - r}"/><text x="${l + 4}" y="${Y(c.goal) - 6}">${c.goalName || 'Goal'} ${c.goal}</text>` : ''}<path class="l" d="M${P.map(p => `${X(p.t)} ${Y(p.v)}`).join('L')}"/>${P.length <= 12 ? P.map((_, i) => dot(i)).join('') : dot(end)}
    ${at === null ? `<text class="t" x="${X(P[end].t) + (P.length > 1 ? 10 : 0)}" y="${Y(P[end].v) + (P.length > 1 ? 4 : -11)}" text-anchor="${P.length > 1 ? 'start' : 'middle'}">${P[end].v}</text>` : `<path class="x" d="M${X(P[at].t)} ${t - 8}V${H - f}"/>${dot(at, true)}`}
    <text x="${P.length > 1 ? l : X(t0)}" y="${H - 6}" text-anchor="${P.length > 1 ? 'start' : 'middle'}">${day(t0)}</text>${day(t0) !== day(t1) ? `<text x="${W - r}" y="${H - 6}" text-anchor="end">${day(t1)}</text>` : ''}</svg>${at === null ? '' : `<div class="tip"><strong>${P[at].v} ${esc(c.unit)}</strong><span>${day(P[at].t)}</span></div>`}`;
  const tip = box.querySelector('.tip'); if (tip) tip.style.left = `${Math.max(0, Math.min(W - tip.offsetWidth, X(P[at].t) - tip.offsetWidth / 2))}px`;
}
