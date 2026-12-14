import { LeadDetail } from '../../../../components/admin/Leads';
export const metadata = { title: { absolute: 'Lead · Pickajet dashboard' } };
export default async function Page({ params }) { const { id } = await params; return <LeadDetail id={id} />; }
