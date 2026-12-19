-- Weng Gadgets: "Best selling & most popular" section on the home page.
-- Run once in Supabase > SQL Editor (after the other SQL files).

-- 1. A tick box in Admin > Products to pick best sellers by hand
alter table public.products add column if not exists featured boolean not null default false;

-- 2. Best selling = most units ordered (cancelled orders do not count).
--    Returns only product ids and totals, never customer details.
create or replace function public.best_sellers(n int default 12)
returns table (product_id bigint, units bigint)
language sql security definer set search_path = public stable as $$
  select (it->>'id')::bigint as product_id,
         sum(coalesce((it->>'qty')::int, 1))::bigint as units
  from public.orders o, jsonb_array_elements(o.items) it
  where o.status <> 'Cancelled' and it->>'id' is not null
  group by 1
  order by units desc
  limit n
$$;

-- 3. Most popular = most often saved with the heart button (totals only).
create or replace function public.popular_products(n int default 12)
returns table (product_id bigint, saves bigint)
language sql security definer set search_path = public stable as $$
  select s.product_id, count(*)::bigint as saves
  from public.saved_products s
  group by s.product_id
  order by saves desc
  limit n
$$;

grant execute on function public.best_sellers(int) to anon, authenticated;
grant execute on function public.popular_products(int) to anon, authenticated;

-- Optional: pick some best sellers by hand until real sales build up
-- (or tick the box in Admin > Products > Edit).
-- update public.products set featured = true where name in ('itel A300+', 'BudsFit 5');
