// Emails for new leads, sent through Resend when RESEND_API_KEY is set. Without it, nothing is sent.
// They follow the website's look: a navy header with a gold edge, uppercase labels, "at a glance" rows and the site footer.
import { RESEND_API_KEY, EMAIL_FROM, LEAD_NOTIFY_TO, SALES_NOTIFY_TO, SALES_FROM, SITE_URL } from './config.js';

// Charter requests (the estimators and the contact form's flight form) go to sales@; advisory enquiries to advisory@.
export const isCharter = (lead) => lead.source === 'estimate' || lead.source === 'quote' || lead.subject === 'Charter request';
export const teamAddress = (lead) => (isCharter(lead) ? SALES_NOTIFY_TO : LEAD_NOTIFY_TO);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAVY = '#021932', WHITE = '#EEF0F1', GOLD = '#D4B668', MUTED = '#5E6A78', BODY = '#2F3D4D', LINE = '#D9DDE0';
const FONT = "'Gilroy','Helvetica Neue',Helvetica,Arial,sans-serif";
const WA = 'https://wa.me/35679001629';

async function send({ to, subject, html, text, replyTo, from = EMAIL_FROM }) {
  if (!RESEND_API_KEY) return { sent: false };
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  return { sent: res.ok };
}

// The page around every email. `hero` is the navy band (eyebrow, headline, lead); `inner` the white body.
export function shell({ preheader = '', eyebrow, title, lead, inner }) {
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only">
<style>
@font-face{font-family:'Gilroy';src:url(${SITE_URL}/assets/5c9c03c7a9fcb0695e79e326607beeab.woff2) format('woff2');font-weight:300}
@font-face{font-family:'Gilroy';src:url(${SITE_URL}/assets/bbb999b82841fa1006c1ab79ecfd9c44.woff2) format('woff2');font-weight:400}
@media (max-width:620px){.pj-pad{padding-left:22px!important;padding-right:22px!important}.pj-h1{font-size:28px!important}.pj-fig{font-size:38px!important}.pj-btn{display:block!important;text-align:center!important}}
a{color:${NAVY}}
</style></head>
<body style="margin:0;padding:0;background:${WHITE};font-family:${FONT};color:${NAVY};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${WHITE}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
<tr><td class="pj-pad" style="background:${NAVY};padding:26px 40px 0"><a href="${SITE_URL}" style="color:#FFFFFF;text-decoration:none;font-size:26px;letter-spacing:.02em;font-family:${FONT}">Pickajet</a></td></tr>
<tr><td class="pj-pad" style="background:${NAVY};padding:40px 40px 36px;border-bottom:3px solid ${GOLD}">
<p style="margin:0;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.7);font-family:${FONT}">${esc(eyebrow)}</p>
<h1 class="pj-h1" style="margin:14px 0 0;font-size:34px;line-height:1.15;font-weight:400;color:#FFFFFF;font-family:${FONT}">${esc(title)}</h1>
${lead ? `<p style="margin:16px 0 0;font-size:17px;line-height:1.65;color:rgba(255,255,255,.85);font-family:${FONT}">${lead}</p>` : ''}
</td></tr>
<tr><td class="pj-pad" style="background:#FFFFFF;padding:36px 40px 40px">${inner}</td></tr>
<tr><td class="pj-pad" style="background:#F7F8F9;padding:30px 40px 32px;border-top:1px solid ${LINE}">
<p style="margin:0;font-size:20px;letter-spacing:.02em;font-family:${FONT}">Pickajet</p>
<p style="margin:8px 0 0;font-size:14px;line-height:1.7;color:${BODY};font-family:${FONT}">Independent, buy-side aviation advisory. Owner oversight and private charter.</p>
<p style="margin:16px 0 0;font-size:14px;line-height:1.8;font-family:${FONT}"><a href="${WA}" style="color:${NAVY}">WhatsApp +356 7900 1629</a> &nbsp;·&nbsp; <a href="mailto:advisory@pickajet.com" style="color:${NAVY}">advisory@pickajet.com</a> &nbsp;·&nbsp; <a href="mailto:sales@pickajet.com" style="color:${NAVY}">sales@pickajet.com</a></p>
<p style="margin:18px 0 0;padding-top:16px;border-top:1px solid ${GOLD};font-size:12px;line-height:1.7;color:#4E5E70;font-family:${FONT}">Pickajet Ltd · Legacy Business Centre, Birkirkara CBD, Malta · Company C 111172. In respect of charter, Pickajet acts solely as an intermediary; flights are operated by licensed third-party operators. <a href="${SITE_URL}/privacy-policy" style="color:#4E5E70">Privacy policy</a></p>
</td></tr>
</table></td></tr></table></body></html>`;
}

const label = (t) => `<p style="margin:0 0 6px;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#6B7684;font-family:${FONT}">${esc(t)}</p>`;
// "At a glance" rows, as on the destination pages.
const glance = (title, rows) => {
  const r = rows.filter(([, v]) => v);
  if (!r.length) return '';
  return `<div style="margin-top:28px">${label(title)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${r.map(([k, v]) => `<tr><td style="padding:13px 12px 13px 0;border-top:1px solid ${LINE};width:140px;vertical-align:top;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#6B7684;font-family:${FONT}">${esc(k)}</td><td style="padding:11px 0;border-top:1px solid ${LINE};font-size:16px;line-height:1.5;color:${NAVY};font-family:${FONT}">${esc(v)}</td></tr>`).join('')}</table></div>`;
};
const button = (text, href, light) => `<a class="pj-btn" href="${href}" style="display:inline-block;padding:15px 26px;font-size:15px;text-decoration:none;font-family:${FONT};${light ? `background:#F7F8F9;color:${NAVY};border:1px solid ${GOLD}` : `background:${NAVY};color:#FFFFFF;border:1px solid ${NAVY}`}">${esc(text)}</a>`;
const para = (html, small) => `<p style="margin:${small ? '22px' : '0'} 0 0;font-size:${small ? 13 : 16}px;line-height:1.7;color:${small ? MUTED : BODY};font-family:${FONT}">${html}</p>`;
// "Malta International Airport (MLA) → Nice-Côte d'Azur Airport (NCE)" becomes "Malta → Nice-Côte d'Azur".
const shortRoute = (r) => String(r || '').split(' → ').map((x) => x.replace(/\s*\([A-Z0-9]{3,4}\)$/, '').replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, '').replace(/\s+International$/i, '')).join(' → ');
const day = (v) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) return v; try { return new Date(v + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch { return v; } };
const tripRows = (d) => [['Route', d.route], ['Trip', d.trip], ['Date', day(d.date)], ['Return', day(d.returnDate)], ['Passengers', d.passengers], ['Aircraft', d.aircraft], ['Flight time', d.flightTime], ['Pets', d.pets], ['Budget', d.budget]];

// To the Pickajet team: a new lead has arrived.
export function teamEmail(lead) {
  const d = lead.details || {};
  const kind = lead.source === 'quote' ? 'New flight request' : lead.source === 'estimate' ? 'New charter estimate' : 'New enquiry';
  const title = isCharter(lead) ? (shortRoute(d.route) || 'Charter request') : (lead.subject || 'Website enquiry');
  const inner = `${d.estimate ? `${label('Estimate shown')}<p class="pj-fig" style="margin:0;font-size:44px;line-height:1.1;font-family:${FONT}">${esc(d.estimate)}</p>` : ''}
${glance('Client', [['Name', lead.name], ['Email', lead.email], ['Phone', lead.phone]])}
${isCharter(lead) ? glance('Trip', tripRows(d)) : glance('Enquiry', [['About', lead.subject], ['Client type', d.clientType]])}
${lead.message ? `<div style="margin-top:28px">${label(isCharter(lead) ? 'Notes' : 'Message')}${para(esc(lead.message).replace(/\n/g, '<br>'))}</div>` : ''}
<p style="margin:32px 0 0">${button('Open in the dashboard', `${SITE_URL}/admin/leads/${lead.id}`)}&nbsp; ${button('Reply to ' + (String(lead.name || '').split(' ')[0] || 'client'), `mailto:${lead.email}`, true)}</p>
${para(`From ${esc(lead.page || 'the website')}`, true)}`;
  return { subject: `${kind} · ${title}`, html: shell({ preheader: `${lead.name} · ${title}`, eyebrow: kind, title, lead: `${esc(lead.name)} · ${esc(lead.email)}${lead.phone ? ' · ' + esc(lead.phone) : ''}`, inner }), text: `${kind}: ${title}\n${lead.name} ${lead.email} ${lead.phone || ''}\n${SITE_URL}/admin/leads/${lead.id}` };
}
export async function notifyTeam(lead) {
  const m = teamEmail(lead);
  return send({ to: teamAddress(lead), from: isCharter(lead) ? SALES_FROM : EMAIL_FROM, replyTo: lead.email, ...m });
}

// To the client: a copy of their charter estimate, or confirmation of a flight request.
export function clientCharterEmail(lead) {
  const d = lead.details || {};
  const first = String(lead.name || '').split(' ')[0] || 'there';
  const q = lead.source === 'quote';
  const inner = `${para(`Dear ${esc(first)},`)}
${para(q ? 'Thank you for your flight request. Our charter team is checking availability with licensed operators and will come back to you with options within 24 hours.' : 'Thank you for using the Pickajet estimator. Here is a copy of your indicative budget.').replace('margin:0 0 0', 'margin:12px 0 0')}
${d.estimate ? `<div style="margin-top:28px;padding:24px 26px;background:${NAVY};border-top:3px solid ${GOLD}"><p style="margin:0;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.7);font-family:${FONT}">Indicative budget</p><p class="pj-fig" style="margin:8px 0 0;font-size:48px;line-height:1.1;color:#FFFFFF;font-family:${FONT}">${esc(d.estimate)}</p><p style="margin:8px 0 0;font-size:14px;color:rgba(255,255,255,.8);font-family:${FONT}">Per aircraft, not per seat${d.aircraft ? ' · ' + esc(d.aircraft) : ''}</p></div>` : ''}
${glance('At a glance', tripRows(d).filter(([k]) => k !== 'Budget'))}
<p style="margin:32px 0 0">${q ? button('Message us on WhatsApp', WA) : button('Get an exact quote', `mailto:${SALES_NOTIFY_TO}?subject=${encodeURIComponent('Exact quote: ' + (d.route || 'my flight'))}`)}&nbsp; ${button(q ? 'See our destinations' : 'Message us on WhatsApp', q ? `${SITE_URL}/charter#destinations` : WA, true)}</p>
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
  const first = String(lead.name || '').split(' ')[0] || 'there';
  const inner = `${para(`Dear ${esc(first)},`)}
${para('Thank you for getting in touch. An adviser will read your note and reply within 24 hours to arrange a short call.').replace('margin:0 0 0', 'margin:12px 0 0')}
${glance('Your enquiry', [['About', lead.subject], ['Phone', lead.phone], ['Your note', lead.message]])}
${glance('What happens next', [['01', 'We reply within 24 hours.'], ['02', 'A short call about the decision and who else is advising you.'], ['03', 'A written scope and fee. Nothing starts until you agree it.']])}
<p style="margin:32px 0 0">${button('How we work', `${SITE_URL}/advisory`)}&nbsp; ${button('Read our insights', `${SITE_URL}/insights`, true)}</p>`;
  return { subject: 'We have your enquiry', html: shell({ preheader: 'An adviser will reply within 24 hours.', eyebrow: 'Enquiry received', title: 'Thank you. Your enquiry is with us.', inner }), text: 'Thank you for getting in touch. An adviser will reply within 24 hours.' };
}
export async function sendEnquiryCopy(lead) {
  if (!lead.email || isCharter(lead)) return { sent: false };
  return send({ to: lead.email, from: EMAIL_FROM, replyTo: LEAD_NOTIFY_TO, ...clientEnquiryEmail(lead) });
}
