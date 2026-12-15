// /charter/quote?l=…&t=…: where the "Get an exact quote" button in the estimate email lands. It shows the trip
// from that estimate and one button to send it as a flight request. See app/api/leads/quote/route.js.
import { getLead } from '../../../lib/admin/leads.js';
import { validQuoteToken } from '../../../lib/admin/quoteLink.js';
import Confirm from './Confirm';

export const dynamic = 'force-dynamic';
export const metadata = { title: { absolute: 'Request an Exact Quote | Pickajet' }, robots: { index: false, follow: false } };

const shortRoute = (r) => String(r || '').split(' → ').map((x) => x.replace(/\s*\([A-Z0-9]{3,4}\)$/, '').replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, '').replace(/\s+International$/i, '')).join(' → ');
const day = (v) => { try { return /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? new Date(v + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; } catch { return ''; } };
const FONTS = "@font-face{font-family:'Gilroy';src:url(/assets/bbb999b82841fa1006c1ab79ecfd9c44.woff2) format('woff2');font-weight:400;font-display:swap}@font-face{font-family:'Gilroy';src:url(/assets/5c9c03c7a9fcb0695e79e326607beeab.woff2) format('woff2');font-weight:300;font-display:swap}.grain{background-image:url(/assets/4c9576ef5b89d62a956048e6a1391fa2.png);background-size:256px 256px}.pj-q-rows{margin:36px 0 0;padding:0;max-width:620px;border-bottom:1px solid rgba(255,255,255,0.22)}.pj-q-rows div{display:grid;grid-template-columns:150px minmax(0,1fr);gap:16px;padding:14px 0;border-top:1px solid rgba(255,255,255,0.22)}.pj-q-rows dt{font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:rgba(255,255,255,0.7);padding-top:4px}.pj-q-rows dd{margin:0;font-size:17px;line-height:1.5}@media (max-width:760px){.pj-q-wrap{padding:40px 20px 56px!important}.pj-q-rows div{grid-template-columns:112px minmax(0,1fr);gap:10px}}";

function Shell({ eyebrow, title, children }) {
  return (
    <main id="main" className="grain" style={{ minHeight: '100vh', backgroundColor: '#021932', color: '#FFFFFF', fontFamily: "'Gilroy', 'Helvetica Neue', Arial, sans-serif" }}>
      <style>{FONTS}</style>
      <div className="pj-q-wrap" style={{ maxWidth: 1240, margin: '0 auto', padding: '56px 40px 96px' }}>
        <a href="/" style={{ color: '#FFFFFF', textDecoration: 'none', fontSize: 32 }}>Pickajet</a>
        <p style={{ margin: '48px 0 0', fontSize: 13, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)' }}>{eyebrow}</p>
        <h1 style={{ margin: '18px 0 0', maxWidth: 820, fontSize: 48, lineHeight: 1.1, fontWeight: 400, letterSpacing: '-0.02em' }}>{title}</h1>
        {children}
      </div>
    </main>
  );
}
const Again = ({ text }) => (
  <>
    <p style={{ margin: '22px 0 0', maxWidth: 620, fontSize: 18, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)' }}>{text}</p>
    <div style={{ marginTop: 36, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
      <a href="/charter#estimate" className="pj-btn-light">Start a new estimate</a>
      <a href="https://wa.me/35679001629" style={{ color: '#FFFFFF', fontSize: 16, textUnderlineOffset: 4 }}>WhatsApp +356 7900 1629</a>
    </div>
  </>
);

export default async function Page({ searchParams }) {
  const q = await searchParams;
  const id = String(q?.l || ''); const token = String(q?.t || '');
  const ok = /^[A-Za-z0-9_-]{6,80}$/.test(id) && validQuoteToken(id, token);
  const lead = ok ? await getLead(id).catch(() => null) : null;
  if (!lead || lead.source !== 'estimate') return <Shell eyebrow="Private charter" title="This link is no longer valid."><Again text="Start a new estimate and we will price your trip from there." /></Shell>;
  const d = lead.details || {};
  if (lead.quoteLeadId) return <Shell eyebrow="Flight request received" title="We already have your request."><Again text="Our charter team is checking availability and will come back to you within 24 hours. Planning another trip?" /></Shell>;
  if (d.date && d.date < new Date().toISOString().slice(0, 10)) return <Shell eyebrow="Private charter" title="That travel date has passed."><Again text="Start a new estimate with your new dates." /></Shell>;
  const rows = [
    ['Route', shortRoute(d.route)], ['Trip', d.trip], ['Departure', [day(d.date), d.time].filter(Boolean).join(', ')], ['Return', [day(d.returnDate), d.returnDate ? d.returnTime : ''].filter(Boolean).join(', ')],
    ['Passengers', d.passengers], ['Aircraft', d.aircraft], ['Pets', d.pets && d.pets !== 'No' ? d.pets : ''], ['Indicative budget', d.estimate],
  ].filter(([, v]) => v);
  return (
    <Shell eyebrow="Private charter" title="Request an exact quote for this trip.">
      <p style={{ margin: '22px 0 0', maxWidth: 620, fontSize: 18, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)' }}>We check availability with licensed operators and come back to you with options within 24 hours. The figure below is an indication, not a quote.</p>
      <dl className="pj-q-rows">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <Confirm id={id} token={token} />
    </Shell>
  );
}
