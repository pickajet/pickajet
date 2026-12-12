# Pickajet website: instructions for Claude

This is the Pickajet.com website. It's a Next.js site deployed on Vercel. Andrea Cini owns Pickajet and this repo. Jake (BeyondView) built the site, and both of them may edit it.

## How the site is built

- **`design/*.dc.html` holds the source of every page.** Make content and layout changes here.
- `npm run convert` turns `design/` into `generated/` and the page files under `app/`. The `prebuild` script runs it automatically, so `npm run build` and Vercel always regenerate.
- **Never hand-edit `generated/` or the `page.js` and `Client.js` files under `app/`.** The next build overwrites them. Edit the matching `design/` file instead.
- The hand-written files that are safe to edit are:
  - `app/globals.css`: site-wide styles, including all phone and tablet layout rules
  - `app/layout.js`: site title and description
  - `runtime/`: the renderer
  - `scripts/convert.mjs`: the converter. Edit the `ROUTES` map to add a page.
- Images and fonts live in `public/assets/`. `design/assets.json` maps design references to those files.
- `scripts/images.mjs` runs before each build and makes 800px and 1600px WebP copies of every photo (not committed). Pages get `srcset`, and every photo except the first on a page lazy-loads.
- Phones (900px wide and below) use `components/MobileMenu.js`: a slim sticky header with a menu button and a full-screen menu. Its links are listed in that file. Phone layout rules are in `app/globals.css`.
- React writes inline styles without spaces (`font-size:40px`). CSS attribute selectors in `globals.css` must use that no-space form.

Routes:

| Design file | Address |
|---|---|
| Main | `/` |
| Advisory | `/advisory` |
| Oversight | `/owner-oversight` |
| Charter | `/charter` |
| Insights | `/insights` |
| CaseStudy | `/insights/<post>`: the template for every article and case study page |
| About | `/about` |
| Enquiry | `/contact` |
| Dest-<name> | `/charter/destinations/<name>`. These pages are hidden: not linked in the menu. |

## Insights: articles and case studies

- Posts live in `content/posts/*.mdoc` (front matter + Markdoc body) and are edited in the dashboard at `/keystatic` (Keystatic). Photos go in `public/images/insights/`.
- Only posts with `status: published` appear. The homepage shows the three newest (featured first); `/insights` shows all with topic filters; `/insights/<slug>` is each post.
- The converter swaps parts of three designs for live content (`SLOTS` in `scripts/convert.mjs`): Main's Insights section, Insights' listing, and CaseStudy's article area. They are drawn by `components/slots/index.js` from data in `lib/posts.js`. Change their look there, not in the designs.
- Old Wix addresses redirect to the new pages (`content/redirects.json`, `next.config.mjs`).
- The dashboard saves to GitHub only when `NEXT_PUBLIC_KEYSTATIC_STORAGE=github` and the GitHub app keys are set in Vercel. Without them it edits local files (useful with `npm run dev`).
- New posts must follow the content rules below. Never invent case studies, clients or outcomes.

## Workflow

1. Work on a **new branch**, never directly on `main`. Vercel gives every branch its own preview link.
2. After a change, run `npm run build`. It must finish with no errors.
3. Check the page at desktop width and at phone width (390px). Look for any sideways scrolling.
4. Commit, push the branch, and give the owner the preview link. Merge into `main` only when asked. Merging updates the live site.

## Brand rules

- Font: Gilroy (licensed, in `public/assets`).
- Colours: Night Sky Blue `#021932`, Jet White `#EEF0F1`, gold `#D4B668`.
- **Gold is for lines, bullets and edges only. Never use it for text.** Use it sparingly.
- No light blue (`#538BB0` was removed on purpose). No luxury clichés.

## Content rules (from Andrea's brief)

- Pickajet is an independent, **buy-side aviation advisory**. It does **not** sell, own or operate aircraft.
- Do **not** mention EASA CAMO or Part-145 advisory services.
- Do **not** advertise fractional ownership or co-ownership.
- Do **not** introduce an "Independent Aircraft Ownership Review".
- **Never invent** clients, testimonials, transaction values, certifications, qualifications, offices or case outcomes. Keep client quotes word for word.
- Andrea's credentials, worded exactly:
  - 10+ years in operations
  - trained as an aviation internal auditor under the EASA framework
  - flight dispatcher

  Don't upgrade this wording to "EASA auditor" or "certified".
- AOC certification project management is offered **within Maltese jurisdiction**, working with the client's appointed specialists.
- Based in Malta, advising clients internationally.
- Keep the homepage hero headline: "Buy-side aviation advice, grounded in how aircraft really operate."

## Not built yet

The forms and the charter estimator show their confirmation messages but send nothing. Connecting email, folk and Linear is planned. When that work starts:
- API keys go in the Vercel project's environment variables, never in the code.
- Add spam protection, for example Cloudflare Turnstile.
