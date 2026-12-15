// Sends new website leads to folk CRM (https://developer.folk.app), when FOLK_API_KEY is set in Vercel.
//
// Rules:
// - The site only ever writes inside two folk groups, "Website: Charter" and "Website: Advisory". It never adds to,
//   changes or reads the fields of any other group or pipeline.
// - A contact is created once. folk merges duplicates when a person is created, which can overwrite their data, so
//   we look the email address up first and never create a second record.
// - Every request shows in folk: each one adds a note to the contact, and each flight request or advisory enquiry
//   becomes a deal in that Website group's own Deals list. A price-only estimate adds a note but no deal.
// - A contact that is already in one of the two Website groups (in practice, one the site added) can be added to
//   the other Website group. Their other groups are always sent back unchanged, because folk replaces the whole list.
// - A contact that is only in the team's own groups is never changed: no group, no note. Their request still becomes
//   a deal in the Website group, unlinked, with their details in the deal's note.
// - If a group or its Deals list does not exist yet, it is created.
// - The team decides which properties a contact and a charter flight carry (CONTACT_FIELDS and CHARTER_FLIGHT_FIELDS
//   below). The site fills those and no others. A property that is missing in folk is added; one that is already
//   there is used as it is; nothing is ever removed (folk's API cannot remove a property; that is done in folk).
// - folk being slow or down never blocks a lead: the lead is still stored and emailed as usual.
import { FOLK_API_KEY, FOLK_KEY_NAME, FOLK_GROUP_CHARTER, FOLK_GROUP_ADVISORY } from './config.js';
import { isCharter } from './email.js';
import { IATA_TO_ICAO, ICAO_ONLY, CITY_TO_ICAO } from './icao.js';
import { leadQuality } from './quality.js';

const API = process.env.FOLK_API_BASE || 'https://api.folk.app/v1'; // FOLK_API_BASE is only for tests
const TIMEOUT_MS = 8000;

async function folk(path, { method = 'GET', body, idem } = {}, retried = false) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API + path, {
      method,
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${FOLK_API_KEY}`, 'Content-Type': 'application/json', ...(idem ? { 'Idempotency-Key': idem } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    // folk allows 20 requests in 2 seconds: if it says "slow down", wait as long as it asks (a few seconds at most) and try once more.
    if (res.status === 429 && !retried) {
      const wait = Math.min(4, Math.max(1, Number(res.headers.get('retry-after')) || 2));
      clearTimeout(timer);
      await new Promise((r) => setTimeout(r, wait * 1000));
      return folk(path, { method, body, idem }, true);
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`folk ${method} ${path.split('?')[0]}: ${res.status} ${json?.error?.message || ''}`.trim());
    return json.data;
  } finally { clearTimeout(timer); }
}

// Group ids, looked up by name once per server instance.
let groupCache = null;
async function groupId(name, create = true) {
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
  if (!create) return null;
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
  add('Route', d.route); add('Trip', d.trip); add('Date', [d.date, d.time].filter(Boolean).join(', ')); add('Return', [d.returnDate, d.returnTime].filter(Boolean).join(', '));
  add('Passengers', d.passengers); add('Aircraft', d.aircraft); add('Estimate shown', d.estimate);
  add('Budget', d.budget); add('Pets', d.pets); add('Phone', lead.phone);
  if (lead.quality) add('Lead quality', `${lead.quality.rank} (${(lead.quality.why || []).join(', ')})`);
  if (lead.message) { lines.push(''); lines.push(lead.message); }
  lines.push(''); lines.push(`Page: ${lead.page || 'website'}`);
  return lines.join('\n').slice(0, 99000);
}

// ---- Deals -------------------------------------------------------------------------------------------------
// Each Website group has its own Deals list, with its own stages. A new deal starts at the first stage.
const DEAL_TYPE = 'Deals';
const PIPELINES = {
  charter: {
    group: FOLK_GROUP_CHARTER,
    stages: [['Request', '#4a90e2'], ['Quoted', '#5738ff'], ['Follow-up', '#f2b934'], ['Contract', '#f5a623'], ['Booked', '#20cea9'], ['Upcoming', '#20cea9'], ['Flown', '#879aab'],
      ['Client cancelled', '#f54e50'], ['No reply', '#879aab'], ['Change in trip details', '#de4a96'], ['Out of budget', '#f54e50'], ['Went to competitor', '#f54e50']],
    list: 'Charter Flights', prefer: [/^charter ?flights?$/i, /flight/i, /request/i],
    fields: [], // set by CHARTER_FLIGHT_FIELDS below
  },
  advisory: {
    group: FOLK_GROUP_ADVISORY,
    stages: [['Lead', '#4a90e2'], ['Qualified', '#5738ff'], ['Initial meeting', '#f2b934'], ['Proposal sent', '#f5a623'], ['Closed-won', '#20cea9'], ['Closed-lost', '#f54e50'], ['Ghosted', '#879aab']],
    fields: [{ type: 'textField', name: 'Topic' }],
  },
};
const FOLK_DEFAULT_STAGES = ['lead', 'qualified', 'proposal sent', 'closed-won', 'closed-lost'];
const lower = (x) => String(x).trim().toLowerCase();
const norm = (x) => lower(x).replace(/[^a-z0-9]/g, '');

// ---- The properties the team keeps in folk ---------------------------------------------------------------
// A contact in either Website group: First name, Last name, Companies, Phone and Email are folk's own; the link to
// their flights or enquiries is the group's list; "Team Last Interaction" is filled in by folk itself. The site
// looks after the remaining three: Track and Lead Source are filled in, Prospect Owner is left for the team.
const CONTACT_FIELDS = [
  { type: 'singleSelect', name: 'Track', options: [{ label: 'Charter', color: '#4a90e2' }, { label: 'Advisory', color: '#5738ff' }] },
  { type: 'textField', name: 'Lead Source' },
  { type: 'userField', name: 'Prospect Owner' },
];
// Contacts in Website: Charter also carry where they stand and how promising they look:
// - Lead Stage: "Interest" when they only asked for an estimate, "Request" once they ask for an exact quote.
// - Lead Quality: High, Medium or Low for an estimate-only contact (lib/admin/quality.js).
const CHARTER_CONTACT_FIELDS = [...CONTACT_FIELDS,
  { type: 'singleSelect', name: 'Lead Stage', options: [{ label: 'Interest', color: '#f2b934' }, { label: 'Request', color: '#20cea9' }] },
  { type: 'singleSelect', name: 'Lead Quality', options: [{ label: 'High', color: '#20cea9' }, { label: 'Medium', color: '#f2b934' }, { label: 'Low', color: '#879aab' }] },
];
const contactFieldsFor = (charter) => (charter ? CHARTER_CONTACT_FIELDS : CONTACT_FIELDS);
// A charter flight (a card in the Website: Charter list). People, Companies and Status are folk's own or set up
// with the stages above. `was` is the name the site gave the same property before, which is renamed, not duplicated.
const CHARTER_FLIGHT_FIELDS = [
  { type: 'textField', name: 'Context', was: 'Route' },
  { type: 'dateField', name: 'Date of Flight', was: 'Departure date' },
  { type: 'numericField', name: 'Deal Value', config: { format: 'currency', currency: 'EUR', decimals: 0 }, was: 'Estimate' },
  { type: 'dateField', name: 'Date of Return Flight' },
  { type: 'textField', name: 'Outbound Time' },
  { type: 'textField', name: 'Inbound Time' },
  { type: 'numericField', name: 'Passengers', config: { format: 'number', decimals: 0 } },
  { type: 'numericField', name: 'Number of Sectors', config: { format: 'number', decimals: 0 } },
  { type: 'dateField', name: 'Contract Signing Date' },
  { type: 'textField', name: 'Source' },
];

// Makes sure each property exists on a group's contacts (entity "person") or on one of its lists, and returns what
// it is really called there and its type: { 'Lead Source': { name, type, options } }.
const ensured = {};
async function ensureFields(gid, entity, wanted) {
  const key = gid + '/' + entity;
  if (ensured[key] && Date.now() - ensured[key].at < 300000) return ensured[key].map;
  const base = `/groups/${gid}/custom-fields/${encodeURIComponent(entity)}`;
  const have = (await folk(`${base}?limit=100`))?.items || [];
  const map = {};
  for (const w of wanted) {
    let f = have.find((x) => norm(x.name) === norm(w.name));
    if (!f && w.was) {
      const old = have.find((x) => norm(x.name) === norm(w.was) && x.type === w.type);
      if (old) {
        try { await folk(`${base}/${encodeURIComponent(old.name)}`, { method: 'PATCH', body: { name: w.name } }); old.name = w.name; f = old; }
        catch (e) { console.error('[folk] rename failed', w.was, e.message); }
      }
    }
    if (!f) {
      const { was, ...body } = w;
      try { const made = await folk(base, { method: 'POST', body }); f = { ...body, ...(made && made.name ? made : {}) }; have.push(f); }
      catch (e) { console.error('[folk] property not added', w.name, e.message); }
    }
    if (f) map[w.name] = f;
  }
  ensured[key] = { at: Date.now(), map };
  return map;
}

// Writes a value the way the property's type needs it; skips what would not fit.
function put(values, f, value) {
  if (!f || value == null || value === '') return;
  if (f.type === 'numericField') { const n = Number(value); if (Number.isFinite(n)) values[f.name] = n; }
  else if (f.type === 'dateField') { if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) values[f.name] = String(value); }
  else if (f.type === 'textField') values[f.name] = String(value).replace(/\s+/g, ' ').trim().slice(0, 4900);
  else if (f.type === 'singleSelect') values[f.name] = String(value).slice(0, 100);
  else if (f.type === 'multipleSelect') values[f.name] = [String(value).slice(0, 100)];
}

// "pickajet.com/charter/destinations/nice": the page the form was sent from.
const sourceOf = (lead) => 'pickajet.com' + (/^\/[^\s]*$/.test(lead.page || '') && lead.page !== '/' ? String(lead.page).split('?')[0].split('#')[0].slice(0, 80) : '');

export function contactValues(lead, map, charter) {
  const v = {};
  put(v, map['Lead Source'], sourceOf(lead));
  const track = map.Track;
  if (track) {
    const want = charter ? 'Charter' : 'Advisory';
    if (track.type === 'singleSelect' || track.type === 'multipleSelect') {
      // Only an option that is already there: a Track with other choices is the team's, and gets no new ones.
      const opt = (track.options || []).find((o) => lower(o.label).includes(charter ? 'charter' : 'advis'));
      if (opt) put(v, track, opt.label);
    } else put(v, track, want);
  }
  if (charter) {
    // An option that is already there is used as it is spelt in folk.
    const pick = (f, label) => ((f?.options || []).find((o) => lower(o.label) === lower(label)) || { label }).label;
    const stage = map['Lead Stage'];
    if (stage) put(v, stage, pick(stage, lead.source === 'estimate' ? 'Interest' : 'Request'));
    const quality = map['Lead Quality'];
    if (quality && lead.source === 'estimate') put(v, quality, pick(quality, (lead.quality || leadQuality(lead)).rank));
  }
  return v;
}

// For a contact who is already there: a value is written where the property is empty, and replaces what is
// there only when it moves them forward (Interest to Request, or a better Lead Quality). Never backwards.
const RANK = { low: 1, medium: 2, high: 3 };
const one = (c) => (Array.isArray(c) ? c[0] : c);
function shouldWrite(key, current, value, map) {
  if (blank(current)) return true;
  const cur = lower(typeof one(current) === 'object' && one(current) ? one(current).label || '' : one(current)); const val = lower(one(value));
  if (key === map['Lead Stage']?.name) return val === 'request' && cur !== 'request';
  if (key === map['Lead Quality']?.name) return (RANK[val] || 0) > (RANK[cur] || 0);
  return false;
}

// For the dashboard: what was written to Track and Lead Source, or why not.
const FILLABLE = ['textField', 'singleSelect', 'multipleSelect', 'numericField', 'dateField'];
function contactReport(map, values, names = ['Lead Source', 'Track']) {
  return names.map((n) => {
    const f = map[n];
    if (!f) return `${n}: not in folk, and it could not be added`;
    if (f.name in values) return `${n}: ${Array.isArray(values[f.name]) ? values[f.name][0] : values[f.name]}`;
    if (!FILLABLE.includes(f.type)) return `${n}: not filled, because in folk it is a ${f.type} property`;
    return n === 'Track' ? 'Track: not filled, because it has no Charter or Advisory choice in folk' : '';
  }).filter(Boolean).join('; ');
}
const contactNames = (lead, charter) => ['Lead Source', 'Track', ...(charter ? ['Lead Stage', ...(lead.source === 'estimate' ? ['Lead Quality'] : [])] : [])];
const blank = (c) => c == null || c === '' || (Array.isArray(c) && !c.length);

export function charterValues(lead, map) {
  const d = lead.details || {}; const v = {};
  const pets = d.pets && d.pets !== 'No' ? `Pets: ${d.pets === 'Yes' ? 'yes, no details given' : d.pets}` : '';
  const time = (t) => (/^\d{2}:\d{2}$/.test(String(t || '')) ? t : '');
  put(v, map.Context, [d.route, d.trip, d.passengers ? `${d.passengers} passenger${String(d.passengers) === '1' ? '' : 's'}` : '',
    time(d.time) ? `Outbound at ${d.time}` : '', d.returnDate ? `Return ${d.returnDate}${time(d.returnTime) ? ' at ' + d.returnTime : ''}` : '',
    d.aircraft, d.flightTime ? `Flight time ${d.flightTime}` : '', pets, d.budget ? `Budget: ${d.budget}` : '', lead.message ? `Note: ${lead.message}` : ''].filter(Boolean).join(' · '));
  put(v, map['Date of Flight'], d.date);
  put(v, map['Date of Return Flight'], d.returnDate);
  put(v, map['Outbound Time'], time(d.time));
  put(v, map['Inbound Time'], d.returnDate ? time(d.returnTime) : '');
  put(v, map.Passengers, /^\d{1,3}$/.test(String(d.passengers || '')) ? Number(d.passengers) : '');
  put(v, map['Deal Value'], Number(String(d.estimate || '').replace(/[^\d.]/g, '')) || '');
  if (d.route) put(v, map['Number of Sectors'], d.returnDate || /return|round/i.test(d.trip || '') ? 2 : 1);
  put(v, map.Source, sourceOf(lead));
  return v; // Contract Signing Date is the team's to fill in
}

// Makes the Deals list's Status field hold the pipeline's stages.
// - While the list has no deals, the stages are rebuilt so they sit in the right order.
// - Once it has deals, nothing is removed (removing a stage would clear it from those deals): folk's starter
//   "Lead" is renamed to the first stage if needed, and missing stages are added at the end.
// - A stage someone added by hand is always left alone.
async function ensureStages(gid, type, stages) {
  const base = `/groups/${gid}/custom-fields/${encodeURIComponent(type)}`;
  const d = await folk(`${base}?limit=100`);
  const selects = (d?.items || []).filter((x) => x.type === 'singleSelect');
  // The stage field: "Status", or (if it was renamed) the one that already holds the first stage.
  const status = selects.find((x) => lower(x.name) === 'status') || selects.find((x) => (x.options || []).some((o) => lower(o.label) === lower(stages[0][0]))) || selects.find((x) => /stage|pipeline/.test(lower(x.name)));
  if (!status) { await folk(base, { method: 'POST', idem: `pj-status-${gid}-${type}`, body: { type: 'singleSelect', name: 'Status', options: stages.map(([label, color]) => ({ label, color })) } }); return 'Status'; }
  let opts = status.options || [];
  const wanted = stages.map(([l]) => lower(l));
  const current = opts.map((o) => lower(o.label));
  if (wanted.every((w) => current.includes(w)) && !current.some((c) => FOLK_DEFAULT_STAGES.includes(c) && !wanted.includes(c))) return status.name; // already right
  const path = `${base}/${encodeURIComponent(status.name)}`;
  const first = stages[0];
  // The first stage: keep it if it is there, or rename folk's "Lead" to it.
  let firstOpt = opts.find((o) => lower(o.label) === lower(first[0]));
  if (!firstOpt) {
    const lead = opts.find((o) => lower(o.label) === 'lead' && o.id);
    if (lead) { await folk(path, { method: 'PATCH', body: { updateOptions: [{ id: lead.id, label: first[0], color: first[1] }] } }); firstOpt = { ...lead, label: first[0] }; opts = opts.map((o) => (o.id === lead.id ? firstOpt : o)); }
  }
  let empty = false;
  try { const list = await folk(`/groups/${gid}/${encodeURIComponent(type)}?limit=1`); empty = !(list?.items || []).length; } catch (e) { empty = false; }
  if (empty) {
    // No deals yet: clear folk's starter stages (except the first stage), then add the rest in order.
    const remove = opts.filter((o) => o.id && FOLK_DEFAULT_STAGES.concat(wanted).includes(lower(o.label)) && !(firstOpt && o.id === firstOpt.id)).map((o) => o.id);
    if (remove.length) await folk(path, { method: 'PATCH', body: { removeOptions: remove } });
    const add = stages.filter(([l]) => !(firstOpt && lower(l) === lower(firstOpt.label))).map(([label, color]) => ({ label, color }));
    if (add.length) await folk(path, { method: 'PATCH', body: { addOptions: add } });
  } else {
    const have = new Set(opts.map((o) => lower(o.label)));
    const add = stages.filter(([l]) => !have.has(lower(l))).map(([label, color]) => ({ label, color }));
    if (add.length) await folk(path, { method: 'PATCH', body: { addOptions: add } });
  }
  return status.name;
}

// The lists (object types) a group has. In folk these can be renamed, for example from "Deals" to "Requests".
async function objectTypes(gid) {
  const names = [];
  for (const entity of ['person', 'company']) {
    try { const d = await folk(`/groups/${gid}/custom-fields/${entity}?limit=100`); for (const x of d?.items || []) if (x.type === 'objectField') names.push(x.name); }
    catch (e) { if (entity === 'person') throw e; }
  }
  return [...new Set(names)];
}

const targetCache = {};
async function dealTarget(kind, fresh = false) {
  if (!fresh && targetCache[kind]) return targetCache[kind];
  const p = PIPELINES[kind];
  const gid = await groupId(p.group);
  if (!gid) return null;
  const types = await objectTypes(gid);
  // Use the list that is there (preferring one that sounds like deals or requests); add "Deals" only if the group has none.
  let type = (p.prefer || []).map((re) => types.find((t) => re.test(t))).find(Boolean) || types.find((t) => /deal|request|lead|enquir|inquir|opportunit|flight|charter|advis/i.test(t)) || types[0];
  if (!type) {
    type = p.list || DEAL_TYPE;
    await folk(`/groups/${gid}/custom-fields/person`, { method: 'POST', idem: `pj-dealtype-${gid}`, body: { type: 'objectField', name: type } });
    for (const body of p.fields) {
      await folk(`/groups/${gid}/custom-fields/${type}`, { method: 'POST', idem: `pj-dealfield-${gid}-${body.name}`, body }).catch((e) => console.error('[folk] field failed', body.name, e.message));
    }
  }
  let statusField = 'Status';
  try { statusField = (await ensureStages(gid, type, p.stages)) || 'Status'; } catch (e) { console.error('[folk] stages', e.message); }
  delete fieldCache[gid + '/' + type];
  targetCache[kind] = { kind, groupId: gid, groupName: p.group, type, first: p.stages[0][0], statusField };
  return targetCache[kind];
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

// Fills only the fields the Deals list really has; folk rejects a deal that names an unknown field.
export function dealValues(lead, fields, firstStage, statusField = 'Status') {
  const d = lead.details || {}; const v = {};
  const est = Number(String(d.estimate || '').replace(/[^\d.]/g, '')) || 0;
  for (const f of fields) {
    const n = lower(f.name);
    if (f.type === 'singleSelect' && f.options?.length) {
      if (n === lower(statusField)) v[f.name] = (f.options.find((o) => lower(o.label) === lower(firstStage || '')) || f.options[0]).label;
    } else if (f.type === 'numericField') {
      if (/estimate|value|amount/.test(n) && est) v[f.name] = est;
      else if (/pax|passenger/.test(n) && Number(d.passengers)) v[f.name] = Number(d.passengers);
    } else if (f.type === 'dateField') {
      if (/return/.test(n)) { if (d.returnDate) v[f.name] = d.returnDate; }
      else if (/depart/.test(n) && d.date) v[f.name] = d.date;
    } else if (f.type === 'textField') {
      if (/route/.test(n) && d.route) v[f.name] = d.route;
      else if (/aircraft/.test(n) && d.aircraft) v[f.name] = d.aircraft;
      else if (/topic/.test(n) && lead.subject) v[f.name] = lead.subject;
    }
  }
  return v;
}

// "LSZH - VTSP - LSZH // 01.01.2027": the ICAO code of each sector's airports, then the departure date.
const ICAO_SET = new Set([...Object.values(IATA_TO_ICAO), ...ICAO_ONLY]);
export function icaoOf(text) {
  const t = String(text || '').trim();
  const m = t.match(/\(([A-Za-z0-9]{3,4})\)\s*$/);
  const code = (m ? m[1] : /^[A-Za-z]{3,4}$/.test(t) ? t : '').toUpperCase();
  if (code && IATA_TO_ICAO[code]) return IATA_TO_ICAO[code];
  if (code && ICAO_SET.has(code)) return code;
  if (m) return code;
  const city = CITY_TO_ICAO[t.toLowerCase().replace(/\s+(international\s+)?airport$/, '')];
  return city || t.slice(0, 24).toUpperCase();
}
export function charterTitle(lead) {
  const d = lead.details || {};
  const [a, b] = String(d.route || '').split(' → ').map(icaoOf);
  if (!a || !b) return '';
  const back = d.returnDate || /return|round/i.test(d.trip || '');
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date || '');
  return [a, b, ...(back ? [a] : [])].join(' - ') + (date ? ` // ${date[3]}.${date[2]}.${date[1]}` : '');
}

// A task on the card to reach out, due two hours after the request arrived (Malta time, the team's clock).
async function reachOutTask(lead, deal, title) {
  const due = new Date(new Date(lead.createdAt || Date.now()).getTime() + 2 * 3600e3);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Malta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(due).map((x) => [x.type, x.value]));
  const who = [lead.name, lead.phone, lead.email].filter(Boolean).join(' · ');
  return folk('/tasks', { method: 'POST', idem: `pj-task-${lead.id}`, body: { entity: { id: deal.id }, title: `Reach out: ${title}`.slice(0, 250), dueAt: `${p.year}-${p.month}-${p.day}`, dueTime: `${p.hour}:${p.minute}`, description: `Flight request from the website. ${who}`.slice(0, 9000), isPublic: true } });
}

async function createDeal(lead, target, personId, linked, charter, retried = false) {
  const d = lead.details || {};
  const today = niceDay(String(lead.createdAt || new Date().toISOString()).slice(0, 10));
  const name = (charter
    ? [charterTitle(lead) || [shortRoute(d.route) || 'Flight request', niceDay(d.date)].filter(Boolean).join(' · ')]
    : [lead.subject || 'Advisory enquiry', lead.name, today]).filter(Boolean).join(' · ').slice(0, 990);
  const path = `/groups/${target.groupId}/${encodeURIComponent(target.type)}`;
  const base = { name, ...(linked && personId ? { people: [{ id: personId }] } : {}) };
  let values = {}; let report = '';
  try {
    if (charter) {
      // A charter flight carries the team's own properties, and the first stage.
      const status = (await dealFields(target)).find((x) => x.name === target.statusField && x.options?.length);
      if (status) values[status.name] = (status.options.find((o) => lower(o.label) === lower(target.first)) || status.options[0]).label;
      const map = await ensureFields(target.groupId, target.type, CHARTER_FLIGHT_FIELDS);
      const filled = charterValues(lead, map);
      Object.assign(values, filled);
      // For the dashboard: anything the card should carry that could not be written, and why.
      const want = { Context: 1, 'Date of Flight': d.date, 'Date of Return Flight': d.returnDate, 'Outbound Time': d.time, 'Inbound Time': d.returnDate && d.returnTime, Passengers: d.passengers, 'Deal Value': d.estimate, 'Number of Sectors': d.route, Source: 1 };
      report = Object.entries(want).filter(([, has]) => has).map(([n]) => { const f = map[n]; return !f ? `${n} (not in folk, and it could not be added)` : f.name in filled ? '' : `${n} (in folk it is a ${f.type} property, which the site cannot write)`; }).filter(Boolean).join(', ');
    } else values = dealValues(lead, await dealFields(target), target.first, target.statusField);
  } catch (e) { console.error('[folk] deal properties', e.message); }
  let deal;
  try { deal = await folk(path, { method: 'POST', idem: `pj-deal-${lead.id}`, body: { ...base, ...(Object.keys(values).length ? { customFieldValues: values } : {}) } }); }
  catch (e) {
    // The list was renamed in folk since we last looked: find it again and try once more.
    if (/ 404 /.test(e.message + ' ') && !retried) { const again = await dealTarget(target.kind, true); if (again) return createDeal(lead, again, personId, linked, charter, true); }
    if (!/ 4(00|22) /.test(e.message + ' ') || !Object.keys(values).length) throw e;
    deal = await folk(path, { method: 'POST', idem: `pj-deal2-${lead.id}`, body: base }); // a field did not fit: create the deal without fields
    if (deal) deal.noFields = e.message;
  }
  if (deal?.id) {
    const who = `Contact: ${lead.name}, ${lead.email}${lead.phone ? ', ' + lead.phone : ''}`;
    await folk('/notes', { method: 'POST', idem: `pj-dealnote-${lead.id}`, body: { entity: { id: deal.id }, visibility: 'public', content: (noteFor(lead) + '\n\n' + who).slice(0, 99000) } })
      .catch((e) => console.error('[folk] deal note failed', e.message));
  }
  if (deal?.id && charter) {
    try { await reachOutTask(lead, deal, name); deal.task = true; } catch (e) { console.error('[folk] task failed', e.message); deal.taskError = e.message; }
  }
  if (deal) { deal.listName = target.type; deal.title = name; deal.unfilled = report; }
  return deal;
}

// Returns { status: 'created' | 'exists' | 'off' | 'no-group' | 'error', personId?, dealId?, deal?, message }
// `deal` is 'created' or 'failed', or absent for a price-only estimate.
export async function sendToFolk(lead) {
  if (!FOLK_API_KEY) return { status: 'off', message: 'folk is not connected' };
  if (!lead.email) return { status: 'error', message: 'No email address' };
  try {
    const charter = isCharter(lead);
    const kind = charter ? 'charter' : 'advisory';
    const homeName = PIPELINES[kind].group;
    const wantsDeal = lead.source === 'quote' || (!charter && lead.source === 'contact');
    const homeGid = await groupId(homeName);
    if (!homeGid) return { status: 'no-group', message: `The folk group "${homeName}" could not be found or created, so nothing was added` };
    const otherGid = await groupId(PIPELINES[charter ? 'advisory' : 'charter'].group, false);
    const note = (id) => folk('/notes', { method: 'POST', idem: `pj-note-${lead.id}`, body: { entity: { id }, visibility: 'public', content: noteFor(lead) } }).catch((e) => console.error('[folk] note failed', e.message));

    const found = await folk(`/people?limit=1&filter[emails][eq]=${encodeURIComponent(lead.email)}`);
    const existing = found?.items?.[0];
    let out; let linked = false;
    if (!existing) {
      const parts = String(lead.name || '').trim().split(/\s+/);
      const body = { firstName: parts[0] || '', lastName: parts.slice(1).join(' '), emails: [lead.email], ...(lead.phone ? { phones: [String(lead.phone).slice(0, 30)] } : {}), groups: [{ id: homeGid }] };
      // Track and Lead Source, in this group. If folk will not take them, the contact is still created.
      let extra = {}; let props = '';
      try { const map = await ensureFields(homeGid, 'person', contactFieldsFor(charter)); extra = contactValues(lead, map, charter); props = contactReport(map, extra, contactNames(lead, charter)); }
      catch (e) { console.error('[folk] contact properties', e.message); props = 'Lead Source and Track not filled: folk would not list the properties (' + e.message + ')'; }
      let person;
      try { person = await folk('/people', { method: 'POST', idem: `pj-person-${lead.id}`, body: { ...body, ...(Object.keys(extra).length ? { customFieldValues: { [homeGid]: extra } } : {}) } }); }
      catch (e) {
        if (!/ 4(00|22) /.test(e.message + ' ') || !Object.keys(extra).length) throw e;
        console.error('[folk] contact created without Track and Lead Source', e.message);
        props = 'Lead Source and Track not filled: folk refused them (' + e.message + ')';
        person = await folk('/people', { method: 'POST', idem: `pj-person2-${lead.id}`, body });
      }
      if (person?.id) await note(person.id);
      linked = !!person?.id;
      out = { status: 'created', personId: person?.id, message: `Added to folk (${homeName}).${props ? ' ' + props + '.' : ''}` };
    } else {
      const ids = Array.isArray(existing.groups) ? existing.groups.map((g) => g && g.id).filter(Boolean) : null;
      const ours = !!ids && ids.some((id) => id === homeGid || (otherGid && id === otherGid));
      if (!ours) {
        // One of the team's own contacts: never changed.
        out = { status: 'exists', personId: existing.id, message: 'Already in folk as one of your own contacts, so their record was left unchanged.' };
      } else {
        linked = ids.includes(homeGid);
        // Track and Lead Source in this group: filled only where they are still empty, so the first source is kept.
        const cur = (existing.customFieldValues || {})[homeGid] || {};
        let extra = {}; let props = '';
        try {
          const map = await ensureFields(homeGid, 'person', contactFieldsFor(charter));
          const all = contactValues(lead, map, charter);
          for (const [k, val] of Object.entries(all)) if (shouldWrite(k, cur[k], val, map)) extra[k] = val;
          props = Object.keys(all).length && !Object.keys(extra).length ? 'Their properties were already set, and were left as they were' : contactReport(map, extra, contactNames(lead, charter).filter((n) => map[n] && map[n].name in extra));
        } catch (e) { console.error('[folk] contact properties', e.message); props = 'Lead Source and Track not filled: folk would not list the properties (' + e.message + ')'; }
        const withProps = Object.keys(extra).length ? { customFieldValues: { [homeGid]: extra } } : {};
        if (ids.length < 100 && (!linked || Object.keys(extra).length)) {
          // folk replaces the whole group list, so every group they are in is sent back (plus this one, if new to it).
          const groups = (linked ? ids : [...ids, homeGid]).map((id) => ({ id }));
          try { await folk(`/people/${existing.id}`, { method: 'PATCH', body: { groups, ...withProps } }); linked = true; }
          catch (e) {
            console.error('[folk] contact update failed', e.message);
            if (Object.keys(extra).length) props = 'Lead Source and Track not filled: folk refused them (' + e.message + ')';
            if (!linked) { try { await folk(`/people/${existing.id}`, { method: 'PATCH', body: { groups } }); linked = true; } catch (e2) { console.error('[folk] add to group failed', e2.message); } }
          }
        }
        await note(existing.id);
        out = { status: 'exists', personId: existing.id, message: `Already in folk: this request was added to their record${linked ? '' : ' as a note'}.${props ? ' ' + props + '.' : ''}` };
      }
    }

    if (wantsDeal) {
      try {
        const target = await dealTarget(kind);
        if (!target) throw new Error(`the group "${homeName}" was not found`);
        const deal = await createDeal(lead, target, out.personId, linked, charter);
        out = { ...out, deal: 'created', dealId: deal?.id || '', message: out.message + ` ${deal?.listName && deal.listName !== 'Deals' ? 'Added to ' + deal.listName : 'Deal created'} in ${target.groupName}` + (linked ? ', linked to them.' : ', not linked to them; their details are in the deal’s note.') + (deal?.noFields ? ` It has no stage or fields, because folk refused them (${deal.noFields}).` : '') + (deal?.unfilled && !deal.noFields ? ` Not filled on the card: ${deal.unfilled}.` : '') + (charter ? (deal?.task ? ' A task to reach out is set for two hours after the request.' : ` The reach-out task could not be added${deal?.taskError ? ' (' + deal.taskError + ')' : ''}.`) : '') };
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
