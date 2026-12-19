-- Weng Gadgets: products, saved items, and safer ordering.
-- Run this once in Supabase > SQL Editor (after the first supabase.sql).

-- 1. Products (everyone can read; only the admin can add, edit or delete)
create table public.products (
  id bigint generated always as identity primary key,
  name text not null,
  category text not null,
  price_ugx bigint not null check (price_ugx >= 0),
  description text not null default '',
  image_url text,
  in_stock boolean not null default true,
  created_at timestamptz default now()
);
alter table public.products enable row level security;

create policy "anyone reads products" on public.products for select using (true);
create policy "admin adds products" on public.products for insert with check (public.is_admin());
create policy "admin edits products" on public.products for update using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes products" on public.products for delete using (public.is_admin());

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

-- 2. Saved for later (a heart on a product); each customer sees only their own
create table public.saved_products (
  user_id uuid not null references auth.users on delete cascade,
  product_id bigint not null references public.products on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, product_id)
);
alter table public.saved_products enable row level security;

create policy "read own saved" on public.saved_products for select using (user_id = auth.uid());
create policy "save own" on public.saved_products for insert with check (user_id = auth.uid());
create policy "unsave own" on public.saved_products for delete using (user_id = auth.uid());

grant select, insert, delete on public.saved_products to authenticated;

-- 3. Ordering: the database works out the prices, so nobody can change a price in their browser
create or replace function public.place_order(p_items jsonb) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  it jsonb; pr public.products; q int;
  lines jsonb := '[]'::jsonb; tot bigint := 0; nm text; o public.orders;
begin
  if auth.uid() is null then raise exception 'Sign in to place an order'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    q := greatest(1, least(50, coalesce((it->>'qty')::int, 1)));
    select * into pr from public.products where id = (it->>'id')::bigint and in_stock;
    if not found then raise exception 'An item in your bag is no longer available'; end if;
    lines := lines || jsonb_build_array(jsonb_build_object('id', pr.id, 'name', pr.name, 'qty', q, 'price', pr.price_ugx));
    tot := tot + q * pr.price_ugx;
  end loop;
  if jsonb_array_length(lines) = 0 then raise exception 'Your bag is empty'; end if;
  select name into nm from public.profiles where id = auth.uid();
  insert into public.orders (user_id, customer_name, items, total_ugx)
  values (auth.uid(), coalesce(nm, ''), lines, tot)
  returning * into o;
  return o;
end $$;

revoke execute on function public.place_order(jsonb) from public, anon;
grant execute on function public.place_order(jsonb) to authenticated;

-- Orders can now only be created through place_order
drop policy if exists "place own order" on public.orders;
revoke insert on public.orders from authenticated;

-- 4. Starting products (edit prices and descriptions later from the Admin page)
insert into public.products (name, category, price_ugx, description) values
  ('itel A300+', 'Phones', 520000, 'An everyday itel smartphone for calls, messaging, social apps and photos.'),
  ('itel Power 80', 'Phones', 780000, 'From itel’s Power series, made for people who want a phone that lasts through the day.'),
  ('itel CITY 200s', 'Phones', 650000, 'A stylish itel CITY series smartphone for everyday use.'),
  ('itel S25 Ultra', 'Phones', 1150000, 'A flagship-style itel S series smartphone for people who want more from their phone.'),
  ('itel A100C', 'Phones', 420000, 'An affordable itel A series smartphone for calls, chat and everyday apps.'),
  ('itel A50', 'Phones', 330000, 'A simple, dependable itel A series smartphone for everyday use.'),
  ('VistaTab 32', 'Tablets', 780000, 'A VistaTab tablet for streaming, reading, video calls and learning.'),
  ('VistaTab 11', 'Tablets', 520000, 'A VistaTab tablet for videos, study and browsing.'),
  ('VistaTab 30 Pro', 'Tablets', 680000, 'A step-up VistaTab tablet for work, study and entertainment.'),
  ('BudsFit 5', 'Audio', 95000, 'True wireless itel earbuds for music, calls and everyday listening.'),
  ('BudsNeo 3', 'Audio', 75000, 'Compact wireless itel earbuds for music and calls on the go.'),
  ('BudsAir 5', 'Audio', 85000, 'Wireless itel earbuds made for easy daily listening.'),
  ('N65 Neckband', 'Audio', 45000, 'A wireless itel neckband headset that sits around your neck, handy for calls and music.'),
  ('T1 Neo', 'Audio', 55000, 'Simple wireless itel earbuds for music and calls.'),
  ('Tank 70 Power Bank', 'Power', 150000, 'A high-capacity itel power bank to keep your devices charged when you are away from a socket.'),
  ('PowerPulse Turbo 27', 'Power', 120000, 'An itel power bank built for fast charging on the go.'),
  ('PowerEasy I 10000 Nano', 'Power', 65000, 'A compact itel power bank that fits easily in a pocket or bag.'),
  ('65W GaN Charger', 'Power', 95000, 'A compact fast charger from itel for phones and other devices.'),
  ('CableFlow 3A Pro', 'Power', 25000, 'A charging and data cable from itel for everyday use.'),
  ('Smart Watch Fit O20 Ultra', 'Wearables', 160000, 'An itel smart watch for tracking your day, with notifications on your wrist.'),
  ('Smart Watch Storm Ultra', 'Wearables', 190000, 'A bold itel smart watch for an active lifestyle.'),
  ('Smart Watch 1', 'Wearables', 120000, 'A simple itel smart watch for time, notifications and daily activity.'),
  ('Air Fryer 5L', 'Home appliances', 380000, 'A 5-litre air fryer from itel for cooking with little oil, good for family meals.'),
  ('Blender M1', 'Home appliances', 160000, 'An itel blender for smoothies, juices and everyday blending.'),
  ('Electric Kettle 1A', 'Home appliances', 90000, 'An itel electric kettle for quickly boiling water for tea, coffee and more.'),
  ('Standing Fan 16 Inch', 'Home appliances', 220000, 'A 16-inch itel standing fan to keep your room cool.'),
  ('QLED 4K TV G Series', 'Home appliances', 1900000, 'An itel QLED 4K TV for movies, sport and entertainment.'),
  ('EcoChill Air Conditioner 12000 BTU/h', 'Home appliances', 1650000, 'An itel EcoChill air conditioner rated at 12,000 BTU/h for cooling a room.'),
  ('Hair Clipper Classic 5', 'Personal care', 85000, 'An itel hair clipper for home haircuts and neat trims.'),
  ('Hair Dryer Premium', 'Personal care', 110000, 'An itel hair dryer for quick, everyday drying and styling.');
