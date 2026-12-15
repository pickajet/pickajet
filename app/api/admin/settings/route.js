import { admin, json, fail } from '../../../../lib/admin/api.js';
import { folkCheck, folkDealOptions } from '../../../../lib/admin/folk.js';
import { getSetting, setSetting } from '../../../../lib/admin/leads.js';
import { integrations, REPO, BRANCH, SITE_URL, LEAD_NOTIFY_TO, SALES_NOTIFY_TO, EMAIL_FROM } from '../../../../lib/admin/config.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store }) => {
  let editors = null;
  try { editors = await store.editors(); } catch { editors = null; }
  let folk = null;
  try { folk = await folkCheck(); } catch (e) { folk = { ok: false, message: String(e.message || e) }; }
  // Where flight requests become deals: every pipeline in folk, and the one chosen.
  let folkDeals = null;
  if (folk && folk.ok) {
    try {
      const options = await folkDealOptions(new URL(req.url).searchParams.get('fresh') === '1');
      let selected = await getSetting('folkDeal');
      // One obvious pipeline and nothing chosen yet: use it.
      const dealish = options.filter((o) => /deal|opportunit|request|charter|flight/i.test(o.type));
      if (!selected && dealish.length === 1) selected = await setSetting('folkDeal', dealish[0]);
      folkDeals = { options, selected: selected && selected.groupId ? selected : null, off: !!(selected && selected.off) };
    } catch (e) { folkDeals = { options: [], selected: null, error: String(e.message || e) }; }
  }
  return json({ folk, folkDeals, integrations: integrations(), repo: REPO, branch: BRANCH, site: SITE_URL, notifyTo: LEAD_NOTIFY_TO, salesTo: SALES_NOTIFY_TO, emailFrom: EMAIL_FROM, editors });
});

// Choose (or switch off) the folk pipeline that receives flight requests as deals.
export const PATCH = admin(async (req) => {
  const b = await req.json();
  if (b.folkDeal === 'off') { await setSetting('folkDeal', { off: true }); return json({ ok: true }); }
  const options = await folkDealOptions(true);
  const pick = options.find((o) => o.groupId === b.folkDeal?.groupId && o.type === b.folkDeal?.type);
  if (!pick) return fail('That pipeline was not found in folk. Reload the page and choose again.');
  await setSetting('folkDeal', pick);
  return json({ ok: true, selected: pick });
});
