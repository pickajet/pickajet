import fs from 'node:fs';

// Old pickajet.com (Wix) addresses -> new pages, so existing links and search results keep working.
const postRedirects = JSON.parse(fs.readFileSync(new URL('./content/redirects.json', import.meta.url), 'utf8'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // the scheduled-publishing check reads the posts and the build time at run time
  outputFileTracingIncludes: { '/api/t': ['./content/posts/**', './content/legal/**'], '/api/cron/publish': ['./content/posts/**', './generated/build.json'], '/api/admin/overview': ['./content/posts/**', './generated/build.json'] },
  async headers() {
    // Content-Security-Policy: the site loads scripts, styles, fonts and data only from itself, cannot be framed
    // by another site, and its forms can only post back to itself. Inline scripts stay allowed because Next.js
    // writes each page's data inline. If a third-party script or embed is ever added, its host must be listed here.
    // The one third party is Google Analytics, which components/Consent.js loads only after a visitor accepts cookies.
    const ga = 'https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com';
    const dev = process.env.NODE_ENV !== 'production';
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' https://*.googletagmanager.com${dev ? " 'unsafe-eval'" : ''}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      `connect-src 'self' ${ga}${dev ? ' ws: wss:' : ''}`,
      "media-src 'self'",
      "frame-src 'self'",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      ...(dev ? [] : ['upgrade-insecure-requests']),
    ].join('; ');
    const security = [
      { key: 'Content-Security-Policy', value: csp },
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
