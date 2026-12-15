// Receives enquiries from the contact form and the charter estimator, and files them in the dashboard's leads inbox.
import { NextResponse, after } from 'next/server';
import { saveLead, getLead, newId, rateLimit, allowCopy, leadsConfigured } from '../../../lib/admin/leads.js';
import { notifyTeam, sendEstimateCopy, sendEnquiryCopy } from '../../../lib/admin/email.js';
import { sendToFolk } from '../../../lib/admin/folk.js';
import { leadQuality } from '../../../lib/admin/quality.js';
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // room for folk, which is updated after the visitor has their answer

const s = (v, n = 300) => (v == null ? '' : String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req) {
  let b = {};
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 }); }
  // Spam traps: a hidden field people never fill in, and forms sent within two seconds of the page loading.
  if (b.website || (b.startedAt && Date.now() - Number(b.startedAt) < 2000)) return NextResponse.json({ ok: true });
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  if (!(await rateLimit(ip, 30))) return NextResponse.json({ ok: false, error: 'Too many requests. Please email advisory@pickajet.com.' }, { status: 429 });

  const source = ['contact', 'estimate', 'quote', 'whatsapp'].includes(b.source) ? b.source : 'contact';
  // Every form has a box to accept the privacy policy and terms; nothing is filed without it.
  if (b.consent !== true) return NextResponse.json({ ok: false, error: 'Please tick the box to accept the privacy policy and terms.' }, { status: 400 });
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
    consent: { at: new Date().toISOString(), to: 'Privacy Policy and Terms & Conditions' },
    notes: [],
    history: [{ at: new Date().toISOString(), by: 'Website', text: source === 'quote' ? 'Flight request from the charter estimator' : `Received from the ${source === 'estimate' ? 'charter estimator' : 'contact form'}` }],
  };
  const took = Number(b.startedAt) ? Math.round((Date.now() - Number(b.startedAt)) / 1000) : null;
  if (took != null && took >= 0 && took < 86400) lead.fillSeconds = took;
  // Charter leads are ranked by how likely they are to be real (see lib/admin/quality.js).
  if (source === 'estimate' || source === 'quote') lead.quality = leadQuality(lead);
  if (!lead.name || !EMAIL.test(lead.email)) return NextResponse.json({ ok: false, error: 'Please add your name and a valid email.' }, { status: 400 });

  let stored = false;
  if (leadsConfigured()) { try { await saveLead(lead); stored = true; } catch (e) { console.error('[leads] save failed', e); } }
  else console.warn('[leads] inbox not set up; lead not stored', lead.id);
  // Emails first: the visitor's answer waits only for these.
  // The confirmation goes to an address nobody has verified, so each address gets a few a day at most.
  const copyOk = await allowCopy(lead.email).catch(() => true);
  const copy = !copyOk ? Promise.resolve({ sent: false }) : (source === 'estimate' || source === 'quote') ? sendEstimateCopy(lead) : source === 'contact' ? sendEnquiryCopy(lead) : Promise.resolve({ sent: false });
  const results = await Promise.allSettled([notifyTeam(lead), copy]);
  const copySent = results[1].status === 'fulfilled' && results[1].value.sent;
  // folk is updated after the reply has gone, so a slow CRM can never make a form fail. What happened is then
  // written to the lead, for the dashboard.
  after(async () => {
    let fk;
    try { fk = await sendToFolk(lead); } catch (e) { fk = { status: 'error', message: 'Not added to folk: ' + String(e.message || e) }; }
    if (!stored || fk.status === 'off') return;
    try {
      const now = (await getLead(lead.id)) || lead; // the latest copy, in case it was edited meanwhile
      now.folk = { status: fk.status, personId: fk.personId || '', deal: fk.deal || '', dealId: fk.dealId || '', message: fk.message };
      now.history = now.history || []; now.history.push({ at: new Date().toISOString(), by: 'folk', text: fk.message });
      await saveLead(now);
    } catch (e) { console.error('[leads] folk note save failed', e); }
  });
  return NextResponse.json({ ok: true, stored, copySent });
}
