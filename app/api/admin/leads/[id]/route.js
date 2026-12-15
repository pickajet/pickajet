import { leadsAdmin, json, fail } from '../../../../../lib/admin/api.js';
import { getLead, saveLead, deleteLead, LEAD_STATUSES } from '../../../../../lib/admin/leads.js';
import { sendToFolk } from '../../../../../lib/admin/folk.js';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const GET = leadsAdmin(async (req, { params }) => {
  const l = await getLead(params.id);
  return l ? json({ lead: l, statuses: LEAD_STATUSES }) : fail('Lead not found.', 404);
});
// Change the status, the person looking after it, or add a note.
export const PATCH = leadsAdmin(async (req, { params, session }) => {
  const l = await getLead(params.id);
  if (!l) return fail('Lead not found.', 404);
  const b = await req.json();
  const by = session.name || session.login;
  const at = new Date().toISOString();
  l.history = l.history || []; l.notes = l.notes || [];
  if (b.status && LEAD_STATUSES.some((s) => s.value === b.status) && b.status !== l.status) {
    l.history.push({ at, by, text: `Status changed from ${l.status} to ${b.status}` });
    l.status = b.status;
  }
  if (typeof b.owner === 'string' && b.owner !== (l.owner || '')) {
    l.owner = b.owner.slice(0, 60);
    l.history.push({ at, by, text: l.owner ? `Assigned to ${l.owner}` : 'Unassigned' });
  }
  if (b.folk === 'send') {
    if (l.folk && l.folk.dealId) return fail('This lead already has a deal in folk.', 409);
    const r = await sendToFolk(l);
    l.folk = { status: r.status, personId: r.personId || '', deal: r.deal || '', dealId: r.dealId || (l.folk && l.folk.dealId) || '', message: r.message };
    l.history.push({ at, by: 'folk', text: r.message });
  }
  if (b.note && String(b.note).trim()) l.notes.push({ at, by, text: String(b.note).trim().slice(0, 4000) });
  if (b.followUp !== undefined) { l.followUp = b.followUp || ''; l.history.push({ at, by, text: b.followUp ? `Follow-up set for ${b.followUp}` : 'Follow-up cleared' }); }
  l.updatedAt = at;
  await saveLead(l);
  return json({ lead: l });
});
export const DELETE = leadsAdmin(async (req, { params }) => { await deleteLead(params.id); return json({ ok: true }); });
