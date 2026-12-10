# Bulungi Town website proposal

A responsive React + TypeScript website proposal for Bulungi Town at YK Lugogo Mall, Kampala. It uses Vite, Tailwind CSS, Framer Motion, Lucide React, React Router and optional Supabase form storage.

## Motion and scroll journey

The home page opens with a pinned scroll journey (6 screens, 5.2 on phones) drawn by one hand-written WebGL shader: "play / laugh / enjoy" un-blurs on load, two bowed shutters close over the words after a short scroll, then open onto the hero: a moving blue, cyan and yellow field with a yellow soft-play cushion that turns with the cursor, an arcade-style LED dot matrix, the name "bulungi" lit by a spotlight that follows the pointer, and the tagline with "Find your kind of fun" and "Plan your visit" buttons. The hero is reached after about 13% of the journey and holds for the longest stretch (timing keys in `src/lib/journey.ts`). The field gathers into a doorway of light and a winding path of light flows out of it under "good days start together." A white section then scrolls up over the stage, and the footer waits underneath with a full-width wordmark. A transparent glass navbar stays on top of every page: smoky glass with white links over the dark opening and page heroes, frosted white glass over light sections. Wheel scrolling glides with inertia. Reduced motion turns off the ambient animation and easing, and browsers without WebGL see a still brand gradient.

## Local setup

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add Bulungi Town's approved WhatsApp number in international digits (country code, no `+` or spaces). Add Supabase values only if the project is configured.
4. Run `npm run dev` and open the local URL Vite prints.
5. Run `npm run build` to create the deployable site in `dist/`.

### Presentation demo mode

`VITE_DEMO_MODE=true` keeps the Plan My Visit form in preview mode: sample menu selections and prices update an illustrative UGX estimate, and submitting shows a sample management reply without sending an email or WhatsApp message. Use **Print / Save as PDF** to present or save the sample plan. The current sample items and rates are defined by `menuPreview` and `demoActivityPrices` in `src/App.tsx`; replace them with management-approved content before setting `VITE_DEMO_MODE=false` for live enquiries. Demo prices are not Bulungi Town's official rates.

## GitHub Pages (free hosting)

The repository is configured to publish the `dist/` folder to GitHub Pages whenever changes are pushed to `main`. In the repository settings, open **Pages** and select **GitHub Actions** as the build and deployment source. The site will then be available at `https://watersnathan.github.io/bulungi-town-website/`.

The Vite base path and React Router basename are set for this repository. `public/404.html` preserves client-side routes when a visitor opens or refreshes a page directly. Set the canonical website origin in `public/sitemap.xml` before release if the deployment domain changes.

## Optional Supabase enquiries

Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL editor. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the deployment environment. The browser uses only the public anon key; never add a service-role key to a `VITE_` variable. Assign `app_metadata.role = manager` only to approved management accounts using a trusted admin tool.

The schema stores submissions in `enquiries`. Its public policy allows inserts, while reading is limited by RLS to signed-in accounts with `app_metadata.role = manager`. The `/admin` route provides manager sign-in and protected enquiry viewing. This proposal does not yet include content editing for event, price or gallery records; those require management-approved content fields and a publishing workflow. Database writes are not enabled until Supabase credentials exist.

With `VITE_WHATSAPP_NUMBER` set, contact and party forms open a prefilled WhatsApp draft, and pricing enquiries open WhatsApp with a request for current rates. The visitor reviews the draft and taps Send; the website does not send messages automatically. Without the approved number, forms use Supabase when configured or open a prefilled email to `support@bulungitown.com`. Newsletter sign-up remains an email/Supabase handoff.

## Content approval before launch

- The supplied logo is included in `public/bulungi-town-logo-original.png`; the header and footer use a whitespace-cropped transparent copy at `public/bulungi-town-logo.png`.
- The theme in `src/styles.css` and `tailwind.config.js` follows the supplied logo: deep blue `#1C448C`, royal blue `#2C64CC`, cyan `#44B4E4`, and yellow `#FACE17`.
- Photos are remote Unsplash stock demonstrations. They are labelled illustrative and must be replaced with approved Bulungi Town photography before public launch.
- Official attraction sub-details, opening hours, prices, package contents, social links and WhatsApp number still need management approval. The Plan My Visit screen uses prominently labelled sample menu items and rates for presentation only; do not treat them as Bulungi Town's real offer.
- WhatsApp and social links are optional environment values (`VITE_WHATSAPP_NUMBER`, `VITE_INSTAGRAM_URL`, `VITE_FACEBOOK_URL`, `VITE_TIKTOK_URL`) and should be supplied by management. WhatsApp form drafts require the approved phone number.
- Gallery video playback is enabled when a management-approved video URL is supplied as `VITE_GALLERY_VIDEO_URL`.
- Booking forms submit enquiries only. No booking or availability is confirmed.
- The Google Maps embed uses a search query for YK Lugogo Mall. Confirm the exact pin with management.

## Project layout

```text
src/
  App.tsx                   Routes, pages, interactions and reusable UI
  styles.css                Responsive visual system and page styling
  experience.css            Journey, blended header, menu, white "lid" sections, sticky footer reveal
  components/Journey.tsx    The home page's pinned scroll journey (shader canvas + HTML layers)
  components/Rhythm.tsx     Five dotted rings in the brand gradient
  components/Wordmark.tsx   Full-width footer wordmark (crisp top, blurred baseline)
  lib/shader.ts             The full-screen WebGL fragment shader
  lib/journey.ts            WebGL setup, the lit-name texture and the scroll timeline
  lib/wheelGlide.ts         Wheel inertia on the real page scroll
  lib/backend.ts            Optional Supabase submissions and email fallback
  main.tsx                  Vite entry point
public/
  bulungi-town-logo.png         Cropped transparent supplied logo
  bulungi-town-logo-original.png Supplied original logo image
  robots.txt
  sitemap.xml
supabase/schema.sql   Optional enquiries table and RLS starting point
```


POS integration is currently disabled. The website does not export orders or send bookings to any POS system.
