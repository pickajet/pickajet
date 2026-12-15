// The page shown for an address that doesn't exist.
export const metadata = { title: { absolute: 'Page Not Found | Pickajet' }, robots: { index: false } };

export default function NotFound() {
  return (
    <main className="grain" style={{ minHeight: '100vh', backgroundColor: '#021932', color: '#FFFFFF', fontFamily: "'Gilroy', 'Helvetica Neue', Arial, sans-serif", display: 'flex', alignItems: 'center' }}>
      <style>{`@font-face{font-family:'Gilroy';src:url(/assets/bbb999b82841fa1006c1ab79ecfd9c44.woff2) format('woff2');font-weight:400;font-display:swap}@font-face{font-family:'Gilroy';src:url(/assets/5c9c03c7a9fcb0695e79e326607beeab.woff2) format('woff2');font-weight:300;font-display:swap}.grain{background-image:url(/assets/4c9576ef5b89d62a956048e6a1391fa2.png);background-size:256px 256px}`}</style>
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '80px 40px', width: '100%' }}>
        <a href="/" style={{ color: '#FFFFFF', textDecoration: 'none', fontSize: 32 }}>Pickajet</a>
        <p style={{ margin: '96px 0 0', fontSize: 13, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.65)' }}>Page not found</p>
        <h1 style={{ margin: '20px 0 0', maxWidth: 760, fontSize: 56, lineHeight: 1.08, fontWeight: 400, letterSpacing: '-0.02em' }}>This page has moved or no longer exists.</h1>
        <div style={{ marginTop: 44, display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          <a href="/" className="pj-btn-light">Go to the homepage</a>
          <a href="/insights" style={{ border: '1px solid rgba(255,255,255,0.7)', color: '#FFFFFF', textDecoration: 'none', padding: '18px 30px', fontSize: 16 }}>Browse Insights</a>
        </div>
      </div>
    </main>
  );
}
