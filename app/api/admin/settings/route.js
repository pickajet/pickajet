import { admin, json } from '../../../../lib/admin/api.js';
import { folkCheck } from '../../../../lib/admin/folk.js';
import { integrations, REPO, BRANCH, SITE_URL, LEAD_NOTIFY_TO, SALES_NOTIFY_TO, EMAIL_FROM, LEADS_USERS } from '../../../../lib/admin/config.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store }) => {
  let editors = null;
  try { editors = await store.editors(); } catch { editors = null; }
  if (editors) editors = editors.map((e) => ({ ...e, leads: e.role === 'admin' || e.role === 'local' || LEADS_USERS.includes(String(e.login || '').toLowerCase()) }));
  let folk = null;
  try { folk = await folkCheck(); } catch (e) { folk = { ok: false, message: String(e.message || e) }; }
  return json({ folk, integrations: integrations(), repo: REPO, branch: BRANCH, site: SITE_URL, notifyTo: LEAD_NOTIFY_TO, salesTo: SALES_NOTIFY_TO, emailFrom: EMAIL_FROM, editors });
});

