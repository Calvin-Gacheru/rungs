-- Rungs online storage. Every row belongs to one signed-in person, who alone can read or change it.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.workouts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id bigint not null,
  up bigint not null,                      -- when the device last changed it (ms)
  gone boolean not null default false,     -- deleted, kept so other devices delete it too
  data jsonb,
  primary key (user_id, id),
  constraint workouts_size check (data is null or pg_column_size(data) < 20000)
);

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  up bigint not null default 0,
  data jsonb not null default '{}',        -- rungs and settings
  review_on boolean not null default false,
  review_at time not null default '20:00',
  tz text not null default 'Africa/Nairobi',
  reviewed_on date,                        -- last local day an email went out (server only)
  tested_at timestamptz,                   -- last "send one now" (server only)
  constraint profiles_size check (pg_column_size(data) < 20000)
);

alter table public.workouts enable row level security;
alter table public.profiles enable row level security;

create policy "own workouts: read" on public.workouts for select to authenticated using ((select auth.uid()) = user_id);
create policy "own workouts: add" on public.workouts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own workouts: change" on public.workouts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own profile: read" on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "own profile: add" on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own profile: change" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.workouts, public.profiles from anon, authenticated;
grant select on public.workouts, public.profiles to authenticated;
grant insert (id, up, gone, data), update (id, up, gone, data) on public.workouts to authenticated;
grant insert (up, data, review_on, review_at, tz), update (up, data, review_on, review_at, tz) on public.profiles to authenticated;
grant select, insert, update, delete on public.workouts, public.profiles to service_role;

-- A device that was offline can't overwrite something newer. A bad time zone falls back instead of breaking the schedule.
create function public.keep_newest() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.up < old.up then return null; end if;
  return new;
end $$;
create trigger workouts_newest before update on public.workouts for each row execute function public.keep_newest();
create trigger profiles_newest before update on public.profiles for each row execute function public.keep_newest();

create function public.check_tz() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.tz is distinct from 'Africa/Nairobi' and not exists (select 1 from pg_catalog.pg_timezone_names where name = new.tz) then new.tz := 'UTC'; end if;
  return new;
end $$;
create trigger profiles_tz before insert or update of tz on public.profiles for each row execute function public.check_tz();
revoke execute on function public.keep_newest(), public.check_tz() from public, anon, authenticated;

-- Who is due an evening review right now. Only the server role may call this, because it returns email addresses.
create function public.due_reviews() returns table (user_id uuid, email text, tz text, local_day date)
language sql stable security definer set search_path = '' as $$
  select p.user_id, u.email::text, p.tz, (now() at time zone p.tz)::date
  from public.profiles p join auth.users u on u.id = p.user_id
  where p.review_on and u.email_confirmed_at is not null
    and (now() at time zone p.tz)::time >= p.review_at
    and p.reviewed_on is distinct from (now() at time zone p.tz)::date
$$;
-- The schedule proves itself to the email function with a random token that never leaves the database.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'rungs_cron_token');
create function public.is_cron(token text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'rungs_cron_token' and decrypted_secret = token)
$$;
revoke execute on function public.due_reviews(), public.is_cron(text) from public, anon, authenticated;
grant execute on function public.due_reviews(), public.is_cron(text) to service_role;

-- Every 15 minutes, and only when somebody is due.
select cron.schedule('rungs-evening-review', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://mcvlkynzdsngntwykflp.supabase.co/functions/v1/evening-review',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-token', (select decrypted_secret from vault.decrypted_secrets where name = 'rungs_cron_token')),
    body := '{}'::jsonb, timeout_milliseconds := 20000)
  where exists (select 1 from public.due_reviews())
$$);
