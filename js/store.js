import { clean, HOME_KIT } from './logic.js';
import { GOALS } from './stats.js';
const KEY = 'rungs.v1';
export const DEFAULTS = {
  v: 1, setup: false,
  settings: { bar: true, kit: HOME_KIT, sound: true, voice: true, vibrate: true, awake: true, guide: true, rest: 90, goal: 3, minutes: 30, level: 1, body: false },
  levels: { push: 'pushup', pull: 'dead-hang', row: 'towel-row', legs: 'squat', abs: 'plank', dips: 'bent-dip', back: 'superman-hold' },
  sessions: [], active: null, favs: [], routines: [], program: null, goals: GOALS, body: [], backupAt: 0,
};
const fresh = () => structuredClone(DEFAULTS);
export let state = load();
export let saveFailed = false;
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw) return fresh();
    const c = clean(raw, DEFAULTS);
    return c ? { ...c, setup: !!raw.setup, active: raw.active || null } : fresh();
  } catch { return fresh(); }
}
// The last moment a running workout was on screen, so a closed app can reopen paused in the right place.
export const seen = { get: () => { try { return +localStorage.getItem('rungs.seen') || 0; } catch { return 0; } }, set: t => { try { localStorage.setItem('rungs.seen', t); } catch {} } };
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
}
export function replace(next) { state = next; save(); }
export function reset() { state = fresh(); save(); }
