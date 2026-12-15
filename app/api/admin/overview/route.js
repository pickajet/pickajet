import { admin, json } from '../../../../lib/admin/api.js';
import { canSeeLeads } from '../../../../lib/admin/session.js';
import { listPosts } from '../../../../lib/admin/posts.js';
import { listLeads, leadsConfigured } from '../../../../lib/admin/leads.js';
import { integrations } from '../../../../lib/admin/config.js';
import { publishDuePosts } from '../../../../lib/admin/publishDue.js';
export const dynamic = 'force-dynamic';

export const GET = admin(async (req, { store, session }) => {
  const publishing = await publishDuePosts().catch(() => ({ due: [] })); // scheduled posts that are due go live now
  const [posts, changes, deployment] = await Promise.all([
    listPosts(store),
    store.recentChanges(10).catch(() => []),
    store.deployment().catch(() => ({ state: 'unknown' })),
  ]);
  const count = (fn) => posts.filter(fn).length;
  const summary = {
    total: posts.length,
    live: count((p) => p.live),
    drafts: count((p) => p.data.status === 'draft'),
    scheduled: count((p) => p.data.status === 'scheduled' && !p.live),
    articles: count((p) => p.data.kind !== 'case-study'),
    caseStudies: count((p) => p.data.kind === 'case-study'),
    needsAttention: count((p) => p.seo.errors > 0 || p.seo.warns > 1),
  };
  const upcoming = posts.filter((p) => p.data.status === 'scheduled' && !p.live)
    .sort((a, b) => String(a.data.publishAt).localeCompare(String(b.data.publishAt)))
    .slice(0, 5).map((p) => ({ slug: p.slug, title: p.data.title, publishAt: p.data.publishAt }));
  const drafts = posts.filter((p) => p.data.status === 'draft').slice(0, 5).map((p) => ({ slug: p.slug, title: p.data.title, date: p.data.date }));
  const attention = posts.filter((p) => p.seo.errors > 0 || p.seo.warns > 1).slice(0, 6).map((p) => ({ slug: p.slug, title: p.data.title, issues: p.issues.slice(0, 3) }));

  let leads = null;
  const leadsHidden = !canSeeLeads(session);
  if (!leadsHidden && leadsConfigured()) {
    try {
      const all = await listLeads();
      const now = Date.now(); const week = 7 * 864e5;
      const byDay = Array.from({ length: 14 }, (_, i) => { const d = new Date(now - (13 - i) * 864e5).toISOString().slice(0, 10); return { day: d, count: 0 }; });
      for (const l of all) { const b = byDay.find((x) => x.day === l.createdAt.slice(0, 10)); if (b) b.count++; }
      leads = {
        total: all.filter((l) => l.status !== 'spam').length,
        new: all.filter((l) => l.status === 'new').length,
        thisWeek: all.filter((l) => now - Date.parse(l.createdAt) < week && l.status !== 'spam').length,
        open: all.filter((l) => ['new', 'contacted', 'qualified', 'proposal'].includes(l.status)).length,
        won: all.filter((l) => l.status === 'won').length,
        estimates: all.filter((l) => l.source === 'estimate' && l.status !== 'spam').length,
        followUps: all.filter((l) => l.followUp && l.followUp <= new Date().toISOString().slice(0, 10) && !['won', 'lost', 'spam'].includes(l.status)).map((l) => ({ id: l.id, name: l.name, followUp: l.followUp })).slice(0, 5),
        recent: all.slice(0, 6).map((l) => ({ id: l.id, name: l.name, source: l.source, status: l.status, createdAt: l.createdAt, summary: l.source === 'estimate' ? (l.details || {}).route : l.subject })),
        byDay,
      };
    } catch (e) { leads = { error: e.message }; }
  }
  return json({ publishing, summary, upcoming, drafts, attention, changes, deployment, leads, leadsHidden, integrations: integrations() });
});
