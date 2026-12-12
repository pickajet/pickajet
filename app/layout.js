import './globals.css';

export const metadata = {
  title: 'Pickajet',
  description: 'Independent, buy-side aviation advisory. Owner oversight and private charter. Based in Malta.',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
