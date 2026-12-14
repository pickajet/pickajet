import { json } from '../../../../lib/admin/api.js';
import { getSession, publicUser } from '../../../../lib/admin/session.js';
export const dynamic = 'force-dynamic';
export async function GET() { return json({ user: publicUser(await getSession()) }); }
