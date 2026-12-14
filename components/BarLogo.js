'use client';
// Desktop only. The top menu scrolls away; when the "On this page" bar reaches the top and sticks, the
// Pickajet wordmark drops into the bar's left end (where it sat in the menu) and the links glide right.
// Scrolling back up reverses it. Styles: .pj-barlogo in app/globals.css.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function BarLogo() {
  const path = usePathname() || '/';

  useEffect(() => {
    if (path.startsWith('/admin')) return undefined;
    const nav = document.querySelector('nav.pj-nav');
    if (!nav || !nav.parentNode) return undefined;

    // The wordmark and divider live inside the bar but outside the part React draws, so re-renders leave them alone.
    const logo = document.createElement('a');
    logo.href = '/';
    logo.className = 'pj-barlogo';
    logo.textContent = 'Pickajet';
    logo.setAttribute('aria-label', 'Pickajet home');
    logo.tabIndex = -1; // only visible while stuck; the main menu's logo is the keyboard route home
    const rule = document.createElement('span');
    rule.className = 'pj-barrule';
    rule.setAttribute('aria-hidden', 'true');
    nav.appendChild(logo);
    nav.appendChild(rule);

    // Room the links make for the wordmark: its width + the gap and divider either side.
    const measure = () => document.documentElement.style.setProperty('--pj-barlogo-w', `${Math.ceil(logo.getBoundingClientRect().width)}px`);
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure).catch(() => {});

    // A marker just above the bar: once it has scrolled past the top, the bar is stuck.
    const marker = document.createElement('div');
    marker.className = 'pj-barmark';
    marker.setAttribute('aria-hidden', 'true');
    nav.parentNode.insertBefore(marker, nav);
    const root = document.documentElement;
    const set = (stuck) => root.classList.toggle('pj-bar-stuck', stuck);
    let io = null;
    try {
      io = new IntersectionObserver(([e]) => set(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
      io.observe(marker);
    } catch { /* very old browsers: the bar simply works without the wordmark */ }
    window.addEventListener('resize', measure);

    return () => {
      if (io) io.disconnect();
      window.removeEventListener('resize', measure);
      root.classList.remove('pj-bar-stuck');
      logo.remove(); rule.remove(); marker.remove();
    };
  }, [path]);

  return null;
}
