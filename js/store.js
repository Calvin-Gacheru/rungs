import { clean, HOME_KIT } from './logic.js';
import { GOALS } from './stats.js';
const KEY = 'rungs.v1';
export const DEFAULTS = {
  v: 1, setup: false, noted: false,
  settings: { bar: true, kit: HOME_KIT, sound: true, voice: true, vibrate: true, awake: true, guide: true, rest: 60, goal: 7, minutes: 30, level: 1, body: false, days: null },
  levels: { push: 'pushup', pull: 'dead-hang', row: 'towel-row', legs: 'squat', abs: 'plank', dips: 'bent-dip', back: 'superman-hold' },
  sessions: [], active: null, favs: [], routines: [], program: null, coach: null, swaps: null, skips: null, kegels: null, challenges: null, goals: GOALS, body: [], habits: [], habitsGone: [], breaks: [], breaksGone: [], backupAt: 0,
};
const fresh = () => structuredClone(DEFAULTS);
export let saveFailed = false, damaged = false;
export let state = load();
// Another tab saved something: use it, so an old tab can't write over newer workouts.
export function follow(fn) { addEventListener('storage', e => { if (e.key === KEY && e.newValue) { state = load(); fn(); } }); }
function load() {
  let text = null;
  try {
    text = localStorage.getItem(KEY); if (!text) return fresh();
    const raw = JSON.parse(text), c = clean(raw, DEFAULTS);
    if (c) return { ...c, setup: !!raw.setup, active: raw.active || null };
  } catch {}
  // Saved data that can't be read is set aside, never overwritten, so it can still be recovered.
  if (text) { damaged = true; try { localStorage.setItem(`${KEY}.damaged`, text); } catch {} }
  return fresh();
}
// The last moment a running workout was on screen, so a closed app can reopen paused in the right place.
export const seen = { get: () => { try { return +localStorage.getItem('rungs.seen') || 0; } catch { return 0; } }, set: t => { try { localStorage.setItem('rungs.seen', t); } catch {} } };
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
  globalThis.dispatchEvent?.(new Event('rungs:saved')); // account.js syncs on this
}
export function replace(next) { state = next; save(); }
export function reset() { state = fresh(); save(); }
