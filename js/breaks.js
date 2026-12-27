// Breaking a habit: rules only. Time free, milestones, slips, checking saved data, and combining two devices.
// A break is { id, name, icon, start: ms, why, cost: money a week, slips: { ms: trigger }, urges: { ms: 1 } }.
// A slip or urge that was taken back is kept as 0, so another device can't bring it back.
export const B_ICONS = ['nodrink', 'smoke', 'sweet', 'burger', 'phone', 'bet', 'nails', 'stop'];
export const B_IDEAS = [['Soda', 'nodrink'], ['Sugar', 'sweet'], ['Smoking', 'smoke'], ['Vaping', 'smoke'], ['Alcohol', 'nodrink'], ['Fast food', 'burger'], ['Late-night scrolling', 'phone'], ['Betting', 'bet'], ['Biting my nails', 'nails']];
export const TRIGGERS = { stress: 'Stress', bored: 'Boredom', tired: 'Tired', people: 'With friends', sad: 'Feeling low', habit: 'Just habit', other: 'Something else' };
export const MILES = [1, 3, 7, 14, 30, 60, 90, 180, 365, 730, 1095, 1825, 3650];
export const DAY = 864e5, B_MAX = 12;

export const slipsOf = b => Object.entries(b.slips).filter(([, v]) => v).map(([t, why]) => ({ t: +t, why })).sort((x, y) => x.t - y.t);
export function free(b, now) {
  const s = slipsOf(b).filter(x => x.t <= now), marks = [b.start, ...s.map(x => x.t).filter(t => t > b.start)], since = Math.min(now, marks.at(-1)), ms = now - since, days = Math.floor(ms / DAY);
  let best = ms; for (let i = 1; i < marks.length; i++) best = Math.max(best, marks[i] - marks[i - 1]);
  const next = MILES.find(m => m > days) || (Math.floor(days / 3650) + 1) * 3650, last = [...MILES].reverse().find(m => m <= days) || 0, count = {};
  for (const x of s) count[x.why] = (count[x.why] || 0) + 1;
  const top = Object.entries(count).filter(([k]) => k !== 'other').sort((x, y) => y[1] - x[1])[0];
  return { since, ms, days, best: Math.floor(best / DAY), next, last, part: Math.min(1, (ms / DAY - last) / (next - last)), slips: s.length, recent: s.filter(x => x.t > now - 30 * DAY).length, top: top && top[1] > 1 ? top[0] : null,
    urges: Object.values(b.urges).filter(Boolean).length, kept: b.cost ? Math.floor(ms / DAY / 7 * b.cost) : 0 };
}
// "14 hours", "1 day", "12 days"
export const span = ms => { const h = Math.floor(ms / 36e5), d = Math.floor(h / 24), w = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`; return d ? w(d, 'day') : h ? w(h, 'hour') : 'Just started'; };

const text = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const times = (o, f, n) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k]) => /^\d{9,14}$/.test(k)).map(([k, v]) => [k, f(v)]).sort((a, b) => b[0] - a[0]).slice(0, n));
export function cleanBreak(b) {
  const name = text(b?.name, 40); if (!name || !Number.isFinite(b.id) || !Number.isFinite(b.start) || b.start < 0) return null;
  return { id: b.id, name, icon: B_ICONS.includes(b.icon) ? b.icon : 'stop', start: b.start, why: text(b.why, 200), cost: Number.isFinite(b.cost) && b.cost > 0 && b.cost < 1e9 ? b.cost : 0,
    slips: times(b.slips, v => (v ? (Object.hasOwn(TRIGGERS, v) ? v : 'other') : 0), 1000), urges: times(b.urges, v => (v ? 1 : 0), 1000) };
}
export function cleanBreaks(raw) {
  const gone = [...new Set((Array.isArray(raw?.breaksGone) ? raw.breaksGone : []).filter(Number.isFinite))].sort((a, b) => a - b).slice(-300), seen = new Set(gone);
  return { breaks: (Array.isArray(raw?.breaks) ? raw.breaks : []).map(cleanBreak).filter(b => b && !seen.has(b.id) && seen.add(b.id)).slice(0, B_MAX), breaksGone: gone };
}
// `a` has the newer names. Slips and urges from both are kept, except those taken back on either.
export function joinBreaks(a, b) {
  const A = cleanBreaks(a), B = cleanBreaks(b), other = new Map(B.breaks.map(x => [x.id, x])), mix = (p, q) => { const o = { ...q, ...p }; for (const k in q) if (!q[k]) o[k] = 0; return o; };
  const both = A.breaks.map(x => { const o = other.get(x.id); other.delete(x.id); return o ? { ...x, slips: mix(x.slips, o.slips), urges: mix(x.urges, o.urges) } : x; });
  return cleanBreaks({ breaks: [...both, ...other.values()], breaksGone: [...A.breaksGone, ...B.breaksGone] });
}
