import fs from 'node:fs';

// Old pickajet.com (Wix) addresses -> new pages, so existing links and search results keep working.
const postRedirects = JSON.parse(fs.readFileSync(new URL('./content/redirects.json', import.meta.url), 'utf8'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // the scheduled-publishing check reads the posts and the build time at run time
  outputFileTracingIncludes: { '/api/cron/publish': ['./content/posts/**', './generated/build.json'], '/api/admin/overview': ['./content/posts/**', './generated/build.json'] },
  async headers() {
    const security = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    ];
    return [
      { source: '/:path*', headers: security },
      { source: '/assets/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
      // Preview and vercel.app addresses stay out of search results; only the real domain is indexed.
      { source: '/:path*', has: [{ type: 'host', value: '(?<host>.*\\.vercel\\.app)' }], headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
  async redirects() {
    return [
      ...postRedirects,
      { source: '/keystatic', destination: '/admin', permanent: false },
      { source: '/keystatic/:path*', destination: '/admin', permanent: false },
      { source: '/case-studies', destination: '/insights', permanent: true },
      { source: '/insights/page/:n', destination: '/insights', permanent: true },
      { source: '/insights/categories/:c', destination: '/insights', permanent: true },
      { source: '/blog', destination: '/insights', permanent: true },
      { source: '/aviation-advisory', destination: '/advisory', permanent: true },
      { source: '/aircraft-management', destination: '/owner-oversight', permanent: true },
      { source: '/private-jet-charter', destination: '/charter', permanent: true },
      { source: '/insights/assessing-an-aviation-concept', destination: '/insights/aviation-concept-assessment-before-capital-commitment', permanent: true },
    ];
  },
};

export default nextConfig;
