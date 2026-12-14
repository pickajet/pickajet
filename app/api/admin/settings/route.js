import { admin, json } from '../../../../lib/admin/api.js';
import { integrations, REPO, BRANCH, SITE_URL, LEAD_NOTIFY_TO, SALES_NOTIFY_TO, EMAIL_FROM } from '../../../../lib/admin/config.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store }) => {
  let editors = null;
  try { editors = await store.editors(); } catch { editors = null; }
  return json({ integrations: integrations(), repo: REPO, branch: BRANCH, site: SITE_URL, notifyTo: LEAD_NOTIFY_TO, salesTo: SALES_NOTIFY_TO, emailFrom: EMAIL_FROM, editors });
});
