import { NextResponse } from 'next/server';
import { clearSession } from '../../../../../lib/admin/session.js';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  await clearSession();
  return NextResponse.redirect(new URL('/admin', req.url), 303);
}
