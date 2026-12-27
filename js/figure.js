// Exercise illustrations: a jointed figure posed by its shoulder, hip, hands and feet.
// Elbows and knees are solved, so limbs keep their length as it moves between two poses.
import { painter, unit } from './athlete.js';
const ARM = 20, LEG = 26, FLOOR = 122;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function joint(a, b, len, sign) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01;
  if (d > 2 * len) { b = [a[0] + (dx / d) * 2 * len, a[1] + (dy / d) * 2 * len]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = 2 * len; }
  const h = Math.sqrt(Math.max(0, len * len - (d * d) / 4)) * sign;
  return [[(a[0] + b[0]) / 2 - (dy / d) * h, (a[1] + b[1]) / 2 + (dx / d) * h], b];
}
// Straight body from shoulder to foot.
const line = (s, foot, hand, o = {}) => ({ s, h: mix(s, foot, o.r || 0.458), hand, foot, eb: 1, kb: 0, ...o });
const p = (s, h, hand, foot, o = {}) => ({ s, h, hand, foot, ...o });

// Equipment. `ID` is swapped for the figure's own prefix, so gradients never clash between figures.
const box = (a, b, y) => `<rect class="prop" fill="url(#IDwood)" x="${a}" y="${y}" width="${b - a}" height="${FLOOR + 1 - y}" rx="1"/><path class="grain" d="M${a + 2} ${y + 9}H${b - 2}M${a + 2} ${y + 18}H${b - 2}"/><path class="edge" d="M${a + 1} ${y + 1}H${b - 1}"/>`;
const wall = (a, w = 8) => `<rect class="prop" fill="url(#IDwall)" x="${a}" y="-10" width="${w}" height="${FLOOR + 11}"/>`;
const steel = (d, w) => `<path class="steel" stroke-width="${w}" d="${d}"/><path class="shine" stroke-width="${w * .3}" d="${d}"/>`;
const barEnd = steel('M100 -14V0', 3) + '<circle fill="url(#IDbar)" cx="100" cy="0" r="4"/>';
const barLong = steel('M52 0H158', 5);
const table = '<path class="prop" fill="url(#IDwood)" d="M36 62h6V123h-6zM104 62h6V123h-6zM30 56H119V63H30z"/><path class="grain" d="M34 60H76M84 59.5H115M39 70V116M107 70V116"/><path class="edge" d="M31 56.8H118"/>';

const up = line([148, 81], [60, 117], [150, 120]), dn = line([154, 106], [60, 117], [150, 120]);
const hang = p([100, 40], [100, 84], [100, 0], [84, 114], { head: [7, -12] });
const top = p([94, 15], [90, 58], [100, 0], [72, 86], { head: [6, -13] });
const lie = (o = {}) => p([70, 114], [114, 115], [96, 118], [140, 88], o);

const POSES = {
  'wall-pushup': [line([130, 27], [100, 118], [168, 38]), line([152, 38], [100, 118], [168, 40]), wall(170), 1],
  'incline-pushup': [line([136, 48], [70, 118], [150, 82]), line([151, 67], [70, 118], [150, 82]), box(138, 186, 84), 1],
  'knee-pushup': [line([147, 82], [86, 118], [150, 120], { r: .628, foot: [66, 102], kb: -1 }), line([153, 105], [86, 118], [150, 120], { r: .628, foot: [66, 102], kb: -1 }), '', 0],
  pushup: [up, dn, '', 1],
  'diamond-pushup': [{ ...up, hand: [140, 120] }, { ...dn, hand: [140, 120] }, '', 1],
  'decline-pushup': [line([147, 81], [54, 86], [150, 120]), line([149, 105], [54, 86], [150, 120]), box(26, 64, 90), 0],
  'archer-pushup': [{ ...line([150, 84], [60, 117], [140, 120]), hand2: [178, 120] }, { ...line([152, 106], [60, 117], [140, 120]), hand2: [186, 120] }, '', 1],
  'one-arm-pushup': [{ ...up, hand2: [116, 86], eb2: 1 }, { ...dn, hand2: [120, 104], eb2: 1 }, '', 0],
  'wide-pushup': [{ ...up, hand: [164, 120], hand2: [130, 120] }, { ...dn, hand: [170, 120], hand2: [134, 120] }, '', 1],
  'pike-pushup': [p([129, 90], [92, 66], [150, 120], [70, 115], { eb: 1, kb: 0 }), p([138, 104], [100, 80], [152, 120], [70, 115], { head: [12, 7], eb: 1 }), '', 0],
  'clap-pushup': [line([148, 70], [60, 117], [152, 108]), dn, '', 0],

  'dead-hang': [hang, { ...hang, h: [101, 84], foot: [87, 114] }, barEnd, 0],
  'scap-pull': [hang, p([98, 37], [96, 81], [100, 0], [80, 111], { head: [8, -12] }), barEnd, 0],
  'negative-pullup': [top, hang, barEnd, 0],
  chinup: [hang, { ...top, s: [92, 16], eb: -1 }, barEnd, 1],
  pullup: [hang, top, barEnd, 1],
  'l-pullup': [p([98, 40], [96, 84], [100, 0], [147, 80], { kb: 0, head: [7, -12] }), p([94, 15], [90, 58], [100, 0], [141, 54], { head: [6, -13] }), barEnd, 1],
  'archer-pullup': [p([106, 38], [106, 82], [84, 0], [98, 114], { hand2: [130, 0], eb2: 1, head: [0, -14] }), p([92, 14], [97, 58], [84, 0], [90, 90], { hand2: [130, 0], eb2: 1, head: [0, -14] }), barLong, 1],
  'wide-pullup': [p([104, 34], [104, 78], [78, 0], [96, 110], { hand2: [130, 0], eb2: -1, eb: 1, head: [0, -14] }), p([104, 12], [104, 56], [78, 0], [96, 88], { hand2: [130, 0], eb2: -1, eb: 1, head: [0, -14] }), barLong, 1],

  'towel-row': [p([112, 31], [129, 71], [150, 46], [146, 118], {}), p([133, 24], [139, 68], [150, 46], [146, 118], {}), wall(172) + '<path class="towel" d="M150 46L173 50"/>', 0],
  'bent-row': [p([112, 104], [70, 112], [116, 65], [46, 118], { kb: 1, fr: -1 }), p([112, 84], [72, 102], [116, 65], [46, 118], { kb: 1, fr: -1 }), table, 1],
  'table-row': [line([110, 104], [18, 118], [116, 65], { eb: -1, fr: -1 }), line([110, 84], [20, 117], [116, 65], { eb: -1, fr: -1 }), table, 1],
  'raised-row': [line([112, 104], [20, 92], [116, 65], { eb: -1, fr: -1 }), line([111, 84], [20, 92], [116, 65], { eb: -1, fr: -1 }), table + box(6, 28, 96), 1],

  'assisted-squat': [p([104, 24], [101, 68], [140, 46], [100, 118]), p([106, 64], [78, 98], [140, 56], [100, 118]), wall(142), 1],
  squat: [p([100, 23], [100, 67], [139, 30], [100, 118]), p([106, 64], [79, 99], [145, 62], [100, 118]), '', 1],
  'split-squat': [p([100, 31], [100, 75], [108, 68], [124, 118], { foot2: [74, 118] }), p([100, 53], [99, 97], [108, 90], [124, 118], { foot2: [66, 117] }), '', 1],
  'bulgarian-squat': [p([104, 30], [100, 74], [110, 67], [114, 118], { foot2: [58, 92] }), p([102, 52], [92, 95], [108, 88], [114, 118], { foot2: [54, 92] }), box(36, 66, 96), 1],
  'box-pistol': [p([106, 24], [104, 68], [144, 34], [106, 118], { foot2: [140, 104] }), p([96, 50], [76, 90], [135, 54], [106, 118], { foot2: [126, 100] }), box(48, 86, 97), 1],
  'shrimp-squat': [p([104, 24], [100, 68], [142, 34], [100, 118], { foot2: [76, 84], hand2: [84, 60] }), p([114, 63], [87, 98], [152, 64], [100, 118], { foot2: [58, 104], hand2: [82, 84] }), '', 1],
  'pistol-squat': [p([102, 24], [100, 68], [141, 34], [100, 118], { foot2: [140, 102] }), p([109, 65], [84, 101], [148, 66], [100, 118], { foot2: [135, 102] }), '', 1],
  'reverse-lunge': [p([110, 23], [110, 67], [116, 66], [110, 118], { foot2: [108, 118] }), p([100, 52], [98, 96], [108, 90], [118, 118], { foot2: [62, 117] }), '', 1],
  'glute-bridge': [p([62, 115], [106, 116], [98, 119], [132, 118], { kb: -1, head: [-14, -2] }), p([62, 115], [103, 98], [98, 119], [132, 118], { kb: -1, head: [-14, -2] }), '', 1],
  'calf-raise': [p([100, 23], [100, 67], [104, 62], [100, 118]), p([102, 15], [102, 59], [106, 54], [102, 110], { toe: 1 }), '', 0],
  'wall-sit': [p([70, 48], [70, 92], [86, 82], [96, 118]), p([70, 49], [70, 92], [86, 83], [96, 118]), wall(54), 0],
  'jump-squat': [p([106, 64], [79, 99], [72, 78], [100, 118], { eb: -1 }), p([104, 10], [102, 54], [120, -22], [100, 105]), '', 0],

  'dead-bug': [lie({ hand: [70, 76], hand2: [74, 76], foot2: [142, 90] }), lie({ hand: [34, 100], hand2: [74, 76], foot: [164, 110], foot2: [142, 90] }), '', 1],
  plank: [line([146, 97], [51, 117], [167, 117]), line([146, 98], [51, 117], [167, 117]), '', 0],
  'reverse-crunch': [lie({ foot: [142, 92] }), p([70, 114], [108, 98], [96, 118], [102, 62]), '', 1],
  'leg-raise': [lie({ foot: [165, 110], kb: 0 }), lie({ foot: [118, 64] }), '', 1],
  'hollow-hold': [p([73, 104], [114, 115], [38, 88], [163, 100], { kb: 0, head: [-10, -7] }), p([73, 102], [114, 115], [38, 86], [163, 98], { head: [-10, -7] }), '', 0],
  'hanging-knee-raise': [hang, p([98, 40], [98, 84], [100, 0], [124, 106], { head: [7, -12] }), barEnd, 1],
  'v-up': [p([70, 114], [114, 115], [31, 112], [165, 112], { kb: 0 }), p([86, 82], [112, 115], [124, 72], [146, 76], { head: [-3, -13] }), '', 1],
  'hanging-leg-raise': [hang, p([96, 40], [94, 84], [100, 0], [142, 66], { head: [7, -12] }), barEnd, 1],
  'l-sit': [p([98, 63], [94, 106], [101, 101], [146, 102], { kb: 0 }), p([98, 62], [94, 105], [101, 101], [146, 100]), box(92, 112, 103), 0],
  'side-plank': [line([140, 96], [48, 117], [122, 118], { hand2: [142, 57], eb: -1 }), line([140, 95], [48, 117], [122, 118], { hand2: [142, 56], eb: -1 }), '', 0],
  'bicycle-crunch': [p([76, 101], [114, 114], [60, 88], [138, 88], { head: [-10, -8], foot2: [164, 104], eb: 1 }), p([76, 101], [114, 114], [60, 88], [164, 104], { head: [-10, -8], foot2: [138, 88], eb: 1 }), '', 0],
  'mountain-climber': [{ ...up, kb: -1, foot: [60, 117], foot2: [108, 112] }, { ...up, foot: [108, 112], foot2: [60, 117] }, '', 0],
};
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
    if (o.toe) return { q: [an[0], top - 10.2], a: angle([.62 * sg.fr, .78]) };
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
  const [A, B, prop] = POSES[id];
  // Elbows point toward the feet by default; knees point the way the body faces.
  const eb = B.eb ?? A.eb ?? -1, sg = { eb, eb2: A.eb2 ?? eb, kb: A.kb ?? -1, fr: A.fr ?? 1 };
  const full = (o, z) => { const r = { ...z, ...o }; r.head = o.head || z.head; r.hand2 ||= [r.hand[0] + 3, r.hand[1]]; r.foot2 ||= [r.foot[0] + 4, r.foot[1]]; return r; };
  const a = full(A, { head: B.head, hand2: B.hand2, foot2: B.foot2 }), b = full(B, { head: A.head, hand2: A.hand2, foot2: A.foot2 });
  return solved[id] = { a, b, sg, ea: ends(a, sg, prop), eb: ends(b, sg, prop), grip: /steel|towel/.test(prop) || prop.startsWith(table) };
}
function body(id, t, uid) {
  const { a, b, sg, ea, eb, grip } = setup(id), P = painter(uid), v = k => mix(a[k], b[k], t);
  const s = v('s'), h = v('h'), hd = mix(headAt(a), headAt(b), t), far = q => [q[0] + 1.5, q[1] - .6];
  const [e1, w1] = joint(s, v('hand'), ARM, sg.eb), [e2, w2] = joint(far(s), v('hand2'), ARM, sg.eb2);
  const [k1, f1] = joint(h, mix(ea.f1.q, eb.f1.q, t), LEG, sg.kb), [k2, f2] = joint(far(h), mix(ea.f2.q, eb.f2.q, t), LEG, sg.kb);
  const toe = k => turn(ea[k].a, eb[k].a, t), palm = k => turn(ea[k], eb[k], t);
  // Shadow: wide and soft under the body, tight and dark wherever something touches the floor.
  const xs = [s[0], h[0], hd[0], k1[0], f1[0]], x0 = Math.min(...xs) - 9, x1 = Math.max(...xs) + 9, up = Math.max(0, FLOOR - Math.max(f1[1], f2[1], h[1], w1[1]) - 6);
  const blot = (x, y, rx, ry, o) => `<ellipse fill="url(#${uid}shadow)" cx="${x.toFixed(1)}" cy="${y}" rx="${rx.toFixed(1)}" ry="${ry}" opacity="${o.toFixed(2)}"/>`;
  const touch = [f2, f1, w2, w1].map(q => { const g = FLOOR - q[1]; return g < 14 ? blot(q[0] + 1, 124, 11, 2.4, 1 - Math.max(0, g) / 16) : ''; }).join('');
  return blot((x0 + x1) / 2 - 3, 125, (x1 - x0) / 2 + 6, 5, .75 / (1 + up / 14)) + touch
    + P.arm(far(s), e2, w2, sg.eb2, 1) + P.hand(w2, palm('p2'), sg.fr, grip, 1) + P.sleeve(far(s), e2, sg.eb2, 1)
    + P.leg(far(h), k2, f2, sg.fr, 1) + P.shoe(f2, toe('f2'), sg.fr, 1) + P.shorts(far(h), k2, sg.fr, 1)
    + P.leg(h, k1, f1, sg.fr) + P.shoe(f1, toe('f1'), sg.fr) + P.shorts(h, k1, sg.fr)
    + P.neck(s, h, hd, sg.fr) + P.torso(h, s, sg.fr) + P.head(hd, unit(s, hd), sg.fr)
    + P.arm(s, e1, w1, sg.eb) + P.hand(w1, palm('p1'), sg.fr, grip) + P.sleeve(s, e1, sg.eb);
}
// Crop to the movement, so floor exercises aren't lost in empty space.
function frame(id) {
  const [A, B, prop] = POSES[id], xs = [], ys = [];
  for (const o of [A, B]) {
    const d = Math.hypot(o.s[0] - o.h[0], o.s[1] - o.h[1]) || 1, hd = o.head || [(o.s[0] - o.h[0]) / d * 14, (o.s[1] - o.h[1]) / d * 14];
    for (const q of [o.s, o.h, o.hand, o.foot, o.hand2, o.foot2, [o.s[0] + hd[0], o.s[1] + hd[1] - 5]]) if (q) { xs.push(q[0]); ys.push(q[1]); }
  }
  if (prop) { xs.push(...prop.matchAll(/<rect[^>]* x="(\d+)" y="-?\d+" width="(\d+)"/g).flatMap(m => [+m[1], +m[1] + +m[2]])); if (prop === table) { xs.push(30); ys.push(56); } }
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
export function figure(id, { move = false, label = '' } = {}) {
  const a = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"', u = `f${made++}`;
  const [x, y, w, h] = frame(id);
  return `<svg class="fig${move ? ' scene' : ''}" viewBox="${x} ${y} ${w} ${h}" ${a}${move ? ` data-move="${id}" data-u="${u}"` : ''}>${defs(u)}${move ? gym(u, x + w / 2) : `<path class="ground" d="M${x + 3} 124H${x + w - 3}"/>`}${POSES[id][2].replaceAll('#ID', '#' + u)}<g>${body(id, still(id), u)}</g></svg>`;
}
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: true };
let running = false;
export function animate() {
  if (running || calm.matches) return;
  running = true;
  const tick = now => {
    const figs = document.querySelectorAll('.fig[data-move]');
    if (!figs.length || calm.matches) { running = false; return; }
    const c = (now % 3200) / 3200; // ease out and back, with a short pause at each end
    const raw = c < .5 ? c * 2 : 2 - c * 2, k = Math.min(1, Math.max(0, (raw - .12) / .76)), t = k * k * (3 - 2 * k);
    for (const f of figs) f.lastElementChild.innerHTML = body(f.dataset.move, t, f.dataset.u);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
