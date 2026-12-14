// Publishes scheduled posts whose time has come. A scheduled post is already in the repo; it appears once the
// site is rebuilt after its time. This asks Vercel to rebuild (through the deploy hook) when that's needed.
// Called by the daily Vercel cron (vercel.json) and whenever someone opens the dashboard overview.
import fs from 'node:fs';
import path from 'node:path';
import { readAllPosts } from '../posts.js';
import { DEPLOY_HOOK_URL } from './config.js';

let lastTrigger = 0; // stops repeat rebuilds while one is already running

export async function publishDuePosts() {
  let builtAt = 0;
  try { builtAt = Date.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), 'generated', 'build.json'), 'utf8')).builtAt); } catch { builtAt = 0; }
  const now = Date.now();
  const due = readAllPosts().filter((p) => p.entry.status === 'scheduled' && p.entry.publishAt && Date.parse(p.entry.publishAt) <= now && Date.parse(p.entry.publishAt) > builtAt);
  if (!due.length) return { due: [] };
  const slugs = due.map((p) => p.slug);
  if (!DEPLOY_HOOK_URL) return { due: slugs, error: 'VERCEL_DEPLOY_HOOK_URL is not set' };
  if (now - lastTrigger < 10 * 60 * 1000) return { due: slugs, rebuilding: true };
  const r = await fetch(DEPLOY_HOOK_URL, { method: 'POST' }).catch(() => null);
  if (r && r.ok) lastTrigger = now;
  return { due: slugs, rebuilding: !!(r && r.ok) };
}
