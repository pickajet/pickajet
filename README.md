# Pickajet website

Next.js site for Pickajet Ltd, deployed on Vercel.

## How the site is built

The pages are designed as canvas files in `design/` (one `*.dc.html` per page). Each design holds the page's
markup with `{{placeholders}}`, `<sc-if>` / `<sc-for>` blocks, its CSS, and a small logic class for anything
interactive (cost estimator, calculator, quiz, step-through).

`npm run convert` turns every design into:

- `generated/pages/<page>.json` (the element tree), `.css.js` (page styles) and `.logic.js` (page logic)
- `app/<route>/page.js` and `app/<route>/Client.js` (the Next.js route)

`runtime/render.js` renders a tree with the values from the page's logic; `runtime/DCLogic.js` is the base
class the logic extends. Mobile layouts live in `app/globals.css`.

Do not edit files in `generated/` or the generated `page.js` / `Client.js` by hand: change the design, then run
`npm run convert`.

## Routes

| Design | Route |
| --- | --- |
| Main | `/` |
| Advisory | `/advisory` |
| Oversight | `/owner-oversight` |
| Charter | `/charter` |
| Dest-* | `/charter/destinations/<name>` (linked from Charter, not in the menu) |
| Insights | `/insights` |
| CaseStudy | `/insights/assessing-an-aviation-concept` |
| About | `/about` |
| Enquiry | `/contact` |

## Commands

```bash
npm install
npm run convert   # after changing anything in design/
npm run dev       # local preview at http://localhost:3000
npm run build     # production build (Vercel runs this)
```

## Assets

Photos, the Gilroy webfonts (licensed by Pickajet), the ACA seal, the world map and the airport list
(OurAirports data) are in `public/assets/`, named by their canvas asset id.

## Not yet connected

Forms (estimate email gate, charter request, enquiry) show their confirmation state but do not send anything.
Phase 2 adds a server route for the estimate email and lead routing to folk and Linear; API keys go in the
Vercel project's environment variables, never in the code.


## Articles and case studies

Posts are in `content/posts` and are edited at **/keystatic** (the editing dashboard). On the live site, pressing **Save** in the dashboard commits the post to GitHub and Vercel republishes the site in about a minute. Set **Status** to *Draft* to hide a post.

Dashboard setup (once): create a GitHub App for the pickajet organisation, install it on this repo, and add these environment variables in Vercel: `NEXT_PUBLIC_KEYSTATIC_STORAGE=github`, `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`.
