# Weng Gadgets

Static site: `index.html`, `styles.css`, `app.js`, `config.js`. No build step.

## Run locally
Open `index.html` in a browser, or run `npx serve` in this folder.
With `config.js` empty the site runs in demo mode (demo admin: admin@demo.test / admin123, browser-only data).

## Go live
1. Supabase SQL Editor: run `supabase.sql` first, then `supabase-products.sql` (products, saved items, safe ordering).
   If you already ran `supabase.sql`, run only `supabase-products.sql`.
   Then run `supabase-oraimo.sql` to add the oraimo products with images.
   Then run `supabase-images.sql` to let Admin upload several pictures per product.
   Then run `supabase-bestsellers.sql` for the home page "Best selling & most popular" section and the Admin "Best seller pick" tick box.
2. Put your Project URL and publishable key in `config.js`.
3. Push this folder to GitHub, then import the repo in Vercel (no build command).
4. Create your account on the live site, then make it admin with the last commented line in `supabase.sql`.

## Admin
Sign in as admin, open Admin, then Products to add, edit, hide (untick "In stock") or delete products.

## Speed
`index.html` opens an early connection to your Supabase address (the `preconnect` line near the top). If you ever switch to a different Supabase project, update that address too.
