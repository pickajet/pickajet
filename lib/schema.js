// What a post and a legal page contain. Shared by the website and the dashboard at /admin.

export const CATEGORIES = [
  { label: 'Ownership & advisory', value: 'ownership-advisory' },
  { label: 'Charter guides', value: 'charter-guides' },
  { label: 'Destinations & travel', value: 'destinations' },
  { label: 'Safety & standards', value: 'safety-standards' },
  { label: 'News', value: 'news' },
];

export const SERVICES = [
  { label: 'Advisory', value: 'advisory' },
  { label: 'Owner Oversight', value: 'oversight' },
  { label: 'Charter', value: 'charter' },
];

export const STATUSES = [
  { label: 'Draft', value: 'draft' },
  { label: 'Scheduled', value: 'scheduled' },
  { label: 'Published', value: 'published' },
];

export const KINDS = [
  { label: 'Article', value: 'article' },
  { label: 'Case study', value: 'case-study' },
];

export const POST_DIR = 'content/posts';
export const LEGAL_DIR = 'content/legal';
export const IMAGE_DIR = 'public/images/insights';
export const IMAGE_URL = '/images/insights';

// A post shows on the website when it is published, or scheduled for a time that has passed.
export function isLive(data, now = new Date()) {
  if (!data) return false;
  if (data.status === 'published') return true;
  if (data.status === 'scheduled' && data.publishAt) return new Date(data.publishAt) <= now;
  return false;
}

export function slugify(text) {
  return String(text || '')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 90).replace(/-+$/g, '');
}

// Default values for a new post, and the order fields are written in the file.
export const POST_FIELDS = ['title', 'status', 'publishAt', 'kind', 'service', 'category', 'date', 'featured', 'summary', 'seoTitle', 'cover', 'coverAlt'];
export function newPost() {
  return { title: '', status: 'draft', publishAt: '', kind: 'article', service: 'charter', category: 'charter-guides', date: new Date().toISOString().slice(0, 10), featured: false, summary: '', seoTitle: '', cover: '', coverAlt: '' };
}
export const LEGAL_FIELDS = ['title', 'updated', 'summary'];
