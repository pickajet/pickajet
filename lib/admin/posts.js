// Creating, editing and deleting posts and legal pages from the dashboard.
import crypto from 'node:crypto';
import { POST_DIR, LEGAL_DIR, IMAGE_DIR, IMAGE_URL, STATUSES, KINDS, CATEGORIES, SERVICES, isLive, newPost } from '../schema.js';
import { parseEntry, serializePost, serializeLegal } from '../content.js';
import { checkPost, wordCount, score } from '../seo.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REDIRECTS = 'content/redirects.json';
const err = (m, s = 400) => Object.assign(new Error(m), { status: s });
const pick = (v, list, d) => (list.some((x) => x.value === v) ? v : d);

export async function listPosts(store) {
  const files = await store.listDir(POST_DIR);
  const now = new Date();
  return files.filter((f) => f.name.endsWith('.mdoc')).map((f) => {
    const slug = f.name.slice(0, -5);
    const { data, body } = parseEntry(f.text);
    const checks = checkPost({ slug, data, body });
    return { slug, data, live: isLive(data, now), words: wordCount(body), seo: score(checks), issues: checks.filter((c) => c.level !== 'ok').map((c) => c.label) };
  }).sort((a, b) => String(b.data.publishAt || b.data.date || '').localeCompare(String(a.data.publishAt || a.data.date || '')));
}

export async function getPost(store, slug) {
  if (!SLUG.test(slug)) return null;
  const f = await store.readFile(`${POST_DIR}/${slug}.mdoc`);
  if (!f) return null;
  const { data, body } = parseEntry(f.text);
  return { slug, data: { ...newPost(), ...data }, body, sha: f.sha, live: isLive(data) };
}

function clean(data) {
  const d = { ...newPost(), ...data };
  d.title = String(d.title || '').trim();
  if (!d.title) throw err('Add a title before saving.');
  d.status = pick(d.status, STATUSES, 'draft');
  d.kind = pick(d.kind, KINDS, 'article');
  d.service = pick(d.service, SERVICES, 'charter');
  d.category = pick(d.category, CATEGORIES, 'charter-guides');
  d.featured = !!d.featured;
  d.summary = String(d.summary || '').trim().slice(0, 400);
  d.seoTitle = String(d.seoTitle || '').trim().slice(0, 120);
  d.coverAlt = String(d.coverAlt || '').trim().slice(0, 300);
  d.date = /^\d{4}-\d{2}-\d{2}$/.test(d.date || '') ? d.date : new Date().toISOString().slice(0, 10);
  if (d.status === 'scheduled') {
    const t = Date.parse(d.publishAt);
    if (!t) throw err('Choose a date and time to publish.');
    d.publishAt = new Date(t).toISOString();
    d.date = d.publishAt.slice(0, 10);
  } else d.publishAt = '';
  if (d.cover && !/^(\/(images|assets)\/|pending:[\w-]{4,40}$)/.test(d.cover)) throw err('The cover photo address is not valid.');
  return d;
}

// Photos added in the editor arrive as { token, base64, ext } and are referenced in the post as "pending:<token>".
function placeImages(slug, images, data, body) {
  const files = [];
  let b = body;
  const d = { ...data };
  for (const img of images || []) {
    if (!/^[\w-]{4,40}$/.test(img.token || '') || !img.base64) continue;
    const ext = ['jpg', 'png', 'webp', 'gif'].includes(img.ext) ? img.ext : 'jpg';
    const hash = crypto.createHash('sha1').update(img.base64).digest('hex').slice(0, 8);
    const name = `${slug.slice(0, 60)}-${hash}.${ext}`;
    const url = `${IMAGE_URL}/${name}`;
    if (Buffer.byteLength(img.base64, 'base64') > 6 * 1024 * 1024) throw err('A photo is larger than 6 MB.');
    files.push({ path: `${IMAGE_DIR}/${name}`, base64: img.base64 });
    b = b.split(`pending:${img.token}`).join(url);
    if (d.cover === `pending:${img.token}`) d.cover = url;
  }
  if (/pending:[\w-]+/.test(b) || String(d.cover || '').startsWith('pending:')) throw err('A photo did not upload. Add it again and save.');
  return { files, body: b, data: d };
}

async function redirectsWith(store, add) {
  const f = await store.readFile(REDIRECTS);
  let list = [];
  try { list = f ? JSON.parse(f.text) : []; } catch { list = []; }
  for (const r of add) {
    for (const x of list) if (x.destination === r.source) x.destination = r.destination; // keep chains short
    list = list.filter((x) => x.source !== r.source && x.source !== r.destination);
    list.push(r);
  }
  return { path: REDIRECTS, content: JSON.stringify(list, null, 1) + '\n' };
}

export async function savePost(store, { slug, newSlug, data, body, images, user, create }) {
  const target = (newSlug || slug || '').trim();
  if (!SLUG.test(target)) throw err('The web address can only use lowercase letters, numbers and hyphens.');
  const old = slug && !create ? await getPost(store, slug) : null;
  if (create || target !== slug) {
    if (await store.exists(`${POST_DIR}/${target}.mdoc`)) throw err('Another post already uses this web address.', 409);
  }
  if (!create && slug && !old) throw err('This post no longer exists. It may have been deleted.', 404);
  const placed = placeImages(target, images, clean(data), String(body || ''));
  const files = [...placed.files, { path: `${POST_DIR}/${target}.mdoc`, content: serializePost(placed.data, placed.body) }];
  const deletes = [];
  if (old && target !== slug) {
    deletes.push(`${POST_DIR}/${slug}.mdoc`);
    if (old.live) files.push(await redirectsWith(store, [{ source: `/insights/${slug}`, destination: `/insights/${target}`, permanent: true }]));
  }
  const what = placed.data.kind === 'case-study' ? 'case study' : 'article';
  const verb = create ? 'Add' : 'Update';
  const state = { published: 'published', draft: 'draft', scheduled: `scheduled for ${placed.data.publishAt.slice(0, 16).replace('T', ' ')} UTC` }[placed.data.status];
  const { sha } = await store.commit({ message: `${verb} ${what}: ${placed.data.title} (${state})\n\nSaved by ${user} in the Pickajet dashboard.`, files, deletes });
  return { slug: target, sha, data: placed.data, body: placed.body };
}

export async function deletePost(store, slug, user) {
  const old = await getPost(store, slug);
  if (!old) throw err('This post no longer exists.', 404);
  const files = old.live ? [await redirectsWith(store, [{ source: `/insights/${slug}`, destination: '/insights', permanent: true }])] : [];
  // Photos the dashboard uploaded for this post (named <slug>-<hash>.ext) go with it. Imported photos are left alone.
  const own = new RegExp(`^${IMAGE_URL}/${slug}-[0-9a-f]{8}\\.(?:jpe?g|png|webp)$`);
  const used = [old.data.cover, ...[...String(old.body || '').matchAll(/\]\((\/images\/insights\/[^)\s]+)\)/g)].map((m) => m[1])].filter((u) => u && own.test(u));
  const photos = [];
  for (const u of new Set(used)) { const p = `public${u}`; if (await store.exists(p)) photos.push(p); }
  const { sha } = await store.commit({ message: `Delete post: ${old.data.title}\n\nDeleted by ${user} in the Pickajet dashboard.`, files, deletes: [`${POST_DIR}/${slug}.mdoc`, ...photos] });
  return { sha };
}

// Legal pages: privacy policy, terms and regulatory disclosures.
export async function listLegal(store) {
  const files = await store.listDir(LEGAL_DIR);
  return files.filter((f) => f.name.endsWith('.mdoc')).map((f) => ({ slug: f.name.slice(0, -5), data: parseEntry(f.text).data }));
}

export async function getLegal(store, slug) {
  if (!SLUG.test(slug)) return null;
  const f = await store.readFile(`${LEGAL_DIR}/${slug}.mdoc`);
  if (!f) return null;
  const { data, body } = parseEntry(f.text);
  return { slug, data, body };
}

export async function saveLegal(store, slug, { data, body, user }) {
  if (!SLUG.test(slug) || !(await store.exists(`${LEGAL_DIR}/${slug}.mdoc`))) throw err('This page does not exist.', 404);
  const d = { title: String(data.title || '').trim(), updated: String(data.updated || '').trim(), summary: String(data.summary || '').trim() };
  if (!d.title) throw err('Add a title.');
  const { sha } = await store.commit({ message: `Update ${d.title}\n\nSaved by ${user} in the Pickajet dashboard.`, files: [{ path: `${LEGAL_DIR}/${slug}.mdoc`, content: serializeLegal(d, body) }] });
  return { sha };
}
