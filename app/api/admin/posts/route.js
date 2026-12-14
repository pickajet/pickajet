import { admin, json } from '../../../../lib/admin/api.js';
import { listPosts, savePost } from '../../../../lib/admin/posts.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store }) => json({ posts: await listPosts(store) }));
export const POST = admin(async (req, { store, session }) => {
  const b = await req.json();
  return json(await savePost(store, { create: true, newSlug: b.slug, data: b.data, body: b.body, images: b.images, user: session.name || session.login }), 201);
});
