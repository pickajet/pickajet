import { PageEditor } from '../../../../components/admin/Pages';
export const metadata = { title: { absolute: 'Edit page · Pickajet dashboard' } };
export default async function Page({ params }) { const { slug } = await params; return <PageEditor slug={slug} />; }
