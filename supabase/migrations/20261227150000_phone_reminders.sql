-- Phone reminders: which phones to tell, when, and the keys that sign the messages.
create table public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  -- The server sends to this address, so only the browsers' own push services are allowed.
  constraint push_subs_endpoint check (length(endpoint) < 1000 and endpoint ~ '^https://(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)/'),
  constraint push_subs_keys check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$' and auth ~ '^[A-Za-z0-9_-]{16,40}$')
);
create index push_subs_user on public.push_subs (user_id);

create table public.reminders (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  train_at time,                 -- null means off
  habits_at time,
  tz text not null default 'Africa/Nairobi',
  train_on date,                 -- last local day it was dealt with (server only)
  habits_on date,
  tested_at timestamptz
);
alter table public.push_subs enable row level security;
alter table public.reminders enable row level security;
create policy "own phones: read" on public.push_subs for select to authenticated using ((select auth.uid()) = user_id);
create policy "own phones: add" on public.push_subs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own phones: remove" on public.push_subs for delete to authenticated using ((select auth.uid()) = user_id);
create policy "own reminders: read" on public.reminders for select to authenticated using ((select auth.uid()) = user_id);
create policy "own reminders: add" on public.reminders for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own reminders: change" on public.reminders for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.push_subs, public.reminders from anon, authenticated;
grant select, delete on public.push_subs to authenticated;
grant insert (endpoint, p256dh, auth) on public.push_subs to authenticated;
grant select on public.reminders to authenticated;
grant insert (train_at, habits_at, tz), update (train_at, habits_at, tz) on public.reminders to authenticated;
grant select, insert, update, delete on public.push_subs, public.reminders to service_role;
create trigger reminders_tz before insert or update of tz on public.reminders for each row execute function public.check_tz();

-- A person can register at most ten phones; the oldest makes way.
create function public.few_phones() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.push_subs where endpoint in (select endpoint from public.push_subs where user_id = new.user_id order by created_at desc offset 9);
  return new;
end $$;
create trigger push_subs_few before insert on public.push_subs for each row execute function public.few_phones();
revoke execute on function public.few_phones() from public, anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.push_keys (one boolean primary key default true check (one), keys jsonb not null);
alter table private.push_keys enable row level security;
-- Returns the keys. The first call that brings fresh ones stores them.
create function public.push_keys(fresh jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if fresh is not null then insert into private.push_keys (keys) values (fresh) on conflict do nothing; end if;
  return (select keys from private.push_keys);
end $$;
-- Who is due. Only within 90 minutes of the time, so turning reminders on late in the day doesn't send one at once.
create function public.due_reminders() returns table (user_id uuid, kind text, tz text, local_day date) language sql stable security definer set search_path = '' as $$
  select r.user_id, k.kind, r.tz, (now() at time zone r.tz)::date
  from public.reminders r
  cross join lateral (values ('train', r.train_at, r.train_on), ('habits', r.habits_at, r.habits_on)) k (kind, at, done)
  where k.at is not null and k.done is distinct from (now() at time zone r.tz)::date
    and (now() at time zone r.tz) between (now() at time zone r.tz)::date + k.at and (now() at time zone r.tz)::date + k.at + interval '90 minutes'
    and exists (select 1 from public.push_subs s where s.user_id = r.user_id)
$$;
revoke execute on function public.push_keys(jsonb), public.due_reminders() from public, anon, authenticated;
grant execute on function public.push_keys(jsonb), public.due_reminders() to service_role;

select cron.schedule('rungs-reminders', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://mcvlkynzdsngntwykflp.supabase.co/functions/v1/reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-token', (select decrypted_secret from vault.decrypted_secrets where name = 'rungs_cron_token')),
    body := '{}'::jsonb, timeout_milliseconds := 20000)
  where exists (select 1 from public.due_reminders())
$$);
