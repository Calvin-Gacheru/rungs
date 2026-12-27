// The week against its goals, shown on Progress. The numbers and the text version come from logic.js and review.js.
import * as L from './logic.js';
import * as R from './review.js';
import { st, plural, niceDay, toast, act } from './ui.js';

const entries = Object.entries(L.AREAS);
// `wk` is the Monday the week starts on, and `now` is a time in the current week.
export function weekGoals(wk, now) {
  const ss = st().sessions, end = L.shiftWeek(wk, 1), old = wk !== L.weekStart(now), w = L.totals(ss, wk, end), prev = L.totals(ss, L.shiftWeek(wk, -1), wk), today = L.totals(ss, new Date(now).setHours(0, 0, 0, 0), now + 1);
  const g = L.goals(ss, wk, old ? null : st().levels), next = !old && new Date(now).getDay() === 0 && Object.values(w).some(a => a.sets) ? L.goals(ss, end, st().levels) : null, last = new Date(end); last.setDate(last.getDate() - 1);
  return `<p class="soft">${niceDay(wk)} to ${niceDay(last)}, ${plural(L.daysIn(ss, wk, end), 'day')} trained</p>
    <ul class="climb" style="margin-top:12px">${entries.map(([k, n]) => {
      const a = w[k], q = g?.[k], u = R.unitOf(q), pct = u ? Math.min(100, Math.round((a[u] / q[u]) * 100)) : 0, d = a.reps - prev[k].reps, did = !old && R.amount(today[k]);
      return `<li><div class="head"><h3>${n}</h3><b class="num">${R.amount(a) || 'None yet'}</b></div>${u ? `<div class="meter" role="img" aria-label="${pct}% of goal"><i style="width:${pct}%"></i></div>` : ''}${u || did ? `<p class="soft small">${[did && `Today: ${did}`, u && `${a[u] >= q[u] ? 'Goal reached' : 'Goal'}: ${R.amount({ [u]: q[u] })}${q.moved ? ', lower because you moved up a rung' : ''}`, old && prev[k].reps && d && `${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} ${Math.abs(d) === 1 ? 'rep' : 'reps'} than the week before`].filter(Boolean).join('. ')}</p>` : ''}</li>`; }).join('')}</ul>
    ${g ? '' : '<p class="soft">Your first week sets the starting point. Goals begin the week after.</p>'}
    ${next ? `<details class="more-opts" style="margin-top:10px"><summary>Next week’s goals</summary><ul class="log" style="margin-top:4px"><li><ul>${entries.filter(([k]) => R.amount(next[k])).map(([k, n]) => `<li><span>${n}</span><b>${R.amount(next[k])}</b></li>`).join('')}</ul></li></ul></details>` : ''}
    ${old ? '' : '<button class="btn" style="margin-top:14px" data-do="share">Send today’s review</button>'}`;
}
act.share = async () => {
  const text = R.text(R.build(st().sessions, st().levels, Date.now(), st().habits));
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Review copied. Paste it anywhere.'); } } catch (e) { if (e.name !== 'AbortError') toast('Couldn’t send the review from this browser.'); }
};
