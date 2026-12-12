// /robots.txt: let search engines in, keep them out of the editor and its API.
import { SITE_URL } from '../lib/pageMeta';

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/keystatic', '/api/'] }],
    sitemap: SITE_URL + '/sitemap.xml',
  };
}
