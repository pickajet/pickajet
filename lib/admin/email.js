// Emails for new leads, sent through Resend when RESEND_API_KEY is set. Without it, nothing is sent.
// They follow the website's look: a navy header with a gold edge, uppercase labels, "at a glance" rows and the site footer.
import { RESEND_API_KEY, EMAIL_FROM, LEAD_NOTIFY_TO, SALES_NOTIFY_TO, SALES_FROM, SITE_URL } from './config.js';
import { quoteUrl } from './quoteLink.js';

// Charter requests (the estimators and the contact form's flight form) go to sales@; advisory enquiries to advisory@.
export const isCharter = (lead) => lead.source === 'estimate' || lead.source === 'quote' || lead.subject === 'Charter request';
export const teamAddress = (lead) => (isCharter(lead) ? SALES_NOTIFY_TO : LEAD_NOTIFY_TO);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAVY = '#021932', WHITE = '#EEF0F1', GOLD = '#D4B668', MUTED = '#5E6A78', BODY = '#2F3D4D', LINE = '#D9DDE0';
const FONT = "'Gilroy','Helvetica Neue',Helvetica,Arial,sans-serif";
const WA = 'https://wa.me/35679001629';

async function send({ to, subject, html, text, replyTo, from = EMAIL_FROM }) {
  if (!RESEND_API_KEY) return { sent: false, why: 'email sending is not set up (no Resend key)' };
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (res.ok) return { sent: true };
  // Resend's own words for why it refused (daily quota, unverified sender, bad address…), for the lead's record.
  let why = `Resend answered ${res.status}`;
  try { const j = await res.json(); if (j && (j.message || j.name)) why += `: ${j.message || j.name}`; } catch (e) {}
  return { sent: false, why };
}

// The page around every email. Built for Outlook as well as Apple Mail and Gmail: solid colours only (Outlook's
// Word engine drops rgba), backgrounds on table cells with bgcolor (it ignores them on divs), table-based buttons
// (it ignores padding on links), and class hooks that stop Outlook.com's dark mode repainting the navy and gold.
const ON_NAVY = { dim: '#A9B1BA', soft: '#C9CED4', text: '#E1E4E8' }; // white at 70%, 80% and 88% on navy, as solid colours
export function shell({ preheader = '', eyebrow, title, lead, inner }) {
  return `<!doctype html><html lang="en-GB" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><style>body,table,td,p,a,h1,span{font-family:Arial,Helvetica,sans-serif!important}</style><![endif]-->
<style>
:root{color-scheme:light only;supported-color-schemes:light only}
@font-face{font-family:'Gilroy';src:url(${SITE_URL}/assets/5c9c03c7a9fcb0695e79e326607beeab.woff2) format('woff2');font-weight:300}
@font-face{font-family:'Gilroy';src:url(${SITE_URL}/assets/bbb999b82841fa1006c1ab79ecfd9c44.woff2) format('woff2');font-weight:400}
body{margin:0!important;padding:0!important}
@media (max-width:620px){.pj-pad{padding-left:22px!important;padding-right:22px!important}.pj-h1{font-size:28px!important}.pj-fig{font-size:38px!important}.pj-btnwrap{display:block!important;width:100%!important;margin:0 0 10px!important}}
/* Outlook.com and Outlook apps in dark mode: keep the brand colours */
[data-ogsb] .pj-navy,[data-ogsc] .pj-navy{background-color:${NAVY}!important}
[data-ogsc] .pj-w{color:#FFFFFF!important}[data-ogsc] .pj-dim{color:${ON_NAVY.dim}!important}[data-ogsc] .pj-soft{color:${ON_NAVY.text}!important}
[data-ogsb] .pj-white,[data-ogsc] .pj-white{background-color:#FFFFFF!important}[data-ogsb] .pj-light,[data-ogsc] .pj-light{background-color:#F7F8F9!important}
[data-ogsc] .pj-ink{color:${NAVY}!important}[data-ogsc] .pj-body{color:${BODY}!important}[data-ogsc] .pj-muted{color:${MUTED}!important}
</style></head>
<body class="pj-page" style="margin:0;padding:0;background-color:${WHITE};font-family:${FONT};color:${NAVY};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${WHITE}" style="background-color:${WHITE}"><tr><td align="center" style="padding:28px 12px">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%">
<tr><td class="pj-pad pj-navy" bgcolor="${NAVY}" style="background-color:${NAVY};padding:26px 40px 0"><a href="${SITE_URL}" class="pj-w" style="color:#FFFFFF;text-decoration:none;font-size:26px;letter-spacing:.02em;font-family:${FONT}">Pickajet</a></td></tr>
<tr><td class="pj-pad pj-navy" bgcolor="${NAVY}" style="background-color:${NAVY};padding:40px 40px 36px;border-bottom:3px solid ${GOLD}">
<p class="pj-dim" style="margin:0;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:${ON_NAVY.dim};font-family:${FONT}">${esc(eyebrow)}</p>
<h1 class="pj-h1 pj-w" style="margin:14px 0 0;font-size:34px;line-height:1.15;font-weight:400;color:#FFFFFF;font-family:${FONT};mso-line-height-rule:exactly">${esc(title)}</h1>
${lead ? `<p class="pj-soft" style="margin:16px 0 0;font-size:17px;line-height:1.65;color:${ON_NAVY.text};font-family:${FONT}">${lead}</p>` : ''}
</td></tr>
<tr><td class="pj-pad pj-white" bgcolor="#FFFFFF" style="background-color:#FFFFFF;padding:36px 40px 40px">${inner}</td></tr>
<tr><td class="pj-pad pj-light" bgcolor="#F7F8F9" style="background-color:#F7F8F9;padding:30px 40px 32px;border-top:1px solid ${LINE}">
<p class="pj-ink" style="margin:0;font-size:20px;letter-spacing:.02em;color:${NAVY};font-family:${FONT}">Pickajet</p>
<p class="pj-body" style="margin:8px 0 0;font-size:14px;line-height:1.7;color:${BODY};font-family:${FONT}">Independent, buy-side aviation advisory. Owner oversight and private charter.</p>
<p style="margin:16px 0 0;font-size:14px;line-height:1.8;font-family:${FONT}"><a class="pj-ink" href="${WA}" style="color:${NAVY}">WhatsApp +356 7900 1629</a> &nbsp;·&nbsp; <a class="pj-ink" href="mailto:advisory@pickajet.com" style="color:${NAVY}">advisory@pickajet.com</a> &nbsp;·&nbsp; <a class="pj-ink" href="mailto:sales@pickajet.com" style="color:${NAVY}">sales@pickajet.com</a></p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px"><tr><td style="border-top:1px solid ${GOLD};padding-top:16px;font-size:12px;line-height:1.7;color:#4E5E70;font-family:${FONT}" class="pj-muted">Pickajet Ltd · Legacy Business Centre, Birkirkara CBD, Malta · Company C 111172. In respect of charter, Pickajet acts solely as an intermediary; flights are operated by licensed third-party operators. <a href="${SITE_URL}/privacy-policy" style="color:#4E5E70">Privacy policy</a></td></tr></table>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}

const label = (t) => `<p class="pj-muted" style="margin:0 0 6px;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#5E6A78;font-family:${FONT}">${esc(t)}</p>`;
// "At a glance" rows, as on the destination pages.
const glance = (title, rows) => {
  const r = rows.filter(([, v]) => v);
  if (!r.length) return '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px"><tr><td colspan="2" style="padding:0 0 6px">${label(title)}</td></tr>${r.map(([k, v]) => `<tr><td class="pj-muted" width="140" valign="top" style="padding:13px 12px 13px 0;border-top:1px solid ${LINE};width:140px;vertical-align:top;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#5E6A78;font-family:${FONT}">${esc(k)}</td><td class="pj-ink" valign="top" style="padding:11px 0;border-top:1px solid ${LINE};font-size:16px;line-height:1.5;color:${NAVY};font-family:${FONT}">${esc(v)}</td></tr>`).join('')}</table>`;
};
// Buttons as table cells, so Outlook keeps the padding and colours.
const button = (text, href, light) => `<table role="presentation" class="pj-btnwrap" cellpadding="0" cellspacing="0" border="0" style="display:inline-table;margin:0 10px 10px 0"><tr><td class="${light ? 'pj-light' : 'pj-navy'}" bgcolor="${light ? '#F7F8F9' : NAVY}" style="background-color:${light ? '#F7F8F9' : NAVY};border:1px solid ${light ? GOLD : NAVY};padding:15px 26px;text-align:center"><a href="${href}" class="${light ? 'pj-ink' : 'pj-w'}" style="color:${light ? NAVY : '#FFFFFF'};text-decoration:none;font-size:15px;font-family:${FONT};display:block">${esc(text)}</a></td></tr></table>`;
const buttons = (...b) => `<div style="margin-top:32px">${b.join('')}</div>`;
const para = (html, small) => `<p class="${small ? 'pj-muted' : 'pj-body'}" style="margin:${small ? '22px' : '0'} 0 0;font-size:${small ? 13 : 16}px;line-height:1.7;color:${small ? MUTED : BODY};font-family:${FONT}">${html}</p>`;
// Navy price box (a table cell, so its background survives Outlook).
const priceBox = (labelText, fig, sub) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px"><tr><td class="pj-navy" bgcolor="${NAVY}" style="background-color:${NAVY};border-top:3px solid ${GOLD};padding:24px 26px"><p class="pj-dim" style="margin:0;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:${ON_NAVY.dim};font-family:${FONT}">${esc(labelText)}</p><p class="pj-fig pj-w" style="margin:8px 0 0;font-size:48px;line-height:1.1;color:#FFFFFF;font-family:${FONT};mso-line-height-rule:exactly">${esc(fig)}</p>${sub ? `<p class="pj-soft" style="margin:8px 0 0;font-size:14px;color:${ON_NAVY.soft};font-family:${FONT}">${sub}</p>` : ''}</td></tr></table>`;
// "Malta International Airport (MLA) → Nice-Côte d'Azur Airport (NCE)" becomes "Malta → Nice-Côte d'Azur".
const shortRoute = (r) => String(r || '').split(' → ').map((x) => x.replace(/\s*\([A-Z0-9]{3,4}\)$/, '').replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, '').replace(/\s+International$/i, '')).join(' → ');
const day = (v) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) return v; try { return new Date(v + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch { return v; } };
const at = (t) => (/^\d{2}:\d{2}$/.test(String(t || '')) ? ', ' + t : '');
const tripRows = (d) => [['Route', d.route], ['Trip', d.trip], ['Date', d.date ? day(d.date) + at(d.time) : ''], ['Return', d.returnDate ? day(d.returnDate) + at(d.returnTime) : ''], ['Passengers', d.passengers], ['Aircraft', d.aircraft], ['Flight time', d.flightTime], ['Pets', d.pets], ['Budget', d.budget]];

// To the Pickajet team: a new lead has arrived.
export function teamEmail(lead) {
  const d = lead.details || {};
  const kind = lead.source === 'quote' ? 'New flight request' : lead.source === 'estimate' ? 'New charter estimate' : 'New enquiry';
  const title = isCharter(lead) ? (shortRoute(d.route) || 'Charter request') : (lead.subject || 'Website enquiry');
  const inner = `${d.estimate ? `${label('Estimate shown')}<p class="pj-fig pj-ink" style="margin:0;font-size:44px;line-height:1.1;color:${NAVY};font-family:${FONT}">${esc(d.estimate)}</p>` : ''}
${glance('Client', [['Name', lead.name], ['Email', lead.email], ['Phone', lead.phone]])}
${isCharter(lead) ? glance('Trip', tripRows(d)) : glance('Enquiry', [['About', lead.subject], ['Client type', d.clientType]])}
${lead.message ? `<div style="margin-top:28px">${label(isCharter(lead) ? 'Notes' : 'Message')}${para(esc(lead.message).replace(/\n/g, '<br>'))}</div>` : ''}
${buttons(button('Open in the dashboard', `${lead.site || SITE_URL}/admin/leads/${lead.id}`), button('Reply to ' + (String(lead.name || '').split(' ')[0] || 'client'), `mailto:${lead.email}`, true))}
${para(`From ${esc(lead.page || 'the website')}`, true)}`;
  return { subject: `${kind} · ${title}`, html: shell({ preheader: `${lead.name} · ${title}`, eyebrow: kind, title, lead: `${esc(lead.name)} · ${esc(lead.email)}${lead.phone ? ' · ' + esc(lead.phone) : ''}`, inner }), text: `${kind}: ${title}\n${lead.name} ${lead.email} ${lead.phone || ''}\n${SITE_URL}/admin/leads/${lead.id}` };
}
export async function notifyTeam(lead) {
  const m = teamEmail(lead);
  return send({ to: teamAddress(lead), from: isCharter(lead) ? SALES_FROM : EMAIL_FROM, replyTo: lead.email, ...m });
}

// The client copies go to whatever address was typed into a form, which nobody has verified. So they carry
// no free text, and nothing that could be a link: only short, plain details of the request itself.
const LINKY = /https?:|www\.|[a-z0-9-]+\.[a-z]{2,}(\/|\b)|[<>@]/i;
export const echo = (v, max = 60) => { const t = String(v == null ? '' : v).trim(); return !t || t.length > max || LINKY.test(t) ? '' : t; };
const firstName = (lead) => { const f = String(lead.name || '').trim().split(/\s+/)[0] || ''; return /^[\p{L}'’-]{1,30}$/u.test(f) ? f : 'there'; };
const TOPICS = ['Acquisition', 'Owner oversight', 'AOC certification in Malta', 'Other', 'Flight request', 'Charter request'];
const safeTrip = (d) => ({
  route: String(d.route || '').split(' → ').map((x) => echo(x.replace(/\.(?=\s|$)/g, ''), 80)).filter(Boolean).join(' → '),
  trip: echo(d.trip, 20), date: /^\d{4}-\d{2}-\d{2}$/.test(String(d.date || '')) ? d.date : '', returnDate: /^\d{4}-\d{2}-\d{2}$/.test(String(d.returnDate || '')) ? d.returnDate : '',
  time: /^\d{2}:\d{2}$/.test(String(d.time || '')) ? d.time : '', returnTime: /^\d{2}:\d{2}$/.test(String(d.returnTime || '')) ? d.returnTime : '',
  passengers: /^\d{1,3}$/.test(String(d.passengers || '')) ? String(d.passengers) : '', aircraft: echo(d.aircraft, 60), flightTime: echo(d.flightTime, 30),
  pets: !d.pets ? '' : d.pets === 'No' ? 'No' : 'Yes', estimate: /^[€\d\s,.–-]{1,40}$/.test(String(d.estimate || '')) ? d.estimate : '',
});

// To the client: a copy of their charter estimate, or confirmation of a flight request.
export function clientCharterEmail(lead) {
  const d = safeTrip(lead.details || {});
  const first = firstName(lead);
  const q = lead.source === 'quote';
  const inner = `${para(`Dear ${esc(first)},`)}
${para(q ? 'Thank you for your flight request. Our charter team is checking availability with licensed operators and will come back to you with options within 24 hours.' : 'Thank you for using the Pickajet estimator. Here is a copy of your indicative budget.').replace('margin:0 0 0', 'margin:12px 0 0')}
${d.estimate ? priceBox('Indicative budget', d.estimate, 'Per aircraft, not per seat' + (d.aircraft ? ' · ' + esc(d.aircraft) : '')) : ''}
${glance('At a glance', tripRows(d).filter(([k]) => k !== 'Budget'))}
${buttons(q ? button('Message us on WhatsApp', WA) : button('Get an exact quote', quoteUrl(lead) || `mailto:${SALES_NOTIFY_TO}?subject=${encodeURIComponent('Exact quote: ' + (shortRoute(d.route) || 'my flight'))}`), button(q ? 'See our destinations' : 'Message us on WhatsApp', q ? `${SITE_URL}/charter#destinations` : WA, true))}
${para('This is an indication only, not a quote. Final pricing depends on availability, aircraft positioning, airport and handling fees, crew overnights, de-icing and taxes.', true)}`;
  const title = shortRoute(d.route) || 'Your flight';
  return {
    subject: `${q ? 'Your flight request' : 'Your charter estimate'}: ${title}`,
    html: shell({ preheader: q ? 'We are checking availability and will come back to you within 24 hours.' : `Indicative budget ${d.estimate || ''}`, eyebrow: q ? 'Flight request received' : 'Your charter estimate', title, inner }),
    text: `${q ? 'Your flight request' : 'Your charter estimate'}: ${d.route || ''}\n${d.estimate ? 'Indicative budget: ' + d.estimate + '\n' : ''}This is an indication only, not a quote.\nWhatsApp +356 7900 1629`,
  };
}
export async function sendEstimateCopy(lead) {
  if (!lead.email) return { sent: false };
  return send({ to: lead.email, from: SALES_FROM, replyTo: SALES_NOTIFY_TO, ...clientCharterEmail(lead) });
}

// To the client: confirmation of an advisory enquiry from the contact page.
export function clientEnquiryEmail(lead) {
  const first = firstName(lead);
  const inner = `${para(`Dear ${esc(first)},`)}
${para('Thank you for getting in touch. An adviser will read your enquiry and reply within 24 hours to arrange a short call.').replace('margin:0 0 0', 'margin:12px 0 0')}
${glance('Your enquiry', [['About', TOPICS.includes(lead.subject) ? lead.subject : ''], ['Phone', /^\+?[\d\s().-]{7,24}$/.test(lead.phone || '') ? lead.phone : '']])}
${glance('What happens next', [['01', 'We reply within 24 hours.'], ['02', 'A short call about the decision and who else is advising you.'], ['03', 'A written scope and fee. Nothing starts until you agree it.']])}
${buttons(button('How we work', `${SITE_URL}/advisory`), button('Read our insights', `${SITE_URL}/insights`, true))}`;
  return { subject: 'We have your enquiry', html: shell({ preheader: 'An adviser will reply within 24 hours.', eyebrow: 'Enquiry received', title: 'Thank you. Your enquiry is with us.', inner }), text: 'Thank you for getting in touch. An adviser will reply within 24 hours.' };
}
export async function sendEnquiryCopy(lead) {
  if (!lead.email || isCharter(lead)) return { sent: false };
  return send({ to: lead.email, from: EMAIL_FROM, replyTo: LEAD_NOTIFY_TO, ...clientEnquiryEmail(lead) });
}
