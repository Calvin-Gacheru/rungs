// Breaking a habit: its rings, the page for each one, the urge timer and logging a slip.
import * as B from './breaks.js';
import { stats, trainedDays, addDay } from './habits.js';
import { dayKey } from './logic.js';
import { confetti, shareBtn } from './party.js';
import { $, dlg, esc, st, plural, niceDay, icon, sheet, chips, toast, save, act, app } from './ui.js';

const ART = { nodrink: 'M7 4h10l-1.500 16h-7zM4 4l16 16', smoke: 'M3 15h13v4H3zM19 15v4M16 11c0-3 4-2 4-5M12 11c0-4 4-3 4-7', sweet: 'M8 8h8v8H8zM8 10L4 7v10l4-3M16 10l4-3v10l-4-3', burger: 'M4 10c0-4 4-5 8-5s8 1 8 5zM4 14h16M5 18h14', phone: 'M8 3h8v18H8zM11 18h2', bet: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01', nails: 'M9 20v-9a3 3 0 0 1 6 0v9M9 13h6M10 11c0-2 4-2 4 0', stop: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6 6l12 12' };
const WORDS = { nodrink: 'Drink', smoke: 'Cigarette', sweet: 'Sweet', burger: 'Burger', phone: 'Phone', bet: 'Dice', nails: 'Finger', stop: 'Stop sign' };
const art = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ART[k]}"/></svg>`, R = 54, C = 2 * Math.PI * R;
const find = id => st().breaks.find(b => b.id === +id), money = n => `${Intl.DateTimeFormat().resolvedOptions().timeZone === 'Africa/Nairobi' ? 'KSh ' : ''}${n.toLocaleString()}`;
let timer;

const ring = (b, f) => `<button class="ring free" data-do="bopen" data-id="${b.id}" aria-label="${esc(b.name)}: ${f.ms < 36e5 ? 'just started' : `${B.span(f.ms)} free`}"><svg viewBox="0 0 124 124" aria-hidden="true"><circle class="track" cx="62" cy="62" r="${R}"/><circle class="fill" cx="62" cy="62" r="${R}" transform="rotate(-90 62 62)" style="stroke-dasharray:${C * Math.max(.02, f.part)} ${C}"/></svg><b>${f.days || `${Math.floor(f.ms / 36e5)}h`}</b></button>`;
// On the Habits screen.
export function section() {
  const l = st().breaks, now = Date.now();
  return l.length ? `<h2 class="part">Breaking</h2><ul>${l.map(b => { const f = B.free(b, now); return `<li>${ring(b, f)}<button class="name" data-do="bopen" data-id="${b.id}"><b>${esc(b.name)}</b><span class="how">${f.days ? `${f.days === 1 ? 'day' : 'days'} free` : 'free so far'}</span></button></li>`; }).join('')}</ul>` : `<button class="btn quit" data-do="badd">${art('stop')} Break a bad habit</button>`;
}
// On the Today screen, after the habits to tick.
export const small = () => st().breaks.map(b => { const f = B.free(b, Date.now()); return `<li class="br">${ring(b, f)}<span class="name" aria-hidden="true">${esc(b.name)}</span><span class="how">${f.days ? 'days free' : 'free'}</span></li>`; }).join('');

/* ---------- one habit being broken ---------- */
function detail(id) {
  const b = find(id); if (!b) return; clearInterval(timer); const now = Date.now(), f = B.free(b, now), slips = B.slipsOf(b).reverse();
  sheet(b.name, `<div class="freebig"><strong>${f.ms < 36e5 ? 'Day one' : B.span(f.ms)}</strong><span>${f.ms < 36e5 ? 'It starts now.' : `free, since ${niceDay(f.since)}`}</span><div class="meter" role="img" aria-label="${Math.round(f.part * 100)}% of the way to ${plural(f.next, 'day')}"><i style="width:${f.part * 100}%"></i></div><span class="soft small">Next: ${plural(f.next, 'day')}</span></div>
    ${b.why ? `<p class="whybox"><span class="soft small">Why you’re doing this</span>${esc(b.why)}</p>` : ''}
    <div class="urge"><button class="btn solid" data-do="burge" data-id="${b.id}">I feel an urge</button><button class="btn" data-do="bslip" data-id="${b.id}">I slipped</button></div>
    <dl class="tiles three"><div><dt>Best run</dt><dd>${f.best}</dd><dd class="soft small">${f.best === 1 ? 'day' : 'days'}</dd></div><div><dt>Urges beaten</dt><dd>${f.urges}</dd></div><div><dt>Slips</dt><dd>${f.recent}</dd><dd class="soft small">in 30 days</dd></div></dl>
    ${f.kept ? `<p style="margin-top:14px"><strong>${money(f.kept)}</strong> not spent on it since ${niceDay(f.since)}.</p>` : ''}${f.top ? `<p style="margin-top:10px">Most slips come from <strong>${B.TRIGGERS[f.top].toLowerCase()}</strong>. Plan something else for those moments.</p>` : ''}
    ${slips.length ? `<h3 style="margin-top:18px">Slips</h3><ul class="log pb">${slips.slice(0, 6).map(s => `<li><span>${niceDay(s.t)}</span><span class="soft small">${B.TRIGGERS[s.why]}</span><button class="link" data-do="bunslip" data-id="${b.id}" data-t="${s.t}" aria-label="Remove slip on ${niceDay(s.t)}">Remove</button></li>`).join('')}</ul>` : ''}
    <div class="row" style="margin-top:16px"><button class="btn" id="bedit">Change</button><button class="btn bad" id="bdel">Delete</button></div>`);
  $('#bedit').onclick = () => form(b);
  $('#bdel').onclick = () => { const at = st().breaks.indexOf(b); st().breaks = st().breaks.filter(x => x !== b); st().breaksGone = [...st().breaksGone, b.id]; save(); dlg.close(); app.render(false); toast(`${b.name} deleted`, 'Undo', () => { const l = [...st().breaks]; l.splice(at, 0, { ...b, id: Date.now() }); st().breaks = l; save(); app.render(false); }); };
}
// Urges rise and fade. Five minutes with something else to do is often enough.
const DO = ['Drink a glass of water, slowly.', 'Do ten squats.', 'Walk to another room, or step outside.', 'Message a friend.', 'Do ten push-ups.'];
function urge(id) {
  const b = find(id), end = Date.now() + 3e5; if (!b) return; clearInterval(timer);
  sheet('Let it pass', `<div class="breathe"><i aria-hidden="true"></i><b id="ut" role="timer"></b></div><p style="text-align:center">Breathe in as the circle grows, out as it shrinks. Urges fade when you don’t feed them.</p>
    ${b.why ? `<p class="whybox"><span class="soft small">Why you’re doing this</span>${esc(b.why)}</p>` : ''}<p style="margin-top:14px"><strong>While you wait:</strong> <span id="udo"></span></p>
    <div class="urge"><button class="btn solid" id="uwon">It passed</button><button class="btn" data-do="bslip" data-id="${b.id}">I slipped</button></div>`);
  const tick = () => { const el = $('#ut'); if (!el || !dlg.open) return clearInterval(timer); const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('#udo').textContent = s ? DO[Math.floor((300 - s) / 60) % DO.length] : 'Five minutes done. How is it now?'; if (!s) clearInterval(timer); };
  tick(); timer = setInterval(tick, 500);
  $('#uwon').onclick = () => { b.urges[Date.now()] = 1; save(); const n = B.free(b, Date.now()).urges; detail(id); toast(n === 1 ? 'That’s one urge beaten' : `${n} urges beaten`); };
}
function slip(id) {
  const b = find(id); if (!b) return; clearInterval(timer); const f = B.free(b, Date.now());
  sheet('It happens', `<p>${f.days ? `You were free for ${plural(f.days, 'day')}, and that still counts. ` : ''}A slip isn’t the end. The next hour matters more than the last one.</p><form id="bs" style="margin-top:16px"><fieldset><legend>What set it off?</legend><div class="chips">${chips('w', Object.entries(B.TRIGGERS), 'other')}</div></fieldset>
    <label class="f">When<input type="datetime-local" name="t" required></label><div class="row"><button class="btn solid">Start again</button><button type="button" class="btn" data-do="close">Cancel</button></div></form>`);
  const local = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16), i = $('#bs').elements.t; i.value = i.max = local(Date.now());
  $('#bs').onsubmit = e => { e.preventDefault(); const now = Date.now(), t = Math.min(now, i.value === i.max ? now : new Date(i.value).getTime()); if (!t || t < b.start) return toast('Pick a time after you started.'); b.slips[t] = e.target.elements.w.value; seen(b.id, 0); save(); dlg.close(); app.render(false); toast('Logged. You’re free again from now', 'Undo', () => { const x = find(id); if (x) { x.slips[t] = 0; save(); app.render(false); } }); };
}
const today = () => dayKey(Date.now()), startOf = d => (d === today() ? Date.now() : new Date(`${d}T00:00`).getTime());
function form(old) {
  if (!old && st().breaks.length >= B.B_MAX) return toast(`${B.B_MAX} is the most Rungs can hold. One or two at a time works best.`);
  const b = old || { name: '', icon: 'stop', why: '', cost: 0, start: Date.now() };
  sheet(old ? 'Change' : 'Break a habit', `<form id="bf" style="margin-top:12px">${old ? '' : `<fieldset><legend>Which one?</legend><div class="chips">${chips('idea', B.B_IDEAS.map(([n], i) => [i, n]), '')}</div></fieldset>`}
    <label class="f">${old ? 'Name' : 'Or write your own'}<input type="text" name="name" maxlength="40" required autocomplete="off" value="${esc(b.name)}"></label><p class="note small" id="bcare" hidden>If you drink heavily every day, stopping suddenly can make you seriously ill. Talk to a doctor first about how to stop safely.</p>
    <fieldset><legend>Picture</legend><div class="chips pics">${B.B_ICONS.map(k => `<label><input type="radio" name="icon" value="${k}" aria-label="${WORDS[k]}" ${k === b.icon ? 'checked' : ''}><span>${art(k)}</span></label>`).join('')}</div></fieldset>
    <label class="f">Free since<input type="date" name="d" required max="${today()}" value="${dayKey(b.start)}"></label>
    <label class="f">Why are you doing this? (optional)<input type="text" name="why" maxlength="200" autocomplete="off" value="${esc(b.why)}" placeholder="You’ll see this when an urge hits"></label>
    <label class="f">Money it costs you a week (optional)<input type="number" name="cost" inputmode="decimal" min="0" max="99999999" step="any" value="${b.cost || ''}"></label><button class="btn solid">${old ? 'Save' : 'Start'}</button></form>`);
  const f = $('#bf'), care = () => { $('#bcare').hidden = !/alcohol|beer|drinking|liquor|spirits|wine|pombe/i.test(f.elements.name.value); };
  f.oninput = e => { if (e.target.name === 'idea') { const [n, k] = B.B_IDEAS[e.target.value]; f.elements.name.value = n; f.elements.icon.value = k; } care(); }; care();
  f.onsubmit = e => {
    e.preventDefault(); const v = f.elements, name = v.name.value.trim(); if (!name) return v.name.focus(); const same = old && v.d.value === dayKey(old.start);
    const x = { ...(old || { id: Date.now(), slips: {}, urges: {} }), name, icon: v.icon.value, why: v.why.value.trim(), cost: Math.max(0, +v.cost.value || 0), start: same ? old.start : startOf(v.d.value) };
    st().breaks = old ? st().breaks.map(o => (o.id === old.id ? x : o)) : [...st().breaks, x]; seen(x.id, B.free(x, Date.now()).last); save(); dlg.close(); location.hash === '#habits' ? app.render(false) : location.hash = '#habits'; toast(old ? 'Saved' : 'Started. One day at a time.');
  };
}
/* ---------- milestones ---------- */
const KEY = 'rungs.miles', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
function seen(id, m) { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), [id]: m })); } catch {} }
// Shown once, the next time Habits is opened after reaching one.
export function milestone() {
  if (dlg.open) return; const was = read(); let hit = null;
  for (const b of st().breaks) { const f = B.free(b, Date.now()); if (!(b.id in was) || f.last < was[b.id]) seen(b.id, f.last); else if (f.last > was[b.id]) { seen(b.id, f.last); hit ??= [b, f]; } }
  if (!hit) return; const [b, f] = hit, t = plural(f.last, 'day');
  sheet(`${t} free`, `<div class="cheer"><i>${icon('check')}</i><p><strong>${esc(b.name)}</strong><br>${f.last === 1 ? 'The first day is the hardest one.' : `You said no for ${t}. Next stop: ${plural(f.next, 'day')}.`}</p></div><div class="row" style="justify-content:center;margin-top:18px"><button class="btn solid" data-do="close">Nice</button>${shareBtn({ over: niceDay(Date.now()), title: 'Breaking a habit', big: f.last, unit: `${f.last === 1 ? 'day' : 'days'} free`, rows: [] })}</div>`); confetti();
}
// A habit like "No soda" that was ticked daily can become one being broken, keeping its streak.
export const canBreak = h => h.per === 7 && h.goal === 1 && !h.auto && (h.icon === 'nodrink' || /^(no|quit|stop)\b/i.test(h.name));
function change(id) {
  const h = st().habits.find(x => x.id === +id); if (!h || st().breaks.length >= B.B_MAX) return; const s = stats(h, today(), trainedDays(st().sessions)), last = h.log[today()] ? 0 : 1, from = s.streak ? addDay(today(), -(s.streak - 1 + last)) : today();
  const name = h.name.replace(/^(no|quit|stop)\s+/i, ''), was = [st().habits, st().breaks], b = { id: Date.now(), name: name[0].toUpperCase() + name.slice(1), icon: B.B_ICONS.includes(h.icon) ? h.icon : 'stop', start: startOf(from), why: '', cost: 0, slips: {}, urges: {} };
  st().habits = st().habits.filter(x => x !== h); st().habitsGone = [...st().habitsGone, h.id]; st().breaks = [...st().breaks, b]; seen(b.id, B.free(b, Date.now()).last); save(); dlg.close(); app.render(false);
  toast(`${b.name} now counts days free`, 'Undo', () => { st().habits = was[0].map(x => (x === h ? { ...h, id: Date.now() } : x)); st().breaks = st().breaks.filter(x => x.id !== b.id); st().breaksGone = [...st().breaksGone, b.id]; save(); app.render(false); });
}
Object.assign(act, {
  badd: () => form(), bopen: x => detail(x.dataset.id), burge: x => urge(x.dataset.id), bslip: x => slip(x.dataset.id), bchange: x => change(x.dataset.id),
  bunslip: x => { const b = find(x.dataset.id); b.slips[x.dataset.t] = 0; save(); app.render(false); detail(b.id); },
  hnew: () => sheet('Add', `<div class="pickone"><button data-do="hadd">${icon('check')}<span><strong>Build a habit</strong>Something to do, ticked off each day</span></button><button data-do="badd">${art('stop')}<span><strong>Break a habit</strong>Something to stop, counted in days free</span></button></div>`),
});
