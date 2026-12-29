// Pure sync rules, kept apart from the app: date what changed, then let the newest change win on each workout.
// Nothing here lists the app's fields, so new kinds of data sync without changes. Tested in test/sync.test.js.
// meta = { owner, up: {id: ms}, gone: {id: ms}, pup: ms, seen: {id: hash}, prof: hash }

import { joinAll } from './habits.js';

const LOCAL_ONLY = ['v', 'sessions', 'active']; // everything else in the saved state follows the account
export const profile = s => Object.fromEntries(Object.entries(s).filter(([k, v]) => !LOCAL_ONLY.includes(k) && !(/^(habits|breaks|coach|swaps|skips|kegels|challenges)/.test(k) && (['coach', 'swaps', 'skips', 'kegels', 'challenges'].includes(k) ? !v : !v?.length)))); // no habits yet reads the same as a copy of the app from before habits
// Things a person makes. On a device's first sign-in they join what's in the account instead of being replaced by it.
const JOIN = { routines: x => x.id, favs: x => x, body: x => x.d };
const body = ({ id, ...x }) => x;
// Key order doesn't matter: Postgres reorders keys when it stores JSON.
const stable = v => (Array.isArray(v) ? `[${v.map(stable)}]` : v && typeof v === 'object' ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(v[k]))}}` : JSON.stringify(v) ?? 'null');
export function hash(v) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const c of stable(v)) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
export const blank = (owner = null) => ({ owner, up: {}, gone: {}, pup: 0, seen: {}, prof: null });

// Compare with what was there before and date every change. Returns true if anything changed.
export function stamp(s, m, now) {
  const first = m.prof === null; // history from before sync existed: old, but still worth uploading
  let changed = false; const ids = new Set();
  for (const x of s.sessions) {
    const h = hash(body(x)); ids.add(String(x.id));
    if (m.seen[x.id] !== h) { m.up[x.id] = first ? 1 : Math.max(now, (m.gone[x.id] || 0) + 1, (m.up[x.id] || 0) + 1); delete m.gone[x.id]; m.seen[x.id] = h; changed = true; }
  }
  for (const id of Object.keys(m.seen)) if (!ids.has(id)) { m.gone[id] = Math.max(now, (m.up[id] || 0) + 1); delete m.seen[id]; delete m.up[id]; changed = true; }
  const p = hash(profile(s));
  if (m.prof !== p) { m.pup = first ? (s.setup ? 1 : 0) : Math.max(now, m.pup + 1); m.prof = p; changed = true; }
  return changed;
}
// Combine this device (state s, dates m) with the account. `check` is the app's own validator.
// `linked`: this device has synced with this account before. If not, the account's rungs and settings win.
export function merge(s, m, rows, prof, linked, check) {
  const push = [], have = new Map(s.sessions.map(x => [String(x.id), x])), up = { ...m.up }, gone = { ...m.gone }, remote = new Map(rows.map(r => [String(r.id), r]));
  let changed = false;
  for (const id of new Set([...have.keys(), ...Object.keys(gone), ...remote.keys()])) {
    const x = have.get(id), r = remote.get(id), mine = x ? up[id] || 1 : gone[id] || 0, theirs = r ? Number(r.up) : 0;
    if (mine > theirs) {
      if (x) push.push({ id: x.id, up: mine, gone: false, data: body(x) }); else if (r && !r.gone) push.push({ id: Number(id), up: mine, gone: true, data: null });
    } else if (theirs > mine) {
      if (r.gone) { if (have.delete(id)) changed = true; delete up[id]; gone[id] = theirs; continue; }
      const ok = check({ sessions: [{ ...r.data, id: Number(id) }] })?.sessions[0];
      if (ok) { have.set(id, ok); up[id] = theirs; delete gone[id]; changed = true; }
    }
  }
  const state = { ...s, sessions: [...have.values()].sort((a, b) => a.start - b.start) };
  let pup = m.pup, pushProfile = null; const theirs = prof ? Number(prof.up) : 0;
  if (theirs && prof.data?.levels && (!linked || theirs > pup)) {
    // An older copy of the app leaves out fields it doesn't know. Keep this device's own rather than clearing them.
    const raw = { ...profile(s), ...prof.data, settings: { ...s.settings, ...prof.data.settings }, levels: { ...s.levels, ...prof.data.levels }, sessions: [] };
    // Habits are ticked all day on every device, so they are combined tick by tick instead of the newest copy replacing the other.
    Object.assign(raw, joinAll(prof.data, s)); const own = joinAll(prof.data, {}), kept = x => [x.habits, x.habitsGone, x.breaks, x.breaksGone];
    let joined = hash(kept(raw)) !== hash(kept(own));
    if (!linked) {
      for (const k in JOIN) { const there = new Set((raw[k] || []).map(JOIN[k])), extra = (s[k] || []).filter(x => !there.has(JOIN[k](x))); if (extra.length) { raw[k] = [...(raw[k] || []), ...extra]; joined = true; } }
      if (!raw.program && s.program) { raw.program = s.program; joined = true; }
    }
    const c = check(raw), was = hash(profile(s));
    Object.assign(state, profile(c), { habits: c.habits, habitsGone: c.habitsGone, breaks: c.breaks, breaksGone: c.breaksGone, setup: !!prof.data.setup }); pup = theirs;
    if (joined) { pup = theirs + 1; pushProfile = { up: pup, data: profile(state) }; }
    if (hash(profile(state)) !== was) changed = true;
  } else if (pup > theirs) {
    const h = joinAll(s, prof?.data); if (['habits', 'habitsGone', 'breaks', 'breaksGone'].some(k => hash(h[k]) !== hash(s[k] || []))) { Object.assign(state, h); changed = true; }
    pushProfile = { up: pup, data: profile(state) };
  }
  const meta = { ...m, up, gone, pup, prof: hash(profile(state)), seen: Object.fromEntries(state.sessions.map(x => [x.id, hash(body(x))])) };
  return { state, meta, push, pushProfile, changed };
}
