// Receives enquiries from the contact form and the charter estimator, and files them in the dashboard's leads inbox.
import { NextResponse } from 'next/server';
import { saveLead, newId, rateLimit, leadsConfigured } from '../../../lib/admin/leads.js';
import { notifyTeam, sendEstimateCopy, sendEnquiryCopy } from '../../../lib/admin/email.js';
import { sendToFolk } from '../../../lib/admin/folk.js';
export const dynamic = 'force-dynamic';

const s = (v, n = 300) => (v == null ? '' : String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 }); }
  // Spam traps: a hidden field people never fill in, and forms sent within two seconds of the page loading.
  if (b.website || (b.startedAt && Date.now() - Number(b.startedAt) < 2000)) return NextResponse.json({ ok: true });
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  if (!(await rateLimit(ip))) return NextResponse.json({ ok: false, error: 'Too many requests. Please email advisory@pickajet.com.' }, { status: 429 });

  const source = ['contact', 'estimate', 'quote', 'whatsapp'].includes(b.source) ? b.source : 'contact';
  const lead = {
    id: newId(),
    createdAt: new Date().toISOString(),
    status: 'new',
    source,
    name: s(b.name, 120),
    email: s(b.email, 160).toLowerCase(),
    phone: s(b.phone, 40),
    subject: s(b.subject, 160),
    message: s(b.message, 4000),
    details: Object.fromEntries(Object.entries(b.details || {}).slice(0, 30).map(([k, v]) => [s(k, 40), s(v, 400)])),
    page: s(b.page, 300),
    referrer: s(req.headers.get('referer'), 300),
    utm: Object.fromEntries(Object.entries(b.utm || {}).slice(0, 6).map(([k, v]) => [s(k, 20), s(v, 120)])),
    notes: [],
    history: [{ at: new Date().toISOString(), by: 'Website', text: source === 'quote' ? 'Flight request from the charter estimator' : `Received from the ${source === 'estimate' ? 'charter estimator' : 'contact form'}` }],
  };
  if (!lead.name || !EMAIL.test(lead.email)) return NextResponse.json({ ok: false, error: 'Please add your name and a valid email.' }, { status: 400 });

  let stored = false;
  if (leadsConfigured()) { try { await saveLead(lead); stored = true; } catch (e) { console.error('[leads] save failed', e); } }
  else console.warn('[leads] inbox not set up; lead not stored', lead.id);
  const results = await Promise.allSettled([sendToFolk(lead), notifyTeam(lead), (source === 'estimate' || source === 'quote') ? sendEstimateCopy(lead) : source === 'contact' ? sendEnquiryCopy(lead) : Promise.resolve({ sent: false })]);
  const copySent = results[2].status === 'fulfilled' && results[2].value.sent;
  // Record what happened in folk on the lead, so the dashboard shows it.
  const fk = results[0].status === 'fulfilled' ? results[0].value : { status: 'error', message: String(results[0].reason || 'folk failed') };
  if (stored && fk.status !== 'off') {
    lead.folk = { status: fk.status, personId: fk.personId || '', deal: fk.deal || '', dealId: fk.dealId || '', message: fk.message };
    lead.history.push({ at: new Date().toISOString(), by: 'folk', text: fk.message });
    try { await saveLead(lead); } catch (e) { console.error('[leads] folk note save failed', e); }
  }
  return NextResponse.json({ ok: true, stored, copySent });
}
