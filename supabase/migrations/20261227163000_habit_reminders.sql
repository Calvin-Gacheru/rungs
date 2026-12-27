-- A habit can have its own reminder time, saved with the habit as rem: "HH:MM".
alter table public.reminders add column habit_upto timestamptz; -- habit times up to here are dealt with (server only)

drop function public.due_reminders();
create function public.due_reminders() returns table (user_id uuid, kind text, tz text, local_day date, ids jsonb) language sql stable security definer set search_path = '' as $$
  with r as (
    select x.*, now() at time zone x.tz as clock, (now() at time zone x.tz)::date as today from public.reminders x
    where exists (select 1 from public.push_subs s where s.user_id = x.user_id)
  )
  -- Only within 90 minutes of the time, so turning reminders on late in the day doesn't send one at once.
  select r.user_id, k.kind, r.tz, r.today, null::jsonb
  from r cross join lateral (values ('train', r.train_at, r.train_on), ('habits', r.habits_at, r.habits_on)) k (kind, at, done)
  where k.at is not null and k.done is distinct from r.today and r.clock between r.today + k.at and r.today + k.at + interval '90 minutes'
  union all
  select r.user_id, 'habit', r.tz, r.today, jsonb_agg(h.id)
  from r join public.profiles p on p.user_id = r.user_id
  cross join lateral (
    select e -> 'id' as id, case when e ->> 'rem' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (e ->> 'rem')::time end as at
    from jsonb_array_elements(case when jsonb_typeof(p.data -> 'habits') = 'array' then p.data -> 'habits' else '[]'::jsonb end) e
  ) h
  where h.at is not null and r.clock between r.today + h.at and r.today + h.at + interval '20 minutes'
    and (r.habit_upto is null or (r.today + h.at) at time zone r.tz > r.habit_upto)
  group by r.user_id, r.tz, r.today
$$;
revoke execute on function public.due_reminders() from public, anon, authenticated;
grant execute on function public.due_reminders() to service_role;
