import { LeadsList } from '../../../components/admin/Leads';
import NoAccess from '../../../components/admin/NoAccess';
import { getSession, canSeeLeads } from '../../../lib/admin/session.js';
export const metadata = { title: { absolute: 'Leads · Pickajet dashboard' } };
export default async function Page() { return canSeeLeads(await getSession()) ? <LeadsList /> : <NoAccess what="leads" />; }
