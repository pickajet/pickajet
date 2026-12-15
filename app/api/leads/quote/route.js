// Turns a charter estimate into a flight request, from the "Get an exact quote" button in the estimate email.
// The button opens /charter/quote, and the visitor confirms there: nothing is sent just by opening the link,
// because mail scanners open links on their own.
import { NextResponse } from 'next/server';
import { getLead, saveLead, newId, rateLimit } from '../../../../lib/admin/leads.js';
import { fileLead } from '../../../../lib/admin/intake.js';
import { validQuoteToken, siteFor } from '../../../../lib/admin/quoteLink.js';
import { leadQuality } from '../../../../lib/admin/quality.js';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const no = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch { return no('Bad request'); }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  if (!(await rateLimit(ip, 30))) return no('Too many requests. Please email sales@pickajet.com.', 429);
  const id = String(b.id || '');
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(id) || !validQuoteToken(id, b.t)) return no('This link is not valid. Please start a new estimate.', 403);
  const est = await getLead(id).catch(() => null);
  if (!est || est.source !== 'estimate') return no('We could not find that estimate. Please start a new one.', 404);
  if (est.quoteLeadId) return NextResponse.json({ ok: true, already: true });
  const today = new Date().toISOString().slice(0, 10);
  if (est.details?.date && est.details.date < today) return no('That travel date has passed. Please start a new estimate.', 410);

  const at = new Date().toISOString();
  const lead = {
    id: newId(), createdAt: at, status: 'new', source: 'quote', subject: 'Flight request',
    name: est.name, email: est.email, phone: est.phone || '', message: est.message || '',
    details: { ...(est.details || {}) }, page: est.page || '/charter', referrer: '', utm: est.utm || {},
    consent: est.consent || { at, to: 'Privacy Policy and Terms & Conditions' },
    site: siteFor(req.headers.get('x-forwarded-host') || req.headers.get('host')),
    fromEstimate: est.id, notes: [],
    history: [{ at, by: 'Website', text: 'Exact quote requested from the estimate email' }],
  };
  if (est.fillSeconds != null) lead.fillSeconds = est.fillSeconds;
  lead.quality = leadQuality(lead);
  // Mark the estimate first, so pressing twice cannot make two requests.
  try { est.quoteLeadId = lead.id; est.history = est.history || []; est.history.push({ at, by: 'Website', text: 'They asked for an exact quote from the estimate email' }); await saveLead(est); }
  catch (e) { console.error('[leads] estimate not marked', e); }
  const { stored, copySent } = await fileLead(lead);
  return NextResponse.json({ ok: true, stored, copySent });
}
