-- Weng Gadgets: several pictures per product, uploaded from Admin.
-- Run once in Supabase > SQL Editor (after the other SQL files).

-- 1. A list of pictures on each product (the first one is the main picture)
alter table public.products add column if not exists images text[] not null default '{}';

-- Keep existing single pictures: copy each product's current picture into the new list
update public.products
set images = array[image_url]
where image_url is not null and image_url <> '' and cardinality(images) = 0;

-- 2. A public storage bucket for uploaded product pictures (5 MB each, pictures only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update
  set public = true, file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

-- 3. Everyone can see the pictures; only the admin can add, change or delete them
create policy "anyone views product images" on storage.objects
  for select using (bucket_id = 'product-images');
create policy "admin uploads product images" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());
create policy "admin updates product images" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());
create policy "admin deletes product images" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());
