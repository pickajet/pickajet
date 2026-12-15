import { leadsAdmin, fail } from '../../../../../lib/admin/api.js';
import { listLeads, leadsConfigured, leadsToCsv } from '../../../../../lib/admin/leads.js';
export const dynamic = 'force-dynamic';
export const GET = leadsAdmin(async () => {
  if (!leadsConfigured()) return fail('The leads inbox is not set up yet.', 400);
  const csv = leadsToCsv(await listLeads());
  return new Response('﻿' + csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="pickajet-leads-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' } });
});
