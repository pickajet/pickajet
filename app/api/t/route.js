// Counts a page view or a click, for the dashboard's Analytics page. No cookies; see lib/admin/analytics.js.
import { NextResponse } from 'next/server';
import { record, isBot, deviceOf, visitorCode, dayOf, analyticsConfigured } from '../../../lib/admin/analytics.js';
import manifest from '../../../generated/manifest.json';
import { getAllPostCards } from '../../../lib/posts';
import { getLegalParams } from '../../../lib/legal';
export const dynamic = 'force-dynamic';

const EVENTS = ['whatsapp', 'call', 'email', 'article_cta', 'estimate_shown'];
const ok = () => new NextResponse(null, { status: 204 });

// Only the site's real pages are counted by name; anything else (a mistyped or made-up address) is counted as "other".
let known = null;
async function knownPaths() {
  if (known) return known;
  const set = new Set(manifest.filter((p) => !p.route.includes('[')).map((p) => p.route));
  try { for (const c of await getAllPostCards()) set.add(c.href); } catch (e) { console.error('[analytics] posts', e.message); }
  try { for (const l of await getLegalParams()) set.add('/' + l.legal); } catch (e) { console.error('[analytics] legal', e.message); }
  return (known = set);
}

export async function POST(req) {
  try {
    if (!analyticsConfigured()) return ok();
    const ua = req.headers.get('user-agent') || '';
    if (isBot(ua)) return ok();
    // Only from the site's own pages, and never from someone signed in to the dashboard (the team).
    const origin = req.headers.get('origin'); const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    if (origin && host && new URL(origin).host !== host) return ok();
    if ((req.headers.get('cookie') || '').includes('pj_admin=')) return ok();
    const b = await req.json().catch(() => ({}));
    const asked = String(b.p || '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    if (!/^\/[a-z0-9\-/_.]*$/i.test(asked) || asked.length > 110 || asked.startsWith('/admin') || asked.startsWith('/api')) return ok();
    const p = (await knownPaths()).has(asked) ? asked : '(other)';
    const day = dayOf();
    if (b.e) { if (EVENTS.includes(b.e)) await record([`e|${b.e}`], '', day); return ok(); }
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    const fields = ['pv', `p|${p}`, `d|${deviceOf(ua)}`];
    const country = (req.headers.get('x-vercel-ip-country') || '').toUpperCase();
    if (/^[A-Z]{2}$/.test(country)) fields.push(`c|${country}`);
    // Where the visit came from, counted once when someone arrives.
    if (b.first) {
      let src = '';
      const utm = String(b.s || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
      if (utm) src = utm;
      else if (b.r) { try { const h = new URL(String(b.r)).host.replace(/^www\./, '').toLowerCase(); if (h && h !== String(host || '').replace(/^www\./, '') && /^[a-z0-9.-]{3,60}$/.test(h)) src = h; } catch {} }
      fields.push(`s|${src || 'direct'}`, `l|${p}`);
    }
    await record(fields, visitorCode(ip, ua, day), day);
  } catch (e) { console.error('[analytics]', e.message); }
  return ok();
}
