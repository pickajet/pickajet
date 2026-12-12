// /sitemap.xml: every public page and published post, for search engines.
import manifest from '../generated/manifest.json';
import { SITE_URL } from '../lib/pageMeta';
import { getAllPostCards } from '../lib/posts';
import { getLegalParams } from '../lib/legal';

export default async function sitemap() {
  const pages = manifest
    .filter((p) => !p.route.includes('['))
    .map((p) => ({
      url: SITE_URL + (p.route === '/' ? '/' : p.route),
      changeFrequency: p.route === '/insights' ? 'weekly' : 'monthly',
      priority: p.route === '/' ? 1 : p.route.startsWith('/charter/destinations/') ? 0.5 : 0.8,
    }));
  const posts = (await getAllPostCards()).map((c) => ({
    url: SITE_URL + c.href,
    lastModified: c.date && !c.caseStudy ? new Date(c.date + 'T12:00:00Z') : undefined,
    changeFrequency: 'yearly',
    priority: 0.6,
  }));
  const legal = (await getLegalParams()).map((l) => ({ url: `${SITE_URL}/${l.legal}`, changeFrequency: 'yearly', priority: 0.2 }));
  return [...pages, ...posts, ...legal];
}
