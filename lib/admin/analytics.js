// The site's own visitor counts, shown in the dashboard's Analytics page.
// - No cookies and nothing personal is stored: each day keeps only totals (pages, sources, countries, devices,
//   clicks) and an anonymous count of unique visitors. A visitor is told apart by a one-way code made from their
//   network address, browser and the date, so nobody can be followed from one day to the next.
// - Stored in the same Upstash Redis database as the leads (one small record per day), or a local file in local mode.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { REDIS_URL, REDIS_TOKEN, LOCAL_MODE, SESSION_SECRET } from './config.js';
import { redis } from './leads.js';

const LOCAL_FILE = path.join(/*turbopackIgnore: true*/ process.cwd(), '.admin-local', 'analytics.json');
const KEEP_SECONDS = 60 * 60 * 24 * 800; // a little over two years
export const analyticsConfigured = () => !!(REDIS_URL && REDIS_TOKEN) || LOCAL_MODE;
export const dayOf = (d = new Date()) => d.toISOString().slice(0, 10);

const BOT = /bot|crawl|spider|slurp|preview|monitor|uptime|lighthouse|headless|python|curl|wget|scrapy|axios|node-fetch|go-http|facebookexternalhit|whatsapp|telegram|pingdom|vercel/i;
export const isBot = (ua) => !ua || BOT.test(ua);
export const deviceOf = (ua) => (/ipad|tablet|kindle|silk|playbook/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua)) ? 'tablet' : /mobi|iphone|ipod|android/i.test(ua) ? 'mobile' : 'desktop');
export function visitorCode(ip, ua, day) {
  return crypto.createHash('sha256').update([ip || '', ua || '', day, SESSION_SECRET || 'pickajet'].join('|')).digest('hex').slice(0, 20);
}

// One command per hit: add one to each named total, and note the visitor in that day's unique count.
// A day's record never grows past 1,500 different totals, so nobody can fill the database with made-up names.
const SCRIPT = "local n=redis.call('HLEN',KEYS[1]) for i=2,#ARGV do if n<1500 or redis.call('HEXISTS',KEYS[1],ARGV[i])==1 then if redis.call('HINCRBY',KEYS[1],ARGV[i],1)==1 then n=n+1 end end end if ARGV[1] ~= '' then redis.call('PFADD',KEYS[2],ARGV[1]) redis.call('EXPIRE',KEYS[2],69120000) end redis.call('EXPIRE',KEYS[1],69120000) return 1";

export async function record(fields, visitor = '', day = dayOf()) {
  const list = fields.filter(Boolean).map((f) => String(f).slice(0, 140));
  if (!list.length || !analyticsConfigured()) return;
  if (LOCAL_MODE) {
    let all = {}; try { all = JSON.parse(fs.readFileSync(LOCAL_FILE, 'utf8')); } catch {}
    const d = (all[day] = all[day] || { f: {}, u: [] });
    for (const f of list) d.f[f] = (d.f[f] || 0) + 1;
    if (visitor && !d.u.includes(visitor)) d.u.push(visitor);
    fs.mkdirSync(path.dirname(LOCAL_FILE), { recursive: true }); fs.writeFileSync(LOCAL_FILE, JSON.stringify(all));
    return;
  }
  await redis([['EVAL', SCRIPT, '2', `an:d:${day}`, `an:u:${day}`, visitor, ...list]]);
}

// Totals for each of the last `days` days, oldest first: [{ day, visitors, f: { 'pv': 12, 'p|/charter': 4, ... } }]
export async function readDays(days) {
  const out = [];
  const names = [];
  for (let i = days - 1; i >= 0; i--) names.push(dayOf(new Date(Date.now() - i * 86400000)));
  if (LOCAL_MODE) {
    let all = {}; try { all = JSON.parse(fs.readFileSync(LOCAL_FILE, 'utf8')); } catch {}
    for (const day of names) out.push({ day, visitors: (all[day]?.u || []).length, f: all[day]?.f || {} });
    return out;
  }
  if (!analyticsConfigured()) return names.map((day) => ({ day, visitors: 0, f: {} }));
  const res = await redis(names.flatMap((day) => [['HGETALL', `an:d:${day}`], ['PFCOUNT', `an:u:${day}`]]));
  names.forEach((day, i) => {
    const raw = res[i * 2] || []; const f = {};
    if (Array.isArray(raw)) for (let k = 0; k < raw.length; k += 2) f[raw[k]] = Number(raw[k + 1]) || 0;
    else for (const [k, v] of Object.entries(raw)) f[k] = Number(v) || 0;
    out.push({ day, visitors: Number(res[i * 2 + 1]) || 0, f });
  });
  return out;
}
