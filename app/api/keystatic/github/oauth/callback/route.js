// The GitHub App's registered callback address (from the original Keystatic setup) now signs editors into /admin.
import { finishLogin } from '../../../../../../lib/admin/oauth.js';
export const dynamic = 'force-dynamic';
export const GET = finishLogin;
