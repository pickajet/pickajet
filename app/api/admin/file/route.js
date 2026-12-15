// Shows photos saved in GitHub that the live site hasn't published yet.
import { admin, fail } from '../../../../lib/admin/api.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store }) => {
  const p = new URL(req.url).searchParams.get('path') || '';
  if (!/^public\/(images\/insights|images\/destinations|assets)\/[\w.~-]+\.(jpe?g|png|webp|gif)$/i.test(p)) return fail('Not allowed.', 400);
  const { buffer, type } = await store.readRaw(p);
  return new Response(buffer, { headers: { 'Content-Type': type || 'image/jpeg', 'Cache-Control': 'private, max-age=300' } });
});
