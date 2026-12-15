import { leadsAdmin, json } from '../../../../lib/admin/api.js';
import { listLeads, leadsConfigured, LEAD_STATUSES } from '../../../../lib/admin/leads.js';
export const dynamic = 'force-dynamic';
export const GET = leadsAdmin(async (req) => {
  if (!leadsConfigured()) return json({ configured: false, leads: [], statuses: LEAD_STATUSES, newCount: 0 });
  const leads = await listLeads();
  const newCount = leads.filter((l) => l.status === 'new').length;
  if (new URL(req.url).searchParams.get('summary')) return json({ configured: true, newCount });
  return json({ configured: true, leads, statuses: LEAD_STATUSES, newCount });
});
