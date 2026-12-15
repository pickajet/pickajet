// The dashboard's Destinations page: which destinations show on the charter page, and their photos.
// Everything is kept in content/destinations.json; a new photo is saved under public/images/destinations.
import { admin, json, fail } from '../../../../lib/admin/api.js';
export const dynamic = 'force-dynamic';
const FILE = 'content/destinations.json';
const SHOW = ['card', 'list', 'hidden'];

async function load(store) {
  const f = await store.readFile(FILE);
  if (!f) throw Object.assign(new Error('The destinations list could not be found.'), { status: 404 });
  return JSON.parse(f.text);
}

export const GET = admin(async (req, { store }) => json({ items: await load(store) }));

// body: { items: [{ slug, show, blurb, photo }], photos: [{ slug, base64, ext }] }
export const PUT = admin(async (req, { store, session }) => {
  const b = await req.json().catch(() => ({}));
  const list = await load(store);
  const want = new Map((Array.isArray(b.items) ? b.items : []).map((x) => [String(x.slug), x]));
  const uploads = new Map((Array.isArray(b.photos) ? b.photos : []).slice(0, 20).map((p) => [String(p.slug), p]));
  const files = []; const deletes = []; let changed = 0;
  for (const d of list) {
    const w = want.get(d.slug); const up = uploads.get(d.slug);
    if (w) {
      if (SHOW.includes(w.show) && w.show !== d.show) { d.show = w.show; changed++; }
      const blurb = String(w.blurb == null ? d.blurb : w.blurb).replace(/\s+/g, ' ').trim().slice(0, 160);
      if (blurb && blurb !== d.blurb) { d.blurb = blurb; changed++; }
      if (w.photo === '' && d.photo && !up) { deletes.push('public' + d.photo); d.photo = ''; changed++; } // back to the original picture
    }
    if (up) {
      const ext = String(up.ext || 'jpg').toLowerCase();
      if (!/^(jpg|png|webp)$/.test(ext) || !/^[A-Za-z0-9+/=]+$/.test(String(up.base64 || '')) || up.base64.length > 6_000_000) return fail(`The photo for ${d.name} could not be read. Try a JPG under 4 MB.`, 400);
      if (d.photo) deletes.push('public' + d.photo);
      d.photo = `/images/destinations/${d.slug}-${Date.now().toString(36)}.${ext}`;
      files.push({ path: 'public' + d.photo, base64: up.base64 }); changed++;
    }
  }
  if (!changed) return json({ items: list, sha: '' });
  if (!list.some((d) => d.show !== 'hidden')) return fail('At least one destination has to show.', 400);
  files.push({ path: FILE, content: JSON.stringify(list, null, 1) + '\n' });
  const { sha } = await store.commit({ message: `Update destinations\n\nSaved by ${session.name || session.login} in the Pickajet dashboard.`, files, deletes: deletes.filter((p) => /^public\/images\/destinations\/[\w.~-]+$/.test(p)) });
  return json({ items: list, sha });
});
