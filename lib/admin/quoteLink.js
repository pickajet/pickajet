// The "Get an exact quote" button in the estimate email opens a page on the website that turns that estimate
// into a flight request. The link carries the lead's id and a signature, so only the person who got the email can use it.
import crypto from 'node:crypto';
import { SESSION_SECRET, SITE_URL } from './config.js';

export function quoteToken(id) {
  if (!SESSION_SECRET || !id) return '';
  return crypto.createHmac('sha256', SESSION_SECRET).update('exact-quote:' + id).digest('hex').slice(0, 40);
}
export function validQuoteToken(id, token) {
  const want = quoteToken(id); const got = String(token || '');
  return !!want && got.length === want.length && crypto.timingSafeEqual(Buffer.from(want), Buffer.from(got));
}
// The address the visitor was actually on (the vercel.app address before the domain moves, pickajet.com after),
// so links in their emails open the live site. Anything else falls back to the main address.
export function siteFor(host) {
  const h = String(host || '').toLowerCase();
  if (/^(www\.)?pickajet\.com$/.test(h) || /^pickajet(-[a-z0-9-]+)?\.vercel\.app$/.test(h)) return 'https://' + h;
  if (process.env.NODE_ENV !== 'production' || process.env.ADMIN_LOCAL_MODE === '1') { if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h)) return 'http://' + h; }
  return SITE_URL;
}
export function quoteUrl(lead) {
  const t = quoteToken(lead.id);
  return t ? `${lead.site || SITE_URL}/charter/quote?l=${encodeURIComponent(lead.id)}&t=${t}` : '';
}
