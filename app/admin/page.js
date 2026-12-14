import Overview from '../../components/admin/Overview';
import { getSession, publicUser } from '../../lib/admin/session.js';
export default async function Page() { return <Overview user={publicUser(await getSession())} />; }
