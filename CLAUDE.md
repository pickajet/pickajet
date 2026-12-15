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
- Desktop: when an "On this page" bar (`nav.pj-nav`) locks to the top, `components/BarLogo.js` drops the Pickajet wordmark into it (styles at the end of `app/globals.css`).
- **Phone layer:** the end of `app/globals.css` holds the phone design rules (900px and below): stacked full-width buttons, numbered lists with small-caps titles, swipeable card rows (home insights, related posts, destinations, credentials), a compact Insights list, compact team cards and footer. `html { text-size-adjust: 100% }` stops iPhone Safari enlarging text; keep it. Nothing except the menus may stay pinned (`position: sticky`) on phones. Phones use one type scale, set at the end of `globals.css`: labels 11–12px, small 14, body 16, lead 17, item titles 20, quotes 22, section titles 28, headlines 36, display numbers 52. New elements must fit it.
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

- Posts live in `content/posts/*.mdoc` (front matter + Markdoc body). Photos go in `public/images/insights/`.
- Front matter fields are defined in `lib/schema.js`: `status` is `draft`, `scheduled` (goes live at `publishAt`) or `published`.
- Only live posts appear (`isLive` in `lib/schema.js`). The homepage shows the three newest (featured first); `/insights` shows all with topic filters; `/insights/<slug>` is each post.
- The converter swaps parts of three designs for live content (`SLOTS` in `scripts/convert.mjs`): Main's Insights section, Insights' listing, and CaseStudy's article area. They are drawn by `components/slots/index.js` from data in `lib/posts.js`. Change their look there, not in the designs.
- Legal pages live in `content/legal/*.mdoc` and are served at `/privacy-policy`, `/terms-conditions` and `/regulatory-disclosures`.
- Old Wix addresses redirect to the new pages (`content/redirects.json`, `next.config.mjs`). The dashboard adds a redirect when a live post is renamed or deleted.
- New posts must follow the content rules below. Never invent case studies, clients or outcomes.

## The dashboard (`/admin`)

Andrea and Jake manage the site at `pickajet.com/admin`. It is a custom dashboard (Keystatic was removed).

- **Sign-in:** GitHub, through the "Pickajet Editor" GitHub App. Anyone with write access to the repo can sign in. Leads (pages, API, export, overview panels) are only for the repo owner and the usernames in `ADMIN_LEADS_USERS`; other editors get the content pages only (`canSeeLeads` in `lib/admin/session.js`, `leadsAdmin` in `lib/admin/api.js`). Sessions are an encrypted cookie (`lib/admin/session.js`).
- **Saving:** every save is one commit to `main` through the GitHub API (`lib/admin/github.js`). Vercel then republishes the site, usually within a minute or two.
- **Pages:** overview, articles and case studies (rich editor, photos, scheduling, search and brief checks in `lib/seo.js`), leads inbox, legal pages, settings.
- **folk CRM** (`lib/admin/folk.js`; rules are in the comment at the top of that file):
  - The site only writes inside the folk groups "Website: Charter" and "Website: Advisory". Andrea's own groups and pipelines are off limits.
  - A contact is created once (looked up by email first). Every later request adds a note to the same record.
  - Each flight request (lead source `quote`) becomes a deal in Website: Charter's Deals list; each advisory enquiry becomes one in Website: Advisory's. Price-only estimates add a note, no deal. Stages are set in `PIPELINES`; new deals start at the first stage. The list can be renamed in folk (it is currently "Requests" in Website: Charter): the site uses whatever list the group has and only adds a "Deals" list when there is none.
  - A contact already in a Website group can be added to the other one (folk replaces the whole group list on update, so all their groups are sent back). A contact only in Andrea's own groups is never changed; their deal is created unlinked.
  - The result is written to the lead's history. folk being down never blocks a lead. Settings shows a live connection check.
- **Analytics:** `components/Track.js` (in the site layout) reports page views and a few clicks to `/api/t`; `lib/admin/analytics.js` keeps daily totals in Redis (no cookies, no personal data; unique visitors are an anonymous daily count). The dashboard's Analytics page reads them through `/api/admin/analytics`, with leads from the leads store. Robots, the dashboard itself, signed-in editors and browsers marked "do not count" are left out.
- **Leads:** the contact form and every charter estimator post to `/api/leads`. Leads are stored in Upstash Redis (`lib/admin/leads.js`) and emailed through Resend (`lib/admin/email.js`). Spam protection: a hidden `website` field, a minimum fill time and a rate limit per IP address.
- **Scheduled posts:** `lib/admin/publishDue.js` triggers the deploy hook when a scheduled post is due. It runs from a daily Vercel cron (`vercel.json`, 06:00 UTC) and whenever the dashboard overview is opened. The Vercel Hobby plan only allows daily crons (a more frequent one makes every deployment fail); on Pro the schedule can be `*/15 * * * *`.
- Code: pages in `app/admin/`, components in `components/admin/`, API routes in `app/api/admin/`, server code in `lib/admin/`.
- **Local mode:** `ADMIN_LOCAL_MODE=1 npm run dev` opens the dashboard without sign-in and saves to the files on this computer, with leads in `.admin-local/` (not committed). It is ignored on Vercel. Use it to test dashboard changes.

Environment variables (set in Vercel, never in the code):

| Variable | What it does |
|---|---|
| `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET` | The GitHub App's sign-in keys (also accepted as `ADMIN_GITHUB_CLIENT_ID/SECRET`) |
| `KEYSTATIC_SECRET` | Encrypts the sign-in cookie (also accepted as `ADMIN_SECRET`) |
| `ADMIN_LEADS_USERS` | Optional. GitHub usernames, comma-separated, who may see leads besides the repo owner |
| `NEXT_PUBLIC_GA_ID` | Optional. Google Analytics measurement ID; defaults to `G-B83Y4GZ37M` |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Leads storage, added automatically when Upstash Redis is connected |
| `RESEND_API_KEY` | Sends lead notifications and estimate copies |
| `SALES_NOTIFY_TO`, `LEAD_NOTIFY_TO` | Optional. Where lead alerts go. Charter requests and estimates: `sales@pickajet.com`; advisory enquiries: `advisory@pickajet.com`. Estimate copies to clients come from sales@ |
| `VERCEL_DEPLOY_HOOK_URL`, `CRON_SECRET` | Scheduled publishing |
| `FOLK_API_KEY` | Adds new website contacts to folk CRM (`lib/admin/folk.js`). Optional `FOLK_GROUP_CHARTER`, `FOLK_GROUP_ADVISORY` (default "Website: Charter", "Website: Advisory") |

The GitHub App's callback address stays `https://<site>/api/keystatic/github/oauth/callback`; the dashboard reuses it.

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
  - licensed flight dispatcher

  Don't upgrade the auditor wording to "EASA auditor" or "certified".
- AOC certification project management is offered **within Maltese jurisdiction**, working with the client's appointed specialists.
- Based in Malta, advising clients internationally.
- Keep the homepage hero headline: "Buy-side aviation advice, grounded in how aircraft really operate."

## Still to do

- Connecting Linear is planned. Keys go in Vercel environment variables, never in the code.

## Forms, consent and security (December 2026)
- Every form has a box to accept the Privacy Policy and Terms (`.pj-consent`, a `role="checkbox"` button). `/api/leads` refuses anything without `consent: true` and stores `lead.consent.at`; the dashboard and the CSV export show it. A new form must send it.
- Confirmation emails go to an unverified address, so they carry no free text and nothing link-like (`echo`, `safeTrip`, `firstName` in lib/admin/email.js), and each address gets at most six a day (`allowCopy`). The team's own notification still has everything.
- The dashboard asks GitHub once an hour whether the signed-in person can still write to the repo (`RECHECK` in lib/admin/session.js); if not, they are signed out.
- Content-Security-Policy is set in next.config.mjs: everything loads from the site itself. A third-party script, font, embed or API call from the browser needs its host added there.
- The leads CSV puts an apostrophe before cells that would run as formulas (`csvSafe`).
- Analytics counts only real pages by name (others as "(other)"), and a day's record is capped at 1,500 totals.
- The estimator's airport list loads on first use of From or To (`_loadAirports`), not with the page. scripts for these edits: /home/claude/scripts/consent_lazy.py.
- Long article titles use `seoTitle` for search; descriptions are cut to about 158 characters (`clip` in lib/posts.js).

## folk properties (set by the team, 15 December 2026)
- Contacts created in either Website group carry only: First Name, Last Name, Track, Companies, Phone, Email, the link to their flights or enquiries, Lead Source, Team Last Interaction, Prospect Owner. The site fills the name, phone, email, Track (Charter or Advisory) and Lead Source (the page the form was sent from, as `pickajet.com/charter/...`). Prospect Owner and Companies are left for the team; Team Last Interaction is folk's own.
- A charter flight card carries only: People, Companies, Context, Status, Date of Flight, Deal Value, Number of Sectors, Contract Signing Date, Source. The site fills Context (route, trip, passengers, aircraft, pets, budget, note), Status (first stage), Date of Flight, Deal Value (the estimate shown, when there was one), Number of Sectors (1 one way, 2 return) and Source (the page).
- These lists are `CONTACT_FIELDS` and `CHARTER_FLIGHT_FIELDS` in lib/admin/folk.js. A property already in folk is used as it is, whatever its spelling or type; a missing one is added; the site's older Route, Departure date and Estimate are renamed to Context, Date of Flight and Deal Value. Nothing is removed (the API cannot).
- The charter list is the one called "Charter Flights" if there is one, else one with "flight" or "request" in its name.
- The advisory list is unchanged (stages and Topic).

## Charter in folk: titles, times, task, stage and quality (15 December 2026)
- Card title: the ICAO code of each sector, then the departure date: `LSZH - VTSP - LSZH // 01.01.2027` (`charterTitle`, `icaoOf` in lib/admin/folk.js; lookup in lib/admin/icao.js, built from the estimator's airport list). A typed place with several main airports (London, Paris) stays as typed.
- The forms have optional Departure time and Return time dropdowns (`details.time`, `details.returnTime`, HH:MM). Estimator edits: /home/claude/scripts/times.py.
- Card properties now also include Date of Return Flight, Outbound Time, Inbound Time and Passengers. Context is written by the site from the form (route, trip, passengers, times, aircraft, pets, budget, note); no AI is used.
- Each charter card gets a folk task "Reach out: <title>", due two hours after the request, in Malta time.
- Contacts in Website: Charter carry Lead Stage (Interest for an estimate only, Request once they ask for a quote; never moved back) and Lead Quality (High, Medium, Low for estimate-only contacts; lib/admin/quality.js; the reasons are in the contact's note and on the lead in the dashboard).

## "Get an exact quote" in the estimate email (15 December 2026)
- The button opens `/charter/quote?l=<lead id>&t=<signature>` on the site (lib/admin/quoteLink.js). The page shows the trip and one button; pressing it posts to `/api/leads/quote`, which files a new `quote` lead copied from the estimate (`fromEstimate`), marks the estimate (`quoteLeadId`) so it cannot be done twice, and then runs the usual steps (emails, folk card, task). Opening the link sends nothing, because mail scanners open links.
- Links in emails use the address the visitor was on (`lead.site`, from `siteFor`), so they work on the vercel.app address before the domain moves.
- `fileLead` in lib/admin/intake.js is the shared "store, email, folk" step for every lead.

## Estimator flow and phone fields (15 December 2026)
- The estimator reads top to bottom in the left column: trip, then the details form (`form.pj-gate`), then, once sent, the result card (`.pj-result`) with the figure and "Get an exact quote". The navy panel on the right (`.pj-est-aside`) shows the map and figures only; on desktop it keeps its own height and stays in view (sticky). WhatsApp for urgent flights is one line under the form (`.pj-urgent`), and the floating WhatsApp button is hidden while the estimator is on screen (`inEst`). Script: /home/claude/scripts/est_flow.py.
- Phone fields everywhere are a country-code dropdown plus the number (`.pj-phone`, `.pj-dial`; list and shared logic in /home/claude/scripts/dial_data.py, written into each page's logic). The lead still stores one string, `+356 7900 1629`. A number typed or pasted with its own code sets the country.

## Destinations, cookies and other changes (15 December 2026, afternoon)
- **Destinations are data-driven.** `content/destinations.json` (edited in the dashboard, Destinations) lists every destination with `show` (`card` = photo card on the charter page, `list` = text link under "More destinations", `hidden`), the line under a card (`blurb`) and an optional `photo` under `/images/destinations/`. `applyDestinations` in scripts/convert.mjs rebuilds the charter page's two lists from it at build time, drops hidden ones from the "other airports" cards, and swaps a chosen photo in wherever that destination is pictured. The static lists in design/Charter.dc.html are only a fallback layout now.
- 19 destinations were added (Rome to Maldives): content in /home/claude/scripts/dest_new.py, built from the Zurich template with make_dest.py. Their pictures are route illustrations drawn by the same script (no stock photos); the team replaces them in the dashboard. A new destination needs a design page AND an entry in content/destinations.json.
- **Cookie notice and Google Analytics**: components/Consent.js. The site's own counter and Vercel Analytics are cookieless; Google Analytics (GA4, `G-B83Y4GZ37M`) sets cookies, so it loads only after a visitor presses Accept, and never in the dashboard, on a "do not count" device, for Do Not Track browsers, or off pickajet.com. Decline switches everything off. `STRICT` there decides whether the cookieless counting waits for Accept. Google's hosts are allowed in the Content-Security-Policy in next.config.mjs. "Cookie settings" in every footer reopens the notice.
- Estimator ranges: light 2,600 km, midsize 4,000, super-midsize 5,500, heavy 7,000, ultra-long-range 11,000; category labels read "e.g. <aircraft>". The range map closes a ring that includes the pole along the map edge (the old straight line across the map was the "glitch").
- Homepage services are three: Ownership and acquisition, Owner Oversight, AOC certification.
