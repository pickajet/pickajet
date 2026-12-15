// Sends new website leads to folk CRM (https://developer.folk.app), when FOLK_API_KEY is set in Vercel.
//
// Rules:
// - Existing contacts are never touched. folk merges duplicates when a person is created, which can overwrite
//   their data, so we look the email address up first and, if folk already has it, we stop there.
// - New people go into the "Website: Charter" or "Website: Advisory" group, with the enquiry as a note.
//   If a group does not exist yet, it is created.
// - folk being slow or down never blocks a lead: the lead is still stored and emailed as usual.
import { FOLK_API_KEY, FOLK_KEY_NAME, FOLK_GROUP_CHARTER, FOLK_GROUP_ADVISORY } from './config.js';
import { isCharter } from './email.js';

const API = process.env.FOLK_API_BASE || 'https://api.folk.app/v1'; // FOLK_API_BASE is only for tests
const TIMEOUT_MS = 8000;

async function folk(path, { method = 'GET', body, idem } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API + path, {
      method,
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${FOLK_API_KEY}`, 'Content-Type': 'application/json', ...(idem ? { 'Idempotency-Key': idem } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`folk ${method} ${path.split('?')[0]}: ${res.status} ${json?.error?.message || ''}`.trim());
    return json.data;
  } finally { clearTimeout(timer); }
}

// Group ids, looked up by name once per server instance.
let groupCache = null;
async function groupId(name) {
  if (/^grp_/.test(name)) return name; // an id can be given directly instead of a name
  if (!groupCache) {
    groupCache = {};
    let cursor = '';
    for (let page = 0; page < 10; page++) {
      const d = await folk(`/groups?limit=100${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`);
      for (const g of d?.items || []) groupCache[String(g.name).trim().toLowerCase()] = g.id;
      const next = d?.pagination?.nextLink;
      if (!next) break;
      cursor = new URL(next, API).searchParams.get('cursor') || '';
      if (!cursor) break;
    }
  }
  const key = String(name).trim().toLowerCase();
  if (groupCache[key]) return groupCache[key];
  // The group does not exist yet: create it (visible to the whole workspace). This adds a group; it changes no contact.
  const made = await folk('/groups', { method: 'POST', idem: `pj-group-${key}`.slice(0, 250), body: { name: String(name).trim().slice(0, 255), visibility: 'public' } });
  if (made?.id) { groupCache[key] = made.id; return made.id; }
  return null;
}

// For the dashboard's Settings page: says exactly what is and is not working, without changing anything in folk.
export async function folkCheck() {
  if (!FOLK_API_KEY) return { ok: false, step: 'key', message: 'No folk API key was found in Vercel. Add it as FOLK_API_KEY (Production), then redeploy.' };
  const out = { ok: false, keyName: FOLK_KEY_NAME, groups: {} };
  try {
    const me = await folk('/users/me');
    out.user = me?.fullName || me?.email || '';
  } catch (e) {
    const m = e.message || '';
    return { ...out, step: 'auth', message: /401/.test(m) ? 'folk rejected the API key (401). Copy the key again from folk → Settings → API, update it in Vercel and redeploy.' : /403/.test(m) ? 'folk refused access (403). The workspace plan or this key does not allow API access.' : e.name === 'AbortError' ? 'folk did not answer in time.' : `folk could not be reached: ${m}` };
  }
  try {
    groupCache = null;
    const d = await folk('/groups?limit=100');
    const names = (d?.items || []).map((g) => String(g.name).trim().toLowerCase());
    for (const n of [FOLK_GROUP_CHARTER, FOLK_GROUP_ADVISORY]) out.groups[n] = /^grp_/.test(n) || names.includes(n.trim().toLowerCase());
    groupCache = null;
  } catch (e) { return { ...out, step: 'groups', message: `The key works, but folk would not list groups: ${e.message}` }; }
  try { await folk('/people?limit=1&filter[emails][eq]=' + encodeURIComponent('connection-check@pickajet.com')); }
  catch (e) { return { ...out, step: 'people', message: `The key works, but folk would not search contacts: ${e.message}` }; }
  const missing = Object.entries(out.groups).filter(([, v]) => !v).map(([k]) => k);
  return { ...out, ok: true, message: `Connected as ${out.user || 'your workspace'}.` + (missing.length ? ` ${missing.map((m) => `“${m}”`).join(' and ')} will be created in folk when the first lead arrives.` : ' Both groups were found.') };
}

function noteFor(lead) {
  const d = lead.details || {};
  const lines = [];
  const kind = lead.source === 'quote' ? 'Flight request' : lead.source === 'estimate' ? 'Charter estimate' : 'Website enquiry';
  lines.push(`**${kind}** from pickajet.com, ${new Date(lead.createdAt).toISOString().slice(0, 10)}`);
  const add = (k, v) => { if (v) lines.push(`- **${k}:** ${String(v).replace(/\n+/g, ' ')}`); };
  add('About', isCharter(lead) ? '' : lead.subject);
  add('Route', d.route); add('Trip', d.trip); add('Date', d.date); add('Return', d.returnDate);
  add('Passengers', d.passengers); add('Aircraft', d.aircraft); add('Estimate shown', d.estimate);
  add('Budget', d.budget); add('Pets', d.pets); add('Phone', lead.phone);
  if (lead.message) { lines.push(''); lines.push(lead.message); }
  lines.push(''); lines.push(`Page: ${lead.page || 'website'}`);
  return lines.join('\n').slice(0, 99000);
}

// Returns { status: 'created' | 'exists' | 'off' | 'no-group' | 'error', personId?, message }
export async function sendToFolk(lead) {
  if (!FOLK_API_KEY) return { status: 'off', message: 'folk is not connected' };
  if (!lead.email) return { status: 'error', message: 'No email address' };
  try {
    const found = await folk(`/people?limit=1&filter[emails][eq]=${encodeURIComponent(lead.email)}`);
    const existing = found?.items?.[0];
    if (existing) return { status: 'exists', personId: existing.id, message: 'Already in folk, left unchanged' };

    const groupName = isCharter(lead) ? FOLK_GROUP_CHARTER : FOLK_GROUP_ADVISORY;
    const gid = await groupId(groupName);
    if (!gid) return { status: 'no-group', message: `The folk group "${groupName}" could not be found or created, so the contact was not added` };

    const parts = String(lead.name || '').trim().split(/\s+/);
    const person = await folk('/people', {
      method: 'POST',
      idem: `pj-person-${lead.id}`,
      body: {
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' '),
        emails: [lead.email],
        ...(lead.phone ? { phones: [String(lead.phone).slice(0, 30)] } : {}),
        groups: [{ id: gid }],
      },
    });
    if (person?.id) {
      await folk('/notes', { method: 'POST', idem: `pj-note-${lead.id}`, body: { entity: { id: person.id }, visibility: 'public', content: noteFor(lead) } })
        .catch((e) => console.error('[folk] note failed', e.message));
    }
    return { status: 'created', personId: person?.id, message: `Added to folk (${groupName})` };
  } catch (e) {
    console.error('[folk]', e.message);
    return { status: 'error', message: 'Not added to folk: ' + (e.name === 'AbortError' ? 'folk did not answer in time' : e.message) };
  }
}
