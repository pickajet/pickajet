import DCLogic from '../../runtime/DCLogic';
export default class Component extends DCLogic {
_utm() { try { const q = new URLSearchParams(window.location.search); const o = {}; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'].forEach((k) => { if (q.get(k)) o[k] = q.get(k); }); return o; } catch (e) { return {}; } }
_q(a) { return a ? a.code + ' · ' + String(a.name).replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, '') : ''; }
_unlock(asQuote) { const st = this.state; if (st.unlocked) { if (asQuote) this._sendLead(st.gateName, st.gateEmail, st.gatePhone, "quote"); return; } const n = (st.gateName || '').trim(), m = (st.gateEmail || '').trim(), p = (st.gatePhone || '').trim();
  const errDep = !st.depDate || st.depDate < (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(); const errRet = st.trip === 'return' && (!st.retDate || st.retDate < st.depDate); const errBudget = false; const errPet = !!st.pets && (st.petDesc || '').trim().length < 3; const errName = n.length < 2 || !/\s/.test(n), errEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m), errPhone = !!p && (!/^\+?[\d\s().-]{7,20}$/.test(p) || p.replace(/\D/g, '').length < 7);
  const errAir = !st.from || !st.to; const errConsent = !st.consent; if (errAir || errDep || errRet || errPet || errName || errEmail || errPhone || errBudget || errConsent) { this.setState({ errDep, errRet, errPet, errName, errEmail, errPhone, errBudget, errConsent, quoteErr: !!asQuote }); if (asQuote) { try { const t = errDep || errRet || errPet ? document.querySelector("section button.pj-field[aria-haspopup]") : (document.getElementById("pj-gate-name") || {}).form; t && t.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (x) {} } } else { this.setState({ unlocked: true, gateName: n, gateEmail: m, gatePhone: p, errName: false, errEmail: false, errPhone: false }); this._sendLead(n, m, p, asQuote ? "quote" : "estimate"); } }
_sendLead(n, m, p, kind) { kind = kind || "estimate"; const isQ = kind === "quote"; if (isQ) this.setState({ quoteBusy: true, quoteErr: false, quoteFail: false, quoteMsg: '' }); try { const st = this.state; const L = this._lead || {}; const bl = { 'u10': 'Under €10,000', '10-25': '€10,000–25,000', '25-50': '€25,000–50,000', '50+': 'Over €50,000', 'unsure': 'Not sure yet' }[st.budget] || st.budget || '';
  fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: kind, consent: true, subject: isQ ? 'Flight request' : '', name: n, email: m, phone: p, website: st.gateHp || '', startedAt: this._t0, page: window.location.pathname, utm: this._utm(), details: Object.assign({}, L, { budget: bl }) }) })
   .then((r) => r.json()).then((j) => { if (isQ) { this.setState(j && j.ok ? { quoteBusy: false, quoteSent: true, unlocked: true } : { quoteBusy: false, quoteFail: true, quoteMsg: (j && j.error) || '' }); } else if (j && j.copySent) this.setState({ copySent: true }); }).catch(() => { if (isQ) this.setState({ quoteBusy: false, quoteFail: true }); }); } catch (e) { if (isQ) this.setState({ quoteBusy: false, quoteFail: true }); } }

constructor(props) { super(props); this.state = Object.assign({ active: "estimate" }, { sent: false, unlocked: false, gateName: '', gateEmail: '', gatePhone: '', errName: false, errEmail: false, errPhone: false, budget: '', errBudget: false, pets: false, petDesc: '', errPet: false, depDate: '', retDate: '', calOpen: false, calPick: 'dep', calMonth: '', errDep: false, errRet: false, gateHp: '', consent: false, errConsent: false, depTime: '', retTime: '', isReturn: false, pax: 2, cat: 'light', trip: 'oneway', rangeCat: 'light', data: null, loadErr: false, from: null, to: { code: 'CMF', name: 'Chambéry-Savoie Airport (for Courchevel, Méribel)', place: 'Chambéry/Aix-les-Bains, France', lat: 45.638, lon: 5.88 }, fromQuery: '', toQuery: 'CMF · Chambéry-Savoie', fromOpen: false, toOpen: false }); }
componentDidMount() {
const ids = ["estimate", "range", "process", "pets", "ownership", "destinations"];
try {
this._io = new IntersectionObserver((entries) => { entries.forEach((e) => { if (e.isIntersecting) this.setState({ active: e.target.id }); }); }, { rootMargin: '-35% 0px -60% 0px' });
ids.forEach((id) => { const el = document.getElementById(id); if (el) this._io.observe(el); });
} catch (err) {}
}
// The airport list is large, so it is fetched the first time someone uses From or To, not with the page.
_loadAirports() { if (this._ap) return; this._ap = true; fetch('/assets/86ded3cc83007894a088b945724ae7fd.json').then((r) => r.json()).then((rows) => this.setState({ data: rows, loadErr: false })).catch(() => { this._ap = false; this.setState({ loadErr: true }); }); }
componentWillUnmount() { if (this._io) this._io.disconnect(); }

renderVals() {
const s = this.state;
const ids = ["estimate", "range", "process", "pets", "ownership", "destinations"]; const labels = ["Cost estimator", "Nonstop range", "How it works", "Pets", "Ownership", "Destinations"];
const jumps = ids.map((id, i) => ({ label: labels[i], href: '#' + id, current: s.active === id ? 'location' : 'false', color: s.active === id ? '#FFFFFF' : 'rgba(255,255,255,0.68)', line: s.active === id ? '#D4B668' : 'transparent' }));
return Object.assign({ jumps }, (() => { 
const CATS = [
 { id:'light', name:'Light jet', seats:'Up to 7 seats', example:'Phenom 300', max:7, range:3000, speed:700, hi:5500 },
 { id:'mid', name:'Midsize jet', seats:'Up to 8 seats', example:'Citation XLS+', max:8, range:3800, speed:740, hi:7500 },
 { id:'super', name:'Super-midsize', seats:'Up to 9 seats', example:'Challenger 350', max:9, range:5600, speed:800, hi:9000 },
 { id:'heavy', name:'Heavy jet', seats:'Up to 13 seats', example:'Falcon 2000', max:13, range:6500, speed:820, hi:14000 },
 { id:'ulr', name:'Ultra-long-range', seats:'Up to 14 seats', example:'Global 6000', max:14, range:11000, speed:850, hi:18000 } ];
const R = Math.PI / 180, ER = 6371;
const MLA0 = { code: 'MLA', name: 'Malta International Airport', place: 'Valletta, Malta', lat: 35.857, lon: 14.478 }; const noFrom = !s.from, noTo = !s.to, missing = noFrom || noTo; const A = s.from || s.to || MLA0, B = s.to || A;
const ap = (row) => ({ code: row[1] || row[0], name: row[2], place: [row[3], row[4]].filter(Boolean).join(', '), lat: row[5], lon: row[6] });
const search = (q) => {
  if (!s.data) return [];
  const t = (q || '').trim().toLowerCase(); if (t.length < 2) return [];
  const scored = [];
  for (const row of s.data) {
    const iata = (row[1] || '').toLowerCase(), icao = row[0].toLowerCase(), name = row[2].toLowerCase(), city = (row[3] || '').toLowerCase(), country = (row[4] || '').toLowerCase();
    let sc = -1;
    if (iata === t || icao === t) sc = 100;
    else if (city.startsWith(t)) sc = 60;
    else if (name.startsWith(t)) sc = 50;
    else if (city.includes(t) || name.includes(t)) sc = 30;
    else if (country.startsWith(t)) sc = 10;
    if (sc >= 0) scored.push([sc + (row[7] ? 5 : 0), row]);
  }
  scored.sort((x, y) => y[0] - x[0]);
  return scored.slice(0, 6).map((x) => x[1]);
};
const sugs = (side) => search(s[side + 'Query']).map((row) => { const a = ap(row); return Object.assign(a, { pick: () => this.setState({ [side]: a, [side + 'Query']: a.code + ' · ' + String(a.name).replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, ''), [side + 'Open']: false }) }); });
const fromSugs = s.fromOpen ? sugs('from') : [], toSugs = s.toOpen ? sugs('to') : [];
const loadingMsg = s.loadErr ? 'Airport list unavailable. Try again shortly.' : (s.data ? 'No airport found. Try a city or a three-letter code.' : 'Loading airports…');
const dist = (p, q) => { const h = Math.sin((q.lat - p.lat) * R / 2) ** 2 + Math.cos(p.lat * R) * Math.cos(q.lat * R) * Math.sin((q.lon - p.lon) * R / 2) ** 2; return 2 * ER * Math.asin(Math.sqrt(h)); };
const same = missing || (A.code === B.code && A.lat === B.lat);
const km = Math.round(dist(A, B) * 1.05);
const fits = (c) => s.pax <= c.max && km <= c.range;
let cat = CATS.find((c) => c.id === s.cat);
if (!same && !fits(cat)) cat = CATS.find(fits) || CATS[CATS.length - 1];
const legH = same ? 0 : km / cat.speed + 0.3;
const legs = s.trip === 'return' ? 2 : 1;
const totH = Math.max(legH * legs, legs);
const fmtT = (x) => { const m = Math.round(x * 60); return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; };
const eur = (x) => '€' + (Math.round(x / 500) * 500).toLocaleString('en-GB');
if (!this._t0) this._t0 = Date.now();
this._lead = { route: A.name + ' (' + A.code + ') → ' + B.name + ' (' + B.code + ')', aircraft: cat.name, estimate: same ? '' : eur(totH * cat.hi), flightTime: same ? '' : fmtT(totH), passengers: String(s.pax), trip: s.trip === 'return' ? 'Return' : 'One way', date: s.depDate || '', returnDate: s.trip === 'return' ? (s.retDate || '') : '', pets: s.pets ? ((s.petDesc || '').trim() || 'Yes') : 'No', time: s.depTime || '', returnTime: s.trip === 'return' ? (s.retTime || '') : '' };
// projection: equirectangular on a 3000x500 strip (three world copies), centre copy offset 1000
const PX = (lon) => (lon + 180) / 360 * 1000 + 1000, PY = (lat) => (90 - lat) / 180 * 500;
// great-circle points with continuous longitude
const gc = (p, q, n) => { const la1 = p.lat * R, lo1 = p.lon * R, la2 = q.lat * R, lo2 = q.lon * R;
  const d = 2 * Math.asin(Math.sqrt(Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2));
  const pts = []; let prev = null;
  for (let i = 0; i <= n; i++) { const f = i / n; let lat, lon;
    if (d < 1e-9) { lat = p.lat; lon = p.lon; } else {
      const a = Math.sin((1 - f) * d) / Math.sin(d), b = Math.sin(f * d) / Math.sin(d);
      const x = a * Math.cos(la1) * Math.cos(lo1) + b * Math.cos(la2) * Math.cos(lo2), y = a * Math.cos(la1) * Math.sin(lo1) + b * Math.cos(la2) * Math.sin(lo2), z = a * Math.sin(la1) + b * Math.sin(la2);
      lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / R; lon = Math.atan2(y, x) / R; }
    if (prev !== null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; }
    prev = lon; pts.push([PX(lon), PY(lat)]); }
  return pts; };
const pts = gc(A, B, 64);
const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
let vw = Math.max((x1 - x0) * 1.6, 90), vh = Math.max((y1 - y0) * 1.9, 56);
if (vw / vh > 1.6) vh = vw / 1.6; else vw = vh * 1.6;
const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
let vy = Math.min(Math.max(cy - vh / 2, 0), 500 - Math.min(vh, 500)); const vx = cx - vw / 2;
if (vh > 500) { vh = 500; vw = 800; vy = 0; }
const pct = (x, y) => [((x - vx) / vw * 100).toFixed(2), ((y - vy) / vh * 100).toFixed(2)];
const [aX, aY] = pct(pts[0][0], pts[0][1]), [bX, bY] = pct(pts[pts.length - 1][0], pts[pts.length - 1][1]);
const mid = pts[Math.floor(pts.length / 2)]; const [midX, midY] = pct(mid[0], mid[1]);
const routePath = 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
// range rings around the departure airport
const ring = (p, km) => { const d = km / ER, la1 = p.lat * R, lo1 = p.lon * R; const out = []; let prev = null;
  for (let i = 0; i <= 180; i++) { const brg = i * 2 * R;
    const la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(brg));
    let lo2 = (lo1 + Math.atan2(Math.sin(brg) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2))) / R;
    if (prev !== null) { while (lo2 - prev > 180) lo2 -= 360; while (lo2 - prev < -180) lo2 += 360; } prev = lo2;
    out.push(PX(lo2).toFixed(1) + ' ' + PY(la2 / R).toFixed(1)); }
  return 'M' + out.join(' L') + 'Z'; };
const rc = CATS.find((c) => c.id === s.rangeCat) || CATS[0];
const rings = CATS.map((c) => ({ d: ring(A, c.range), fill: c.id === rc.id ? 'rgba(212,182,104,0.10)' : 'none', stroke: c.id === rc.id ? '#D4B668' : 'rgba(255,255,255,0.22)', w: c.id === rc.id ? '1.6' : '0.8' }));
const rvw = Math.min(Math.max(rc.range / 111 * 1000 / 360 * 2.6, 140), 800), rvh = rvw / (16 / 9);
const rcx = PX(A.lon), rcy = PY(A.lat);
const rvx = rcx - rvw / 2, rvy = rcy - rvh / 2;
return {
 sent: !!s.sent, notSent: !s.sent, isReturn: !!s.isReturn,
 toggleReturn: () => this.setState({ isReturn: !s.isReturn }), send: () => this.setState({ sent: true }), reset: () => this.setState({ sent: false }),
 fromQuery: s.fromQuery, toQuery: s.toQuery, fromLabel: A.place ? A.name + ' — ' + A.place : A.name, toLabel: B.place ? B.name + ' — ' + B.place : B.name,
 onFromInput: (e) => { this._loadAirports(); this.setState({ fromQuery: e.target.value, fromOpen: true }); }, onToInput: (e) => { this._loadAirports(); this.setState({ toQuery: e.target.value, toOpen: true }); },
 onFromFocus: (e) => { this._loadAirports(); e.target.select && e.target.select(); this.setState({ fromOpen: true }); }, onToFocus: (e) => { this._loadAirports(); e.target.select && e.target.select(); this.setState({ toOpen: true }); },
 onFromBlur: () => setTimeout(() => this.setState({ fromOpen: false, fromQuery: this._q(this.state.from) }), 150),
 onToBlur: () => setTimeout(() => this.setState({ toOpen: false, toQuery: this._q(this.state.to) }), 150),
 fromOpen: s.fromOpen && (s.fromQuery || '').trim().length >= 2, toOpen: s.toOpen && (s.toQuery || '').trim().length >= 2,
 fromSugs, toSugs, fromNone: fromSugs.length === 0, toNone: toSugs.length === 0, loadingMsg,
 pax: s.pax, paxDown: () => this.setState({ pax: Math.max(1, s.pax - 1) }), paxUp: () => this.setState({ pax: Math.min(14, s.pax + 1) }),
 isOneWay: s.trip === 'oneway', isReturnTrip: s.trip === 'return', setReturn: () => this.setState({ trip: 'return' }), setOneWay: () => this.setState({ trip: 'oneway' }),
 catValue: cat.id, onCat: (e) => this.setState({ cat: e.target.value }), catSub: cat.seats + ' · ' + cat.range.toLocaleString('en-GB') + ' km nonstop', cats: CATS.map((c) => { const ok = same || fits(c); const sel = c.id === cat.id; return { id: c.id, optDisabled: !ok, optLabel: c.name + ' · ' + c.example + (ok ? '' : ' (' + (s.pax > c.max ? 'too few seats' : 'needs a fuel stop') + ')'), name: c.name, seats: c.seats, example: c.example, range: c.range.toLocaleString('en-GB'), selected: sel, available: ok && !sel, unavailable: !ok, reason: s.pax > c.max ? 'Too few seats' : 'Needs a fuel stop', pick: () => this.setState({ cat: c.id }) }; }),
 unlocked: !!s.unlocked, locked: !s.unlocked, gateName: s.gateName, gateEmail: s.gateEmail, gatePhone: s.gatePhone,
 todayIso: (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(),
 depDate: s.depDate, retDate: s.retDate, retMin: s.depDate || '', errDep: !!s.errDep, errRet: !!s.errRet && s.trip === 'return', errDates: (!!s.errDep || (!!s.errRet && s.trip === 'return') || (!!s.errPet && !!s.pets)), formMissing: (!!s.errDep || (!!s.errRet && s.trip === 'return')) ? (s.errPet && s.pets ? 'Add your travel dates and describe your pet in the form first.' : 'Add your travel dates in the form first.') : 'Describe your pet in the form first.',
 depInvalid: s.errDep ? 'true' : 'false', retInvalid: s.errRet ? 'true' : 'false', depBorder: s.errDep ? '#A3412F' : '#AEB6BD', retBorder: s.errRet ? '#A3412F' : '#AEB6BD',
 onDep: (e) => this.setState({ depDate: e.target.value, errDep: false }), onRet: (e) => this.setState({ retDate: e.target.value, errRet: false }),
 hasDates: !!s.depDate, dateLabel: (() => { const f = (v, y) => new Date(v + 'T00:00:00').toLocaleDateString('en-GB', y ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }); if (!s.depDate) return ''; if (s.trip !== 'return' || !s.retDate) return f(s.depDate, true); return (s.depDate.slice(0, 4) === s.retDate.slice(0, 4) ? f(s.depDate, false) : f(s.depDate, true)) + ' – ' + f(s.retDate, true); })(),
 gateThanks: s.copySent ? 'Thank you. A copy is on its way to ' + s.gateEmail + '.' : 'Thank you. We have your details and will be in touch shortly.', gateHp: s.gateHp, onGateHp: (e) => this.setState({ gateHp: e.target.value }),
 errName: !!s.errName, errEmail: !!s.errEmail, errPhone: !!s.errPhone,
 depTime: s.depTime || '', retTime: s.retTime || '', onDepTime: (e) => this.setState({ depTime: e.target.value }), onRetTime: (e) => this.setState({ retTime: e.target.value }), timesCols: s.trip === 'return' ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)',
 timeOpts: [{ v: '', l: 'No preference' }].concat(Array.from({ length: 48 }, (_, i) => { const t = String(Math.floor(i / 2)).padStart(2, '0') + ':' + (i % 2 ? '30' : '00'); return { v: t, l: t }; })),
 errConsent: !!s.errConsent, invConsent: s.errConsent ? 'true' : 'false', consentOn: s.consent ? 'true' : 'false', toggleConsent: () => this.setState({ consent: !this.state.consent, errConsent: false }),
 invName: s.errName ? 'true' : 'false', invEmail: s.errEmail ? 'true' : 'false', invPhone: s.errPhone ? 'true' : 'false',
 bdName: s.errName ? '#F3C9C0' : '#D9DDE0', bdEmail: s.errEmail ? '#F3C9C0' : '#D9DDE0', bdPhone: s.errPhone ? '#F3C9C0' : '#D9DDE0',
 onGateName: (e) => this.setState({ gateName: e.target.value, errName: false }),
 onGateEmail: (e) => this.setState({ gateEmail: e.target.value, errEmail: false }),
 onGatePhone: (e) => this.setState({ gatePhone: e.target.value, errPhone: false }),
 unlock: (e) => { e && e.preventDefault && e.preventDefault(); this._unlock(false); }, requestQuote: () => this._unlock(true), quoteIdle: !s.quoteSent, quoteSent: !!s.quoteSent, quoteBusy: !!s.quoteBusy, quoteLabel: s.quoteBusy ? "Sending…" : "Get an exact quote", quoteErr: !!s.quoteErr || !!s.quoteFail, quoteErrMsg: s.quoteFail ? (s.quoteMsg || "We could not send that. Please try again, or message us on WhatsApp.") : (s.unlocked ? "" : "Add your trip and contact details above, then press again."),
 ...(() => {
  const pad = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = isoOf(new Date());
  const isRet = s.trip === 'return';
  const fmt = (v, opts) => new Date(v + 'T00:00:00').toLocaleDateString('en-GB', opts);
  const long = { weekday: 'short', day: 'numeric', month: 'short' };
  const base = s.calMonth || (s.depDate ? s.depDate.slice(0, 7) : today.slice(0, 7));
  const addM = (ym, k) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + k, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  const pick = (v) => {
    const st = this.state;
    if (st.trip !== 'return') { this.setState({ depDate: v, retDate: '', errDep: false, calOpen: false }); return; }
    if (st.calPick !== 'ret' || !st.depDate || v < st.depDate) { this.setState({ depDate: v, retDate: '', errDep: false, calPick: 'ret' }); return; }
    this.setState({ retDate: v, errRet: false, calPick: 'dep', calOpen: false });
  };
  const month = (ym) => {
    const y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push({ label: '', aria: '', pressed: 'false', dis: 'true', tab: '-1', pick: () => {}, bg: 'transparent', fg: 'transparent', cur: 'default', vis: 'hidden', ring: 'none', strike: 'none' });
    for (let d = 1; d <= n; d++) {
      const v = ym + '-' + pad(d), past = v < today;
      const end = v === s.depDate || (isRet && v === s.retDate);
      const mid = isRet && s.depDate && s.retDate && v > s.depDate && v < s.retDate;
      cells.push({ label: String(d), aria: fmt(v, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (past ? ', unavailable' : ''),
        pressed: end ? 'true' : 'false', dis: past ? 'true' : 'false', tab: past ? '-1' : '0',
        pick: past ? () => {} : () => pick(v),
        bg: end ? '#021932' : mid ? '#E8EBEE' : 'transparent', fg: end ? '#FFFFFF' : past ? '#B9C0C6' : '#021932',
        cur: past ? 'default' : 'pointer', vis: 'visible', ring: v === today && !end ? 'inset 0 -2px 0 #D4B668' : 'none', strike: 'none' });
    }
    return cells;
  };
  const title = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const atStart = base <= today.slice(0, 7);
  const nights = s.depDate && s.retDate ? Math.round((new Date(s.retDate) - new Date(s.depDate)) / 86400000) : 0;
  const has = isRet ? !!(s.depDate && s.retDate) : !!s.depDate;
  const value = !s.depDate ? (isRet ? 'Add dates' : 'Add date') : isRet ? (fmt(s.depDate, long) + ' → ' + (s.retDate ? fmt(s.retDate, long) : '…')) : fmt(s.depDate, Object.assign({ year: 'numeric' }, long));
  const errF = !!s.errDep || (isRet && !!s.errRet);
  return {
   owPressed: isRet ? 'false' : 'true', rtPressed: isRet ? 'true' : 'false',
   owLine: isRet ? 'transparent' : '#021932', rtLine: isRet ? '#021932' : 'transparent', owColor: isRet ? '#5E6A78' : '#021932', rtColor: isRet ? '#021932' : '#5E6A78',
   fromPlace: noFrom ? 'Choose a departure airport' : (A.place || A.name), toPlace: noTo ? 'Choose a destination' : (B.place || B.name),
   swap: () => { const st = this.state; this.setState({ from: st.to, to: st.from, fromQuery: this._q(st.to), toQuery: this._q(st.from) }); },
   paxSub: s.pax === 1 ? 'Passenger' : 'Adults and children',
   datesTitle: isRet ? 'Departure and return' : 'Departure date', datesValue: value, datesColor: s.depDate ? '#021932' : '#5E6A78',
   datesSub: isRet ? (nights ? nights + (nights === 1 ? ' night' : ' nights') + ' away' : s.depDate ? 'Now choose your return date' : 'Choose both dates') : (s.depDate ? 'One way' : 'Choose a date'),
   datesBorder: errF ? '#A3412F' : s.calOpen ? '#021932' : '#C9CFD4', datesInvalid: errF ? 'true' : 'false', errDatesField: errF,
   datesErrMsg: !s.depDate ? (isRet ? 'Please choose your departure and return dates.' : 'Please choose a departure date.') : 'Please choose a return date.',
   calOpen: !!s.calOpen, calExpanded: s.calOpen ? 'true' : 'false',
   calToggle: () => this.setState({ calOpen: !this.state.calOpen, calPick: this.state.trip === 'return' && this.state.depDate && !this.state.retDate ? 'ret' : 'dep' }),
   calClose: () => this.setState({ calOpen: false }),
   calClear: () => this.setState({ depDate: '', retDate: '', calPick: 'dep' }),
   calPrev: () => { if (!atStart) this.setState({ calMonth: addM(base, -1) }); }, calNext: () => this.setState({ calMonth: addM(base, 1) }),
   prevDisabled: atStart ? 'true' : 'false', prevColor: atStart ? '#C9CFD4' : '#021932', prevCursor: atStart ? 'default' : 'pointer',
   calHint: !isRet ? 'Choose your departure date' : (s.calPick === 'ret' && s.depDate ? 'Now choose your return date' : 'Choose your departure date'),
   calSummary: has ? (isRet ? fmt(s.depDate, long) + ' → ' + fmt(s.retDate, long) + ' · ' + nights + (nights === 1 ? ' night' : ' nights') : fmt(s.depDate, Object.assign({ year: 'numeric' }, long))) : (s.depDate ? 'Departing ' + fmt(s.depDate, long) : 'No dates selected'),
   m0Title: title(base), m1Title: title(addM(base, 1)), m0Days: month(base), m1Days: month(addM(base, 1))
  };
 })(),
 waDatesWord: s.trip === 'return' ? 'dates' : 'date',
 waHref: (() => {
  const st = s, isR = st.trip === 'return'; const sh = (n) => String(n).replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, '');
  const f = (v) => new Date(v + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const lines = ['Hello Pickajet, I have an urgent charter request.', '',
    (missing ? 'Route: ' + (noFrom ? 'to be confirmed' : sh(A.name) + ' (' + A.code + ')') + ' → ' + (noTo ? 'to be confirmed' : sh(B.name) + ' (' + B.code + ')') : 'Route: ' + sh(A.name) + ' (' + A.code + ') → ' + sh(B.name) + ' (' + B.code + ')') + (isR ? ' (return)' : ' (one way)'),
    'Date: ' + (st.depDate ? f(st.depDate) + (isR && st.retDate ? ', returning ' + f(st.retDate) : '') : 'as soon as possible'),
    'Passengers: ' + st.pax,
    'Aircraft: ' + cat.name]; if (st.pets) lines.push('Pets: ' + ((st.petDesc || '').trim() || 'yes, details to follow'));
  if (st.unlocked && !same) lines.push('Estimate seen on your website: ' + eur(totH * cat.hi));
  const bl = { 'u10': 'under €10,000', '10-25': '€10,000–25,000', '25-50': '€25,000–50,000', '50+': 'over €50,000' }[st.budget]; if (bl) lines.push('Budget: ' + bl); if ((st.gateName || '').trim()) lines.push('', 'Name: ' + st.gateName.trim());
  lines.push('', 'Please call me back to confirm availability.');
  return 'https://wa.me/35679001629?text=' + encodeURIComponent(lines.join('\n'));
 })(),
 hasPets: !!s.pets, petDesc: s.petDesc || '', errPet: !!s.errPet && !!s.pets, petInvalid: s.errPet && s.pets ? 'true' : 'false',
 petBorder: s.errPet && s.pets ? '#A3412F' : '#C9CFD4', petDescBd: s.errPet && s.pets ? '#A3412F' : '#C9CFD4',
 petNoChecked: s.pets ? 'false' : 'true', petYesChecked: s.pets ? 'true' : 'false',
 petNoBg: s.pets ? '#FFFFFF' : '#021932', petNoFg: s.pets ? '#021932' : '#FFFFFF', petNoBd: s.pets ? '#C9CFD4' : '#021932',
 petYesBg: s.pets ? '#021932' : '#FFFFFF', petYesFg: s.pets ? '#FFFFFF' : '#021932', petYesBd: s.pets ? '#021932' : '#C9CFD4',
 petNo: () => this.setState({ pets: false, errPet: false }), petYes: () => this.setState({ pets: true }),
 onPetDesc: (e) => this.setState({ petDesc: e.target.value, errPet: false }),
 petLabel: s.pets ? ((s.petDesc || '').trim() || 'Yes') : 'None',
 budgetOpts: [['u10', 'Under €10,000'], ['10-25', '€10,000–25,000'], ['25-50', '€25,000–50,000'], ['50+', 'Over €50,000'], ['unsure', 'Not sure yet']].map(([id, label]) => { const on = s.budget === id; return { label, checked: on ? 'true' : 'false', border: on ? '#D4B668' : 'rgba(255,255,255,0.3)', bg: on ? '#F7F8F9' : 'transparent', fg: on ? '#021932' : '#FFFFFF', pick: () => this.setState({ budget: id, errBudget: false }) }; }),
 errBudget: !!s.errBudget,
 same, sameMsg: missing ? (noFrom && noTo ? 'Choose where you are flying from and to, to see an estimate.' : (noFrom ? 'Choose where you are flying from to see an estimate.' : 'Choose your destination to see an estimate.')) : 'Choose two different airports to see an estimate.', hasEstimate: !same, km: km.toLocaleString('en-GB'), legTime: fmtT(legH), totalTime: fmtT(totH), high: eur(totH * cat.hi), catName: cat.name,
 aCode: noFrom ? '' : A.code, bCode: noTo ? '' : B.code, mapLabel: 'Route map from ' + A.name + ' to ' + B.name,
 mapLeft: (-vx / vw * 100).toFixed(2), mapTop: (-vy / vh * 100).toFixed(2), mapW: (3000 / vw * 100).toFixed(2), mapH: (500 / vh * 100).toFixed(2),
 routePath, aX: noFrom ? '-50' : aX, aY, bX: noTo ? '-50' : bX, bY, midX, midY,
 rangeFrom: A.code === 'MLA' ? 'Malta' : (A.place ? (A.place.split(',')[0] || A.code) : A.code),
 rangeCats: CATS.map((c) => ({ name: c.name, km: c.range.toLocaleString('en-GB'), pressed: c.id === rc.id ? 'true' : 'false', border: c.id === rc.id ? '#D4B668' : 'rgba(255,255,255,0.3)', bg: c.id === rc.id ? '#F7F8F9' : 'transparent', fg: c.id === rc.id ? '#021932' : '#FFFFFF', pick: () => this.setState({ rangeCat: c.id }) })),
 rings, rangeLabel: rc.name + ' nonstop range of about ' + rc.range.toLocaleString('en-GB') + ' km from ' + A.name,
 rLeft: (-rvx / rvw * 100).toFixed(2), rTop: (-rvy / rvh * 100).toFixed(2), rW: (3000 / rvw * 100).toFixed(2), rH: (500 / rvh * 100).toFixed(2)
}; })() || {});
}
}
