// The Pickajet dashboard. Everything under /admin needs a signed-in editor.
import './admin.css';
import { getSession, publicUser } from '../../lib/admin/session.js';
import { integrations } from '../../lib/admin/config.js';
import Shell from '../../components/admin/Shell';
import Login from '../../components/admin/Login';

export const dynamic = 'force-dynamic';
export const metadata = { title: { absolute: 'Pickajet dashboard' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }) {
  let session = null;
  try { session = await getSession(); } catch { session = null; }
  if (!session) return <Login configured={integrations().github} />;
  return <div className="pa"><Shell user={publicUser(session)}>{children}</Shell></div>;
}
