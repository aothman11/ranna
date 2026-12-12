create extension if not exists pgcrypto;

create table cafes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  staff_pin_hash text not null,          -- "salt:scrypt" hex, produced by the app (see scripts/hash-pin.mjs)
  settings jsonb not null default '{"wait_warn_min":8}',
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  receipt_number int not null,
  business_date date not null,
  customer_name text,
  items_text text,
  status text not null default 'preparing' check (status in ('preparing','ready','delivered','cancelled')),
  prev_status text,
  created_at timestamptz not null default now(),
  scanned_at timestamptz,
  ready_at timestamptz,
  delivered_at timestamptz,
  last_action_at timestamptz,
  unique (cafe_id, receipt_number, business_date)
);
create index orders_created_idx on orders (created_at);

-- Customers never talk to the database directly: all access is through server routes
-- using the service-role key. RLS is enabled with NO policies, so anon/authenticated
-- keys can read or write nothing (customers cannot list orders).
alter table cafes enable row level security;
alter table orders enable row level security;

-- Atomic receipt number allocation (per cafe per business date).
create or replace function create_order(p_cafe uuid, p_date date, p_name text)
returns orders language plpgsql as $$
declare r orders; n int;
begin
  perform pg_advisory_xact_lock(hashtext(p_cafe::text || p_date::text));
  select coalesce(max(receipt_number),0)+1 into n from orders where cafe_id=p_cafe and business_date=p_date;
  insert into orders(cafe_id, receipt_number, business_date, customer_name) values (p_cafe, n, p_date, p_name) returning * into r;
  return r;
end $$;
revoke all on function create_order(uuid,date,text) from public, anon, authenticated;

-- Demo cafe: PIN 1234. Replace staff_pin_hash before any real use (node scripts/hash-pin.mjs <pin>).
-- Insert it by hand: insert into cafes(slug,name,staff_pin_hash) values ('demo','مقهى تجريبي','<output of node scripts/hash-pin.mjs 1234>');

-- 24h purge: schedule with pg_cron if available, or call GET /api/cron/purge (vercel.json).
-- select cron.schedule('purge-orders','0 * * * *', $$delete from orders where created_at < now() - interval '24 hours'$$);
