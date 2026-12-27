// How each exercise moves through time. Poses say where the body goes; this says when, so it moves like a person:
// down slowly, up with effort, a pause at each end, jumps that obey gravity, and breathing in the holds.
import { POSES } from './poses.js';

const smooth = x => x * x * x * (10 - 15 * x + 6 * x * x);           // starts and stops gently, like a real limb
const drive = x => smooth(x) + .2 * x * (1 - x) * Math.sin(2 * Math.PI * x); // strong start, slower through the hardest part
const NEGATIVE = ['negative-pullup', 'nordic-negative', 'dragon-negative'];
const JUMP = { 'jump-squat': [0, 1], 'clap-pushup': [1, 0], burpee: [.5, 0], 'burpee-pushup': [.5, 0] }; // [t on the ground, t in the air]
const LEAP = ['skater-jump', 'jumping-lunge'];                       // land on the other side
const HOLD_AT_END = ['superman-hold'];
const SIDE_TO_SIDE = ['russian-twist', 'hollow-rock'];
const LIFTS = { 'scap-pull': 1, 'hanging-knee-raise': 1, 'side-dip': 0 }; // small movements: which end is the top

const mass = o => o.s[1] * .4 + o.h[1] * .36 + o.hand[1] * .06 + (o.hand2 || o.hand)[1] * .06 + o.foot[1] * .06 + (o.foot2 || o.foot)[1] * .06;
const far = (a, b) => Math.max(...['s', 'h', 'hand', 'foot', 'hand2', 'foot2'].map(k => (a[k] && b[k] ? Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]) : 0)));

// Steps: [milliseconds, from, to, easing, effort, breath out (1) or in (0)]
function script(id) {
  const [A, B, , , M] = POSES[id], fast = A.fast, up = mass(A) - mass(B);
  if (JUMP[id]) {
    const [g, a] = JUMP[id], at = k => g + (a - g) * k, out = x => 1 - (1 - x) ** 2;
    const jump = [[260, at(0), at(-.07), smooth, .5, 0], [230, at(-.07), at(.62), x => x * x, 1, 1], [230, at(.62), at(1), out, .4, 1], [230, at(1), at(.62), x => x * x, .2, 0], [300, at(.62), at(-.05), out, .9, 0], [260, at(-.05), at(0), smooth, .5, 0]];
    return { kind: 'jump', ground: g, air: a, steps: M ? [[430, .5, 1, smooth, .8, 1], [220, 1, 1, smooth, .8, 1], [430, 1, .5, smooth, .8, 0], ...jump] : [...jump, [180, at(0), at(0), smooth, .4, 0]] };
  }
  if (LEAP.includes(id)) return { kind: 'leap', steps: [0, 1].flatMap(n => [[300, n, n, smooth, .8, 0], [560, n, 1 - n, x => x * .55 + smooth(x) * .45, .9, 1], [160, 1 - n, 1 - n, smooth, 1, 0]]) };
  if (id === 'skipping') return { kind: 'skip', steps: [[330, 0, 1, x => Math.sin(Math.PI * x), .5, 1], [110, 0, 0, smooth, .7, 0]] };
  if (fast >= 4200 || HOLD_AT_END.includes(id)) return { kind: 'stretch', steps: [[1500, 0, 1, smooth, .3, 1], [1900, 1, 1, smooth, .3, 0], [1200, 1, 0, smooth, .3, 1], [600, 0, 0, smooth, .1, 0]] };
  if (fast) return { kind: 'quick', steps: [[fast / 2, 0, 1, x => (1 - Math.cos(Math.PI * x)) / 2, .7, 1], [fast / 2, 1, 0, x => (1 - Math.cos(Math.PI * x)) / 2, .7, 0]] };
  if (far(A, B) < 8 && !M && !(id in LIFTS)) return { kind: 'hold', steps: [[1900, 0, 1, smooth, .75, 0], [2100, 1, 0, smooth, .75, 1]] };
  if (NEGATIVE.includes(id)) return { kind: 'negative', steps: [[3600, 0, 1, x => x * .5 + smooth(x) * .5, .9, 1], [250, 1, 1, smooth, .3, 0], [1000, 1, 0, smooth, .4, 0], [400, 0, 0, smooth, .6, 0]] };
  if (id === 'pulse-squat') return { kind: 'pulse', steps: [[480, 0, 1, smooth, .9, 1], [480, 1, 0, smooth, .9, 0]] };
  if ((Math.abs(up) < 1.5 && !(id in LIFTS)) || SIDE_TO_SIDE.includes(id)) return { kind: 'alternate', steps: [[850, 0, 1, smooth, .6, 1], [170, 1, 1, smooth, .5, 0], [850, 1, 0, smooth, .6, 1], [170, 0, 0, smooth, .5, 0]] };
  // Strength: work out which end is the top, then lower slowly and drive up.
  const top = LIFTS[id] ?? (up > 0 ? 1 : 0), low = 1 - top;
  return { kind: 'strength', top, steps: [[1500, top, low, smooth, .6, 0], [170, low, low, smooth, .85, 0], [950, low, top, drive, 1, 1], [430, top, top, smooth, .3, .5]] };
}
const made = {};
export const plan = id => made[id] ??= (() => { const p = script(id); p.length = p.steps.reduce((n, s) => n + s[0], 0); return p; })();

// Everything about one instant: t (between the poses), effort and breath (0 to 1), and the parts that lag behind.
export function moment(id, ms) {
  const p = plan(id);
  const look = at => {
    let left = ((at % p.length) + p.length) % p.length, i = 0;
    while (left >= p.steps[i][0]) { left -= p.steps[i][0]; i++; }
    const [d, a, b, ease, effort, out] = p.steps[i], x = left / d, was = p.steps[(i + p.steps.length - 1) % p.steps.length], k = smooth(Math.min(1, left / 260));
    return { t: a + (b - a) * ease(x), effort: was[4] + (effort - was[4]) * k, breath: 1 - (was[5] + (out - was[5]) * smooth(Math.min(1, x * 1.15))), x, i };
  };
  const now = look(ms), { t, effort, breath } = now;
  // Runners rise a little on every step; a jumping jack leaves the floor between its two positions.
  const mid = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const lift = id === 'jumping-jack' ? 6 * mid : 0, bob = ['high-knees', 'butt-kick', 'fast-feet'].includes(id) ? 2.4 * mid : 0;
  return { t, effort, breath, lag: look(ms - 70).t, lift, bob };
}
