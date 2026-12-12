import fs from 'node:fs';

// Old pickajet.com (Wix) addresses -> new pages, so existing links and search results keep working.
const postRedirects = JSON.parse(fs.readFileSync(new URL('./content/redirects.json', import.meta.url), 'utf8'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      ...postRedirects,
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
