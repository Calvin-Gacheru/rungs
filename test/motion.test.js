import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, moment } from '../js/motion.js';
import { body } from '../js/figure.js';
import { POSES } from '../js/poses.js';

const IDS = Object.keys(POSES);
// The rope is left out: it really does whip round.
const numbers = html => html.replace(/<path class="rope".*?\/>/g, '').replace(/<ellipse.*?\/>/g, '').replace(/<linearGradient.*?<\/linearGradient>/gs, '').match(/ d="M[^"]+"|matrix\([^)]+\)/g).flatMap(s => s.match(/-?\d+\.?\d*/g).map(Number));

test('every movement loops smoothly, with no sudden jumps', () => {
  // In these two the legs cross, so the order they are drawn in changes and the numbers can't be lined up.
  for (const id of IDS.filter(x => x !== 'skater-jump' && x !== 'curtsy-lunge')) {
    const L = plan(id).length; let last = null, worst = 0;
    for (let ms = 0; ms <= L; ms += 16) { // one screen frame at a time, all the way round
      const m = moment(id, ms % L), now = numbers(body(id, m.t, 'u', m));
      if (last && last.length === now.length) worst = Math.max(worst, ...now.map((n, i) => Math.abs(n - last[i])));
      last = now;
    }
    assert.ok(worst < 18, `${id} jumps ${worst.toFixed(1)}`);
  }
});
test('strength exercises go down slower than they come up', () => {
  for (const id of ['pushup', 'squat', 'pullup', 'glute-bridge', 'bent-dip']) {
    const [down, , up] = plan(id).steps; assert.ok(down[0] > up[0] * 1.3, id);
  }
  assert.equal(plan('pushup').top, 0); assert.equal(plan('pullup').top, 1);
});
test('planted feet stay planted', () => {
  const foot = (id, ms) => { const m = moment(id, ms), t = [...body(id, m.t, 'u', m).matchAll(/matrix\(([^)]+)\)"><linearGradient id="[^"]+"[^>]*>(?:<stop[^>]*>)+<\/linearGradient><path fill="var\(--sock\)" d/g)].at(-1)[1].split(' ').map(Number); return [t[4], t[5]]; };
  for (const id of ['squat', 'pushup', 'split-squat', 'bent-dip', 'glute-bridge']) for (let k = 0, a = foot(id, 0); k < 1; k += .05) { const b = foot(id, plan(id).length * k); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.2, `${id} ${a} ${b}`); }
});
test('breath and effort stay within range', () => {
  for (const id of IDS) for (let k = 0; k < 1; k += .03) { const m = moment(id, plan(id).length * k); assert.ok(m.breath >= -.01 && m.breath <= 1.01 && m.effort >= 0 && m.effort <= 1 && m.t > -.1 && m.t < 1.1, id); }
});
