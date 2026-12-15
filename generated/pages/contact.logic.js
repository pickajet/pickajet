import DCLogic from '../../runtime/DCLogic';
export default class Component extends DCLogic {
_utm() { try { const q = new URLSearchParams(window.location.search); const o = {}; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'].forEach((k) => { if (q.get(k)) o[k] = q.get(k); }); return o; } catch (e) { return {}; } }
_today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
_focus(id) { setTimeout(() => { try { const el = document.getElementById(id); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } } catch (e) {} }, 30); }
// Country calling codes for the phone field: the visitor picks the country, and types the rest of the number.
_dialList() { if (!this._dl) { this._dl = 'AF:Afghanistan:93;AL:Albania:355;DZ:Algeria:213;AD:Andorra:376;AO:Angola:244;AG:Antigua and Barbuda:1268;AR:Argentina:54;AM:Armenia:374;AW:Aruba:297;AU:Australia:61;AT:Austria:43;AZ:Azerbaijan:994;BS:Bahamas:1242;BH:Bahrain:973;BD:Bangladesh:880;BB:Barbados:1246;BY:Belarus:375;BE:Belgium:32;BZ:Belize:501;BJ:Benin:229;BM:Bermuda:1441;BT:Bhutan:975;BO:Bolivia:591;BA:Bosnia and Herzegovina:387;BW:Botswana:267;BR:Brazil:55;VG:British Virgin Islands:1284;BN:Brunei:673;BG:Bulgaria:359;BF:Burkina Faso:226;BI:Burundi:257;KH:Cambodia:855;CM:Cameroon:237;CA:Canada:1;CV:Cape Verde:238;KY:Cayman Islands:1345;CF:Central African Republic:236;TD:Chad:235;CL:Chile:56;CN:China:86;CO:Colombia:57;KM:Comoros:269;CG:Congo:242;CD:Congo (DRC):243;CR:Costa Rica:506;CI:Côte d’Ivoire:225;HR:Croatia:385;CU:Cuba:53;CW:Curaçao:599;CY:Cyprus:357;CZ:Czechia:420;DK:Denmark:45;DJ:Djibouti:253;DM:Dominica:1767;DO:Dominican Republic:1809;EC:Ecuador:593;EG:Egypt:20;SV:El Salvador:503;GQ:Equatorial Guinea:240;ER:Eritrea:291;EE:Estonia:372;SZ:Eswatini:268;ET:Ethiopia:251;FO:Faroe Islands:298;FJ:Fiji:679;FI:Finland:358;FR:France:33;PF:French Polynesia:689;GA:Gabon:241;GM:Gambia:220;GE:Georgia:995;DE:Germany:49;GH:Ghana:233;GI:Gibraltar:350;GR:Greece:30;GL:Greenland:299;GD:Grenada:1473;GT:Guatemala:502;GG:Guernsey:44;GN:Guinea:224;GW:Guinea-Bissau:245;GY:Guyana:592;HT:Haiti:509;HN:Honduras:504;HK:Hong Kong:852;HU:Hungary:36;IS:Iceland:354;IN:India:91;ID:Indonesia:62;IR:Iran:98;IQ:Iraq:964;IE:Ireland:353;IM:Isle of Man:44;IL:Israel:972;IT:Italy:39;JM:Jamaica:1876;JP:Japan:81;JE:Jersey:44;JO:Jordan:962;KZ:Kazakhstan:7;KE:Kenya:254;XK:Kosovo:383;KW:Kuwait:965;KG:Kyrgyzstan:996;LA:Laos:856;LV:Latvia:371;LB:Lebanon:961;LS:Lesotho:266;LR:Liberia:231;LY:Libya:218;LI:Liechtenstein:423;LT:Lithuania:370;LU:Luxembourg:352;MO:Macao:853;MG:Madagascar:261;MW:Malawi:265;MY:Malaysia:60;MV:Maldives:960;ML:Mali:223;MT:Malta:356;MR:Mauritania:222;MU:Mauritius:230;MX:Mexico:52;MD:Moldova:373;MC:Monaco:377;MN:Mongolia:976;ME:Montenegro:382;MA:Morocco:212;MZ:Mozambique:258;MM:Myanmar:95;NA:Namibia:264;NP:Nepal:977;NL:Netherlands:31;NC:New Caledonia:687;NZ:New Zealand:64;NI:Nicaragua:505;NE:Niger:227;NG:Nigeria:234;MK:North Macedonia:389;NO:Norway:47;OM:Oman:968;PK:Pakistan:92;PS:Palestine:970;PA:Panama:507;PG:Papua New Guinea:675;PY:Paraguay:595;PE:Peru:51;PH:Philippines:63;PL:Poland:48;PT:Portugal:351;PR:Puerto Rico:1787;QA:Qatar:974;RO:Romania:40;RU:Russia:7;RW:Rwanda:250;KN:Saint Kitts and Nevis:1869;LC:Saint Lucia:1758;VC:Saint Vincent and the Grenadines:1784;WS:Samoa:685;SM:San Marino:378;SA:Saudi Arabia:966;SN:Senegal:221;RS:Serbia:381;SC:Seychelles:248;SL:Sierra Leone:232;SG:Singapore:65;SX:Sint Maarten:1721;SK:Slovakia:421;SI:Slovenia:386;SO:Somalia:252;ZA:South Africa:27;KR:South Korea:82;SS:South Sudan:211;ES:Spain:34;LK:Sri Lanka:94;SD:Sudan:249;SR:Suriname:597;SE:Sweden:46;CH:Switzerland:41;SY:Syria:963;TW:Taiwan:886;TJ:Tajikistan:992;TZ:Tanzania:255;TH:Thailand:66;TL:Timor-Leste:670;TG:Togo:228;TO:Tonga:676;TT:Trinidad and Tobago:1868;TN:Tunisia:216;TR:Türkiye:90;TM:Turkmenistan:993;TC:Turks and Caicos Islands:1649;UG:Uganda:256;UA:Ukraine:380;AE:United Arab Emirates:971;GB:United Kingdom:44;US:United States:1;UY:Uruguay:598;UZ:Uzbekistan:998;VU:Vanuatu:678;VA:Vatican City:39;VE:Venezuela:58;VN:Vietnam:84;YE:Yemen:967;ZM:Zambia:260;ZW:Zimbabwe:263'.split(';').map((x) => { const p = x.split(':'); return { iso: p[0], name: p[1], dial: p[2] }; }); } return this._dl; }
_dialOf(iso) { return (this._dialList().find((c) => c.iso === iso) || { dial: '356' }).dial; }
_dialOpts() { if (!this._do) { const all = this._dialList(); const opt = (c) => ({ v: c.iso, l: c.name + ' (+' + c.dial + ')' }); this._do = ["MT", "GB", "IT", "CH", "FR", "DE", "AE", "US"].map((i) => opt(all.find((c) => c.iso === i))).concat([{ v: '-', l: '──────────', off: true }], all.map(opt)); } return this._do; }
// A number pasted or typed with its own code (+44 7700…, 0044 7700…) sets the country and keeps the rest.
_splitPhone(v) { const t = String(v || '').trim().replace(/^00/, '+'); if (t[0] !== '+') return null; const d = t.replace(/\D/g, ''); if (d.length < 8) return null; const all = this._dialList(); let len = 0; all.forEach((c) => { if (d.startsWith(c.dial) && c.dial.length > len) len = c.dial.length; }); if (!len) return null; const same = all.filter((c) => c.dial.length === len && d.startsWith(c.dial)); const use = same.find((c) => c.iso === this.state.dialIso) || same.find((c) => ["MT", "GB", "IT", "CH", "FR", "DE", "AE", "US"].includes(c.iso)) || same[0]; let i = 1, n = 0; while (i < t.length && n < len) { if (/\d/.test(t[i])) n++; i++; } return { iso: use.iso, rest: t.slice(i).trim() }; }
_fullPhone(n) { const t = String(n || '').trim(); if (!t) return ''; if (t[0] === '+') return t; return '+' + this._dialOf(this.state.dialIso) + ' ' + t.replace(/^0+(?=\d)/, ''); }
_guessDial() { try { const r = ((navigator.language || '').split('-')[1] || '').toUpperCase(); if (r && r !== 'US' && this._dialList().some((c) => c.iso === r) && this.state.dialIso === 'MT' && !this.state.dialTouched) this.setState({ dialIso: r }); } catch (e) {} }
_submit(e) {
  e && e.preventDefault && e.preventDefault();
  const st = this.state; if (st.sending) return;
  const adv = st.mode === 'advisory';
  const t = (v) => String(v || '').trim();
  const name = t(st.name), email = t(st.email), phone = this._fullPhone(st.phone), msg = t(st.msg), from = t(st.from), to = t(st.to);
  const err = {};
  if (!adv) { if (from.length < 2) err.from = 1; if (to.length < 2) err.to = 1; if (!st.dep || st.dep < this._today()) err.dep = 1; if (st.ret && st.dep && st.ret < st.dep) err.ret = 1; }
  if (name.length < 2) err.name = 1;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) err.email = 1;
  if (!/^\+\d[\d\s().-]{6,}$/.test(phone) || phone.replace(/\D/g, '').length < 8) err.phone = 1;
  if (adv && msg.length < 10) err.msg = 1;
  if (!st.consent) err.consent = 1;
  const order = adv ? ['name', 'email', 'phone', 'msg', 'consent'] : ['from', 'to', 'dep', 'ret', 'name', 'email', 'phone', 'consent'];
  const first = order.find((k) => err[k]);
  if (first) { this.setState({ err, sendError: '' }); this._focus('ct-' + first); return; }
  const TOPIC = this._topics().find((x) => x.id === st.topic) || this._topics()[0];
  const body = adv
    ? { source: 'contact', name, email, phone, subject: TOPIC.subject, message: msg, details: {} }
    : { source: 'quote', subject: 'Flight request', name, email, phone, message: msg, details: { route: from + ' → ' + to, trip: st.ret ? 'Return' : 'One way', date: st.dep, returnDate: st.ret || '', time: st.depTime || '', returnTime: st.ret ? (st.retTime || '') : '', passengers: String(st.pax) } };
  Object.assign(body, { consent: true, website: st.website || '', startedAt: this._t0, page: window.location.pathname, utm: this._utm() });
  this.setState({ sending: true, sendError: '', err: {} });
  fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
    .then(({ ok, j }) => { if (ok && j.ok) { this.setState({ sent: true, sending: false, copySent: !!j.copySent, sentMode: st.mode }); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (x) {} } else this.setState({ sending: false, sendError: (j && j.error) || 'Sorry, that did not send. Please try again, or email ' + (adv ? 'advisory' : 'sales') + '@pickajet.com.' }); })
    .catch(() => this.setState({ sending: false, sendError: 'Sorry, that did not send. Please try again, or message us on WhatsApp at +356 7900 1629.' }));
}
_loadAirports() { if (this._ap) return; this._ap = true; fetch('/assets/86ded3cc83007894a088b945724ae7fd.json').then((r) => r.json()).then((rows) => this.setState({ airports: rows })).catch(() => { this._ap = false; }); }
_search(q) {
  const rows = this.state.airports; if (!rows) return [];
  const t = String(q || '').trim().toLowerCase(); if (t.length < 2) return [];
  const scored = [];
  for (const row of rows) {
    const iata = (row[1] || '').toLowerCase(), icao = row[0].toLowerCase(), name = row[2].toLowerCase(), city = (row[3] || '').toLowerCase(), country = (row[4] || '').toLowerCase();
    let sc = -1;
    if (iata === t || icao === t) sc = 100; else if (city.startsWith(t)) sc = 60; else if (name.startsWith(t)) sc = 50; else if (city.includes(t) || name.includes(t)) sc = 30; else if (country.startsWith(t)) sc = 10;
    if (sc >= 0) scored.push([sc + (row[7] ? 5 : 0), row]);
  }
  scored.sort((x, y) => y[0] - x[0]);
  return scored.slice(0, 6).map((x) => x[1]);
}
// The same calendar as the charter estimator. Departure closes it; the return date is optional.
_cal() {
  const s = this.state;
  const pad = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = isoOf(new Date());
  const fmt = (v, opts) => new Date(v + 'T00:00:00').toLocaleDateString('en-GB', opts);
  const long = { weekday: 'short', day: 'numeric', month: 'short' };
  const short = { day: 'numeric', month: 'short', year: 'numeric' };
  const pickRet = s.calPick === 'ret';
  const base = s.calMonth || ((pickRet && s.ret ? s.ret : s.dep) || today).slice(0, 7);
  const addM = (ym, k) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + k, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  const clearErr = (...ks) => { const err = Object.assign({}, this.state.err); ks.forEach((k) => delete err[k]); return err; };
  const pick = (v) => {
    const st = this.state;
    if (st.calPick !== 'ret') { this.setState({ dep: v, ret: st.ret && st.ret < v ? '' : st.ret, err: clearErr('dep', 'ret'), calOpen: false, calMonth: '' }); return; }
    if (!st.dep || v < st.dep) { this.setState({ dep: v, ret: '', err: clearErr('dep', 'ret') }); return; } // no departure yet (or earlier than it): this becomes the departure
    this.setState({ ret: v, err: clearErr('ret'), calOpen: false, calMonth: '' });
  };
  const month = (ym) => {
    const y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push({ label: '', aria: '', pressed: 'false', dis: 'true', tab: '-1', pick: () => {}, bg: 'transparent', fg: 'transparent', cur: 'default', vis: 'hidden', ring: 'none', strike: 'none' });
    for (let d = 1; d <= n; d++) {
      const v = ym + '-' + pad(d), past = v < today;
      const end = v === s.dep || v === s.ret;
      const mid = s.dep && s.ret && v > s.dep && v < s.ret;
      cells.push({ label: String(d), aria: fmt(v, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (past ? ', unavailable' : ''),
        pressed: end ? 'true' : 'false', dis: past ? 'true' : 'false', tab: past ? '-1' : '0', pick: past ? () => {} : () => pick(v),
        bg: end ? '#021932' : mid ? '#E8EBEE' : 'transparent', fg: end ? '#FFFFFF' : past ? '#B9C0C6' : '#021932',
        cur: past ? 'default' : 'pointer', vis: 'visible', ring: v === today && !end ? 'inset 0 -2px 0 #D4B668' : 'none', strike: 'none' });
    }
    return cells;
  };
  const title = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const atStart = base <= today.slice(0, 7);
  const nights = s.dep && s.ret ? Math.round((new Date(s.ret) - new Date(s.dep)) / 86400000) : 0;
  const open = !!s.calOpen;
  return {
    depLabel: s.dep ? fmt(s.dep, short) : 'Add date', retLabel: s.ret ? fmt(s.ret, short) : 'Add date', depEmpty: s.dep ? 'false' : 'true', retEmpty: s.ret ? 'false' : 'true', hasRet: !!s.ret,
    depExp: open && !pickRet ? 'true' : 'false', retExp: open && pickRet ? 'true' : 'false',
    openDep: () => this.setState({ calOpen: !(this.state.calOpen && this.state.calPick !== 'ret'), calPick: 'dep', calMonth: '', open: '' }),
    openRet: () => this.setState({ calOpen: !(this.state.calOpen && this.state.calPick === 'ret'), calPick: 'ret', calMonth: '', open: '' }),
    clearRet: () => this.setState({ ret: '', err: clearErr('ret') }),
    calOpen: open, calClose: () => this.setState({ calOpen: false, calMonth: '' }),
    calClear: () => this.setState(this.state.calPick === 'ret' ? { ret: '' } : { dep: '', ret: '' }),
    calPrev: () => { if (!atStart) this.setState({ calMonth: addM(base, -1) }); }, calNext: () => this.setState({ calMonth: addM(base, 1) }),
    prevDisabled: atStart ? 'true' : 'false', prevColor: atStart ? '#C9CFD4' : '#021932', prevCursor: atStart ? 'default' : 'pointer',
    calHint: pickRet ? (s.dep ? 'Choose your return date' : 'Choose your departure date first') : 'Choose your departure date',
    calSummary: s.dep ? (s.ret ? fmt(s.dep, long) + ' → ' + fmt(s.ret, long) + ' · ' + nights + (nights === 1 ? ' night' : ' nights') : 'Departing ' + fmt(s.dep, Object.assign({ year: 'numeric' }, long))) : 'No dates selected',
    m0Title: title(base), m1Title: title(addM(base, 1)), m0Days: month(base), m1Days: month(addM(base, 1))
  };
}
_topics() { return [
  { id: 'acquisition', label: 'Acquisition', subject: 'Acquisition' },
  { id: 'oversight', label: 'Owner oversight', subject: 'Owner oversight' },
  { id: 'aoc', label: 'AOC certification in Malta', subject: 'AOC certification in Malta' },
  { id: 'other', label: 'Other', subject: 'Other' } ]; }

constructor(props) { super(props); this.state = { mode: 'advisory', topic: 'acquisition', name: '', email: '', phone: '', msg: '', from: '', to: '', dep: '', ret: '', pax: 2, depTime: '', retTime: '', dialIso: 'MT', dialTouched: false, website: '', consent: false, err: {}, sent: false, sending: false, sendError: '' }; }
componentDidMount() {
  this._guessDial();
  try { const h = (window.location.hash || '').replace('#', '').toLowerCase(); const q = new URLSearchParams(window.location.search); const k = h || (q.get('type') || q.get('topic') || '').toLowerCase();
    if (k === 'flight' || k === 'charter') this.setState({ mode: 'charter' });
    else { const map = { own: 'acquisition', buy: 'acquisition', acquisition: 'acquisition', oversight: 'oversight', aoc: 'aoc', other: 'other', unsure: 'other' }; if (map[k]) this.setState({ mode: 'advisory', topic: map[k] }); } } catch (e) {}
}
renderVals() {
if (!this._t0) this._t0 = Date.now();
const st = this.state, adv = st.mode === 'advisory', E = st.err || {};
const setv = (k) => (e) => { const v = e.target.value; const err = Object.assign({}, this.state.err); delete err[k]; this.setState(k === 'from' || k === 'to' ? { [k]: v, err, open: k } : { [k]: v, err }); };
const out = {
  notSent: !st.sent, sent: !!st.sent, advOn: adv ? 'true' : 'false', chOn: adv ? 'false' : 'true', showAdv: adv, showCh: !adv,
  showAdvisory: () => this.setState({ mode: 'advisory', sendError: '', err: {} }), showCharter: () => this.setState({ mode: 'charter', sendError: '', err: {} }),
  topics: this._topics().map((x) => ({ label: x.label, on: st.topic === x.id ? 'true' : 'false', pick: () => this.setState({ topic: x.id }) })),
  today: this._today(), retMin: st.dep || this._today(),
  pax: st.pax, paxDown: () => this.setState({ pax: Math.max(1, this.state.pax - 1) }), paxUp: () => this.setState({ pax: Math.min(19, this.state.pax + 1) }),
  submit: (e) => this._submit(e), sending: !!st.sending, sendError: st.sendError || '',
  advBtn: st.sending ? 'Sending…' : 'Send enquiry', chBtn: st.sending ? 'Sending…' : 'Request flight options',
  website: st.website, on_website: setv('website'),
  nextTitle: adv ? 'What happens next' : 'What happens with a flight request',
  steps: adv ? [
    { n: '01', title: 'We reply', body: 'An adviser reads your note and replies within 24 hours.' },
    { n: '02', title: 'A short call', body: 'We talk through the decision, what you have in place and who else is advising you.' },
    { n: '03', title: 'Written scope and fee', body: 'You receive a proposal setting out the work, who we act for and the fee. Nothing starts until you agree it.' } ] : [
    { n: '01', title: 'We check availability', body: 'We source suitable aircraft from licensed operators for your route and dates.' },
    { n: '02', title: 'You receive options', body: 'Aircraft, timings and price for each option, so you can compare them.' },
    { n: '03', title: 'We coordinate the trip', body: 'Once you confirm, we manage the details through to your journey.' } ],
  doneEyebrow: st.sentMode === 'charter' ? 'Flight request sent' : 'Enquiry sent',
  doneTitle: 'Thank you' + (String(st.name || '').trim() ? ', ' + String(st.name).trim().split(/\s+/)[0] : '') + '. ' + (st.sentMode === 'charter' ? 'Our charter team has your request.' : 'Your enquiry is with us.'),
  doneBody: (st.sentMode === 'charter' ? 'We will come back to you with aircraft options within 24 hours.' : 'An adviser will reply within 24 hours to arrange a short call.') + (st.copySent ? ' A copy of your request is on its way to ' + st.email + '.' : ''),
  reset: () => this.setState({ sent: false, msg: '', sendError: '' })
};
const short = (n) => String(n).replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, '');
['from', 'to'].forEach((k) => {
  const open = st.open === k;
  const sugs = open ? this._search(st[k]).map((row) => ({ code: row[1] || row[0], name: short(row[2]), place: [row[3], row[4]].filter(Boolean).join(', '), pick: (e) => { e && e.preventDefault && e.preventDefault(); const err = Object.assign({}, this.state.err); delete err[k]; this.setState({ [k]: short(row[2]) + ' (' + (row[1] || row[0]) + ')', open: '', err }); } })) : [];
  out[k + 'Sugs'] = sugs; out[k + 'Open'] = open && sugs.length > 0; out[k + 'Exp'] = open && sugs.length > 0 ? 'true' : 'false';
  out['focus_' + k] = () => { this._loadAirports(); this.setState({ open: k }); };
  out['blur_' + k] = () => setTimeout(() => { if (this.state.open === k) this.setState({ open: '' }); }, 150);
});
Object.assign(out, this._cal());
const times = (first) => [{ v: '', l: first }].concat(Array.from({ length: 48 }, (_, i) => { const t = String(Math.floor(i / 2)).padStart(2, '0') + ':' + (i % 2 ? '30' : '00'); return { v: t, l: t }; }));
out.depTime = st.depTime || ''; out.retTime = st.retTime || ''; out.depTimeOpts = times('Time (optional)'); out.retTimeOpts = times('Time (optional)');
out.depTimeEmpty = st.depTime ? 'false' : 'true'; out.retTimeEmpty = st.retTime ? 'false' : 'true';
out.onDepTime = (e) => this.setState({ depTime: e.target.value }); out.onRetTime = (e) => this.setState({ retTime: e.target.value });
out.consentOn = st.consent ? 'true' : 'false'; out.err_consent = !!E.consent; out.inv_consent = E.consent ? 'true' : 'false';
out.toggleConsent = () => { const err = Object.assign({}, this.state.err); delete err.consent; this.setState({ consent: !this.state.consent, err }); };
['name', 'email', 'phone', 'msg', 'from', 'to', 'dep', 'ret'].forEach((k) => { out[k] = st[k]; out['on_' + k] = setv(k); out['err_' + k] = !!E[k]; out['inv_' + k] = E[k] ? 'true' : 'false'; });
out.on_phone = (e) => { const err = Object.assign({}, this.state.err); delete err.phone; const sp = this._splitPhone(e.target.value); this.setState(sp ? { dialIso: sp.iso, dialTouched: true, phone: sp.rest, err } : { phone: e.target.value, err }); };
out.dialIso = st.dialIso; out.dialShown = '+' + this._dialOf(st.dialIso); out.dialOpts = this._dialOpts(); out.onDial = (e) => this.setState({ dialIso: e.target.value, dialTouched: true });
return out;
}
}
