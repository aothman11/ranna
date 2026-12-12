-- Anonymous timing rows kept 90 days for the owner dashboard. No names, items, tokens or ids of orders.
create table order_stats (
  id bigserial primary key,
  cafe_id uuid not null references cafes(id) on delete cascade,
  business_date date not null,
  created_at timestamptz not null,
  scanned_at timestamptz,
  ready_at timestamptz,
  status text not null
);
create index order_stats_cafe_date on order_stats (cafe_id, business_date);
alter table order_stats enable row level security;   -- no policies: server (service role) only

create or replace function purge_orders(p_cutoff timestamptz) returns int language plpgsql as $$
declare n int;
begin
  insert into order_stats(cafe_id, business_date, created_at, scanned_at, ready_at, status)
    select cafe_id, business_date, created_at, scanned_at, ready_at, status from orders where created_at < p_cutoff;
  delete from orders where created_at < p_cutoff;
  get diagnostics n = row_count;
  delete from order_stats where created_at < now() - interval '90 days';
  return n;
end $$;
revoke all on function purge_orders(timestamptz) from public, anon, authenticated;
