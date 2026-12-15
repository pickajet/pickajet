'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Icon, UIProvider } from './ui';

const NAV = [
  { href: '/admin', label: 'Overview', icon: 'home', exact: true },
  { href: '/admin/posts', label: 'Articles & case studies', icon: 'posts' },
  { href: '/admin/leads', label: 'Leads', icon: 'leads', count: true },
  { href: '/admin/analytics', label: 'Analytics', icon: 'chart' },
  { href: '/admin/destinations', label: 'Destinations', icon: 'image' },
  { href: '/admin/pages', label: 'Legal pages', icon: 'pages' },
  { href: '/admin/settings', label: 'Settings', icon: 'settings' },
];

export default function Shell({ user, children }) {
  const path = usePathname() || '/admin';
  const [open, setOpen] = useState(false);
  const [newLeads, setNewLeads] = useState(0);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { try { if (window.localStorage.getItem('pj-no-track') === null) window.localStorage.setItem('pj-no-track', '1'); } catch (e) {} }, []);
  useEffect(() => {
    if (!user.leads) return undefined;
    let stop = false;
    const load = () => fetch('/api/admin/leads?summary=1', { cache: 'no-store' }).then((r) => r.json()).then((d) => { if (!stop) setNewLeads(d.newCount || 0); }).catch(() => {});
    load(); const t = setInterval(load, 60000);
    return () => { stop = true; clearInterval(t); };
  }, [path, user.leads]);
  const current = (n) => (n.exact ? path === n.href : path === n.href || path.startsWith(n.href + '/'));
  const initials = (user.name || user.login || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <UIProvider>
      <div className={'pa-app' + (open ? ' nav-open' : '')}>
        <aside className="pa-side" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <a className="pa-brand" href="/admin"><b>Pickajet</b><span>Dashboard</span></a>
          <nav className="pa-nav" aria-label="Dashboard">
            {NAV.filter((n) => user.leads || n.href !== '/admin/leads').map((n) => (
              <a key={n.href} href={n.href} aria-current={current(n) ? 'page' : undefined}>
                <Icon name={n.icon} />{n.label}
                {n.count && newLeads > 0 ? <span className="pa-count" aria-label={`${newLeads} new`}>{newLeads}</span> : null}
              </a>
            ))}
          </nav>
          <div className="pa-side-foot">
            <div className="pa-user">
              {user.avatar ? <img src={user.avatar} alt="" /> : <span className="pa-avatar">{initials}</span>}
              <div><strong>{user.name}</strong><small>{user.local ? 'Local mode' : `@${user.login}`}</small></div>
            </div>
            <div className="pa-side-links">
              <a href="/" target="_blank" rel="noopener">View site</a>
              {user.local ? null : <form action="/api/admin/auth/logout" method="post" style={{ flex: 1, display: 'flex' }}><button type="submit" style={{ flex: 1 }}>Sign out</button></form>}
            </div>
          </div>
        </aside>
        <div className="pa-main">
          <div className="pa-top">
            <b>Pickajet</b>
            <button type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" /></button>
          </div>
          {children}
        </div>
      </div>
    </UIProvider>
  );
}
