// The Challenges tab: 30-day challenges, ones to do in one go, and kegels.
import * as H from './challenges.js';
import { BY_ID } from './exercises.js';
import { dayKey, best } from './logic.js';
import { minutes } from './coach.js';
import { segments, total } from './timers.js';
import { figure } from './figure.js';
import { ring } from './lively.js';
import { start, dose } from './player.js';
import { $, main, st, cfg, plural, clockText, chips, icon, back, save, confirmBox, act, app } from './ui.js';

const today = () => dayKey(Date.now()), runs = () => st().challenges || [], runOf = k => runs().find(r => r.id === k);
export const tabs = at => `<div class="switch" style="--n:3" role="navigation" aria-label="Challenges">${[['challenges', '30 days'], ['challenges-once', 'One day'], ['kegels', 'Kegels']].map(([h, t]) => `<a href="#${h}"${h === at ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;
const say = (x, n) => (n === null ? '' : x.by === 'time' ? clockText(n) : x.by === 'rounds' ? plural(n, 'round') : BY_ID[x.levels[0]].hold ? clockText(n) : plural(n, 'rep'));
const length = w => (w.mode === 'sets' ? minutes({ ...w, items: w.items.map(i => i) }) : Math.round(total(segments(w.mode, w.items, w.spec)) / 60)) || 1;
const when = k => { const d = Math.round((new Date(`${k}T12:00`) - new Date(`${today()}T12:00`)) / 864e5); return d === 1 ? 'tomorrow' : `in ${plural(d, 'day')}`; };
const FACE = { 'm-abs': 'bicycle-crunch', 'm-pushups': 'pushup', 'm-plank': 'side-plank', 'm-pullups': 'pullup', 'm-arms': 'side-raise', 'm-squats': 'squat', 'm-full': 'burpee-pushup', 'm-cardio': 'high-knees', 'm-stretch': 'cobra', 'o-seven': 'jumping-jack', 'o-rounds': 'chinup', 'o-hundred': 'leg-raise', 'o-countdown': 'diamond-pushup', 'o-abs': 'v-up', 'o-tabata': 'mountain-climber', 'o-boxer': 'shadow-boxing', 'o-minute': 'decline-pushup', 'o-maxpush': 'pushup', 'o-maxpull': 'pullup', 'o-maxplank': 'plank', 'o-maxhang': 'dead-hang' }, face = x => FACE[H.keyOf(x)];
// A card: the figure, what's in the ring, the name and one line.
const card = (x, part, inner, line) => `<li><a class="card" href="#challenge-${H.keyOf(x)}">${figure(face(x))}<div class="txt"><div><h3>${x.name}</h3>${line ? `<p class="small">${line}</p>` : ''}</div>${ring(part, inner)}</div></a></li>`;
const grid = (p, n, flip) => `<ol class="days30">${Array.from({ length: H.DAYS }, (_, i) => { const d = i + 1, c = p?.done[d] ? 'on' : d === n && !p?.over ? 'at' : H.isRest(d) ? 'off' : ''; return `<li class="${c}${d === flip ? ' flip' : ''}" aria-label="Day ${d}${{ on: ', done', at: ', next', off: ', rest' }[c] || ''}">${H.isRest(d) ? 'Rest' : d}</li>`; }).join('')}</ol>`;

export function challenges(kind) {
  const list = runs().map(r => ({ r, x: H.C_BY_ID[r.id], p: H.progress(r, st().sessions, today()) }));
  const going = list.filter(l => !l.p.over);
  main.innerHTML = `<div class="wrap"><section class="sec"><h1>Challenges</h1>${tabs(kind === 'once' ? 'challenges-once' : 'challenges')}
    ${kind === 'once' ? `<ul class="clist">${H.ONCE.map(x => { const t = x.levels.map((_, i) => H.tries(x, i, st().sessions)), i = t.findLastIndex(y => y.n), b = i < 0 ? null : t[i].best, w = H.once(x, Math.max(0, i)); return card(x, i < 0 ? 0 : 1, i < 0 ? (x.by === 'best' ? '<span class="t">Max</span>' : `${length(w)}<small>min</small>`) : b === null ? icon('check') : x.by === 'time' || BY_ID[x.levels[0]]?.hold ? `<span class="t">${clockText(b)}</span>` : b, i < 0 ? '' : `${b === null ? `Done ${t[i].n === 1 ? 'once' : `${t[i].n} times`}` : `Best: ${say(x, b)}`}${x.levels.length > 1 ? `, ${H.LEVELS[i].toLowerCase()}` : ''}`); }).join('')}</ul>`
    : `<ul class="clist">${going.map(({ r, x, p }) => card(x, p.count / H.WORKDAYS.length, p.next, `Day ${p.next} of 30, ${H.LEVELS[r.level].toLowerCase()}. ${p.ready ? 'Ready' : `Opens ${when(p.open)}`}`).replace('<li>', '<li class="going">')).join('')}${H.MONTHS.filter(x => !going.some(g => g.x === x)).map(x => { const over = list.some(l => l.x === x); return card(x, over ? 1 : 0, over ? icon('check') : '30<small>days</small>', over ? 'Finished' : ''); }).join('')}</ul>`}</section></div>`;
}
// What the morning is for: the 30-day challenge that is ready, a rest day, or choosing one. Squats and jumps come last, because they
// are the ones that make people light-headed early in the day.
const HARD = ['squats', 'cardio', 'full'];
export function morning() {
  const l = runs().map(r => ({ r, x: H.C_BY_ID[r.id], p: H.progress(r, st().sessions, today()) })).filter(o => !o.p.over).sort((a, b) => HARD.includes(a.x.id) - HARD.includes(b.x.id));
  const did = st().sessions.findLast(s => H.parse(s.src) && dayKey(s.start) === today()), now = l.find(o => o.p.ready), next = l.toSorted((a, b) => (a.p.open < b.p.open ? -1 : 1))[0];
  const line = next ? `${next.x.name}, day ${next.p.next} ${next.p.ready ? 'is ready' : `opens ${when(next.p.open)}`}` : '';
  if (did) return { kind: 'done', line }; if (now) return { kind: 'go', key: now.r.id, name: now.x.name, n: now.p.next, w: H.day(now.x, now.r.level, now.p.next, cfg()), of: H.LEVELS[now.r.level].toLowerCase() };
  return next ? { kind: 'rest', line } : { kind: 'pick', line };
}
export const lengthOf = w => length(w);
let level = null, open = null;
const plan = w => `<ol class="plan">${w.items.map(it => `<li><a href="#move-${it.id}" tabindex="-1" aria-hidden="true">${figure(it.id)}</a><div><h3><a href="#move-${it.id}">${BY_ID[it.id].name}</a></h3><p class="dose">${w.mode === 'circuit' ? `${w.spec.work} seconds` : w.mode === 'tabata' ? '20 seconds' : it.max ? 'As many as you can'.replace('many', BY_ID[it.id].hold ? 'long' : 'many') : dose(w, it)}</p>${it.was ? `<p class="soft small">Instead of ${BY_ID[it.was].name}</p>` : ''}</div></li>`).join('')}</ol>`;
export function challenge(k) {
  const x = H.C_BY_ID[k]; if (!x) return false; if (open !== k) { open = k; level = null; }
  const mine = k[0] === 'm' && runOf(k), p = mine && H.progress(mine, st().sessions, today()), one = k[0] === 'o';
  const last = one ? x.levels.map((_, i) => H.tries(x, i, st().sessions)).findLastIndex(t => t.n) : -1; level ??= mine ? mine.level : last >= 0 ? last : Math.min(1, x.levels.length - 1);
  const t = one && H.tries(x, level, st().sessions), n = p ? p.next : 1, w = one ? H.once(x, level, cfg(), x.by === 'best' ? best(x.levels[0], st().sessions) : 0) : n && H.day(x, level, n, cfg());
  const line = one ? (t.best !== null ? `Your best: ${say(x, t.best)}` : t.n ? `Done ${t.n === 1 ? 'once' : `${t.n} times`}` : x.about) : p?.over ? 'Finished. All 30 days.' : mine ? `${p.count} of ${H.WORKDAYS.length} workouts done` : x.about;
  main.innerHTML = `<div class="wrap"><section class="sec">${back(one ? 'challenges-once' : 'challenges', 'Challenges')}<h1 style="margin-bottom:8px">${one ? x.name : `30 days: ${x.name}`}</h1><p class="soft">${line}</p>
    ${x.levels.length > 1 ? `<form id="lvl" class="lvl"><fieldset><legend class="sr">Level</legend><div class="chips">${chips('lvl', H.LEVELS.map((l, i) => [i, l]), level)}</div></fieldset></form>` : ''}${one ? '' : grid(p, n)}
    ${w ? `<h2 class="dayhead">${one ? '' : `Day ${n}. `}${w.mode === 'sets' && w.items[0].max ? 'One set' : `About ${length(w)} minutes`}</h2>${HARD.includes(x.id) ? '<p class="soft small">Best in the evening. Squats and jumps can make you light-headed early in the day.</p>' : ''}${plan(w)}` : ''}
    ${mine ? `<button class="link" data-do="${p.over ? 'cagain' : 'cquit'}">${p.over ? 'Start again from day 1' : 'Leave this challenge'}</button>` : ''}</section>
    ${w ? `<div class="finish"><button class="btn solid" data-do="cgo">${one ? 'Start' : mine && !p.ready ? `Day ${n} opens ${when(p.open)}. Start anyway` : `Start day ${n}`}</button></div>` : ''}</div>`;
  if ($('#lvl')) $('#lvl').onchange = e => { level = +e.target.value; if (mine) { mine.level = level; app.changed(); save(); } app.render(false); $(`#lvl input[value="${level}"]`)?.focus(); };
  return true;
}
const put = l => { st().challenges = H.cleanRuns(l); app.changed(); save(); };
Object.assign(act, {
  cday: b => { const r = runOf(b.dataset.k); if (r) start(H.day(H.C_BY_ID[r.id], r.level, H.progress(r, st().sessions, today()).next, cfg())); },
  cgo: () => { const x = H.C_BY_ID[open]; if (open[0] === 'o') return start(H.once(x, level, cfg(), x.by === 'best' ? best(x.levels[0], st().sessions) : 0));
    if (!runOf(open)) put([...runs(), { id: open, level, from: Date.now() }]); const r = runOf(open); start(H.day(x, r.level, H.progress(r, st().sessions, today()).next, cfg())); },
  cquit: () => confirmBox('Leave this challenge?', 'Your workouts stay in your history. Starting it again begins at day 1.', 'Leave', () => { const k = open; put(runs().filter(r => r.id !== k)); location.hash = '#challenges'; app.render(); }),
  cagain: () => { const k = open; put([...runs().filter(r => r.id !== k), { id: k, level, from: Date.now() }]); app.render(); },
});
// What a finished challenge workout says on the summary page.
export function news(ses) {
  const c = H.parse(ses.src); if (!c) return ''; const box = (h, p) => `<section class="sec" style="padding-bottom:0"><h2>${h}</h2><p class="soft">${p}</p></section>`, { x, key, level: lv } = c;
  if (c.day) { const r = runOf(key); if (!r) return ''; const p = H.progress(r, st().sessions, today()); if (!H.dayDone(ses)) return box(`Day ${c.day} isn’t finished`, 'Do about two thirds of the sets to tick it off.'); return (p.over ? box('Challenge complete', `30 days of ${x.name.toLowerCase()}, done.`) : box(`Day ${c.day} of 30 done`, `Day ${p.next} opens ${p.ready ? 'now' : when(p.open)}.`)).replace('</section>', `${grid(p, 0, c.day)}</section>`); }
  const s = H.score(ses); if (s === null) return x.by === 'time' ? box('No time this try', 'Finish every rep to get a time.') : '';
  if (x.by === 'none') return ''; const old = H.tries(x, lv, st().sessions.filter(y => y !== ses)).best, win = old === null || (x.by === 'time' ? s < old : s > old);
  return box(win && old !== null ? 'New record' : x.name, `${say(x, s)}${old === null ? '' : win ? `, up from ${say(x, old)}`.replace('up', x.by === 'time' ? 'down' : 'up') : `. Your best is ${say(x, old)}`}.`);
}
