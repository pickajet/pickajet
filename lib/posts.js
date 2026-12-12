// Reads the posts in content/posts (written by the /keystatic dashboard) for the pages that show them.
import { createReader } from '@keystatic/core/reader';
import Markdoc from '@markdoc/markdoc';
import config, { CATEGORIES } from '../keystatic.config';

const reader = createReader(process.cwd(), config);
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
    date: e.date || '',
    kind: e.kind,
    caseStudy,
    category: e.category,
    label: caseStudy ? `Case study · ${SERVICE[e.service] || 'Charter'}` : CAT[e.category] || 'Article',
    cover: e.cover || DEFAULT_COVER,
    coverAlt: e.coverAlt || '',
    featured: !!e.featured,
  };
}

let cache;
async function published() {
  if (!cache) {
    const all = await reader.collections.posts.all();
    cache = all
      .filter((p) => p.entry.status === 'published')
      .map((p) => ({ slug: p.slug, entry: p.entry, card: card(p.slug, p.entry) }))
      .sort((a, b) => (b.card.date || '').localeCompare(a.card.date || ''));
  }
  return cache;
}

export async function getPostParams() {
  return (await published()).map((p) => ({ slug: p.slug }));
}

export async function getPostMeta(slug) {
  const p = (await published()).find((x) => x.slug === slug);
  if (!p) return { title: 'Insights | Pickajet' };
  return {
    title: `${p.card.title} | Pickajet`,
    description: p.card.summary,
    openGraph: { title: p.card.title, description: p.card.summary, images: [p.card.cover], type: 'article' },
  };
}

async function article(slug) {
  const posts = await published();
  const p = posts.find((x) => x.slug === slug);
  if (!p) return null;
  const { node } = await p.entry.body();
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
