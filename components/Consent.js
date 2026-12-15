"use client";
// The cookie and privacy notice, and the visitor's choice.
// - The public site sets no advertising or tracking cookies. Visits are counted anonymously and without cookies
//   (the site's own counter in components/Track.js, and Vercel Analytics).
// - "Accept" keeps that counting on; "Decline" turns both counters off for this browser. The choice is kept in the
//   browser's own storage (one small entry, which is what makes the banner stay closed).
// - STRICT decides what happens before anyone has chosen: false counts until someone declines; true counts nothing
//   until someone accepts. Change it here if legal advice says so.
// - "Cookie settings" in the footer (a link to #cookies) opens the notice again.
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Analytics } from '@vercel/analytics/next';

export const STRICT = false;
const KEY = 'pj-cookies'; // 'yes' | 'no'
export function countingAllowed() {
  try { const v = window.localStorage.getItem(KEY); return v === 'yes' || (!STRICT && v !== 'no'); } catch (e) { return !STRICT; }
}

export default function Consent() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { if (!window.localStorage.getItem(KEY)) setOpen(true); } catch (e) {}
    const click = (e) => { const a = e.target && e.target.closest && e.target.closest('a[href="#cookies"]'); if (a) { e.preventDefault(); setOpen(true); } };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);
  const choose = (v) => { try { window.localStorage.setItem(KEY, v); } catch (e) {} setOpen(false); };
  const admin = path && path.startsWith('/admin');
  return (
    <>
      <Analytics beforeSend={(event) => (countingAllowed() ? event : null)} />
      {open && !admin ? (
        <section className="pj-cookies" role="region" aria-label="Cookies and privacy">
          <p className="pj-cookies-t">Cookies and privacy</p>
          <p className="pj-cookies-x">We use no advertising or tracking cookies. We count visits anonymously, without cookies, to improve the site. <a href="/privacy-policy">Privacy policy</a></p>
          <div className="pj-cookies-b">
            <button type="button" className="pj-cookies-yes" onClick={() => choose('yes')}>Accept</button>
            <button type="button" className="pj-cookies-no" onClick={() => choose('no')}>Decline</button>
          </div>
        </section>
      ) : null}
    </>
  );
}
