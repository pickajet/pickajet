// Reading and writing the content files: YAML front matter between --- lines, then the Markdoc body.
import YAML from 'yaml';
import { POST_FIELDS, LEGAL_FIELDS } from './schema.js';

export function parseEntry(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text || '');
  if (!m) return { data: {}, body: text || '' };
  let data = {};
  try { data = YAML.parse(m[1]) || {}; } catch { data = {}; }
  for (const k of Object.keys(data)) {
    if (data[k] instanceof Date) data[k] = k === 'publishAt' ? data[k].toISOString() : data[k].toISOString().slice(0, 10);
  }
  return { data, body: m[2] || '' };
}

export function serializeEntry(data, body, fields = POST_FIELDS) {
  const ordered = {};
  for (const k of fields) {
    const v = data[k];
    if (v === undefined || v === null) continue;
    if (v === '' && !['title', 'summary', 'coverAlt'].includes(k)) continue;
    ordered[k] = v;
  }
  const yaml = YAML.stringify(ordered, { lineWidth: 0, defaultStringType: 'QUOTE_DOUBLE', defaultKeyType: 'PLAIN' })
    // keep plain values plain: statuses, dates, booleans and paths read better unquoted
    .replace(/^(status|kind|service|category|date|cover|updated): "([^"\n]*)"$/gm, '$1: $2');
  return `---\n${yaml}---\n${String(body || '').replace(/^\n+/, '').trimEnd()}\n`;
}

export const serializePost = (data, body) => serializeEntry(data, body, POST_FIELDS);
export const serializeLegal = (data, body) => serializeEntry(data, body, LEGAL_FIELDS);
