// The app opens only for someone signed in. New sign-ups are closed in Supabase, so that means the owner.
// This hides the screens; what really protects the workouts is the database, which gives rows only to their owner.
import { client, plain } from './account.js?v=4'; // same address as in index.html, so both share one copy

const root = document.documentElement;
const el = document.createElement('div');
el.id = 'lock'; el.className = 'court';
el.innerHTML = `<style>
#lock{display:none}html[data-locked] body>*:not(#lock):not(#slow){display:none!important}html[data-locked] body{padding:0}
html[data-locked] #lock{display:grid;min-height:100dvh;align-content:center;padding:24px max(18px,env(safe-area-inset-right)) 24px max(18px,env(safe-area-inset-left))}
#lock form{display:grid;gap:14px;width:min(100%,400px);margin:auto}#lock p{margin:0}#lock h2{font-size:clamp(32px,7vw,52px)}
#lock input{width:100%;min-height:50px;border:2px solid #ffffff80;border-radius:10px;background:#0f3297;color:#fff;padding:10px 12px;font-size:16px}
#lock .btn{margin:6px 0 0}#lock-say{font-weight:600;min-height:3em}</style>
<form id="lock-form"><h2>Rungs</h2><p>This app is private. Sign in to open it.</p>
<label class="f">Email<input type="email" id="lock-email" autocomplete="username" required></label>
<label class="f">Password<input type="password" id="lock-pw" autocomplete="current-password" required></label>
<button class="btn go">Open Rungs</button><button type="button" class="link" id="lock-forgot" style="justify-self:start">Forgot password</button>
<p id="lock-say" role="alert"></p></form>`;
document.body.append(el);
const $ = id => document.getElementById(id), say = t => { $('lock-say').textContent = t; };
const lock = on => { if (on === root.hasAttribute('data-locked')) return; root.toggleAttribute('data-locked', on); if (on) { $('lock-pw').value = ''; scrollTo(0, 0); } else say(''); };

// Offline, an old sign-in can't be renewed and arrives here as no session, but it is still saved. Only a real sign-out removes it.
const kept = () => { try { return !!localStorage.getItem('rungs.auth'); } catch { return false; } };
let watching = false;
async function connect() {
  const sb = await client();
  if (!watching) { watching = true; sb.auth.onAuthStateChange((event, session) => { if (session) lock(false); else if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !kept())) lock(true); }); }
  return sb;
}
async function attempt(b, fn) {
  b.disabled = true; say('');
  try { const { error } = await fn(await connect()); if (error) throw error; return true; } catch (e) { say(plain(e)); return false; } finally { b.disabled = false; }
}
$('lock-form').onsubmit = e => { e.preventDefault(); attempt(e.submitter || $('lock-form').querySelector('.go'), sb => { document.activeElement?.blur(); return sb.auth.signInWithPassword({ email: $('lock-email').value.trim(), password: $('lock-pw').value }); }); };
$('lock-forgot').onclick = async e => {
  const email = $('lock-email').value.trim(); if (!/^\S+@\S+$/.test(email)) return say('Enter your email address first.');
  if (await attempt(e.currentTarget, sb => sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }))) say('Check your email for a link to set a new password.');
};
// Already signed in here, or arriving from an email link: check quietly. With no connection, a saved sign-in still opens the app.
if (!root.hasAttribute('data-locked')) connect().catch(() => {});
