// Reads the legal pages in content/legal (editable in the dashboard at /admin, under Pages).
import Markdoc from '@markdoc/markdoc';
import fs from 'node:fs';
import path from 'node:path';
import { LEGAL_DIR } from './schema.js';
import { parseEntry } from './content.js';

function dir() { return path.join(process.cwd(), 'content', 'legal'); }
function read(slug) {
  const f = path.join(dir(), `${slug}.mdoc`);
  if (!/^[a-z0-9-]+$/.test(slug) || !fs.existsSync(f)) return null;
  return parseEntry(fs.readFileSync(f, 'utf8'));
}

export async function getLegalParams() {
  if (!fs.existsSync(dir())) return [];
  return fs.readdirSync(dir()).filter((f) => f.endsWith('.mdoc')).map((f) => ({ legal: f.slice(0, -5) }));
}

export async function getLegalMeta(slug) {
  const e = read(slug);
  if (!e) return {};
  return { title: { absolute: `${e.data.title} | Pickajet` }, description: e.data.summary || undefined, alternates: { canonical: `/${slug}` } };
}

export async function getLegalSlotData(slug) {
  const e = read(slug);
  if (!e) return {};
  const content = JSON.parse(JSON.stringify(Markdoc.transform(Markdoc.parse(e.body))));
  return { legal: { title: e.data.title, updated: e.data.updated || '', slug, content } };
}
