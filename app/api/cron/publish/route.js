// Runs every 15 minutes (vercel.json). If a scheduled post's time has come since this version of the
// site was built, it asks Vercel to rebuild, which publishes it.
import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { readAllPosts } from '../../../../lib/posts.js';
import { DEPLOY_HOOK_URL, CRON_SECRET } from '../../../../lib/admin/config.js';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (CRON_SECRET && req.headers.get('authorization') !== `Bearer ${CRON_SECRET}`) return NextResponse.json({ ok: false }, { status: 401 });
  let builtAt = 0;
  try { builtAt = Date.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), 'generated', 'build.json'), 'utf8')).builtAt); } catch { builtAt = 0; }
  const now = Date.now();
  const due = readAllPosts().filter((p) => p.entry.status === 'scheduled' && p.entry.publishAt && Date.parse(p.entry.publishAt) <= now && Date.parse(p.entry.publishAt) > builtAt);
  if (!due.length) return NextResponse.json({ ok: true, due: 0 });
  if (!DEPLOY_HOOK_URL) return NextResponse.json({ ok: false, due: due.length, error: 'VERCEL_DEPLOY_HOOK_URL is not set' });
  const r = await fetch(DEPLOY_HOOK_URL, { method: 'POST' });
  return NextResponse.json({ ok: r.ok, due: due.map((p) => p.slug), rebuilding: r.ok });
}
