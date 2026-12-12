'use client';
// Phone menu: a button in the slim top bar opens a full-screen menu. Hidden above 900px wide.
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/advisory', label: 'Advisory', note: 'Owning, buying and AOC in Malta' },
  { href: '/owner-oversight', label: 'Owner Oversight', note: 'For aircraft already flying' },
  { href: '/charter', label: 'Charter', note: 'Instant flight estimate' },
  { href: '/insights', label: 'Insights', note: 'Articles and case studies' },
  { href: '/about', label: 'About', note: 'Andrea Cini and the team' },
];

export default function MobileMenu() {
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  if (path.startsWith('/keystatic')) return null;
  const isCurrent = (href) => path === href || path.startsWith(href + '/');

  return (
    <>
      <button type="button" className="pj-mm-btn" aria-label="Open menu" aria-expanded={open} aria-controls="pj-mm" onClick={() => setOpen(true)}>
        <span aria-hidden="true" /><span aria-hidden="true" />
      </button>
      <div id="pj-mm" className={'pj-mm grain' + (open ? ' open' : '')} role="dialog" aria-modal="true" aria-label="Menu" hidden={!open}>
        <div className="pj-mm-top">
          <a href="/" className="pj-mm-logo" onClick={() => setOpen(false)}>Pickajet</a>
          <button type="button" ref={closeRef} className="pj-mm-close" aria-label="Close menu" onClick={() => setOpen(false)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <nav aria-label="Main" className="pj-mm-nav">
          {LINKS.map((l, i) => (
            <a key={l.href} href={l.href} aria-current={isCurrent(l.href) ? 'page' : undefined} style={{ animationDelay: `${60 + i * 45}ms` }}>
              <span className="pj-mm-label">{l.label}</span>
              <span className="pj-mm-note">{l.note}</span>
            </a>
          ))}
        </nav>
        <div className="pj-mm-foot">
          <a href="/contact" className="pj-mm-cta">Speak to an adviser</a>
          <div className="pj-mm-contact">
            <a href="https://wa.me/35679001629" target="_blank" rel="noopener">WhatsApp</a>
            <a href="tel:+35679001629">Call</a>
            <a href="mailto:advisory@pickajet.com">Email</a>
          </div>
        </div>
      </div>
    </>
  );
}
