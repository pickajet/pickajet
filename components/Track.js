"use client";
// Tells the site's own counter about page views and a few clicks (see lib/admin/analytics.js). No cookies.
// Nothing is sent from the dashboard, from a device marked "do not count" there, or from a browser asking not to be tracked.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

let first = true;
function send(data) {
  try {
    if (window.localStorage && window.localStorage.getItem('pj-no-track') === '1') return;
  } catch (e) {}
  try {
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
    if (navigator.webdriver && !window.__pjCount) return;
    const body = JSON.stringify(data);
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/t', new Blob([body], { type: 'application/json' })))) fetch('/api/t', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
  } catch (e) {}
}

export default function Track() {
  const path = usePathname();
  useEffect(() => {
    if (!path || path.startsWith('/admin')) return;
    const d = { p: path };
    if (first) {
      first = false;
      let inside = false; try { inside = !!document.referrer && new URL(document.referrer).host === window.location.host; } catch (e) {}
      if (!inside) { d.first = 1; d.r = document.referrer || ''; }
      if (d.first) { try { const q = new URLSearchParams(window.location.search); d.s = q.get('utm_source') || (q.get('gclid') ? 'google-ads' : ''); } catch (e) {} }
    }
    send(d);
  }, [path]);
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || window.location.pathname.startsWith('/admin')) return;
      const h = a.getAttribute('href') || '';
      const ev = /wa\.me|whatsapp/i.test(h) ? 'whatsapp' : h.startsWith('tel:') ? 'call' : h.startsWith('mailto:') ? 'email' : a.closest('.pj-cta') ? 'article_cta' : '';
      if (ev) send({ p: window.location.pathname, e: ev });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
