// The week against its goals, shown on Progress. The numbers and the text version come from logic.js and review.js.
import * as L from './logic.js';
import * as R from './review.js';
import * as C from './coach.js';
import { ring } from './lively.js';
import { icon, st, cfg, plural, toast, act } from './ui.js';

const entries = Object.entries(L.AREAS);
// `wk` is the Monday the week starts on, and `now` is a time in the current week.
export function weekGoals(wk, now) {
  const ss = st().sessions, end = L.shiftWeek(wk, 1), old = wk !== L.weekStart(now), w = L.totals(ss, wk, end), prev = L.totals(ss, L.shiftWeek(wk, -1), wk);
  const c = { sessions: ss, settings: cfg(), coach: st().coach, swaps: st().swaps }, led = !old || ss.some(x => x.start >= wk && x.start < end && C.ours(x.src));
  const g = led ? C.weekPlan(c, wk) : L.goals(ss, wk, null), next = !old && new Date(now).getDay() === 0 && Object.values(w).some(a => a.sets) ? C.weekPlan(c, end) : null, last = new Date(end); last.setDate(last.getDate() - 1);
  const days = new Set(ss.filter(x => x.start >= wk && x.start < end).map(x => L.dayKey(x.start))), names = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], n = L.daysIn(ss, wk, end);
  const short = q => (q.reps ? `${q.reps} reps` : q.secs ? `${q.secs} s` : R.amount(q));
  return `<div class="daycard"><div><strong>${plural(n, 'day')}</strong><p>${[wk, last].map(t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })).join(' to ')}</p></div><ol class="wkbig">${names.map((d, i) => { const t = new Date(wk); t.setDate(t.getDate() + i); return `<li class="${days.has(L.dayKey(t)) ? 'on' : ''}">${d}</li>`; }).join('')}</ol></div>
    <ul class="tilegrid" style="margin-top:12px">${entries.filter(([k]) => R.amount(w[k]) || R.unitOf(g?.[k])).map(([k, name]) => {
      const a = w[k], q = g?.[k], u = R.unitOf(q), part = u ? a[u] / q[u] : R.amount(a) ? 1 : 0, d = a.reps - prev[k].reps;
      return `<li><div class="tile" role="img" aria-label="${name}: ${R.amount(a) || 'none yet'}${u ? `. Target ${R.amount({ [u]: q[u] })}` : ''}">${ring(part, part >= 1 ? icon('check') : `${Math.floor(part * 100)}<small>%</small>`)}<span><b>${name}</b><small>${u ? `${(a[u] || 0).toLocaleString('en')} of ${short({ [u]: q[u] })}` : R.amount(a)}</small>${old && prev[k].reps && d ? `<small>${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} than before</small>` : ''}</span></div></li>`; }).join('')}</ul>
    ${next ? `<details class="more-opts" style="margin-top:10px"><summary>Next week</summary><ul class="log" style="margin-top:4px"><li><ul>${entries.filter(([k]) => R.amount(next[k])).map(([k, n]) => `<li><span>${n}</span><b>${R.amount(next[k])}</b></li>`).join('')}</ul></li></ul></details>` : ''}
    ${old ? '' : '<button class="btn" style="margin-top:14px" data-do="share">Share today’s review</button>'}`;
}
// The three big lifts against where they stop growing, shown with the goals.
export const road = () => `<h2>Big sets</h2><p class="soft small">Most in one workout. At the goal, add weight instead of reps.</p><ul class="trio">${C.road(st().sessions).map(r => `<li>${ring(r.n / r.goal, `${r.n}`)}<b>${r.name[0].toUpperCase() + r.name.slice(1)}</b><small>of ${r.goal}</small></li>`).join('')}</ul>`;
act.share = async () => {
  const text = R.text(R.build(st().sessions, st().levels, Date.now(), st().habits, st()));
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Review copied'); } } catch (e) { if (e.name !== 'AbortError') toast('Couldn’t share from this browser.'); }
};
