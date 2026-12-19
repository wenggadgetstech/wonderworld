-- More oraimo pictures (other colours) for products already in your shop.
-- Run once in Supabase > SQL Editor, AFTER supabase-images.sql.
-- Products where you have already added several pictures in Admin are left alone.
update public.products
set images = array_remove(array[image_url] || array['https://cdn-img.oraimo.com/MA/product/2026/03/16/OPN-374N-BLACK-NEW.png', 'https://cdn-img.oraimo.com/MA/product/2026/03/16/OPN-374N-LIGHTGOLD-NEW.png']::text[], null),
    image_url = coalesce(image_url, 'https://cdn-img.oraimo.com/MA/product/2026/03/16/OPN-374N-BLACK-NEW.png')
where name = 'oraimo OpenSnap N2 Open-Ear Earbuds' and cardinality(images) <= 1 and image_url is not null;

update public.products
set images = array_remove(array[image_url] || array['https://cdn-img.oraimo.com/NG/product/2024/07/11/OEB-311-NACKLACE.png', 'https://cdn-img.oraimo.com/GH/product/2024/06/20/OEB-311-BLUE.png']::text[], null),
    image_url = coalesce(image_url, 'https://cdn-img.oraimo.com/NG/product/2024/07/11/OEB-311-NACKLACE.png')
where name = 'oraimo Necklace Lite Neckband Headphones' and cardinality(images) <= 1 and image_url is not null;

update public.products
set images = array_remove(array[image_url] || array['https://cdn-img.oraimo.com/KE/product/2025/02/07/OHP-317-BLACK.png', 'https://cdn-img.oraimo.com/KE/product/2025/02/07/OHP-317-lightgold.png']::text[], null),
    image_url = coalesce(image_url, 'https://cdn-img.oraimo.com/KE/product/2025/02/07/OHP-317-BLACK.png')
where name = 'oraimo BoomPop Lite ENC Headphones' and cardinality(images) <= 1 and image_url is not null;

update public.products
set images = array_remove(array[image_url] || array['https://cdn-img.oraimo.com/MA/product/2025/10/16/OTW-324S-Product-New.png']::text[], null),
    image_url = coalesce(image_url, 'https://cdn-img.oraimo.com/MA/product/2025/10/16/OTW-324S-Product-New.png')
where name = 'oraimo SpaceBuds Air Earbuds' and cardinality(images) <= 1 and image_url is not null;

update public.products
set images = array_remove(array[image_url] || array['https://cdn-img.oraimo.com/CM/product/2026/01/05/OPB-7103C-BLUE.png', 'https://cdn-img.oraimo.com/EG/product/2026/04/02/OPB-7103C-COSMICORANGE.png']::text[], null),
    image_url = coalesce(image_url, 'https://cdn-img.oraimo.com/CM/product/2026/01/05/OPB-7103C-BLUE.png')
where name = 'oraimo PowerNova L11 10000mAh Power Bank' and cardinality(images) <= 1 and image_url is not null;

update public.products
set images = array_remove(array[image_url] || array['https://cdn-img.oraimo.com/PK/product/2025/05/20/oraimo-BoomPop-Pro-OHP-917-wireless-headphones-GOLD.png']::text[], null),
    image_url = coalesce(image_url, 'https://cdn-img.oraimo.com/PK/product/2025/05/20/oraimo-BoomPop-Pro-OHP-917-wireless-headphones-GOLD.png')
where name = 'oraimo BoomPop Pro ANC Headphones' and cardinality(images) <= 1 and image_url is not null;

update public.products
set images = array_remove(array[image_url] || array['https://cdn-img.oraimo.com/KE/product/2025/05/19/OPB-7102Wlightgold.png']::text[], null),
    image_url = coalesce(image_url, 'https://cdn-img.oraimo.com/KE/product/2025/05/19/OPB-7102Wlightgold.png')
where name = 'oraimo MagPower 15 10000mAh Wireless Power Bank' and cardinality(images) <= 1 and image_url is not null;

