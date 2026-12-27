// The owner's account: keeps this device in step with Supabase and controls the evening email.
// Self-contained. It adds its own section to Settings and listens for saves, so app.js doesn't know it exists.
import * as S from './store.js';
import { clean } from './logic.js';
import { stamp, merge, blank } from './sync.js';
import * as phone from './phone.js';

const URL_ = 'https://mcvlkynzdsngntwykflp.supabase.co';
const KEY = 'sb_publishable_tgECwvGapV6GA4JhcMbzdQ_0XxjH2xW'; // public by design: the database's own rules protect the data
const META = 'rungs.sync', AUTH = 'rungs.auth';
const site = location.origin + location.pathname;
const $ = q => document.querySelector(q);
const read = () => { try { const m = JSON.parse(localStorage.getItem(META)); return m?.seen ? m : blank(); } catch { return blank(); } };
const write = m => { try { localStorage.setItem(META, JSON.stringify(m)); } catch {} };
const check = raw => clean(raw, S.DEFAULTS);

let sb = null, user = null, prefs = null, status = '', busy = false, again = false, applying = false, timer, stale = false, recovering = false;

/* ---------- connection ---------- */
let loading;
export function client() {
  return loading ??= new Promise((ok, no) => {
    const el = document.createElement('script'); el.src = 'vendor/supabase-2.120.0.js'; el.onload = ok; el.onerror = () => { loading = null; el.remove(); no(new Error('offline')); }; document.head.append(el);
  }).then(() => {
    sb = window.supabase.createClient(URL_, KEY, { auth: { storageKey: AUTH, flowType: 'implicit' } });
    // Don't await other Supabase calls inside this callback: the library holds a lock while it runs.
    sb.auth.onAuthStateChange((event, session) => {
      const was = user?.id; user = session?.user ?? null; pass = session?.access_token || ''; if (user && !here) findPhone();
      if (event === 'PASSWORD_RECOVERY') { recovering = true; location.hash = '#settings'; }
      if (user && user.id !== was) setTimeout(sync); else if (!user) { prefs = null; status = ''; rem = null; }
      mount();
    });
    return sb;
  });
}
async function rowsOf() {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('workouts').select('id,up,gone,data').order('id').range(from, from + 999);
    if (error) throw error;
    out.push(...data); if (data.length < 1000) return out;
  }
}
export async function sync() {
  if (!user || !sb) return;
  if (busy) { again = true; return; }
  busy = true; setStatus('Syncing…');
  const me = user.id;
  try {
    const [rows, prof] = await Promise.all([rowsOf(), sb.from('profiles').select('up,data,review_on,review_at').maybeSingle()]);
    if (prof.error) throw prof.error;
    if (user?.id !== me) return;
    let m = read();
    // Someone else's account was used here before: leave their workouts out of this one.
    if (m.owner && m.owner !== me) { applying = true; S.replace(structuredClone(S.DEFAULTS)); applying = false; m = blank(); }
    stamp(S.state, m, Date.now());
    const r = merge(S.state, m, rows, prof.data, m.owner === me, check);
    if (r.changed) { applying = true; S.replace(r.state); applying = false; stale = true; }
    r.meta.owner = me; write(r.meta);
    for (let i = 0; i < r.push.length; i += 200) { const { error } = await sb.from('workouts').upsert(r.push.slice(i, i + 200), { onConflict: 'user_id,id' }); if (error) throw error; }
    if (r.pushProfile || !prof.data) {
      const { error } = await sb.from('profiles').upsert({ up: r.meta.pup, data: {}, ...r.pushProfile, ...(!prof.data && { tz: zone() }) }, { onConflict: 'user_id' }); if (error) throw error;
    }
    prefs = { on: prof.data?.review_on ?? false, at: (prof.data?.review_at ?? '20:00').slice(0, 5) };
    setStatus(`Synced at ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`);
    mount(); refresh();
  } catch (e) {
    console.info('Rungs sync:', e?.message || e);
    setStatus(navigator.onLine ? 'Couldn’t sync yet. Everything is safe on this device.' : 'Offline. Changes sync when you reconnect.');
  } finally { busy = false; if (again) { again = false; sync(); } }
}
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
// Show data that arrived from the account, but never interrupt a workout, a dialog or typing.
function refresh() {
  const el = document.activeElement;
  if (!stale || location.hash === '#workout' || document.querySelector('dialog[open]') || recovering || location.hash === '#test' || document.querySelector('#place[data-touched]') || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName)) return;
  stale = false; location.reload();
}
addEventListener('rungs:saved', () => {
  if (applying) return;
  const m = read(); if (!m.owner) return; // never signed in here: nothing to track
  stamp(S.state, m, Date.now()); write(m);
  clearTimeout(timer); timer = setTimeout(sync, 1500);
});
addEventListener('online', sync);
addEventListener('hashchange', () => setTimeout(refresh));
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });

/* ---------- reminders on this phone ---------- */
let rem = null; // { on: this phone is registered, train, habits: times or '' }
const ask = async (what) => { const { data: { session } } = await sb.auth.getSession(); return fetch(URL_ + '/functions/v1/reminders', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ do: what }) }); };
async function loadRem() {
  if (!user || !sb) return; const me = user.id;
  try {
    const [r, p, sub] = await Promise.all([sb.from('reminders').select('train_at,habits_at').maybeSingle(), sb.from('push_subs').select('endpoint'), phone.current()]); if (r.error || p.error) throw r.error || p.error; if (user?.id !== me) return;
    rem = { on: !!sub && p.data.some(x => x.endpoint === sub.endpoint), train: r.data?.train_at?.slice(0, 5) || '', habits: r.data?.habits_at?.slice(0, 5) || '', has: !!r.data }; mount();
  } catch (e) { console.info('Rungs reminders:', e?.message || e); }
}
// Workout alerts. The request has to leave while the page is being put to sleep, so everything it needs is already at hand,
// and it is the plain kind that browsers send without asking the server first.
let pass = '', here = '', seq = 0, owed = null; // owed: asked for before the account had loaded
const findPhone = () => phone.current().then(s => { here = s?.endpoint || ''; if (owed && here) book(owed.events, owed.from); }).catch(() => {});
addEventListener('rungs:timer', e => book(e.detail, Date.now()));
function book(events, from) {
  if (!pass || !here) { owed = { events, from }; return; }
  owed = null; const mine = seq = Math.max(Date.now(), seq + 1);
  const go = again => fetch(URL_ + '/functions/v1/reminders', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ do: 'timer', jwt: pass, seq: mine, endpoint: here, events: events.map(x => ({ ...x, in: x.in - (Date.now() - from) })).filter(x => x.in >= 0) }) })
    .then(r => { if (!r.ok) throw new Error(r.status); }).catch(err => { console.info('Rungs alert:', err.message); if (again && mine === seq) setTimeout(() => mine === seq && go(false), 1500); });
  go(true);
}
addEventListener('rungs:alerts', e => {
  if (!sb || !user) return e.detail(false, 'You’re offline. Try again when you’re connected.');
  phoneOn({ train_at: null, habits_at: null }).then(() => e.detail(true), x => e.detail(false, x.plain ? `Alerts are off: ${x.message}.` : 'That didn’t work. Try again.'));
});
async function phoneOn(first = { train_at: '17:30', habits_at: '20:30' }) {
  let sub = await phone.subscribe(async () => { const r = await ask('key'); if (!r.ok) throw new Error('reminders aren’t available right now'); return (await r.json()).key; });
  if (!sub) throw Object.assign(new Error(phone.blocked() ? 'notifications for Rungs are turned off in your phone’s settings' : 'you need to allow notifications'), { plain: true });
  const { error } = await sb.from('push_subs').insert(phone.address(sub));
  if (error && error.code === '23505' && !(await sb.from('push_subs').select('endpoint').eq('endpoint', sub.endpoint)).data?.length) { await sub.unsubscribe(); throw new Error('this phone was registered to another account. Try once more'); }
  if (error && error.code !== '23505') throw error;
  if (!rem?.has) ok(await sb.from('reminders').upsert({ ...first, tz: zone() }, { onConflict: 'user_id', ignoreDuplicates: true }));
  here = sub.endpoint;
  await loadRem();
}
async function phoneOff() { here = ''; const sub = await phone.current().catch(() => null); if (!sub) return; await sb.from('push_subs').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe().catch(() => {}); }
const times = (id, v) => `<select id="ac-${id}"><option value="">Off</option>${hours(v)}</select>`;
// The two parts fold. Reminders stay open until they're switched on.
const folds = { rem: null, acc: false }, isOpen = k => (k === 'rem' ? folds.rem ?? !rem?.on : folds[k]);
const fold = (k, t, body) => `<details class="more-opts" data-f="${k}" ${isOpen(k) ? 'open' : ''}><summary>${t}</summary>${body}</details>`;
// The bell on Today, and habits with a time, lead here.
addEventListener('rungs:bell', () => {
  folds.rem = true; if (location.hash !== '#settings') location.hash = '#settings';
  setTimeout(() => { const d = $('#account details[data-f=rem]'); if (d) d.open = true; $('#account')?.scrollIntoView({ block: 'start' }); }, 80);
});
function remView() {
  const head = '';
  if (!phone.able()) return `${head}<p style="max-width:60ch">${phone.isIOS() && !phone.installed() ? 'Add Rungs to your Home Screen first. In Safari, tap Share, then <b>Add to Home Screen</b>, and open it from there.' : 'This browser can’t show reminders.'}</p>`;
  if (!rem) return `${head}<p class="soft">Checking…</p>`;
  if (!rem.on) return `${head}<p style="max-width:60ch">For workouts, habits, and your rest timer when you switch apps.</p>${phone.blocked() ? '<p style="margin-top:8px"><strong>Notifications are blocked.</strong> Allow them for Rungs in your phone’s settings.</p>' : ''}<div class="row" style="margin-top:12px">${btn('ron', 'Turn on reminders', 'btn solid')}</div>`;
  return `${head}<div class="set" style="margin-top:12px"><label for="ac-rt"><h3>Workouts</h3><span class="soft small">Training days</span></label>${times('rt', rem.train)}</div>
    <div class="set"><label for="ac-rh"><h3>Open habits</h3><span class="soft small">Every day</span></label>${times('rh', rem.habits)}</div>
    <p class="soft small" style="margin-top:10px;max-width:60ch">To give a habit its own time, edit it on the Habits page.</p>
    <div class="row" style="margin-top:12px">${btn('rtest', 'Send test')}${btn('roff', 'Turn off', 'link')}</div>`;
}

/* ---------- settings section ---------- */
const btn = (id, t, c = 'btn') => `<button type="button" class="${c}" id="ac-${id}">${t}</button>`;
const field = (id, label, type, auto) => `<label class="f">${label}<input type="${type}" id="ac-${id}" autocomplete="${auto}" style="min-height:46px"></label>`;
const hours = at => { const o = []; for (let m = 0; m < 1440; m += 30) { const v = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; o.push(`<option value="${v}" ${v === at ? 'selected' : ''}>${new Date(2026, 0, 1, m / 60 | 0, m % 60).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</option>`); } return o.join(''); };
function view() {
  if (recovering && user) return `<h2>Choose a new password</h2><form id="ac-new" style="display:grid;gap:14px;max-width:420px;margin-top:14px">${field('pw2', 'New password', 'password', 'new-password')}<button class="btn solid">Save password</button></form>`;
  if (!user) return `<h2>Account</h2>
    <form id="ac-in" style="display:grid;gap:14px;max-width:420px;margin-top:14px">${field('email', 'Email', 'email', 'username')}${field('pw', 'Password', 'password', 'current-password')}
    <div class="row"><button class="btn solid">Sign in</button>${btn('forgot', 'Forgot password', 'link')}</div></form>`;
  return `${fold('rem', 'Reminders', `${remView()}<p id="ac-rsay" role="status"></p>`)}${fold('acc', 'Account', `<p class="soft" id="ac-who" style="overflow-wrap:anywhere"></p>
    <div class="set" style="margin-top:12px"><label for="ac-on"><h3>Evening review email</h3></label><input class="sw" type="checkbox" role="switch" id="ac-on" ${prefs?.on ? 'checked' : ''} ${prefs ? '' : 'disabled'}></div>
    <div class="set"><label for="ac-at"><h3>Send at</h3></label><select id="ac-at" ${prefs ? '' : 'disabled'}>${hours(prefs?.at ?? '20:00')}</select></div>
    <div class="row" style="margin-top:12px">${btn('test', 'Send one now')}${btn('sync', 'Sync now')}${btn('out', 'Sign out', 'link')}</div>`)}`;
}
const say = t => { const p = $('#ac-say'); if (p) p.textContent = t; };
function setStatus(t) { status = t; const p = $('#ac-status'); if (p) p.textContent = user ? t : ''; }
function mount() {
  const box = $('#main'), old = $('#account'); if (location.hash !== '#settings' || !box) return;
  if (old && old.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName) && !user) return;
  const el = old || Object.assign(document.createElement('section'), { id: 'account', className: 'group' });
  const html = view(); if (old && el.dataset.v === html) return;
  el.dataset.v = html; el.innerHTML = html + '<p class="small soft" id="ac-status" ></p><p id="ac-say" role="status"></p>';
  if ($('#ac-who') || el.querySelector('#ac-who')) el.querySelector('#ac-who').textContent = user.email;
  if (!old) (box.querySelector('.wrap') || box).append(el);
  setStatus(status); wire(); if (user && !rem && phone.able()) loadRem();
}
export const plain = e => { const c = e?.code || '', m = e?.message || '';
  if (c === 'invalid_credentials') return 'That email and password don’t match.';
  if (c === 'email_not_confirmed') return 'Open the link in your confirmation email first, then sign in.';
  if (c === 'weak_password') return 'Use a longer password, with at least 8 characters.';
  if (c === 'email_address_not_authorized') return 'This app can only create an account for its owner’s Supabase email address.';
  if (c.includes('rate_limit')) return 'Too many emails were sent. Wait an hour and try again.';
  return navigator.onLine && m !== 'offline' ? `That didn’t work: ${m || 'unknown error'}` : 'You’re offline. Try again when you’re connected.'; };
async function run(b, fn) { if (b) b.disabled = true; say(''); try { await client(); await fn(); } catch (e) { say(plain(e)); } finally { if (b) b.disabled = false; } }
const ok = r => { if (r.error) throw r.error; return r.data; };
function wire() {
  for (const d of document.querySelectorAll('#account details')) d.ontoggle = () => { folds[d.dataset.f] = d.open; $('#account').dataset.v = view(); };
  const on = (id, ev, fn) => { const e = $('#ac-' + id); if (e) e['on' + ev] = fn; }, creds = () => ({ email: $('#ac-email').value.trim(), password: $('#ac-pw').value });
  const filled = () => { const { email, password } = creds(); if (!/^\S+@\S+$/.test(email)) { say('Enter your email address.'); return false; } if (password.length < 8) { say('Your password needs at least 8 characters.'); return false; } return true; };
  on('in', 'submit', e => { e.preventDefault(); if (filled()) run(e.submitter, async () => { const c = creds(); document.activeElement.blur(); ok(await sb.auth.signInWithPassword(c)); }); });
  on('forgot', 'click', e => { const { email } = creds(); if (!/^\S+@\S+$/.test(email)) return say('Enter your email address first.'); run(e.currentTarget, async () => { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: site })); say('Check your email for a link to set a new password.'); }); });
  on('new', 'submit', e => { e.preventDefault(); const pw = $('#ac-pw2').value; if (pw.length < 8) return say('Your password needs at least 8 characters.'); run(e.submitter, async () => { ok(await sb.auth.updateUser({ password: pw })); recovering = false; document.activeElement.blur(); mount(); say('Password saved.'); }); });
  const setPrefs = () => run(null, async () => { const next = { on: $('#ac-on').checked, at: $('#ac-at').value }; const r = await sb.from('profiles').update({ review_on: next.on, review_at: next.at, tz: zone() }).eq('user_id', user.id).select('review_on'); if (r.error || !r.data.length) { mount(); $('#ac-on').checked = prefs.on; $('#ac-at').value = prefs.at; throw r.error || new Error('try again in a moment'); } prefs = next; $('#account').dataset.v = view(); say(next.on ? `You’ll get your review every evening at ${$('#ac-at').selectedOptions[0].text}.` : 'Evening email is off.'); });
  on('on', 'change', setPrefs); on('at', 'change', setPrefs);
  const near = fn => e => { const b = e.currentTarget; b.disabled = true; const p = t => { const x = $('#ac-rsay'); if (x) x.textContent = t; }; p(''); fn(p).catch(e => p(e.plain || !navigator.onLine ? (navigator.onLine ? `Reminders are off: ${e.message}.` : 'You’re offline. Try again when you’re connected.') : `That didn’t work: ${e.message || 'unknown error'}.`)).finally(() => { b.disabled = false; }); };
  on('ron', 'click', near(async p => { await phoneOn(); p('Reminders are on'); }));
  on('roff', 'click', near(async p => { await phoneOff(); await loadRem(); p('Reminders are off'); }));
  on('rtest', 'click', near(async p => { const r = await ask('test'), n = r.ok ? (await r.json()).sent : 0; p(r.status === 429 ? 'You just sent one. Wait a few seconds.' : n ? 'Sent' : 'It couldn’t be delivered. Turn reminders off and on again.'); }));
  const setTimes = near(async p => { const t = $('#ac-rt').value, h = $('#ac-rh').value; ok(await sb.from('reminders').upsert({ train_at: t || null, habits_at: h || null, tz: zone() }, { onConflict: 'user_id' })); rem = { ...rem, train: t, habits: h }; if ($('#account')) $('#account').dataset.v = view(); p('Saved.'); });
  on('rt', 'change', setTimes); on('rh', 'change', setTimes);
  on('sync', 'click', () => sync());
  on('test', 'click', e => run(e.currentTarget, async () => {
    await sync();
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(URL_ + '/functions/v1/evening-review', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + session.access_token }, body: '{}' });
    say({ 200: `Sent to ${user.email}. Check spam if you don’t see it.`, 429: 'You just sent one. Wait a minute.', 503: 'Email isn’t set up yet: the Resend key is missing in Supabase.' }[r.status] || 'The email couldn’t be sent. Check that you signed up to Resend with this same address.');
  }));
  on('out', 'click', e => run(e.currentTarget, async () => { await sync(); await phoneOff().catch(() => {}); await sb.auth.signOut({ scope: 'local' }); mount(); say(''); }));
}
const box = $('#main');
if (box) new MutationObserver(() => { if (!$('#account')) mount(); }).observe(box, { childList: true });

/* ---------- start ---------- */
const back = location.hash;
if (/[#&]error_description=/.test(back)) { location.hash = '#settings'; setTimeout(() => say('That email link has expired or was already used. Try signing in, or ask for a new one.'), 300); }
// Saved workouts couldn't be read, so this device starts empty. Forget what it had synced, or that would look like deleting them all.
if (S.damaged) write(blank());
let known = false; try { known = !!localStorage.getItem(AUTH); } catch {}
if (known || /access_token=/.test(back)) client().catch(() => {});
mount();
