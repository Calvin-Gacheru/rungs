-- Alerts for a workout in progress, for when the phone has put the app to sleep. One row per person: what is coming up, and when.
create table private.timers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seq bigint not null,          -- the phone's own order, so a late message never undoes a newer one
  endpoint text not null,       -- the phone that is training
  events jsonb not null,        -- [{ at: epoch ms, title, body }], in order. Empty: nothing to say
  posted int not null default 0, sent int not null default 0, sent_at timestamptz
);
alter table private.timers enable row level security;

create function public.arm_timer(who uuid, s bigint, ep text, ev jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(77001);
  insert into private.timers as t (user_id, seq, endpoint, events) values (who, s, ep, ev)
  on conflict (user_id) do update set seq = excluded.seq, endpoint = excluded.endpoint, events = excluded.events, posted = 0, sent = 0 where excluded.seq > t.seq;
  if not found then return false; end if;
  if jsonb_array_length(ev) > 0 then perform cron.alter_job(jobid, active := true) from cron.job where jobname = 'rungs-timers' and not active; end if;
  return true;
end $$;

-- Each alert is handed out once, and only while it is still wanted.
create function public.claim_timer(who uuid, s bigint, i int) returns jsonb language sql security definer set search_path = '' as $$
  update private.timers set sent = i + 1, sent_at = clock_timestamp() where user_id = who and seq = s and sent <= i and i < jsonb_array_length(events)
  returning jsonb_build_object('endpoint', endpoint) || (events -> i)
$$;

-- Runs every five seconds, only while someone is training. Passes each alert on a few seconds early; the function waits for the exact moment.
create function private.fire_timers() returns void language plpgsql security definer set search_path = '' as $$
declare ms bigint := extract(epoch from clock_timestamp()) * 1000; r record;
begin
  perform pg_catalog.pg_advisory_xact_lock(77001);
  for r in select t.user_id, t.seq, (e.n - 1)::int as i, (e.v ->> 'at')::bigint as at from private.timers t cross join lateral jsonb_array_elements(t.events) with ordinality e (v, n)
           where e.n > t.posted and (e.v ->> 'at')::bigint <= ms + 8000 order by t.user_id, e.n loop
    update private.timers set posted = r.i + 1 where user_id = r.user_id;
    if r.at > ms - 20000 then
      perform net.http_post(url := 'https://mcvlkynzdsngntwykflp.supabase.co/functions/v1/reminders', timeout_milliseconds := 20000,
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-token', (select decrypted_secret from vault.decrypted_secrets where name = 'rungs_cron_token')),
        body := jsonb_build_object('do', 'fire', 'user', r.user_id, 'seq', r.seq, 'i', r.i, 'at', r.at));
    end if;
  end loop;
  if not exists (select 1 from private.timers t where (t.events -> -1 ->> 'at')::bigint > ms - 20000) then
    perform cron.alter_job(jobid, active := false) from cron.job where jobname = 'rungs-timers';
    delete from cron.job_run_details d using cron.job j where j.jobname = 'rungs-timers' and d.jobid = j.jobid and d.end_time is not null;
  end if;
end $$;
revoke execute on function public.arm_timer(uuid, bigint, text, jsonb), public.claim_timer(uuid, bigint, int), private.fire_timers() from public, anon, authenticated;
grant execute on function public.arm_timer(uuid, bigint, text, jsonb), public.claim_timer(uuid, bigint, int) to service_role;

select cron.schedule('rungs-timers', '5 seconds', 'select private.fire_timers()');
