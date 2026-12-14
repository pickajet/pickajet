import { admin, json } from '../../../../lib/admin/api.js';
import { listLegal } from '../../../../lib/admin/posts.js';
export const dynamic = 'force-dynamic';
export const GET = admin(async (req, { store }) => json({ pages: await listLegal(store) }));
