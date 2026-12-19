-- Weng Gadgets: accounts, orders and an admin role.
-- Run this once in Supabase > SQL Editor.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity (start with 1001),
  user_id uuid not null references auth.users on delete cascade,
  customer_name text,
  items jsonb not null,
  total_ugx bigint not null,
  status text not null default 'Received'
    check (status in ('Received','Confirmed','Ready for pick-up','Collected','Cancelled')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.orders enable row level security;

-- Is the signed-in user an admin? (security definer avoids recursive policies)
create function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- Create a profile automatically when someone signs up.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''));
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Profiles: you can read your own; admins can read all. Nobody can edit roles from the site.
create policy "read own profile" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

-- Orders: customers see and create their own; only admins can change status.
create policy "read own orders" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());

create policy "place own order" on public.orders
  for insert with check (user_id = auth.uid() and status = 'Received');

create policy "admin updates orders" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- Let signed-in users reach the tables through the API (row-level security above still decides which rows).
grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.orders to authenticated;

-- After you create your own account on the site, make it the admin:
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
