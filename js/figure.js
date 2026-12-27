// Exercise illustrations: a jointed figure posed by its shoulder, hip, hands and feet.
// Elbows and knees are solved, so limbs keep their length as it moves between two poses.
import { painter, unit } from './athlete.js';
import { POSES, ARM, LEG, FLOOR, mix } from './poses.js';
function joint(a, b, len, sign, max = 99) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01;
  if (d > 2 * len) { b = [a[0] + (dx / d) * 2 * len, a[1] + (dy / d) * 2 * len]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = 2 * len; }
  const h = Math.min(max, Math.sqrt(Math.max(0, len * len - (d * d) / 4))) * sign;
  return [[(a[0] + b[0]) / 2 - (dy / d) * h, (a[1] + b[1]) / 2 + (dx / d) * h], b];
}

export const hasPose = id => id in POSES;
export const still = id => POSES[id][3];

const headAt = o => { const [x, y] = unit(o.h, o.s), hd = o.head || [x * 14, y * 14]; return [o.s[0] + hd[0], o.s[1] + hd[1]]; };
const angle = v => Math.atan2(v[1], v[0]);
const turn = (a, b, t) => { let d = b - a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return [Math.cos(a + d * t), Math.sin(a + d * t)]; };
// How each foot and hand sits at one end of the movement: flat, up on the toes, on the heel, or free.
function ends(o, sg, props) {
  const rects = [...props.matchAll(/<rect class="prop"[^>]* x="(\d+)" y="(-?\d+)" width="(\d+)"/g)].map(m => m.slice(1).map(Number));
  const under = q => Math.min(FLOOR + 1, ...rects.filter(r => r[1] > 0 && q[0] >= r[0] - 2 && q[0] <= r[0] + r[2] + 2 && q[1] <= r[1]).map(r => r[1]));
  const foot = q => {
    const [knee, an] = joint(o.h, q, LEG, sg.kb), u = unit(knee, an), n = [u[1] * sg.fr, -u[0] * sg.fr], top = under(an), near = top - an[1] < 8;
    const tip = [.62 * -Math.sign(u[0] || -sg.fr), .78], ahead = (an[0] - o.h[0]) * sg.fr > 0;
    if (o.point && near) return { q: an, a: angle(u) };
    if (o.toe && top - an[1] < 16) return { q: [an[0], top - 10.2], a: angle([.62 * sg.fr, .78]) };
    if (near && u[1] > .3 && (ahead || (u[1] > .6 && Math.abs(u[0]) < .45))) return { q: [an[0], top - 4.6], a: angle([Math.sign(n[0]), 0]) };
    if (near && n[1] > .3) return { q: [an[0], top - 10.2], a: angle(tip) };
    if (near) return { q: an, a: angle(n) };
    return { q: an, a: angle([n[0] * .85 + u[0] * .53, n[1] * .85 + u[1] * .53]) };
  };
  const palm = (q, eb) => {
    const [el, w] = joint(o.s, q, ARM, eb), u = unit(el, w), ahead = Math.sign(o.s[0] - o.h[0]) || 1;
    if (rects.some(r => r[1] < 0 && Math.abs(r[0] - w[0]) < 4)) return angle([0, -1]);
    if (under(w) - w[1] < 6) return angle([Math.abs(u[0]) > .5 ? Math.sign(u[0]) : ahead, 0]);
    return angle(u);
  };
  return { f1: foot(o.foot), f2: foot(o.foot2), p1: palm(o.hand, sg.eb), p2: palm(o.hand2, sg.eb2) };
}
const solved = {};
function setup(id) {
  if (solved[id]) return solved[id];
  const [A, B, prop, , M] = POSES[id], keys = M ? [A, M, B] : [A, B], pick = k => keys.find(o => o[k] !== undefined)?.[k];
  // Elbows point toward the feet by default; knees point the way the body faces.
  const eb = B.eb ?? A.eb ?? -1, sg = { eb, eb2: A.eb2 ?? eb, kb: A.kb ?? -1, fr: A.fr ?? 1 };
  const all = keys.map(o => { const r = { bow: 0, ...o }; r.head ??= pick('head'); r.point ??= pick('point'); r.hand2 ??= pick('hand2') || [r.hand[0] + 3, r.hand[1]]; r.foot2 ??= pick('foot2') || [r.foot[0] + 4, r.foot[1]]; return r; });
  return solved[id] = { keys: all, sg, ends: A.view ? null : all.map(o => ends(o, sg, prop)), grip: /steel|towel" d="M1[05]/.test(prop) || prop.includes('M30 56') || !!A.fist, arc: A.arc, link: A.link, view: A.view };
}
// The two poses either side of moment t, and how far between them.
const span = (keys, t) => { const n = keys.length - 1, i = Math.min(n - 1, Math.floor(t * n)); return [i, t * n - i]; };
function swing(s, a, b, t, way) { // move a hand round the shoulder
  const u = [a[0] - s[0], a[1] - s[1]], v = [b[0] - s[0], b[1] - s[1]]; let d = angle(v) - angle(u);
  if (way < 0 && d > 0) d -= 2 * Math.PI; if (way > 0 && d < 0) d += 2 * Math.PI;
  const r = Math.hypot(...u) * (1 - t) + Math.hypot(...v) * t, g = angle(u) + d * t; return [s[0] + Math.cos(g) * r, s[1] + Math.sin(g) * r];
}
// Seen from the front, or from above for exercises done face down.
function facing(id, t, uid) {
  const { keys, arc, view } = setup(id), [i, w] = span(keys, t), a = keys[i], b = keys[i + 1], P = painter(uid), v = k => mix(a[k], b[k], w);
  const s = v('s'), h = v('h'), [ux, uy] = unit(h, s), at = (o, k) => [o[0] - uy * k, o[1] + ux * k], up = view === 'top';
  const sides = [-1, 1].map(k => {
    const sh = at(s, k * 9.5), hp = at(h, k * 4.6), hk = k < 0 ? 'hand' : 'hand2', fk = k < 0 ? 'foot' : 'foot2';
    const to = arc ? swing(sh, a[hk], b[hk], w, -k) : v(hk);
    const down = (to[0] - sh[0]) * ux + (to[1] - sh[1]) * uy < 0; // elbows point outwards whether the arm is up or down
    const [el, wr] = joint(sh, to, ARM, down ? -k : k, 13), [kn, an] = joint(hp, v(fk), LEG, -k, 9);
    return { k, sh, hp, el, wr, kn, an };
  });
  const blot = (x, y, rx, ry, o) => `<ellipse fill="url(#${uid}shadow)" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry}" opacity="${o.toFixed(2)}"/>`;
  let out = up ? blot(s[0] - 40, s[1] + 4, 92, 20, .7) : blot((sides[0].an[0] + sides[1].an[0]) / 2, 125, Math.abs(sides[1].an[0] - sides[0].an[0]) / 2 + 24, 5, .7 / (1 + Math.max(0, FLOOR - 6 - Math.max(sides[0].an[1], sides[1].an[1])) / 12));
  // The foot further back is drawn first.
  for (const q of [...sides].sort((m, n) => m.an[1] - n.an[1])) out += P.leg(q.hp, q.kn, q.an, q.k) + (up ? P.sole(q.an, unit(q.kn, q.an)) : P.toes(q.an, q.k)) + P.shorts(q.hp, q.kn, q.k);
  out += P.neck(s, h, [s[0] + ux * 12, s[1] + uy * 12], 0) + P.chest(h, s) + P.face([s[0] + ux * 16, s[1] + uy * 16], [ux, uy], up);
  for (const q of sides) out += P.arm(q.sh, q.el, q.wr, q.k) + P.hand(q.wr, unit(q.el, q.wr), q.k, false) + P.sleeve(q.sh, q.el, q.k);
  return out;
}
export function body(id, t, uid) {
  if (setup(id).view) return facing(id, t, uid);
  const { keys, sg, ends: E, grip, arc, link } = setup(id), [i, w] = span(keys, t), a = keys[i], b = keys[i + 1], ea = E[i], eb = E[i + 1], P = painter(uid), v = k => mix(a[k], b[k], w);
  const s = v('s'), h = v('h'), hd = mix(headAt(a), headAt(b), w), far = q => [q[0] + 1.5, q[1] - .6], bow = a.bow + (b.bow - a.bow) * w;
  const reach = k => (arc ? swing(s, a[k], b[k], w, arc) : v(k));
  const [e1, w1] = joint(s, reach('hand'), ARM, sg.eb), [e2, w2] = joint(far(s), reach('hand2'), ARM, sg.eb2);
  const [k1, f1] = joint(h, mix(ea.f1.q, eb.f1.q, w), LEG, sg.kb), [k2, f2] = joint(far(h), mix(ea.f2.q, eb.f2.q, w), LEG, sg.kb);
  // Knees and elbows rest on the floor; they never pass through it.
  for (const q of [k1, k2]) q[1] = Math.min(q[1], 118); for (const q of [e1, e2]) q[1] = Math.min(q[1], 120);
  const toe = k => turn(ea[k].a, eb[k].a, w), palm = (k, el, wr) => (arc ? unit(el, wr) : turn(ea[k], eb[k], w));
  const band = link === 'band' ? `<path class="band" d="M100 2L${k1[0].toFixed(1)} ${(k1[1] + 3).toFixed(1)}"/>` : '';
  const ropeY = 190 * t - 40, rope = link === 'rope' ? `<path class="rope" opacity="${Math.abs(2 * t - 1).toFixed(2)}" d="M${w1[0].toFixed(1)} ${w1[1].toFixed(1)}C${(w1[0] + 44).toFixed(1)} ${ropeY.toFixed(1)} ${(w1[0] - 66).toFixed(1)} ${ropeY.toFixed(1)} ${w2[0].toFixed(1)} ${w2[1].toFixed(1)}"/>` : '';
  // Shadow: wide and soft under the body, tight and dark wherever something touches the floor.
  const xs = [s[0], h[0], hd[0], k1[0], f1[0]], x0 = Math.min(...xs) - 9, x1 = Math.max(...xs) + 9, up = Math.max(0, FLOOR - Math.max(f1[1], f2[1], h[1], w1[1]) - 6);
  const blot = (x, y, rx, ry, o) => `<ellipse fill="url(#${uid}shadow)" cx="${x.toFixed(1)}" cy="${y}" rx="${rx.toFixed(1)}" ry="${ry}" opacity="${o.toFixed(2)}"/>`;
  const touch = [f2, f1, w2, w1].map(q => { const g = FLOOR - q[1]; return g < 14 ? blot(q[0] + 1, 124, 11, 2.4, 1 - Math.max(0, g) / 16) : ''; }).join('');
  return blot((x0 + x1) / 2 - 3, 125, (x1 - x0) / 2 + 6, 5, .75 / (1 + up / 14)) + touch
    + P.arm(far(s), e2, w2, sg.eb2, 1) + P.hand(w2, palm('p2', e2, w2), sg.fr, grip, 1) + P.sleeve(far(s), e2, sg.eb2, 1)
    + P.leg(far(h), k2, f2, sg.fr, 1) + P.shoe(f2, toe('f2'), sg.fr, 1) + P.shorts(far(h), k2, sg.fr, 1)
    + P.leg(h, k1, f1, sg.fr) + P.shoe(f1, toe('f1'), sg.fr) + P.shorts(h, k1, sg.fr)
    + P.neck(s, h, hd, sg.fr) + P.torso(h, s, sg.fr, bow) + P.head(hd, unit(s, hd), sg.fr)
    + P.arm(s, e1, w1, sg.eb) + P.hand(w1, palm('p1', e1, w1), sg.fr, grip) + P.sleeve(s, e1, sg.eb) + band + rope;
}
// Crop to the movement, so floor exercises aren't lost in empty space.
function frame(id) {
  const [A, B, prop, , M] = POSES[id], xs = [], ys = [];
  if (A.view === 'top') return [12, 18, 172, 124];
  for (const o of [A, B, M].filter(Boolean)) {
    const d = Math.hypot(o.s[0] - o.h[0], o.s[1] - o.h[1]) || 1, hd = o.head || [(o.s[0] - o.h[0]) / d * 14, (o.s[1] - o.h[1]) / d * 14];
    for (const q of [o.s, o.h, o.hand, o.foot, o.hand2, o.foot2, [o.s[0] + hd[0], o.s[1] + hd[1] - 5]]) if (q) { xs.push(q[0]); ys.push(q[1]); }
  }
  if (prop) { xs.push(...prop.matchAll(/<rect[^>]* x="(\d+)" y="-?\d+" width="(\d+)"/g).flatMap(m => [+m[1], +m[1] + +m[2]])); if (prop.includes('M30 56')) { xs.push(30); ys.push(56); } }
  let x0 = Math.min(...xs) - 12, x1 = Math.max(...xs) + 12;
  const y0 = Math.min(...ys) - 12, h = 128 - y0, w = Math.max(x1 - x0, h * 1.25, 130), mid = (x0 + x1) / 2;
  return [mid - w / 2, y0, w, h].map(n => Math.round(n));
}
const stop = (o, c, a = 1) => `<stop offset="${o}" style="stop-color:${c};stop-opacity:${a}"/>`;
const defs = u => `<defs><radialGradient id="${u}shadow">${stop(0, '#050a1c', .55)}${stop(.55, '#050a1c', .3)}${stop(1, '#050a1c', 0)}</radialGradient>
<linearGradient id="${u}wood" x2=".25" y2="1">${stop(0, '#d9a56c')}${stop(.4, '#b98048')}${stop(1, '#83532b')}</linearGradient>
<linearGradient id="${u}wall">${stop(0, '#ece7dc')}${stop(.3, '#d3cdc0')}${stop(1, '#a59f94')}</linearGradient>
<radialGradient id="${u}bar" cx=".62" cy=".25" r=".8">${stop(0, '#fff')}${stop(.35, '#aeb6c4')}${stop(1, '#3f4757')}</radialGradient></defs>`;
// The gym floor behind the main figure. It runs past the drawing on every side; the page crops it.
function gym(u, mid) {
  const back = 108, boards = [], X = 1600;
  for (let i = -60; i <= 60; i++) boards.push(`M${mid + i * 9} ${back}L${mid + i * 150} 700`);
  return `<defs><linearGradient id="${u}floor" gradientUnits="userSpaceOnUse" x1="0" y1="${back}" x2="0" y2="260">${stop(0, 'var(--floor-l)')}${stop(1, 'var(--floor-d)')}</linearGradient>
<radialGradient id="${u}lamp" gradientUnits="userSpaceOnUse" cx="${mid}" cy="40" r="150">${stop(0, '#fff', .2)}${stop(1, '#fff', 0)}</radialGradient>
<linearGradient id="${u}line" gradientUnits="userSpaceOnUse" x1="${mid - 125}" y1="0" x2="${mid + 125}" y2="0">${stop(0, '#fff', 0)}${stop(.25, '#fff', .55)}${stop(.75, '#fff', .55)}${stop(1, '#fff', 0)}</linearGradient>
<radialGradient id="${u}pool">${stop(0, '#fff', .24)}${stop(1, '#fff', 0)}</radialGradient></defs>
<g class="gym"><rect x="${mid - 150}" y="-110" width="300" height="300" fill="url(#${u}lamp)"/><rect x="${mid - X}" y="${back}" width="${X * 2}" height="1200" fill="url(#${u}floor)"/>
<path class="board" d="${boards.join('')}"/><path class="skirt" d="M${mid - X} ${back}H${mid + X}"/><rect x="${mid - 125}" y="113.2" width="250" height="1.6" fill="url(#${u}line)"/><ellipse cx="${mid}" cy="126" rx="125" ry="17" fill="url(#${u}pool)"/></g>`;
}
let made = 0;
export function figure(id, { move = false, label = '', plain = false } = {}) {
  const top = POSES[id][0].view === 'top', scene = move && !top && !plain;
  const a = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"', u = `f${made++}`;
  const [x, y, w, h] = frame(id);
  return `<svg class="fig${scene ? ' scene' : ''}" viewBox="${x} ${y} ${w} ${h}" ${a}${move ? ` data-move="${id}" data-u="${u}"` : ''}>${defs(u)}${top ? '' : scene ? gym(u, x + w / 2) : `<path class="ground" d="M${x + 3} 124H${x + w - 3}"/>`}${POSES[id][2].replaceAll('#ID', '#' + u)}<g>${body(id, still(id), u)}</g></svg>`;
}
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: true };
let running = false;
export function animate() {
  if (running || calm.matches) return;
  running = true;
  const tick = now => {
    const figs = document.querySelectorAll('.fig[data-move]');
    if (!figs.length || calm.matches) { running = false; return; }
    for (const f of figs) {
      const ms = POSES[f.dataset.move][0].fast || 3200, c = (now % ms) / ms; // ease out and back, with a short pause at each end
      const raw = c < .5 ? c * 2 : 2 - c * 2, k = Math.min(1, Math.max(0, (raw - .12) / .76)), t = k * k * (3 - 2 * k);
      f.lastElementChild.innerHTML = body(f.dataset.move, t, f.dataset.u);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
