// How ranks look: the badge, the four lifts, the body map, and the moment a new rank is reached.
import * as R from './ranks.js';
import { MUSCLES } from './exercises.js';
import { muscleMap } from './muscles.js';
import { ring } from './lively.js';
import { dayKey } from './logic.js';
import { confetti, shareCard } from './party.js';
import { $, dlg, st, icon, plural, sheet, act, app } from './ui.js';

const COLORS = ['#6b7282', '#2f52c4', '#2f6bf0', '#7ba4ff', '#c2d5ff', '#c9b458', '#ffe14a', '#ffffff'], NONE = '#3a3e48';
const color = s => (s === null ? NONE : COLORS[R.tier(s)]);
const whole = 'Overall', title = k => (k === 'all' ? whole : R.LIFTS[k].name);
// Eight arcs, one for each rank, around a ladder of three rungs, one for each step.
export function badge(score, size = 96) {
  const c = color(score), t = score === null ? -1 : R.tier(score), s = score === null ? 0 : score >= 7 ? 3 : R.step(score) % 3 + 1, p = (a, r) => `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`;
  const arcs = R.TIERS.map((_, i) => { const a = (i / 8) * 2 * Math.PI + .06, b = ((i + 1) / 8) * 2 * Math.PI - .06; return `<path d="M${p(a, 44)}A44 44 0 0 1 ${p(b, 44)}" stroke="${i <= t ? c : NONE}"/>`; }).join('');
  return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-width="7">${arcs}</g><g stroke="${c}" stroke-width="7" stroke-linecap="round"><path d="M37 26V74M63 26V74"/>${[65, 50, 35].map((y, i) => `<path d="M37 ${y}H63" stroke="${i < s ? c : NONE}"/>`).join('')}<path d="M37 26V74M63 26V74"/></g></svg>`;
}
export const mine = () => R.ranks(st().sessions);
export const row = (k, score, note = '') => { const n = R.next(k, score); return `<li><div class="head"><h3>${title(k)}</h3><b class="rk"><i style="background:${color(score)}"></i>${R.nameOf(score)}</b></div>${n ? `<div class="meter" role="img" aria-label="${Math.round(n.done * 100)}% of the way to ${n.name}"><i style="width:${Math.round(n.done * 100)}%"></i></div><p class="soft small">${note}${n.name}: ${n.how}</p>` : `<p class="soft small">${note}The top rank</p>`}</li>`; };

// The top of Progress: the overall rank, then a card for each lift. Tapping one says what the next step takes.
export function rankPage() {
  const r = mine(), n = r.all === null ? null : R.nameOf(r.all);
  return `<section class="rankhero">${badge(r.all, 150)}<h2>${n || 'No rank yet'}</h2><p>${n ? 'Overall rank' : 'Your first workout sets it'}</p></section>
  <ul class="tilegrid">${Object.entries(r.lifts).map(([k, s]) => { const x = R.next(k, s); return `<li><button class="tile" data-do="lift" data-k="${k}">${ring(x ? x.done : 1, x ? `${Math.floor(x.done * 100)}<small>%</small>` : icon('check'))}<span><b>${title(k)}</b><small class="rk"><i style="background:${color(s)}"></i>${R.nameOf(s)}</small></span></button></li>`; }).join('')}</ul>`;
}
act.lift = b => { const k = b.dataset.k, s = mine().lifts[k]; sheet(title(k), `<ul class="climb" style="margin-top:12px">${row(k, s)}</ul>`); };
let all = false; act.allmuscles = () => { all = true; app.render(false); };
export function musclePage(top) {
  if (top) all = false; const r = mine(), m = Object.entries(r.muscles).sort((a, b) => (a[1] ?? -1) - (b[1] ?? -1) || MUSCLES[a[0]].localeCompare(MUSCLES[b[0]])), low = m[0];
  return `<section class="sec"><div class="bodycard">${muscleMap({}, `Muscles by rank. Weakest: ${MUSCLES[low[0]]}, ${R.nameOf(low[1])}`, Object.fromEntries(m.filter(x => x[1] !== null).map(([k, s]) => [k, color(s)])))}</div>
  <h2 style="margin:20px 0 6px">Weakest first</h2><ul class="mrank">${m.slice(0, all ? 99 : 6).map(([k, s]) => `<li><span>${MUSCLES[k]}</span><b class="rk"><i style="background:${color(s)}"></i>${R.nameOf(s)}</b></li>`).join('')}</ul>${all ? '' : '<button class="link" data-do="allmuscles">Show all</button>'}
  <details class="more-opts" style="margin-top:14px"><summary>How ranks work</summary><div class="prose"><p>Your best set or your best workout decides each rank, whichever is higher. Harder exercises count for more. A rank never drops.</p><p>Workouts you type in by hand don’t count.</p></div><ol class="tiers">${R.TIERS.map((t, i) => `<li>${badge(i, 40)}<span>${t}</span></li>`).join('')}</ol></details></section>`;
}
/* ---------- after a workout ---------- */
const moved = ses => { const l = st().sessions; return R.climbed(R.ranks(l.filter(x => x !== ses)), R.ranks(l)); };
// Up to two lifts from this workout: the ones that moved up, then the ones closest to it.
export function rankNews(ses) {
  const r = mine(), up = moved(ses), did = [...new Set(ses.ex.filter(e => !e.by).map(e => R.liftOf(e.id)).filter(Boolean))].filter(k => r.lifts[k] !== null), rose = k => up.some(u => u.k === k);
  const l = did.map(k => [k, rose(k), R.next(k, r.lifts[k])?.done ?? 0]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 2);
  return l.length ? `<section class="sec" style="padding-bottom:0"><h2 style="margin-bottom:8px">Ranks</h2><ul class="climb">${l.map(([k, u]) => row(k, r.lifts[k], u ? '<b class="up">Moved up.</b> ' : '')).join('')}</ul></section>` : '';
}
// The whole screen, for a new rank only. Smaller steps show on the summary. Returns false if there was none.
export function rankUp(ses) {
  const l = moved(ses).filter(u => u.rank); if (!l.length) return false; const u = l[0], r = mine(), t = title(u.k);
  sheet('New rank', `<div class="rose">${badge(u.score, 190)}<p>${t}</p><h1>${R.TIERS[R.tier(u.score)]}</h1>${l.length > 1 ? `<p class="soft">Also new: ${l.slice(1).map(x => `${title(x.k).toLowerCase()}, ${R.TIERS[R.tier(x.score)]}`).join('; ')}</p>` : ''}</div><div class="do"><button class="btn go" data-do="close">Continue</button><button class="btn" data-do="sharerank">Share</button></div>`);
  dlg.classList.add('rankup'); dlg.tabIndex = -1; dlg.focus({ preventScroll: true }); confetti();
  act.sharerank = () => shareCard({ over: 'New rank', title: t, big: R.TIERS[R.tier(u.score)], unit: u.k === 'all' ? 'Push, pull, legs and core' : `${R.nameOf(r.all)} overall`, rows: Object.entries(r.lifts).map(([k, s]) => [R.LIFTS[k].name, R.nameOf(s)]) });
  return true;
}
/* ---------- the day streak, on Today ---------- */
export const streak = () => R.dayStreak(st().sessions, st().skips, Date.now(), dayKey);
export function streakBtn() { const s = streak(); return s.n ? `<button class="streak${s.today ? ' on' : ''}" data-do="streak" aria-label="${plural(s.n, 'day')} in a row">${icon('flame')}<b>${s.n}</b></button>` : ''; }
// The rank, small, beside the streak.
export function rankChip() { const r = mine(); return r.all === null ? '' : `<a class="rankchip" href="#progress" aria-label="Your rank: ${R.nameOf(r.all)}">${badge(r.all, 30)}</a>`; }
export const rankBig = () => { const r = mine(); return r.all === null ? '' : `${badge(r.all, 168)}<b>${R.nameOf(r.all)}</b>`; };
act.streak = () => { const s = streak(); sheet(`${plural(s.n, 'day')} in a row`, `<div class="prose" style="margin-top:12px"><p>${s.today ? 'Today is done.' : `Train today to make it ${s.n + 1}.`}${s.best > s.n ? ` Your best is ${s.best}.` : ''}</p><p class="soft">One workout a day keeps it going. A Sunday off, or resting when you’re ill or hurt, keeps your streak but doesn’t add a day.</p></div>`); };
