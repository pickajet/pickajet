import PostEditor from '../../../../components/admin/PostEditor';
export const metadata = { title: { absolute: 'Edit post · Pickajet dashboard' } };
export default async function Page({ params }) { const { slug } = await params; return <PostEditor slug={slug} />; }
