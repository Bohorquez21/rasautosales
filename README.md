# RAS Auto Sales website + admin (Andino dealer platform, Phase 1)

## What's here

| File | What it is |
|---|---|
| `admin.html` | Staff admin: add cars by VIN, photos, price, stickers, mark sold, settings, Facebook listing text |
| `index.html` | Public inventory page with filters |
| `vehicle.html` | Public page for one car (gallery, specs, financing, call/text, SEO schema) |
| `js/config.js` | Supabase keys and default dealer info |
| `supabase/schema.sql` | Database, security rules and photo storage |

## Try it now (demo mode)

With the Supabase keys in `js/config.js` left empty, the site runs in **demo mode**:
everything saves only in your own browser. Open `admin.html`, sign in with any email,
add a car, then open `index.html` in the same browser to see it.

## Live database (already set up)

- Supabase project: `ras-auto-sales` (org RAS AUTO SALES, US East), URL `https://shjqplhwomrrtxeawdcj.supabase.co`
- Tables, security rules (visitors read only, staff write) and the `vehicle-photos` bucket are created.
- The 26 current cars are loaded. Their photos point to `assets/inventory/` in this folder; new uploads go to Supabase storage.
- `js/config.js` already has the project URL and the public (publishable) key.

Still to do: turn off public sign-ups, add staff logins (steps 3 and 4 below), host the site, and add the keep-alive secrets.

## Go live (about 20 minutes, free tier)

1. **Create a Supabase project** at supabase.com (free plan). Pick the US East region.
2. **Run the schema:** SQL Editor > New query > paste `supabase/schema.sql` > Run.
3. **Turn off public sign-ups:** Authentication > Sign In / Providers > Email: disable "Allow new users to sign up".
   Only people you add can log in.
4. **Create staff logins:** Authentication > Users > Add user (email + password, auto-confirm).
   Then give each one edit access in SQL Editor:
   ```sql
   insert into public.staff (user_id, name)
   select id, 'Esteban' from auth.users where email = 'esteban@rasauto51.com';
   ```
5. **Add the keys:** Project Settings > API. Copy the Project URL and the `anon` public key into
   `js/config.js` (`supabaseUrl`, `supabaseAnonKey`). The anon key is meant to be public;
   the security rules in the schema decide who can change what.
6. **Host it:** push this folder to a GitHub repo and turn on GitHub Pages (or drag it into Netlify).
7. **Domain:** in GoDaddy DNS, point rasauto51.com at the host (do this only when the owners approve the switch).

## How staff use it

- **Add a car:** Admin > Add vehicle > type the VIN or tap *Scan barcode* and photograph the door jamb sticker.
  Year, make, model, trim, engine, transmission and drivetrain fill in from the free NHTSA VIN database.
  Add price, mileage and photos, then *Publish*. The Facebook listing text pops up ready to copy.
- **Sold:** tap *Mark sold* on the inventory list. The car leaves the site immediately.
- **Pending / Relist / Drafts** work the same way.
- **Settings:** phone, address, hours, banner, financing link, "Why buy from us?" text.

## Stickers

In the editor, tap preset stickers (New Arrival, One Owner, Low Miles, Clean Carfax...) or type your own.
Up to three show on the car's photo on the website. Edit the preset list in `js/config.js` (`badgePresets`).

## Brand

Built on the RAS design system: dark #141414 with gold #C5A75F, Oswald headlines, Source Sans 3 text, pill buttons.
Logo files (clean rebuild of the round badge) are in `assets/brand/`. Fonts are self-hosted in `css/fonts/`.

## Notes

- Photos are resized in the browser (max 1600 px JPEG) before upload, so the site stays fast.
- Listing text follows the RAS template: no VIN, no emojis, no em dashes. Checking *Sold as-is* switches to the as-is template.
- Credit applications are NOT stored here. The financing button links to the lender's secure application.

## Next steps (planned)

- Pre-rendered vehicle pages with clean URLs (`/inventory/2016-chevrolet-trax-ltz-awd`) and an
  auto-updating `sitemap.xml`, so Google indexes every car (Phase 1b, needed for full SEO).
- Full Spanish version of the public site (key lines are already bilingual).
- Payment calculator, trade-in and contact forms.
- Later: Telegram bot, listing-site feeds.

## Keep-alive (free plan)

`.github/workflows/supabase-keepalive.yml` pings the database every 3 days so the free project never pauses.
In the GitHub repo: Settings > Secrets and variables > Actions > New secret:
`SUPABASE_URL` = https://shjqplhwomrrtxeawdcj.supabase.co and `SUPABASE_ANON_KEY` = the publishable key from js/config.js.

## Search engines and AI assistants

The site is built so Google and AI assistants can read the whole lot.

**What runs automatically.** `tools/build-static.mjs` reads current inventory
from Supabase and writes:

| File | What it is |
|---|---|
| `inventory/<year-make-model-stock>.html` | A real page per vehicle, with the specs, photos and `Car` structured data already in the HTML. These are the URLs Google indexes. |
| `sitemap.xml` | Every page, newest first, with last-modified dates. |
| `llms.txt` | A plain-language summary of the dealership, hours, financing and current inventory, for ChatGPT, Claude, Perplexity and Google AI. |
| `js/routes.js` | The id-to-URL map, so inventory cards link to the real pages. |

`.github/workflows/build-and-deploy.yml` runs it three times a day and
publishes to GitHub Pages. Because it queries the database on every run, it
also keeps the free Supabase project from pausing. Two repository secrets are
required (Settings - Secrets and variables - Actions):

- `SUPABASE_URL` - `https://shjqplhwomrrtxeawdcj.supabase.co`
- `SUPABASE_ANON_KEY` - the publishable key from `js/config.js`

To rebuild by hand: `SUPABASE_URL=... SUPABASE_ANON_KEY=... node tools/build-static.mjs`

**Analytics.** Admin - Settings - Analytics and verification holds the IDs for
Google Analytics 4, Google Tag Manager, the Meta Pixel, and the Search
Console / Facebook / Pinterest verification tags. Leave a field blank and that
tool is simply not loaded. The verification tags apply immediately; the
tracking scripts wait for the visitor to accept cookies, and the cookie bar
only appears if at least one tracking ID is set.

Events reported: `view_vehicle`, `call_click`, `text_click`,
`apply_financing`, `test_drive`. The Meta Pixel receives these as
`ViewContent`, `Contact` and `Lead`.
