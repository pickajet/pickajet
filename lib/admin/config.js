// Settings for the dashboard at /admin, all read from environment variables set in Vercel.
// Nothing secret is ever sent to the browser: the dashboard only learns whether each one is set.

const env = (...names) => names.map((n) => process.env[n]).find((v) => v && String(v).trim()) || '';

export const REPO = env('ADMIN_REPO') || 'pickajet/pickajet';
export const BRANCH = env('ADMIN_BRANCH') || 'main';
// Leads hold clients' contact details. The repository owner always sees them; any other editor only if their
// GitHub username is listed here (comma-separated). Everyone else gets the content pages only.
export const LEADS_USERS = env('ADMIN_LEADS_USERS').split(/[\s,]+/).map((u) => u.replace(/^@/, '').toLowerCase()).filter(Boolean);

// GitHub sign-in uses the "Pickajet Editor" GitHub App. The old Keystatic variable names still work.
export const GITHUB_CLIENT_ID = env('ADMIN_GITHUB_CLIENT_ID', 'KEYSTATIC_GITHUB_CLIENT_ID');
export const GITHUB_CLIENT_SECRET = env('ADMIN_GITHUB_CLIENT_SECRET', 'KEYSTATIC_GITHUB_CLIENT_SECRET');
export const SESSION_SECRET = env('ADMIN_SECRET', 'KEYSTATIC_SECRET');
// The callback address registered in the GitHub App. This one is already registered from the Keystatic setup.
export const CALLBACK_PATH = env('ADMIN_CALLBACK_PATH') || '/api/keystatic/github/oauth/callback';

// Leads inbox storage: an Upstash Redis database added from the Vercel Marketplace.
export const REDIS_URL = env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL');
export const REDIS_TOKEN = env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');

// Email notifications and estimate copies, sent through Resend.
export const RESEND_API_KEY = env('RESEND_API_KEY');
export const EMAIL_FROM = env('EMAIL_FROM') || 'Pickajet <advisory@pickajet.com>';
export const LEAD_NOTIFY_TO = env('LEAD_NOTIFY_TO') || 'advisory@pickajet.com'; // advisory enquiries
export const SALES_NOTIFY_TO = env('SALES_NOTIFY_TO') || 'sales@pickajet.com'; // charter requests and estimates
export const SALES_FROM = env('SALES_FROM') || 'Pickajet <sales@pickajet.com>';

// folk CRM: new website contacts are added to these groups (names or grp_ ids). Existing contacts are never changed.
// The key is read from FOLK_API_KEY, or failing that from any variable with "folk" in its name that is not a group setting.
const folkVar = ['FOLK_API_KEY', 'FOLK_API_TOKEN', 'FOLK_KEY', 'FOLK_TOKEN', 'FOLK'].find((n) => env(n))
  || Object.keys(process.env).find((n) => /folk/i.test(n) && !/group|base/i.test(n) && String(process.env[n] || '').trim().length >= 16) || '';
export const FOLK_API_KEY = folkVar ? String(process.env[folkVar]).trim().replace(/^Bearer\s+/i, '').replace(/^["']|["']$/g, '') : '';
export const FOLK_KEY_NAME = folkVar;
export const FOLK_GROUP_CHARTER = env('FOLK_GROUP_CHARTER') || 'Website: Charter';
export const FOLK_GROUP_ADVISORY = env('FOLK_GROUP_ADVISORY') || 'Website: Advisory';

// Scheduled publishing: a Vercel deploy hook, called by the cron job when a scheduled post is due.
export const DEPLOY_HOOK_URL = env('VERCEL_DEPLOY_HOOK_URL');
export const CRON_SECRET = env('CRON_SECRET');

export const SITE_URL = (env('NEXT_PUBLIC_SITE_URL') || 'https://www.pickajet.com').replace(/\/$/, '');

// Local mode, for working on the dashboard on your own computer: files are edited directly and
// sign-in is skipped. It can never switch on in Vercel.
export const LOCAL_MODE = env('ADMIN_LOCAL_MODE') === '1' && !process.env.VERCEL;

export function integrations() {
  return {
    github: !!(GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET && SESSION_SECRET),
    leads: !!(REDIS_URL && REDIS_TOKEN) || LOCAL_MODE,
    email: !!RESEND_API_KEY,
    folk: !!FOLK_API_KEY,
    scheduling: !!DEPLOY_HOOK_URL,
    cronSecret: !!CRON_SECRET,
    local: LOCAL_MODE,
  };
}
