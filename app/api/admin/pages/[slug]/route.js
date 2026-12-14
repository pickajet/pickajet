import { admin, json, fail } from '../../../../../lib/admin/api.js';
import { getLegal, saveLegal } from '../../../../../lib/admin/posts.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store, params }) => {
  const p = await getLegal(store, params.slug);
  return p ? json(p) : fail('Page not found.', 404);
});
export const PUT = admin(async (req, { store, session, params }) => {
  const b = await req.json();
  return json(await saveLegal(store, params.slug, { data: b.data, body: b.body, user: session.name || session.login }));
});
