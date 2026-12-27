// Sends the daily review by email. Two callers: the database schedule (secret token) and a signed-in person asking for one now.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { build, html, subject, text, wallTime } from './lib.js';

const SITE = 'https://calvin-gacheru.github.io/rungs/';
const cors = { 'Access-Control-Allow-Origin': new URL(SITE).origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST' };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const secret = Deno.env.get('SUPABASE_SECRET_KEYS') ? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default : Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { persistSession: false, autoRefreshToken: false } });

async function send(userId: string, email: string, tz: string, key: string) {
  const [w, p] = await Promise.all([
    db.from('workouts').select('id,data').eq('user_id', userId).eq('gone', false).order('id', { ascending: false }).limit(500),
    db.from('profiles').select('data').eq('user_id', userId).single(),
  ]);
  if (w.error || p.error) throw w.error ?? p.error;
  const local = (t: number) => wallTime(t, tz);
  const sessions = w.data.filter(r => r.data?.start && Array.isArray(r.data.ex)).map(r => ({ ...r.data, id: r.id, start: local(r.data.start), end: local(r.data.end ?? r.data.start) })).sort((a, b) => a.start - b.start);
  const review = build(sessions, p.data.data?.levels, local(Date.now()), p.data.data?.habits, p.data.data);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ from: 'Rungs <onboarding@resend.dev>', to: [email], subject: subject(review), html: html(review, SITE), text: text(review) }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  const token = req.headers.get('x-cron-token'), jwt = req.headers.get('authorization')?.replace(/^Bearer /i, '');
  if (token) {
    const { data: ok } = await db.rpc('is_cron', { token });
    if (ok !== true) return reply(401, { error: 'unauthorized' });
    if (!Deno.env.get('RESEND_API_KEY')) return reply(503, { error: 'no_email_key' });
    const { data: due, error } = await db.rpc('due_reviews');
    if (error) return reply(500, { error: 'due' });
    let sent = 0;
    for (const u of due) {
      // Marked done only after it is sent, so a failure is tried again in 15 minutes. The key stops doubles.
      try { await send(u.user_id, u.email, u.tz, `${u.user_id}-${u.local_day}`); await db.from('profiles').update({ reviewed_on: u.local_day }).eq('user_id', u.user_id); sent++; }
      catch (e) { console.error('review failed', u.user_id, String(e)); }
    }
    return reply(200, { due: due.length, sent });
  }
  const { data: { user } } = jwt ? await db.auth.getUser(jwt) : { data: { user: null } };
  if (!user?.email) return reply(401, { error: 'unauthorized' });
  if (!Deno.env.get('RESEND_API_KEY')) return reply(503, { error: 'no_email_key' });
  const minute = new Date(Date.now() - 60000).toISOString();
  const { data: claim } = await db.from('profiles').update({ tested_at: new Date().toISOString() }).eq('user_id', user.id).or(`tested_at.is.null,tested_at.lt.${minute}`).select('tz');
  if (!claim?.length) return reply(429, { error: 'wait' });
  try { await send(user.id, user.email, claim[0].tz, `${user.id}-test-${Date.now()}`); return reply(200, { sent: 1 }); }
  catch (e) { console.error('test failed', user.id, String(e)); return reply(502, { error: 'send' }); }
});
