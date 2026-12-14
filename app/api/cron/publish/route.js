// Daily check (vercel.json) for scheduled posts whose time has come. The dashboard overview runs the same check.
import { NextResponse } from 'next/server';
import { publishDuePosts } from '../../../../lib/admin/publishDue.js';
import { CRON_SECRET } from '../../../../lib/admin/config.js';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (CRON_SECRET && req.headers.get('authorization') !== `Bearer ${CRON_SECRET}`) return NextResponse.json({ ok: false }, { status: 401 });
  const r = await publishDuePosts();
  return NextResponse.json({ ok: !r.error, ...r });
}
