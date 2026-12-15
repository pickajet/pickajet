// Reads the posts in content/posts (written by the dashboard at /admin) for the pages that show them.
import Markdoc from '@markdoc/markdoc';
import { CATEGORIES, POST_DIR, isLive } from './schema.js';
import { parseEntry } from './content.js';
import { SITE_URL, SITE_NAME } from './pageMeta';
import fs from 'node:fs';
import path from 'node:path';

const IMAGES = (() => { try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'generated', 'images.json'), 'utf8')); } catch { return {}; } })();


// Every post file on disk, with its front matter parsed. The body is parsed on demand.
export function readAllPosts() {
  const dir = path.join(process.cwd(), 'content', 'posts');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.mdoc')).map((f) => {
    const { data, body } = parseEntry(fs.readFileSync(path.join(dir, f), 'utf8'));
    return { slug: f.slice(0, -5), entry: data, body };
  });
}
const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));
const SERVICE = { advisory: 'Advisory', oversight: 'Owner Oversight', charter: 'Charter' };
const DEFAULT_COVER = '/assets/1cc8fb74afe987d09ff1b80a0fa7f1e2.jpg';

function words(nodeText) { return nodeText.split(/\s+/).filter(Boolean).length; }
function textOf(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  if (node.children) return textOf(node.children);
  if (node.attributes && typeof node.attributes.content === 'string') return node.attributes.content;
  return '';
}

function card(slug, e) {
  const caseStudy = e.kind === 'case-study';
  return {
    slug,
    href: `/insights/${slug}`,
    title: e.title,
    summary: e.summary || '',
    date: (e.status === 'scheduled' && e.publishAt ? String(e.publishAt).slice(0, 10) : e.date) || '',
    kind: e.kind,
    caseStudy,
    category: e.category,
    service: e.service || 'charter',
    label: caseStudy ? `Case study · ${SERVICE[e.service] || 'Charter'}` : CAT[e.category] || 'Article',
    cover: e.cover || DEFAULT_COVER,
    coverSet: (IMAGES[e.cover || DEFAULT_COVER] || {}).srcSet || '',
    coverAlt: e.coverAlt || e.title || '',
    featured: !!e.featured,
  };
}

let cache;
async function published() {
  if (!cache) {
    const now = new Date();
    cache = readAllPosts()
      .filter((p) => isLive(p.entry, now))
      .map((p) => ({ slug: p.slug, entry: p.entry, body: p.body, card: card(p.slug, p.entry) }))
      .sort((a, b) => (b.card.date || '').localeCompare(a.card.date || ''));
  }
  return cache;
}

export async function getPostParams() {
  return (await published()).map((p) => ({ slug: p.slug }));
}

// Search results show about 160 characters of a description; a longer summary is cut at the last whole sentence or word.
export function clip(t, max = 158) {
  t = String(t || '').trim(); if (t.length <= max) return t;
  const cut = t.slice(0, max); const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > 90 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '') + '…';
}

export async function getPostMeta(slug) {
  const p = (await published()).find((x) => x.slug === slug);
  if (!p) return { title: 'Insights | Pickajet' };
  return {
    title: { absolute: ((t) => (t.length > 49 ? t : `${t} | Pickajet`))(p.entry.seoTitle || p.card.title) },
    description: clip(p.card.summary),
    alternates: { canonical: p.card.href },
    openGraph: { title: p.card.title, description: clip(p.card.summary), url: p.card.href, images: [p.card.cover], type: 'article', publishedTime: p.card.date || undefined },
  };
}

// Structured data so search engines understand the post and where it sits on the site.
export async function getPostJsonLd(slug) {
  const p = (await published()).find((x) => x.slug === slug);
  if (!p) return null;
  const url = SITE_URL + p.card.href;
  return [
    {
      '@context': 'https://schema.org',
      '@type': p.card.caseStudy ? 'Article' : 'BlogPosting',
      headline: p.card.title,
      description: p.card.summary,
      image: [SITE_URL + p.card.cover],
      ...(p.card.caseStudy ? {} : { datePublished: p.card.date }),
      author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
      mainEntityOfPage: url,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' },
        { '@type': 'ListItem', position: 2, name: 'Insights', item: SITE_URL + '/insights' },
        { '@type': 'ListItem', position: 3, name: p.card.title, item: url },
      ],
    },
  ];
}

export async function getAllPostCards() {
  return (await published()).map((p) => p.card);
}

async function article(slug) {
  const posts = await published();
  const p = posts.find((x) => x.slug === slug);
  if (!p) return null;
  const node = Markdoc.parse(p.body);
  const content = JSON.parse(JSON.stringify(Markdoc.transform(node)));
  const minutes = Math.max(1, Math.round(words(textOf(content)) / 220));
  const related = posts.filter((x) => x.slug !== slug && x.card.kind === p.card.kind).slice(0, 3).map((x) => x.card);
  return { post: { ...p.card, minutes }, content, related };
}

// Data for each <pj-slot> on a page, keyed by slot name.
export async function getSlotData(names, slug) {
  const posts = await published();
  const cards = posts.map((p) => p.card);
  const out = {};
  for (const n of names) {
    if (n === 'latest') out.latest = { posts: [...cards.filter((c) => c.featured), ...cards.filter((c) => !c.featured)].slice(0, 3) };
    if (n === 'insights') out.insights = { posts: cards, categories: CATEGORIES };
    if (n === 'article') out.article = await article(slug);
  }
  return out;
}
