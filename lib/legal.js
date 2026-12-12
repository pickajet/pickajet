// Reads the legal pages in content/legal (editable at /keystatic under "Legal pages").
import { createReader } from '@keystatic/core/reader';
import Markdoc from '@markdoc/markdoc';
import config from '../keystatic.config';

const reader = createReader(process.cwd(), config);

export async function getLegalParams() {
  return (await reader.collections.legal.list()).map((legal) => ({ legal }));
}

export async function getLegalMeta(slug) {
  const e = await reader.collections.legal.read(slug);
  if (!e) return {};
  return {
    title: { absolute: `${e.title} | Pickajet` },
    description: e.summary || undefined,
    alternates: { canonical: `/${slug}` },
  };
}

export async function getLegalSlotData(slug) {
  const e = await reader.collections.legal.read(slug);
  if (!e) return {};
  const { node } = await e.body();
  const content = JSON.parse(JSON.stringify(Markdoc.transform(node)));
  return { legal: { title: e.title, updated: e.updated || '', slug, content } };
}
