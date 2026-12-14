'use client';
import { useEffect, useMemo, useState } from 'react';
import { Icon, useData, Loading, ErrorNote, StatusBadge, fmtDate, displayUrl } from './ui';
import { CATEGORIES } from '../../lib/schema.js';

const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));

export default function PostsList() {
  const { data, error, loading, reload } = useData('/api/admin/posts');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState('all');
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get('status')) setStatus(p.get('status'));
    if (p.get('kind')) setKind(p.get('kind'));
  }, []);

  const posts = data?.posts || [];
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    let list = posts.filter((p) => {
      if (kind !== 'all' && (p.data.kind || 'article') !== kind) return false;
      if (status === 'live' && !p.live) return false;
      if (['draft', 'scheduled'].includes(status) && (p.data.status !== status || p.live)) return false;
      if (status === 'issues' && !p.seo.errors && p.seo.warns < 2) return false;
      if (cat !== 'all' && p.data.category !== cat) return false;
      const hay = `${p.data.title} ${p.data.summary} ${p.slug}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    if (sort === 'oldest') list = [...list].reverse();
    if (sort === 'title') list = [...list].sort((a, b) => a.data.title.localeCompare(b.data.title));
    return list;
  }, [posts, q, kind, status, cat, sort]);

  const counts = {
    all: posts.length,
    live: posts.filter((p) => p.live).length,
    draft: posts.filter((p) => p.data.status === 'draft').length,
    scheduled: posts.filter((p) => p.data.status === 'scheduled' && !p.live).length,
    issues: posts.filter((p) => p.seo.errors || p.seo.warns >= 2).length,
  };

  return (
    <div className="pa-page">
      <div className="pa-head">
        <div><h1>Articles &amp; case studies</h1><p>{counts.live} live on the website, {counts.draft} drafts{counts.scheduled ? `, ${counts.scheduled} scheduled` : ''}.</p></div>
        <div className="pa-actions">
          <a className="pa-btn ghost" href="/admin/posts/new?kind=case-study"><Icon name="plus" />New case study</a>
          <a className="pa-btn" href="/admin/posts/new"><Icon name="plus" />New article</a>
        </div>
      </div>

      <div className="pa-toolbar">
        <div className="pa-seg" role="group" aria-label="Status">
          {[['all', 'All'], ['live', 'Live'], ['draft', 'Drafts'], ['scheduled', 'Scheduled'], ['issues', 'Needs attention']].map(([v, l]) => (
            <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(v)}>{l} <span className="pa-muted" style={{ opacity: status === v ? 0.8 : 1, color: status === v ? '#fff' : undefined }}>{counts[v]}</span></button>
          ))}
        </div>
      </div>
      <div className="pa-toolbar">
        <label className="pa-search"><Icon name="search" /><input className="pa-input" type="search" placeholder="Search titles and summaries" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search posts" /></label>
        <select className="pa-select" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type">
          <option value="all">All types</option><option value="article">Articles</option><option value="case-study">Case studies</option>
        </select>
        <select className="pa-select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Topic">
          <option value="all">All topics</option>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select className="pa-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option>
        </select>
      </div>

      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {loading && !data ? <Loading rows={8} /> : null}
      {data ? (
        <div className="pa-card" style={{ overflow: 'hidden' }}>
          {shown.length ? (
            <table className="pa-table">
              <thead><tr><th>Title</th><th>Status</th><th className="pa-hide-m">Type</th><th className="pa-hide-m">Date</th><th className="pa-hide-m">Checks</th></tr></thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.slug} onClick={() => { window.location.href = `/admin/posts/${p.slug}`; }}>
                    <td>
                      <div className="pa-title-cell">
                        {p.data.cover ? <img className="pa-thumb" src={displayUrl(p.data.cover)} alt="" loading="lazy" /> : <span className="pa-thumb" />}
                        <div style={{ minWidth: 0 }}>
                          <a className="pa-t" href={`/admin/posts/${p.slug}`} onClick={(e) => e.stopPropagation()} style={{ textDecoration: 'none' }}>{p.data.featured ? <Icon name="star" size={14} style={{ color: '#B8962E', marginRight: 6, verticalAlign: '-2px' }} /> : null}{p.data.title || 'Untitled'}</a>
                          <div className="pa-sub">{p.data.kind === 'case-study' ? 'Case study' : CAT[p.data.category] || 'Article'} · {p.words} words</div>
                        </div>
                      </div>
                    </td>
                    <td><StatusBadge data={p.data} live={p.live} /></td>
                    <td className="pa-hide-m pa-muted">{p.data.kind === 'case-study' ? 'Case study' : 'Article'}</td>
                    <td className="pa-hide-m pa-muted pa-nowrap">{p.data.status === 'scheduled' ? fmtDate(p.data.publishAt, true) : fmtDate(p.data.date)}</td>
                    <td className="pa-hide-m">{p.seo.errors ? <span className="pa-badge bad">{p.seo.errors} to fix</span> : p.seo.warns ? <span className="pa-badge warn" title={p.issues.join('\n')}>{p.seo.warns} tip{p.seo.warns > 1 ? 's' : ''}</span> : <span className="pa-badge ok">Good</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="pa-empty"><b>Nothing matches</b>Try a different search or filter.</div>}
        </div>
      ) : null}
    </div>
  );
}
