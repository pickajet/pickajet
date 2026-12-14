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

Posts are in `content/posts` and legal pages in `content/legal`. Edit them in the dashboard at **/admin**. Sign in with a GitHub account that has write access to this repo. Saving commits to GitHub, and Vercel republishes the site in a minute or two. The dashboard also has a leads inbox for the contact form and charter estimators, scheduled publishing, and search and brief checks for every post.

Setup on Vercel (environment variables): `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET` and `KEYSTATIC_SECRET` for sign-in (already set); Upstash Redis from the Vercel Marketplace for leads; `RESEND_API_KEY` for email; `VERCEL_DEPLOY_HOOK_URL` and `CRON_SECRET` for scheduled posts. The dashboard's Settings page shows what's connected and the steps for the rest. `NEXT_PUBLIC_KEYSTATIC_STORAGE` and `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` are no longer used and can be deleted.

To try the dashboard on your own computer: `ADMIN_LOCAL_MODE=1 npm run dev`, then open http://localhost:3000/admin. It saves to the local files, with no sign-in.
