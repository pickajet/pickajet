'use client';
// Components that fill the <pj-slot>s left in the converted designs (see SLOTS in scripts/convert.mjs).
import React, { useEffect, useMemo, useState } from 'react';
import Markdoc from '@markdoc/markdoc';

const NAVY = '#021932';
const MUTED = '#5E6A78';
const BODY = '#2F3D4D';
const LINE = '#C9CFD4';
const W = { maxWidth: 1240, margin: '0 auto' };

const Arrow = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
);

const fmtDate = (d) => {
  if (!d) return '';
  try { return new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return d; }
};

function Card({ p, large }) {
  return (
    <a href={p.href} className={'pj-pc' + (large ? ' pj-pc-lg' : '')}>
      <span className="pj-pc-img"><img src={p.cover} srcSet={p.coverSet || undefined} sizes={large ? '(max-width: 900px) 100vw, 60vw' : '(max-width: 900px) 100vw, 400px'} alt={p.coverAlt} loading="lazy" decoding="async" /></span>
      <span className="pj-pc-txt">
        <span className="pj-pc-label">{p.label}{p.date && !p.caseStudy ? <> · {fmtDate(p.date)}</> : null}</span>
        <span className="pj-pc-title">{p.title}</span>
        {p.summary ? <span className="pj-pc-sum">{p.summary}</span> : null}
        <span className="pj-pc-more">{p.caseStudy ? 'Read the case study' : 'Read the article'} <Arrow /></span>
      </span>
    </a>
  );
}

// Homepage: the three newest posts (featured ones first).
function Latest({ posts = [] }) {
  return (
    <section className="reveal" style={{ ...W, padding: '136px 40px 128px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
        <div>
          <p style={{ margin: '0 0 22px', display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#6B7684' }}><span aria-hidden="true" style={{ width: 7, height: 7, background: '#D4B668', display: 'inline-block' }} />Insights</p>
          <h2 style={{ margin: 0, fontSize: 50, lineHeight: 1.06, fontWeight: 400, letterSpacing: '-0.02em' }}>Resources<br /><span style={{ fontWeight: 300, color: 'rgba(2,25,50,0.42)' }}>from operational experience.</span></h2>
        </div>
        <a href="/insights" className="pj-allink">All insights<span aria-hidden="true" className="pj-circ" style={{ flex: 'none', width: 44, height: 44, borderRadius: '50%', border: `1px solid ${NAVY}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Arrow /></span></a>
      </div>
      <div className="pj-pgrid" style={{ marginTop: 56 }}>
        {posts.map((p) => <Card key={p.slug} p={p} />)}
      </div>
    </section>
  );
}

// Insights page: featured post, then every post with topic filters.
function Insights({ posts = [], categories = [] }) {
  const [filter, setFilter] = useState('all');
  const featured = posts.find((p) => p.featured) || posts[0];
  const filters = useMemo(() => {
    const has = (fn) => posts.some(fn);
    const list = [{ id: 'all', label: 'All', fn: () => true }];
    if (has((p) => p.caseStudy)) list.push({ id: 'case', label: 'Case studies', fn: (p) => p.caseStudy });
    for (const c of categories) {
      const fn = (p) => !p.caseStudy && p.category === c.value;
      if (has(fn)) list.push({ id: c.value, label: c.label, fn });
    }
    return list;
  }, [posts, categories]);
  const active = filters.find((f) => f.id === filter) || filters[0];
  const shown = posts.filter((p) => p !== featured || filter !== 'all').filter(active.fn);
  // "#case-studies" (the hero's Case studies box, and old links) opens the list filtered to case studies.
  useEffect(() => {
    const go = () => {
      if (window.location.hash !== '#case-studies') return;
      setFilter('case');
      requestAnimationFrame(() => document.getElementById('all')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);
  return (
    <>
      {featured ? (
        <section id="featured" className="reveal" style={{ ...W, padding: '96px 40px 0' }}>
          <p className="pj-eyebrow">Featured</p>
          <Card p={featured} large />
        </section>
      ) : null}
      <section id="all" style={{ ...W, padding: '96px 40px 120px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
          <h2 style={{ margin: 0, fontSize: 48, lineHeight: 1.1, fontWeight: 400, letterSpacing: '-0.02em' }}>All insights</h2>
          <p style={{ margin: 0, fontSize: 16, color: MUTED }}>{shown.length} {shown.length === 1 ? 'post' : 'posts'}</p>
        </div>
        <div role="tablist" aria-label="Filter by topic" className="pj-filters">
          {filters.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={f.id === active.id} onClick={() => setFilter(f.id)} className={'pj-chip' + (f.id === active.id ? ' on' : '')}>{f.label}</button>
          ))}
        </div>
        <div className="pj-pgrid" style={{ marginTop: 40 }}>
          {shown.map((p) => <Card key={p.slug} p={p} />)}
        </div>
      </section>
    </>
  );
}

// Article / case study page.
function Article({ post, content, related = [] }) {
  if (!post) return null;
  return (
    <>
      <section className="grain" style={{ backgroundColor: NAVY, color: '#FFFFFF' }}>
        <div style={{ ...W, padding: '64px 40px 72px' }}>
          <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.7)' }}><a href="/" style={{ color: 'inherit' }}>Home</a> / <a href="/insights" style={{ color: 'inherit' }}>Insights</a></p>
          <p style={{ margin: '48px 0 0', fontSize: 13, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)' }}>{post.label}</p>
          <h1 style={{ margin: '20px 0 0', maxWidth: 920, fontSize: 60, lineHeight: 1.06, fontWeight: 400, letterSpacing: '-0.025em' }}>{post.title}</h1>
          {post.summary ? <p style={{ margin: '28px 0 0', maxWidth: 720, fontSize: 20, lineHeight: 1.65, color: 'rgba(255,255,255,0.85)' }}>{post.summary}</p> : null}
          <p style={{ margin: '32px 0 0', fontSize: 15, color: 'rgba(255,255,255,0.65)' }}>{post.caseStudy ? '' : fmtDate(post.date) + ' · '}{post.minutes} min read</p>
        </div>
      </section>
      <div style={{ ...W, padding: '0 40px' }}>
        <div className="pj-art-cover"><img src={post.cover} srcSet={post.coverSet || undefined} sizes="(max-width: 1240px) 100vw, 1200px" alt={post.coverAlt} fetchPriority="high" /></div>
      </div>
      <article className="pj-prose">
        {Markdoc.renderers.react(content, React)}
        <p className="pj-back"><a href="/insights">← Back to Insights</a></p>
      </article>
      {related.length ? (
        <section style={{ borderTop: '1px solid #D9DDE0', background: '#F7F8F9' }}>
          <div style={{ ...W, padding: '96px 40px 112px' }}>
            <h2 style={{ margin: 0, fontSize: 40, lineHeight: 1.1, fontWeight: 400, letterSpacing: '-0.02em' }}>{post.caseStudy ? 'More case studies' : 'More to read'}</h2>
            <div className="pj-pgrid" style={{ marginTop: 40 }}>{related.map((p) => <Card key={p.slug} p={p} />)}</div>
          </div>
        </section>
      ) : null}
      <section className="grain" style={{ backgroundColor: NAVY, color: '#FFFFFF' }}>
        <div style={{ ...W, padding: '112px 40px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 40 }}>
          <div style={{ maxWidth: 720 }}>
            <h2 style={{ margin: 0, fontSize: 48, lineHeight: 1.1, fontWeight: 400, letterSpacing: '-0.02em' }}>{post.caseStudy && post.label.includes('Charter') ? 'Planning a flight?' : 'Have a decision in front of you?'}</h2>
            <p style={{ margin: '20px 0 0', fontSize: 19, lineHeight: 1.7, color: 'rgba(255,255,255,0.85)' }}>Tell us what you need. We reply within 24 hours.</p>
          </div>
          <a href={post.caseStudy && post.label.includes('Charter') ? '/charter' : '/contact'} className="pj-btn-light">{post.caseStudy && post.label.includes('Charter') ? 'Get a charter estimate' : 'Speak to an adviser'} <Arrow /></a>
        </div>
      </section>
    </>
  );
}

// Privacy policy, terms and regulatory disclosures.
function Legal({ title, updated, slug, content }) {
  if (!title) return null;
  const others = [['/terms-conditions', 'Terms & Conditions'], ['/privacy-policy', 'Privacy Policy'], ['/regulatory-disclosures', 'Regulatory Disclosures']].filter(([h]) => h !== '/' + slug);
  return (
    <>
      <section className="grain" style={{ backgroundColor: NAVY, color: '#FFFFFF' }}>
        <div style={{ ...W, padding: '64px 40px 72px' }}>
          <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.7)' }}><a href="/" style={{ color: 'inherit' }}>Home</a> / Legal</p>
          <h1 style={{ margin: '40px 0 0', fontSize: 56, lineHeight: 1.08, fontWeight: 400, letterSpacing: '-0.02em' }}>{title}</h1>
          {updated ? <p style={{ margin: '20px 0 0', fontSize: 15, color: 'rgba(255,255,255,0.7)' }}>Last updated: {updated}</p> : null}
        </div>
      </section>
      <article className="pj-prose pj-legal">
        {Markdoc.renderers.react(content, React)}
        <p className="pj-back">Also see: {others.map(([h, l], i) => <React.Fragment key={h}>{i ? ' · ' : ''}<a href={h}>{l}</a></React.Fragment>)}</p>
      </article>
    </>
  );
}

export const SLOT_COMPONENTS = { latest: Latest, insights: Insights, article: Article, legal: Legal };
