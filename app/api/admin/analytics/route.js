import { admin, json } from '../../../../lib/admin/api.js';
import { readDays, analyticsConfigured } from '../../../../lib/admin/analytics.js';
import { listLeads, leadsConfigured } from '../../../../lib/admin/leads.js';
export const dynamic = 'force-dynamic';

const top = (obj, n = 8) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, value]) => ({ name, value }));

// Visitor and lead figures for the last 7, 30 or 90 days, with the period before it for comparison.
export const GET = admin(async (req) => {
  const days = [7, 30, 90].includes(Number(new URL(req.url).searchParams.get('days'))) ? Number(new URL(req.url).searchParams.get('days')) : 30;
  const all = await readDays(days * 2);
  const prev = all.slice(0, days), cur = all.slice(days);
  let leads = [];
  if (leadsConfigured()) { try { leads = (await listLeads(2000)).filter((l) => l.status !== 'spam'); } catch { leads = []; } }
  const kind = (l) => (l.source === 'quote' ? 'flight' : l.source === 'estimate' ? 'estimate' : l.subject === 'Charter request' ? 'flight' : 'advisory');
  const leadsOn = (day) => leads.filter((l) => String(l.createdAt).slice(0, 10) === day);
  const sum = (list, fn) => list.reduce((n, d) => n + fn(d), 0);
  const totals = (list) => ({ visitors: sum(list, (d) => d.visitors), views: sum(list, (d) => d.f.pv || 0), leads: sum(list, (d) => leadsOn(d.day).length) });
  const group = (prefix) => { const o = {}; for (const d of cur) for (const [k, v] of Object.entries(d.f)) if (k.startsWith(prefix)) o[k.slice(prefix.length)] = (o[k.slice(prefix.length)] || 0) + v; return o; };
  const curLeads = cur.flatMap((d) => leadsOn(d.day));
  const byKind = { flight: 0, estimate: 0, advisory: 0 }; for (const l of curLeads) byKind[kind(l)]++;
  const leadPages = {}; for (const l of curLeads) { const p = String(l.page || '').split('?')[0] || '/'; leadPages[p] = (leadPages[p] || 0) + 1; }
  const firstDay = all.find((d) => d.f.pv)?.day || '';
  return json({
    configured: analyticsConfigured(), days, firstDay,
    series: cur.map((d) => ({ day: d.day, visitors: d.visitors, views: d.f.pv || 0, leads: leadsOn(d.day).length })),
    totals: totals(cur), previous: totals(prev),
    pages: top(group('p|'), 10), landings: top(group('l|'), 8), sources: top(group('s|'), 8), countries: top(group('c|'), 8), devices: top(group('d|'), 3), events: group('e|'),
    leadKinds: byKind, leadPages: top(leadPages, 6),
  });
});
