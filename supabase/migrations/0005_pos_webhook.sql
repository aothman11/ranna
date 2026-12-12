-- Generic POS webhook: per-cafe API key (stored as SHA-256 hash only) and creation with an external receipt number.
alter table cafes add column pos_key_hash text;

create or replace function create_order_with_number(p_cafe uuid, p_date date, p_number int, p_name text)
returns orders language plpgsql as $$
declare r orders;
begin
  insert into orders(cafe_id, receipt_number, business_date, customer_name)
    values (p_cafe, p_number, p_date, p_name)
    on conflict (cafe_id, receipt_number, business_date) do nothing
    returning * into r;
  if r.id is null then   -- already existed (POS retry): return it unchanged
    select * into r from orders where cafe_id = p_cafe and business_date = p_date and receipt_number = p_number;
  end if;
  return r;
end $$;
revoke all on function create_order_with_number(uuid,date,int,text) from public, anon, authenticated;
