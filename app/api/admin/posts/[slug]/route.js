import { admin, json, fail } from '../../../../../lib/admin/api.js';
import { getPost, savePost, deletePost } from '../../../../../lib/admin/posts.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store, params }) => {
  const p = await getPost(store, params.slug);
  return p ? json(p) : fail('Post not found.', 404);
});
export const PUT = admin(async (req, { store, session, params }) => {
  const b = await req.json();
  return json(await savePost(store, { slug: params.slug, newSlug: b.slug || params.slug, data: b.data, body: b.body, images: b.images, user: session.name || session.login }));
});
export const DELETE = admin(async (req, { store, session, params }) => json(await deletePost(store, params.slug, session.name || session.login)));
