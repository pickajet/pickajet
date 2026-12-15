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
import { getSetting } from './leads.js';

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

// ---- Deals -------------------------------------------------------------------------------------------------
// In folk a deal is an object inside a group (its type is usually called "Deals"). Which group and type receive
// flight requests is chosen in the dashboard's Settings and stored as the "folkDeal" setting.

// Every pipeline in the workspace: the object types (Deals, Projects…) each group has. Cached for five minutes.
let dealOptsCache = null;
export async function folkDealOptions(fresh = false) {
  if (!FOLK_API_KEY) return [];
  if (!fresh && dealOptsCache && Date.now() - dealOptsCache.at < 300000) return dealOptsCache.list;
  const groups = [];
  let cursor = '';
  for (let page = 0; page < 5; page++) {
    const d = await folk(`/groups?limit=100${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`);
    groups.push(...(d?.items || []));
    const next = d?.pagination?.nextLink; if (!next) break;
    cursor = new URL(next, 'https://api.folk.app').searchParams.get('cursor') || ''; if (!cursor) break;
  }
  const list = [];
  const some = groups.slice(0, 60);
  for (let k = 0; k < some.length; k += 6) {
    await Promise.all(some.slice(k, k + 6).map(async (g) => {
      const seen = new Set();
      for (const entity of ['person', 'company']) {
        try {
          const d = await folk(`/groups/${g.id}/custom-fields/${entity}?limit=100`);
          for (const fld of d?.items || []) if (fld.type === 'objectField' && !seen.has(fld.name)) { seen.add(fld.name); list.push({ groupId: g.id, groupName: g.name, type: fld.name }); }
        } catch (e) { /* a group we cannot read is skipped */ }
      }
    }));
  }
  list.sort((a, b) => (a.groupName + a.type).localeCompare(b.groupName + b.type));
  dealOptsCache = { at: Date.now(), list };
  return list;
}

const fieldCache = {};
async function dealFields(t) {
  const k = t.groupId + '/' + t.type;
  if (!fieldCache[k] || Date.now() - fieldCache[k].at > 300000) {
    const d = await folk(`/groups/${t.groupId}/custom-fields/${encodeURIComponent(t.type)}?limit=100`);
    fieldCache[k] = { at: Date.now(), list: d?.items || [] };
  }
  return fieldCache[k].list;
}

const shortRoute = (r) => String(r || '').split(' → ').map((x) => x.replace(/\s*\([A-Z0-9]{3,4}\)$/, '').replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, '').replace(/\s+International$/i, '')).join(' → ');
const niceDay = (v) => { try { return /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? new Date(v + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''; } catch { return ''; } };

// Fills only the fields the pipeline really has; folk rejects a deal that names an unknown field.
export function dealValues(lead, fields) {
  const d = lead.details || {}; const v = {};
  const est = Number(String(d.estimate || '').replace(/[^\d.]/g, '')) || 0;
  for (const f of fields) {
    const n = String(f.name).toLowerCase();
    if (f.type === 'singleSelect' && f.options?.length) {
      if (/^(status|stage|deal stage|pipeline stage)$/.test(n)) v[f.name] = (f.options.find((o) => /new|lead|request|enquir|inquir|incoming|open/i.test(o.label)) || f.options[0]).label;
      else if (/source|origin|channel/.test(n)) { const o = f.options.find((x) => /web|site|online/i.test(x.label)); if (o) v[f.name] = o.label; }
      else if (/trip|type/.test(n) && d.trip) { const o = f.options.find((x) => x.label.toLowerCase() === String(d.trip).toLowerCase()); if (o) v[f.name] = o.label; }
    } else if (f.type === 'numericField') {
      if (/value|amount|budget|price|revenue|estimate/.test(n) && est) v[f.name] = est;
      else if (/pax|passenger/.test(n) && Number(d.passengers)) v[f.name] = Number(d.passengers);
    } else if (f.type === 'dateField') {
      if (/return/.test(n)) { if (d.returnDate) v[f.name] = d.returnDate; }
      else if (/depart|flight|travel|trip/.test(n) && d.date) v[f.name] = d.date;
    } else if (f.type === 'textField') {
      if (/route|itinerary/.test(n) && d.route) v[f.name] = d.route;
      else if (/aircraft|category/.test(n) && d.aircraft) v[f.name] = d.aircraft;
      else if (/pax|passenger/.test(n) && d.passengers) v[f.name] = String(d.passengers);
      else if (/source|origin/.test(n)) v[f.name] = 'Website';
      else if (/budget/.test(n) && d.budget) v[f.name] = d.budget;
      else if (/pet/.test(n) && d.pets) v[f.name] = d.pets;
    }
  }
  return v;
}

async function createDeal(lead, target, personId, linked) {
  const d = lead.details || {};
  const name = [shortRoute(d.route) || 'Flight request', niceDay(d.date), lead.name].filter(Boolean).join(' · ').slice(0, 990);
  const path = `/groups/${target.groupId}/${encodeURIComponent(target.type)}`;
  const base = { name, ...(linked && personId ? { people: [{ id: personId }] } : {}) };
  let values = {};
  try { values = dealValues(lead, await dealFields(target)); } catch (e) { values = {}; }
  let deal;
  try { deal = await folk(path, { method: 'POST', idem: `pj-deal-${lead.id}`, body: { ...base, ...(Object.keys(values).length ? { customFieldValues: values } : {}) } }); }
  catch (e) {
    if (!/ 4(00|22) /.test(e.message + ' ') || !Object.keys(values).length) throw e;
    deal = await folk(path, { method: 'POST', idem: `pj-deal2-${lead.id}`, body: base }); // a field did not fit: create the deal without fields
  }
  if (deal?.id) {
    const who = `Contact: ${lead.name}, ${lead.email}${lead.phone ? ', ' + lead.phone : ''}`;
    await folk('/notes', { method: 'POST', idem: `pj-dealnote-${lead.id}`, body: { entity: { id: deal.id }, visibility: 'public', content: (noteFor(lead) + '\n\n' + who).slice(0, 99000) } })
      .catch((e) => console.error('[folk] deal note failed', e.message));
  }
  return deal;
}

// Returns { status: 'created' | 'exists' | 'off' | 'no-group' | 'error', personId?, dealId?, deal?, message }
// `deal` is 'created', 'none' (no pipeline chosen), 'failed', or absent when the lead is not a flight request.
export async function sendToFolk(lead, { skipPerson = false } = {}) {
  if (!FOLK_API_KEY) return { status: 'off', message: 'folk is not connected' };
  if (!lead.email) return { status: 'error', message: 'No email address' };
  try {
    const charter = isCharter(lead);
    const wantsDeal = lead.source === 'quote';
    let target = null;
    if (charter) { try { const t = await getSetting('folkDeal'); if (t && t.groupId && t.type) target = t; } catch (e) { target = null; } }

    const found = await folk(`/people?limit=1&filter[emails][eq]=${encodeURIComponent(lead.email)}`);
    const existing = found?.items?.[0];
    let out;
    if (existing) {
      out = { status: 'exists', personId: existing.id, message: 'Already in folk, left unchanged.' };
    } else {
      const groupName = charter ? FOLK_GROUP_CHARTER : FOLK_GROUP_ADVISORY;
      const gid = await groupId(groupName);
      if (!gid) return { status: 'no-group', message: `The folk group "${groupName}" could not be found or created, so the contact was not added` };
      const parts = String(lead.name || '').trim().split(/\s+/);
      // A new charter contact also joins the deals group, because folk only links a deal to people in its own group.
      const groups = [...new Set([gid, target ? target.groupId : null].filter(Boolean))].map((id) => ({ id }));
      const person = await folk('/people', {
        method: 'POST',
        idem: `pj-person-${lead.id}`,
        body: { firstName: parts[0] || '', lastName: parts.slice(1).join(' '), emails: [lead.email], ...(lead.phone ? { phones: [String(lead.phone).slice(0, 30)] } : {}), groups },
      });
      if (person?.id) {
        await folk('/notes', { method: 'POST', idem: `pj-note-${lead.id}`, body: { entity: { id: person.id }, visibility: 'public', content: noteFor(lead) } })
          .catch((e) => console.error('[folk] note failed', e.message));
      }
      out = { status: 'created', personId: person?.id, message: `Added to folk (${groupName}).` };
    }

    if (wantsDeal) {
      if (!target) return { ...out, deal: 'none', message: out.message + ' No deal was created: choose the deals pipeline in Settings.' };
      const inGroup = existing ? (existing.groups || []).some((g) => g.id === target.groupId) : true;
      try {
        const deal = await createDeal(lead, target, out.personId, inGroup);
        out = { ...out, deal: 'created', dealId: deal?.id || '', message: out.message + ` Deal created in ${target.groupName} · ${target.type}` + (inGroup ? ', linked to the contact.' : '. It is not linked to the contact, because they are not in that group and existing contacts are never changed; their details are in the deal’s note.') };
      } catch (e) {
        console.error('[folk] deal failed', e.message);
        out = { ...out, deal: 'failed', message: out.message + ' The deal could not be created: ' + (e.name === 'AbortError' ? 'folk did not answer in time' : e.message) };
      }
    }
    return out;
  } catch (e) {
    console.error('[folk]', e.message);
    return { status: 'error', message: 'Not added to folk: ' + (e.name === 'AbortError' ? 'folk did not answer in time' : e.message) };
  }
}
