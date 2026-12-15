import './globals.css';
import { SITE_URL, SITE_NAME, DEFAULT_IMAGE, SHARE_IMAGE } from '../lib/pageMeta';
import MobileMenu from '../components/MobileMenu';
import BarLogo from '../components/BarLogo';
import Track from '../components/Track';
import Consent from '../components/Consent';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Pickajet', template: '%s | Pickajet' },
  description: 'Independent, buy-side aviation advisory. Owner oversight and private charter. Based in Malta, advising clients internationally.',
  openGraph: { siteName: SITE_NAME, locale: 'en_GB', type: 'website', images: [SHARE_IMAGE] },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#021932', viewportFit: 'cover' };

// Who Pickajet is, for search engines (shown in Google's business panel and results).
const organisation = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: 'Pickajet',
  legalName: 'Pickajet Ltd',
  url: SITE_URL,
  logo: SITE_URL + '/icon.png',
  image: SITE_URL + DEFAULT_IMAGE,
  description: 'Independent, buy-side aviation advisory. Owner oversight and private charter.',
  telephone: '+356 7900 1629',
  email: 'advisory@pickajet.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Legacy Business Centre, Office 2B, Level 2, Triq l-Intornjatur, Zone 1, Central Business District',
    addressLocality: 'Birkirkara',
    postalCode: 'CBD 1050',
    addressCountry: 'MT',
  },
  areaServed: 'Worldwide',
  sameAs: ['https://www.instagram.com/pickajet', 'https://www.linkedin.com/company/pickajet'],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB">
      <head>
        <link rel="preload" href="/assets/bbb999b82841fa1006c1ab79ecfd9c44.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/assets/5c9c03c7a9fcb0695e79e326607beeab.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organisation) }} />
      </head>
      <body><a href="#main" className="pj-skip">Skip to content</a>{children}<MobileMenu /><BarLogo /><Track /><Consent /></body>
    </html>
  );
}
