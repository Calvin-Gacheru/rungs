// Phone reminders. Two callers: the database schedule (secret token), and a signed-in person turning them on or testing them.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { train, habits, habit, wallTime } from './lib.js';
import { newKeys, push } from './push.js';

const SITE = 'https://calvin-gacheru.github.io/rungs/';
const cors = { 'Access-Control-Allow-Origin': new URL(SITE).origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST' };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const secret = Deno.env.get('SUPABASE_SECRET_KEYS') ? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default : Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { persistSession: false, autoRefreshToken: false } });

// The pair of keys that proves messages come from Rungs. Made once, here, and kept in the database where only this function can read it.
async function keys() {
  const got = await db.rpc('push_keys', { fresh: null }); if (got.error) throw got.error; if (got.data) return got.data;
  const made = await db.rpc('push_keys', { fresh: await newKeys() }); if (made.error) throw made.error; return made.data;
}
async function tell(userId: string, msg: Record<string, string>, only = '') {
  let q = db.from('push_subs').select('endpoint,p256dh,auth').eq('user_id', userId); if (only) q = q.eq('endpoint', only);
  const { data: subs, error } = await q; if (error) throw error;
  const k = await keys(); let sent = 0;
  for (const s of subs) {
    const code = await push(s, msg, k, SITE).catch(e => { console.error('push failed', String(e)); return 0; });
    if (code === 404 || code === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint); else if (code >= 200 && code < 300) sent++;
  }
  return sent;
}

// A workout alert: wait for its moment, then send it if the workout still wants it.
async function fire(user: string, seq: number, i: number, at: number) {
  try {
    await new Promise(r => setTimeout(r, Math.min(20000, Math.max(0, at - Date.now()))));
    const { data: e, error } = await db.rpc('claim_timer', { who: user, s: seq, i }); if (error) throw error;
    if (e) await tell(user, { title: e.title, body: e.body, url: '#workout', tag: `timer-${seq}-${i}`, topic: 'timer', ttl: '60' }, e.endpoint);
  } catch (e) { console.error('alert failed', String(e)); }
}
// deno-lint-ignore no-explicit-any
const upcoming = (l: any) => (Array.isArray(l) ? l : []).slice(0, 100).filter(e => Number.isFinite(e?.in) && e.in >= 0 && e.in < 3 * 36e5).map(e => ({ at: Math.round(Date.now() + e.in), title: String(e.title).slice(0, 80), body: String(e.body).slice(0, 160) })).sort((a, b) => a.at - b.at);

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  const token = req.headers.get('x-cron-token'), body = await req.json().catch(() => null) ?? {};
  // The token may come in the body: a page that is being put to sleep can only send the simplest kind of request.
  const jwt = req.headers.get('authorization')?.replace(/^Bearer /i, '') || (typeof body.jwt === 'string' ? body.jwt : '');
  if (token) {
    const { data: ok } = await db.rpc('is_cron', { token }); if (ok !== true) return reply(401, { error: 'unauthorized' });
    if (body.do === 'fire') { EdgeRuntime.waitUntil(fire(body.user, body.seq, body.i, body.at)); return reply(200, {}); }
    const { data: due, error } = await db.rpc('due_reminders'); if (error) return reply(500, { error: 'due' });
    let sent = 0;
    for (const u of due) {
      try {
        const [w, p] = await Promise.all([db.from('workouts').select('data').eq('user_id', u.user_id).eq('gone', false).order('id', { ascending: false }).limit(60), db.from('profiles').select('data').eq('user_id', u.user_id).maybeSingle()]);
        if (w.error || p.error) throw w.error ?? p.error;
        const sessions = w.data.filter(r => r.data?.start).map(r => ({ start: wallTime(r.data.start, u.tz), src: r.data.src })), now = wallTime(Date.now(), u.tz), msg = u.kind === 'habit' ? habit(p.data?.data, sessions, now, u.ids) : (u.kind === 'train' ? train : habits)(p.data?.data, sessions, now);
        // Marked first: a missed reminder is better than a repeated one.
        const mark = await db.from('reminders').update(u.kind === 'habit' ? { habit_upto: new Date().toISOString() } : { [`${u.kind}_on`]: u.local_day }).eq('user_id', u.user_id); if (mark.error) throw mark.error;
        if (msg) sent += await tell(u.user_id, msg);
      } catch (e) { console.error('reminder failed', u.user_id, String(e)); }
    }
    return reply(200, { due: due.length, sent });
  }
  const { data: { user } } = jwt ? await db.auth.getUser(jwt) : { data: { user: null } };
  if (!user) return reply(401, { error: 'unauthorized' });
  try {
    if (body.do === 'key') return reply(200, { key: (await keys()).pub });
    if (body.do === 'timer') {
      if (!Number.isSafeInteger(body.seq) || typeof body.endpoint !== 'string' || body.endpoint.length > 1000) return reply(400, { error: 'what' });
      const events = upcoming(body.events), { data: taken, error } = await db.rpc('arm_timer', { who: user.id, s: body.seq, ep: body.endpoint, ev: events }); if (error) throw error;
      // The schedule looks every five seconds, so anything sooner than that is handled from here.
      if (taken) events.forEach((e, i) => { if (e.at < Date.now() + 12000) EdgeRuntime.waitUntil(fire(user.id, body.seq, i, e.at)); });
      return reply(200, { ok: taken });
    }
    if (body.do === 'test') {
      const { data: claim } = await db.from('reminders').update({ tested_at: new Date().toISOString() }).eq('user_id', user.id).or(`tested_at.is.null,tested_at.lt.${new Date(Date.now() - 15000).toISOString()}`).select('user_id');
      if (!claim?.length) return reply(429, { error: 'wait' });
      return reply(200, { sent: await tell(user.id, { title: 'Reminders are on', body: 'This is what they’ll look like.', url: '#today', tag: 'test' }) });
    }
  } catch (e) { console.error('reminders', String(e)); return reply(500, { error: 'server' }); }
  return reply(400, { error: 'what' });
});
