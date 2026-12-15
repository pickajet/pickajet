// Helpers shared by the dashboard's API routes (app/api/admin/*).
import { NextResponse } from 'next/server';
import { getSession, canSeeLeads } from './session.js';
import { github } from './github.js';
import { local } from './local.js';

export function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function fail(message, status = 400) {
  return json({ error: message }, status);
}

export function storeFor(session) {
  return session.local ? local() : github(session.token);
}

// Wraps a route: only signed-in editors get through, and errors come back as readable messages.
export function admin(handler, { leads = false } = {}) {
  return async (req, ctx) => {
    const session = await getSession();
    if (!session) return fail('Please sign in again.', 401);
    if (leads && !canSeeLeads(session)) return fail('Your account does not have access to leads.', 403);
    // Only accept changes sent from the dashboard itself.
    if (req.method !== 'GET') {
      const origin = req.headers.get('origin');
      const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
      if (origin && host && new URL(origin).host !== host) return fail('Blocked: request from another site.', 403);
    }
    try {
      return await handler(req, { ...ctx, session, store: storeFor(session), params: ctx && ctx.params ? await ctx.params : {} });
    } catch (e) {
      console.error('[admin]', e);
      return fail(e.message || 'Something went wrong.', e.status && e.status < 600 ? e.status : 500);
    }
  };
}

// For routes that read or change leads: signed in, and allowed to see clients' details.
export const leadsAdmin = (handler) => admin(handler, { leads: true });
