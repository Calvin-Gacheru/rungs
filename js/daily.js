// Daily review and weekly summary screen. The numbers and the text version come from logic.js and review.js.
import * as L from './logic.js';
import * as R from './review.js';
import { $, main, st, plural, niceDay, toast, act, app } from './ui.js';

let back = 0; // weeks before this one
const entries = Object.entries(L.AREAS);
export function review(top) {
  if (top) back = 0;
  const ss = st().sessions, now = Date.now(), day = new Date(now).setHours(0, 0, 0, 0), todays = ss.filter(x => x.start >= day), t = L.totals(ss, day, now + 1);
  const cur = L.weekStart(now), wk = L.shiftWeek(cur, -back), end = L.shiftWeek(wk, 1), w = L.totals(ss, wk, end), prev = L.totals(ss, L.shiftWeek(wk, -1), wk);
  const g = L.goals(ss, wk, back ? null : st().levels), next = !back && new Date(now).getDay() === 0 && Object.values(w).some(a => a.sets) ? L.goals(ss, end, st().levels) : null;
  const first = ss.length ? L.weekStart(ss[0].start) : cur, last = new Date(end); last.setDate(last.getDate() - 1);
  const mins = todays.reduce((m, x) => m + Math.round((x.end - x.start) / 6e4), 0), big = a => a.mins ? `${a.mins}<small> min</small>` : a.reps || (a.secs + a.timed ? `${a.secs + a.timed}<small> s</small>` : 0);
  main.innerHTML = `<section class="court"><div class="wrap" style="padding-block:28px"><h1>Today’s review</h1>
    <p style="margin-top:8px">${niceDay(now)}. ${todays.length ? `You trained${mins ? ` for ${plural(mins, 'minute')}` : ''}.` : 'No workout logged today. A rest day counts too.'}</p>
    <dl class="stats areas">${entries.map(([k, n]) => `<div><dt>${n}</dt><dd class="big">${big(t[k])}</dd></div>`).join('')}</dl><button class="btn" data-do="share">Send this review</button></div></section>
  <div class="wrap"><section class="sec"><div class="head"><h2>${back ? (back === 1 ? 'Last week' : 'Week') : 'This week'}</h2><div class="row"><button class="btn" data-do="wkback" ${wk <= first ? 'disabled' : ''}>Earlier</button><button class="btn" data-do="wknext" ${back ? '' : 'disabled'}>Later</button></div></div>
    <p class="soft">${niceDay(wk)} to ${niceDay(last)}, ${plural(L.daysIn(ss, wk, end), 'day')} trained</p>
    <ul class="climb" style="margin-top:12px">${entries.map(([k, n]) => {
      const a = w[k], q = g?.[k], u = R.unitOf(q), pct = u ? Math.min(100, Math.round((a[u] / q[u]) * 100)) : 0, d = a.reps - prev[k].reps;
      return `<li><div class="head"><h3>${n}</h3><b class="num">${R.amount(a) || 'None yet'}</b></div>${u ? `<div class="meter" role="img" aria-label="${pct}% of goal"><i style="width:${pct}%"></i></div><p class="soft small">${a[u] >= q[u] ? 'Goal reached' : 'Goal'}: ${R.amount({ [u]: q[u] })}${q.moved ? '. Lower this week because you moved up a rung' : ''}${back && prev[k].reps && d ? `. ${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} ${Math.abs(d) === 1 ? 'rep' : 'reps'} than the week before` : ''}</p>` : ''}</li>`; }).join('')}</ul>
    ${g ? '' : '<p class="soft">Your first week sets the starting point. Goals begin the week after.</p>'}</section>
  ${next ? `<section class="sec" style="padding-top:0"><h2>Next week’s goals</h2><p class="soft">About 10% more than this week.</p><ul class="log" style="margin-top:8px"><li><ul>${entries.filter(([k]) => R.amount(next[k])).map(([k, n]) => `<li><span>${n}</span><b>${R.amount(next[k])}</b></li>`).join('')}</ul></li></ul></section>` : ''}
  <section class="sec" style="padding-top:0"><h2>Evening reminder</h2><p style="max-width:60ch">Add a daily event to Google Calendar. It notifies you each evening with a link to this page.</p>
    <div class="row" style="margin-top:14px"><label for="at">Time</label><input type="time" id="at" value="20:00"><a class="btn" id="cal" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">Add to Google Calendar</a></div></section></div>`;
  const link = () => {
    const d = L.dayKey(now).replaceAll('-', ''), [h, m] = ($('#at').value || '20:00').split(':').map(Number), at = n => `${d}T${String(Math.floor(n / 60)).padStart(2, '0')}${String(n % 60).padStart(2, '0')}00`, s = Math.min(h * 60 + m, 1429);
    $('#cal').href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: 'Rungs: daily workout review', details: `Open your review: ${location.href.split('#')[0]}#review`, dates: `${at(s)}/${at(s + 10)}`, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone, recur: 'RRULE:FREQ=DAILY' });
  };
  $('#at').oninput = link; link();
}
Object.assign(act, {
  wkback: () => { back++; app.render(false); }, wknext: () => { back = Math.max(0, back - 1); app.render(false); },
  share: async () => {
    const text = R.text(R.build(st().sessions, st().levels, Date.now(), st().habits));
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Review copied. Paste it anywhere.'); } } catch (e) { if (e.name !== 'AbortError') toast('Couldn’t send the review from this browser.'); }
  },
});
