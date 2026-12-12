-- Shared login-attempt counter (replaces per-instance memory, which serverless instances don't share).
create table login_throttle (
  key text primary key,
  fails int not null default 0,
  last_fail timestamptz not null default now(),
  locked_until timestamptz
);
alter table login_throttle enable row level security;   -- no policies: server (service role) only

-- Count a failure atomically. Counts decay once a full lock window passes since the last failure.
create or replace function throttle_fail(p_key text, p_max int, p_lock_s int) returns void language plpgsql as $$
begin
  insert into login_throttle(key, fails, last_fail, locked_until)
  values (p_key, 1, now(), case when 1 >= p_max then now() + make_interval(secs => p_lock_s) end)
  on conflict (key) do update set
    fails = case when login_throttle.last_fail < now() - make_interval(secs => p_lock_s) then 1 else login_throttle.fails + 1 end,
    last_fail = now(),
    locked_until = case
      when (case when login_throttle.last_fail < now() - make_interval(secs => p_lock_s) then 1 else login_throttle.fails + 1 end) >= p_max
        then now() + make_interval(secs => p_lock_s)
      else login_throttle.locked_until end;
end $$;

create or replace function throttle_locked(p_key text) returns boolean language sql stable as $$
  select coalesce((select locked_until > now() from login_throttle where key = p_key), false);
$$;

revoke all on function throttle_fail(text,int,int) from public, anon, authenticated;
revoke all on function throttle_locked(text) from public, anon, authenticated;

-- Also clean old throttle rows during the daily purge.
create or replace function purge_orders(p_cutoff timestamptz) returns int language plpgsql as $$
declare n int;
begin
  insert into order_stats(cafe_id, business_date, created_at, scanned_at, ready_at, status)
    select cafe_id, business_date, created_at, scanned_at, ready_at, status from orders where created_at < p_cutoff;
  delete from orders where created_at < p_cutoff;
  get diagnostics n = row_count;
  delete from order_stats where created_at < now() - interval '90 days';
  delete from login_throttle where last_fail < now() - interval '1 day';
  return n;
end $$;
revoke all on function purge_orders(timestamptz) from public, anon, authenticated;
