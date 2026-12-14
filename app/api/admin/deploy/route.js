// Has the latest save gone live yet? Vercel reports each deployment to GitHub.
import { admin, json } from '../../../../lib/admin/api.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store }) => {
  const sha = new URL(req.url).searchParams.get('sha') || '';
  try { return json(await store.deployment(/^[a-f0-9]{7,40}$/.test(sha) ? sha : '')); } catch { return json({ state: 'unknown' }); }
});
