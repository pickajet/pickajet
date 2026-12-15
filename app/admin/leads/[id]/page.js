import { LeadDetail } from '../../../../components/admin/Leads';
import NoAccess from '../../../../components/admin/NoAccess';
import { getSession, canSeeLeads } from '../../../../lib/admin/session.js';
export const metadata = { title: { absolute: 'Lead · Pickajet dashboard' } };
export default async function Page({ params }) { const { id } = await params; return canSeeLeads(await getSession()) ? <LeadDetail id={id} /> : <NoAccess what="leads" />; }
