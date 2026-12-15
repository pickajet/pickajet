// The leads inbox: every enquiry from the contact form and the charter estimator.
// Stored in Upstash Redis (added from the Vercel Marketplace), or a local file in local mode.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { REDIS_URL, REDIS_TOKEN, LOCAL_MODE } from './config.js';

export const LEAD_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'proposal', label: 'Proposal sent' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
  { value: 'spam', label: 'Spam' },
];

const LOCAL_FILE = path.join(/*turbopackIgnore: true*/ process.cwd(), '.admin-local', 'leads.json');

export function leadsConfigured() { return !!(REDIS_URL && REDIS_TOKEN) || LOCAL_MODE; }

export async function redis(commands) {
  const res = await fetch(`${REDIS_URL.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Leads database error ${res.status}`);
  const out = await res.json();
  return out.map((r) => { if (r.error) throw new Error(r.error); return r.result; });
}

function readLocal() { return fs.existsSync(LOCAL_FILE) ? JSON.parse(fs.readFileSync(LOCAL_FILE, 'utf8')) : []; }
function writeLocal(list) { fs.mkdirSync(path.dirname(LOCAL_FILE), { recursive: true }); fs.writeFileSync(LOCAL_FILE, JSON.stringify(list, null, 1)); }

// Dashboard settings that are not secrets (for example, which folk pipeline receives deals).
const SETTINGS_FILE = path.join(/*turbopackIgnore: true*/ process.cwd(), '.admin-local', 'settings.json');
export async function getSetting(key) {
  if (LOCAL_MODE) { try { return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'))[key] ?? null; } catch { return null; } }
  if (!(REDIS_URL && REDIS_TOKEN)) return null;
  const [v] = await redis([['GET', `setting:${key}`]]);
  try { return v ? JSON.parse(v) : null; } catch { return null; }
}
export async function setSetting(key, value) {
  if (LOCAL_MODE) {
    let all = {}; try { all = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); } catch {}
    all[key] = value; fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true }); fs.writeFileSync(SETTINGS_FILE, JSON.stringify(all, null, 1)); return value;
  }
  await redis([['SET', `setting:${key}`, JSON.stringify(value)]]);
  return value;
}

export function newId() {
  const d = new Date();
  return `${d.toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(4).toString('hex')}`;
}

export async function saveLead(lead) {
  if (LOCAL_MODE) {
    const list = readLocal().filter((l) => l.id !== lead.id);
    list.unshift(lead); writeLocal(list); return lead;
  }
  await redis([['SET', `lead:${lead.id}`, JSON.stringify(lead)], ['ZADD', 'leads', Date.parse(lead.createdAt), lead.id]]);
  return lead;
}

export async function getLead(id) {
  if (!/^[\w-]{6,40}$/.test(id)) return null;
  if (LOCAL_MODE) return readLocal().find((l) => l.id === id) || null;
  const [v] = await redis([['GET', `lead:${id}`]]);
  return v ? JSON.parse(v) : null;
}

export async function listLeads(limit = 1000) {
  if (LOCAL_MODE) return readLocal().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
  const [ids] = await redis([['ZRANGE', 'leads', 0, limit - 1, 'REV']]);
  if (!ids || !ids.length) return [];
  const [vals] = await redis([['MGET', ...ids.map((i) => `lead:${i}`)]]);
  return (vals || []).filter(Boolean).map((v) => JSON.parse(v));
}

export async function deleteLead(id) {
  if (LOCAL_MODE) { writeLocal(readLocal().filter((l) => l.id !== id)); return; }
  await redis([['DEL', `lead:${id}`], ['ZREM', 'leads', id]]);
}

// At most `max` submissions an hour from one address.
export async function rateLimit(ip, max = 8) {
  if (LOCAL_MODE || !leadsConfigured()) return true;
  const k = `rl:${crypto.createHash('sha256').update(ip || 'unknown').digest('hex').slice(0, 16)}:${new Date().toISOString().slice(0, 13)}`;
  const [n] = await redis([['INCR', k], ['EXPIRE', k, 3700]]);
  return n <= max;
}

// Confirmation emails per address per day. They go to whatever address was typed into a form, so this stops
// the site being used to flood someone else's inbox.
export async function allowCopy(email, max = 6) {
  if (LOCAL_MODE || !leadsConfigured() || !email) return true;
  const k = `cc6:${crypto.createHash('sha256').update(String(email).toLowerCase()).digest('hex').slice(0, 20)}:${new Date().toISOString().slice(0, 10)}`;
  const [n] = await redis([['INCR', k], ['EXPIRE', k, 90000]]);
  return n <= max;
}

// A cell that starts with = + - or @ is run as a formula by Excel and Sheets. Anything a visitor typed that
// starts that way gets a leading apostrophe, which makes it plain text. Phone numbers and plain numbers are left.
export function csvSafe(v) {
  const s = v == null ? '' : String(v);
  if (!/^[=+\-@\t\r]/.test(s)) return s;
  if (/^[+-]?[\d\s().]+$/.test(s)) return s;
  return "'" + s;
}

export function leadsToCsv(list) {
  const cols = ['id', 'createdAt', 'status', 'source', 'name', 'email', 'phone', 'subject', 'message', 'route', 'date', 'time', 'returnDate', 'returnTime', 'passengers', 'aircraft', 'estimate', 'budget', 'pets', 'page', 'quality', 'acceptedPolicies', 'notes'];
  const val = (l, c) => {
    if (c === 'quality') return (l.quality && l.quality.rank) || '';
    if (c === 'acceptedPolicies') return (l.consent && l.consent.at) || '';
    if (c === 'notes') return (l.notes || []).map((n) => `${n.at.slice(0, 10)} ${n.by}: ${n.text}`).join(' | ');
    if (c in l) return l[c];
    return (l.details || {})[c];
  };
  const esc = (v) => { const s = csvSafe(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [cols.join(','), ...list.map((l) => cols.map((c) => esc(val(l, c))).join(','))].join('\n');
}
