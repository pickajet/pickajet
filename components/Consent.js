"use client";
// The cookie and privacy notice, and the visitor's choice.
// - Two kinds of counting. The site's own counter (components/Track.js) and Vercel Analytics are anonymous and set no
//   cookies. Google Analytics does set cookies and sends data to Google, so it only ever loads after "Accept".
// - "Accept" turns everything on; "Decline" turns everything off for this browser. Before anyone has chosen, only the
//   cookieless counting runs (see STRICT) and Google Analytics stays off. The choice is kept in the browser's own
//   storage (one small entry, which is what makes the banner stay closed).
// - STRICT decides the cookieless counting before a choice: false counts until someone declines; true counts nothing
//   until someone accepts. Change it here if legal advice says so. It never switches Google Analytics on.
// - Google Analytics is also left off in the dashboard, on a device marked "do not count" there, for browsers asking
//   not to be tracked, and on any address that is not pickajet.com (previews, localhost).
// - "Cookie settings" in the footer (a link to #cookies) opens the notice again.
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Analytics } from '@vercel/analytics/next';

export const STRICT = false;
// 'all' = accepted, Google Analytics included | 'no' = declined | 'yes' = accepted before Google Analytics was added,
// when the notice promised no cookies: that still allows the cookieless counting, and the notice asks once more.
const KEY = 'pj-cookies';
const read = () => { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } };
export function countingAllowed() {
  const v = read();
  return v === 'all' || v === 'yes' || (!STRICT && v !== 'no');
}

// Google Analytics (GA4). The measurement ID is public; set NEXT_PUBLIC_GA_ID in Vercel to change it.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-B83Y4GZ37M';
function gaAllowed(path) {
  try {
    if (!GA_ID || read() !== 'all') return false;
    if (path && path.startsWith('/admin')) return false;
    if (window.localStorage.getItem('pj-no-track') === '1') return false;
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return false;
    return /(^|\.)pickajet\.com$/.test(window.location.hostname) || !!window.__pjGATest;
  } catch (e) { return false; }
}
function gaStart() {
  if (window.__pjGA) { window['ga-disable-' + GA_ID] = false; return; }
  window.__pjGA = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  // Measurement only: nothing is shared for advertising.
  window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
  document.head.appendChild(s);
}
function gaStop() {
  try {
    window['ga-disable-' + GA_ID] = true;
    const host = window.location.hostname.replace(/^www\./, '');
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
      for (const d of ['', '; domain=' + host, '; domain=.' + host]) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
    });
  } catch (e) {}
}

export default function Consent() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const v = read();
    if (!v || v === 'yes') setOpen(true);
    const click = (e) => { const a = e.target && e.target.closest && e.target.closest('a[href="#cookies"]'); if (a) { e.preventDefault(); setOpen(true); } };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);
  const admin = path && path.startsWith('/admin');
  useEffect(() => { if (gaAllowed(path)) gaStart(); }, [path]);
  const choose = (v) => {
    try { window.localStorage.setItem(KEY, v); } catch (e) {}
    setOpen(false);
    if (v === 'all' && gaAllowed(path)) gaStart(); else if (v === 'no') gaStop();
  };
  return (
    <>
      <Analytics beforeSend={(event) => (countingAllowed() ? event : null)} />
      {open && !admin ? (
        <section className="pj-cookies" role="region" aria-label="Cookies and privacy">
          <p className="pj-cookies-t">Cookies and privacy</p>
          <p className="pj-cookies-x">If you accept, we use Google Analytics cookies to see how the site is used. We use no advertising cookies. If you decline, no cookies are set and your visits are not counted. <a href="/privacy-policy">Privacy policy</a></p>
          <div className="pj-cookies-b">
            <button type="button" className="pj-cookies-yes" onClick={() => choose('all')}>Accept</button>
            <button type="button" className="pj-cookies-no" onClick={() => choose('no')}>Decline</button>
          </div>
        </section>
      ) : null}
    </>
  );
}
