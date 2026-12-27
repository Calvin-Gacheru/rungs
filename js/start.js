// First-run rules: which rung each answer starts on, and which program to recommend. No DOM. Tested in test/start.test.js.
export const AIMS = { lean: 'Get lean and fit', strong: 'Get stronger', pull: 'My first pull-up', push: 'More push-ups', core: 'A stronger core', skill: 'Skills' };
export const EXPERIENCE = { new: 'New to this', some: 'On and off', regular: 'Regularly' };
const ASSUME = { new: { push: 0, pull: 0, squat: 8, plank: 15 }, some: { push: 8, pull: 0, squat: 20, plank: 45 }, regular: { push: 15, pull: 3, squat: 30, plank: 60 } };
const step = (n, list) => list.find(([max]) => n <= max)[1];

// Numbers left blank use a careful guess the first time. When the questions are redone, a blank keeps the current rung.
export function place(a, levels, first = true) {
  const g = ASSUME[a.exp], v = k => (Number.isFinite(a[k]) ? a[k] : first ? g[k] : null), out = { ...levels }, put = (area, k, list) => { if (v(k) !== null) out[area] = step(v(k), list); };
  put('push', 'push', [[0, 'incline-pushup'], [5, 'knee-pushup'], [12, 'pushup'], [25, 'diamond-pushup'], [Infinity, 'decline-pushup']]);
  put('pull', 'pull', [[0, a.exp === 'new' ? 'dead-hang' : 'negative-pullup'], [4, 'chinup'], [8, 'pullup'], [Infinity, 'l-pullup']]);
  put('legs', 'squat', [[9, 'assisted-squat'], [20, 'squat'], [40, 'split-squat'], [Infinity, 'bulgarian-squat']]);
  put('abs', 'plank', [[19, 'dead-bug'], [60, 'plank'], [120, 'leg-raise'], [Infinity, 'hollow-hold']]);
  if (first) { out.row = { new: 'towel-row', some: 'bent-row', regular: 'table-row' }[a.exp]; out.back = a.exp === 'new' ? 'superman-hold' : 'prone-y'; }
  return out;
}
export function recommend(a) {
  const push = Number.isFinite(a.push) ? a.push : ASSUME[a.exp].push, pull = Number.isFinite(a.pull) ? a.pull : ASSUME[a.exp].pull;
  if (a.aim === 'pull' && a.bar && pull < 1 && a.exp !== 'new') return { id: 'first-pullup', why: 'Builds your first full pull-up, from the hang up.' };
  if (a.exp === 'new' || push < 6) return { id: 'foundation', why: 'The basic movements first. Everything else builds on them.' };
  if (a.aim === 'push') return { id: 'hundred', why: 'Sized from your best set, and grows with it.' };
  if (a.aim === 'core') return { id: 'core28', why: 'Short core sessions, up to 10 minutes each.' };
  if (a.aim === 'skill' && push >= 20) return { id: 'skills', why: 'You’re strong enough for one-arm and one-leg work.' };
  if (a.aim === 'skill') return { id: 'lean', why: 'Build to 20 push-ups in a row first. Skills come easier after.' };
  if (a.aim === 'pull') return { id: 'lean', why: a.bar ? 'Trains your pull-up twice a week.' : 'Builds your back with rows until you have a bar.' };
  return { id: 'lean', why: a.aim === 'lean' ? 'Strength, conditioning and a weekly walk.' : 'Three strength days a week, moving up as you’re ready.' };
}
