// The kegel exercises and their timing. No DOM code. Tested in test/kegel.test.js.
// Slow holds and quick squeezes are what hospital guides for men ask for together; the others change the effort, the position, or
// train letting go. A phase is [word, seconds, effort from 0 to 1], and `ease` moves the circle over the whole phase, for breathing.
const slow = h => [['Squeeze', h, 1], ['Relax', h, 0]], quick = [['Squeeze', 1, 1], ['Relax', 4, 0]];
// Five seconds at first, one more after every seven days, up to ten.
export const holdFor = days => Math.min(10, 5 + Math.floor((days || 0) / 7));
export const KEGELS = [
  { id: 'daily', name: 'Daily set', about: 'Slow, quick and long, in one go', how: ['Ten slow holds, ten quick squeezes, then three long holds at half effort.', 'If you only do one, do this one.'], blocks: h => [{ reps: 10, of: 'slow holds', p: slow(h) }, { reps: 10, of: 'quick squeezes', p: quick }, { reps: 3, of: 'long holds', p: [['Half effort', 15, .5], ['Relax', 10, 0]] }] },
  { id: 'slow', name: 'Slow holds', about: 'For staying power', how: ['Squeeze and lift, hold it steady, then let go completely.', 'Keep breathing. If the squeeze fades early, do fewer.'], blocks: h => Array(3).fill({ reps: 10, p: slow(h) }) },
  { id: 'quick', name: 'Quick squeezes', about: 'For power', how: ['Squeeze as hard and fast as you can, then let go at once.', 'Relax fully before the next one.'], blocks: () => Array(3).fill({ reps: 10, p: quick }) },
  { id: 'half', name: 'Half-effort holds', about: 'For lasting longer', how: ['Squeeze at about half your strength and keep it there.', 'Breathe normally the whole time.'], blocks: () => [{ reps: 6, p: [['Half effort', 20, .5], ['Relax', 15, 0]] }] },
  { id: 'lift', name: 'The lift', about: 'For control', how: ['Think of a lift going up three floors. Squeeze a little, then half, then all the way.', 'Come down one floor at a time too. Coming down slowly is the hard part.'], blocks: () => [{ reps: 8, p: [['A little', 3, .35], ['Half', 3, .65], ['All the way', 3, 1], ['Half', 3, .65], ['A little', 3, .35], ['Relax', 6, 0]] }] },
  { id: 'bridge', name: 'Bridge holds', about: 'With your glutes', fig: 'glute-bridge', how: ['Lie on your back with your knees bent. Squeeze first, then lift your hips.', 'Lower your hips, then let go of the squeeze.'], blocks: () => Array(2).fill({ reps: 10, p: [['Squeeze and lift', 5, 1], ['Lower and relax', 5, 0]] }) },
  { id: 'standing', name: 'Standing holds', about: 'Once lying down is easy', how: ['Stand with your feet apart and your bum and thighs loose.', 'Harder than lying down, because the muscle works against gravity.'], blocks: h => Array(2).fill({ reps: 10, p: slow(Math.max(3, h - 2)) }) },
  { id: 'letgo', name: 'Letting go', about: 'For a tight muscle', how: ['No squeezing. Breathe into your belly and feel the muscle drop, as if you’re about to pee.', 'Don’t push. Good after a hard set or a long day sitting.'], blocks: () => [{ reps: 12, ease: true, p: [['Breathe in, let it drop', 4, 0], ['Breathe out', 6, .5]] }] },
];
export const K_BY_ID = Object.fromEntries(KEGELS.map(k => [k.id, k]));
const READY = 5, REST = 20;
// Every phase in order, with the second it starts, for someone who has done kegels on `days` days.
export function steps(x, days = 0) {
  const b = x.blocks(holdFor(days)), l = []; let t = 0; const add = s => { l.push({ ...s, t }); t += s.d; };
  add({ k: 'Get ready', d: READY, e: 0, set: 0, rep: -1 });
  b.forEach((q, i) => { for (let r = 0; r < q.reps; r++) for (const [k, d, e] of q.p) add({ k, d, e, set: i, rep: r, ease: !!q.ease }); if (i < b.length - 1) add({ k: 'Rest', d: b[i].of ? 10 : REST, e: 0, set: i, rep: q.reps, rest: true }); });
  return Object.assign(l, { total: t, blocks: b });
}
export const minutes = (x, days) => Math.max(1, Math.round(steps(x, days).total / 60));
// One line for what to do: "3 sets of 10: squeeze 5 seconds, relax 5."
export function line(x, days) {
  const b = x.blocks(holdFor(days)); if (b[0].of) return b.map(q => `${q.reps} ${q.of}`).join(', ');
  if (x.id === 'letgo') return `${b[0].reps} breaths: in for ${b[0].p[0][1]} seconds, out for ${b[0].p[1][1]}`;
  const low = s => s[0].toLowerCase() + s.slice(1), p = b[0].p; return `${b.length > 1 ? `${b.length} sets of ` : ''}${b[0].reps}${b.length > 1 ? '' : ' times'}: ${p.length > 2 ? 'up three floors, then down' : p.map(([k, d], i) => `${low(k)} ${d}${i ? '' : d === 1 ? ' second' : ' seconds'}`).join(', ')}`;
}
