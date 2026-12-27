// Programs: what to do in each week. The calendar rules are in plan.js.
// `week(w)` returns that week's sessions in order. Exercises are written id:lo-hi; "pullup/table-row" means the second if there's no bar.
// `base` is the rung each area was written for. Someone on another rung gets the exercise the same number of rungs away from theirs.
// `drop` lists which sessions go first when someone picks fewer days.
const items = s => s.split(' ').map(x => { const [ids, r] = x.split(':'), [id, noBar] = ids.split('/'), [lo, hi] = (r || '').split('-').map(Number); return { id, ...(noBar && { noBar }), ...(lo && { lo, hi: hi || lo }) }; });
const strength = (name, list, sets = 3, o = {}) => ({ kind: 'strength', name, sets, items: items(list), ...o });
const circuit = (name, ids, work, rest, rounds, roundRest = 60, o = {}) => ({ kind: 'circuit', name, items: items(ids), work, rest, rounds, roundRest, ...o });

const LEAN = {
  a: 'decline-pushup:6-10 pullup/table-row:4-8 bulgarian-squat:8-12 pike-pushup:5-10 leg-raise:8-12',
  b: 'diamond-pushup:6-10 table-row:6-10 box-pistol:6-10 glute-bridge:10-20 hollow-hold:15-45',
  c: 'jump-squat mountain-climber burpee high-knees bicycle-crunch',
};
const CORE = [ // easier, middle and harder lists for Core 28
  ['dead-bug crunch bird-dog heel-tap plank', 'bicycle-crunch reverse-crunch side-plank toe-touch hollow-hold', 'v-up hollow-rock side-dip scissor-kick up-down-plank'],
  ['reverse-crunch plank heel-tap bird-dog flutter-kick', 'leg-raise russian-twist plank-tap flutter-kick side-dip', 'leg-raise hollow-hold russian-twist v-up plank-tap'],
  ['crunch side-plank dead-bug shoulder-tap toe-touch', 'mountain-climber leg-raise up-down-plank bicycle-crunch plank', 'mountain-climber hollow-rock scissor-kick up-down-plank side-plank'],
];

export const PROGRAMS = [
  { id: 'lean', name: 'Lean 2027', weeks: 12, days: [0, 1, 2, 3, 4, 5], drop: [3, 5, 1, 4], featured: true, repeat: true,
    about: 'Three strength days, two conditioning days and a brisk walk each week, with a lighter week every fourth. Finish it, then start again a rung higher.',
    base: { push: 'decline-pushup', pull: 'pullup', row: 'table-row', legs: 'bulgarian-squat', abs: 'leg-raise' },
    week(w) {
      const start = w < 2, light = w % 4 === 3, sets = start || light ? 2 : 3, o = light ? { light, ease: .9 } : {};
      const c = circuit('Conditioning', LEAN.c, light ? 30 : 40, light ? 30 : 20, start ? 2 : light ? 3 : 4, 60, light ? { light } : {});
      return [strength('Strength A', LEAN.a, sets, o), c, strength('Strength B', LEAN.b, sets, o), { kind: 'walk', name: 'Brisk walk', mins: 40 }, strength('Strength A', LEAN.a, sets, o), c];
    } },
  { id: 'foundation', name: '30-day foundation', weeks: 5, days: [0, 2, 4], drop: [2, 1],
    about: 'For beginners. Learn the basic push, squat, pull and brace, three days a week, and finish on day 29 with a full session to compare with your first.',
    base: { push: 'knee-pushup', pull: 'scap-pull', row: 'bent-row', legs: 'squat', abs: 'plank' },
    week(w) {
      const n = w ? 3 : 2, a = strength('Basics A', 'knee-pushup:8-12 squat:10-20 scap-pull/bent-row:6-10 plank:20-60', n);
      if (w === 4) return [{ ...a, name: 'Look how far you’ve come' }];
      return [a, strength('Basics B', 'incline-pushup:8-12 reverse-lunge:8-12 superman-hold:15-40 glute-bridge:10-20 dead-bug:6-12', n), circuit('Easy circuit', 'jumping-jack squat shadow-boxing dead-bug glute-bridge', 30, 30, w ? 3 : 2)];
    } },
  { id: 'first-pullup', name: 'First pull-up', weeks: 8, days: [0, 2, 4], drop: [1], needs: 'bar', fixed: true,
    about: 'From hanging to pulling. Grip and shoulder control first, then slow lowering, then your first full reps.',
    week(w) {
      const grip = strength('Hang and row', 'dead-hang:20-45 scap-pull:6-10 bent-row:8-12 hollow-hold:15-45', w === 3 ? 2 : 3, w === 3 ? { light: true } : {});
      if (w < 2) return [grip, strength('Shoulders and back', 'scap-pull:6-10 superman-hold:15-40 prone-y:8-15 dead-hang:20-45'), grip];
      const slow = strength('Slow lowering', w < 5 ? 'negative-pullup:3-6 scap-pull:6-10 bent-row:8-12 reverse-crunch:8-15' : 'negative-pullup:4-8 band-pullup:5-10 bent-row:8-12 leg-raise:8-12', w === 3 ? 2 : 3, w === 3 ? { light: true } : {});
      if (w < 5) return [slow, grip, slow];
      const reps = strength('First reps', 'chinup:1-4 negative-pullup:4-8 dead-hang:20-45 dead-bug:6-12');
      return w === 7 ? [slow, { ...grip, sets: 2, light: true }, strength('Pull-up test', 'chinup:1-8 pullup:1-8 dead-hang:20-45', 2)] : [reps, grip, slow];
    } },
  { id: 'hundred', name: '100 push-ups', weeks: 8, days: [0, 2, 4], drop: [1], fixed: true, asksBest: true,
    about: 'Five sets, three days a week, sized from your best set and resized every time you beat it. The last set is always as many as you can. A hundred in a row is a long climb, so repeat it if you need to.',
    week(w) {
      const light = w === 3, p = [.5, .55, .6, .45, .6, .65, .7, .6][w], day = (name, k) => ({ kind: 'strength', name, sets: light ? 3 : 5, rest: 90, light, items: [{ id: 'pushup', share: [p + k, p + k + .05, p + k - .05, p + k - .05, p + k].slice(light ? 2 : 0), max: !light }] });
      return [day('Volume', 0), day('Shorter sets', -.05), w === 7 ? { kind: 'strength', name: 'Test day', sets: 1, rest: 90, items: [{ id: 'pushup', share: [.95], max: true }] } : day('Longer sets', .05)];
    } },
  { id: 'core28', name: 'Core 28', weeks: 4, days: [0, 1, 2, 4, 5], drop: [4, 3, 2], fixed: true,
    about: 'Five short core sessions a week for four weeks, from 5 minutes up to 10, with two rest days.',
    week(w) { return [0, 1, 2, 0, 1].map((k, i) => ({ ...circuit(['Front abs', 'Side abs', 'All-round abs', 'Front abs again', 'Side abs again'][i], CORE[k][1], [30, 30, 40, 40][w], [30, 20, 20, 20][w], w ? 2 : 1, 30), byLevel: CORE[k].map(items) })); } },
  { id: 'skills', name: 'Skills', weeks: 8, days: [0, 1, 3, 5], drop: [3],
    about: 'Practice toward the pistol squat, L-sit, handstand and one-arm push-up. Stop each set while it still looks good.',
    base: { push: 'archer-pushup', pull: 'pullup', row: 'table-row', legs: 'box-pistol', abs: 'hollow-hold' },
    week(w) {
      const light = w % 4 === 3, n = light ? 2 : w < 2 ? 3 : 4, o = light ? { light, ease: .9 } : {};
      return [strength('Pistol squat', 'box-pistol:4-8 bulgarian-squat:8-12 single-calf:8-15 deep-squat:30-60', n, o), strength('L-sit and handstand', 'wall-handstand:15-45 l-sit:8-20 pike-pushup:5-10 hollow-hold:15-45', n, o),
        strength('One-arm push-up', 'archer-pushup:4-8 decline-pushup:6-10 pullup/table-row:4-8 side-plank:15-45', n, o), strength('Mixed practice', 'box-pistol:4-8 wall-handstand:15-45 archer-pushup:4-8 l-sit:8-20', Math.min(3, n), o)];
    } },
];
export const P_BY_ID = Object.fromEntries(PROGRAMS.map(p => [p.id, p]));
