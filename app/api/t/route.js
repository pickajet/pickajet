// Counts a page view or a click, for the dashboard's Analytics page. No cookies; see lib/admin/analytics.js.
import { NextResponse } from 'next/server';
import { record, isBot, deviceOf, visitorCode, dayOf, analyticsConfigured } from '../../../lib/admin/analytics.js';
export const dynamic = 'force-dynamic';

const EVENTS = ['whatsapp', 'call', 'email', 'article_cta', 'estimate_shown'];
const ok = () => new NextResponse(null, { status: 204 });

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
    const p = String(b.p || '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    if (!/^\/[a-z0-9\-/_.]*$/i.test(p) || p.length > 110 || p.startsWith('/admin') || p.startsWith('/api')) return ok();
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
