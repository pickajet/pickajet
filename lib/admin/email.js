// Emails for new leads, sent through Resend when RESEND_API_KEY is set. Without it, nothing is sent.
import { RESEND_API_KEY, EMAIL_FROM, LEAD_NOTIFY_TO, SALES_NOTIFY_TO, SALES_FROM, SITE_URL } from './config.js';

// Charter requests (the estimators and the contact form's charter tab) go to sales@; advisory enquiries to advisory@.
export const isCharter = (lead) => lead.source === 'estimate' || lead.source === 'quote' || lead.subject === 'Charter request';
export const teamAddress = (lead) => (isCharter(lead) ? SALES_NOTIFY_TO : LEAD_NOTIFY_TO);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function send({ to, subject, html, text, replyTo, from = EMAIL_FROM }) {
  if (!RESEND_API_KEY) return { sent: false };
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  return { sent: res.ok };
}

function shell(inner) {
  return `<!doctype html><html><body style="margin:0;background:#EEF0F1;font-family:Helvetica,Arial,sans-serif;color:#021932">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF0F1;padding:32px 0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF">
<tr><td style="background:#021932;padding:28px 36px;border-bottom:2px solid #D4B668"><span style="color:#FFFFFF;font-size:24px;letter-spacing:.02em">Pickajet</span></td></tr>
<tr><td style="padding:36px">${inner}</td></tr>
<tr><td style="padding:20px 36px;background:#F7F8F9;font-size:12px;line-height:1.6;color:#5E6A78">Pickajet Ltd · Birkirkara, Malta · <a href="${SITE_URL}" style="color:#5E6A78">pickajet.com</a></td></tr>
</table></td></tr></table></body></html>`;
}

const row = (k, v) => (v ? `<tr><td style="padding:8px 0;border-top:1px solid #E3E6E9;color:#5E6A78;font-size:13px;width:150px;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid #E3E6E9;font-size:15px">${esc(v)}</td></tr>` : '');

// To the Pickajet team: a new lead has arrived.
export async function notifyTeam(lead) {
  const d = lead.details || {};
  const title = lead.source === 'quote' ? `Flight request: ${d.route || ''}` : lead.source === 'estimate' ? `Charter estimate: ${d.route || ''}` : `Enquiry: ${lead.subject || lead.name}`;
  const inner = `<p style="margin:0;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#5E6A78">${lead.source === 'quote' ? 'New flight request' : 'New lead'}</p>
<h1 style="margin:10px 0 20px;font-size:24px;font-weight:400">${esc(title)}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${row('Name', lead.name)}${row('Email', lead.email)}${row('Phone', lead.phone)}${lead.source === 'quote' ? '' : row('About', lead.subject)}
${row('Route', d.route)}${row('Trip', d.trip)}${row('Date', d.date)}${row('Return', d.returnDate)}${row('Passengers', d.passengers)}${row('Aircraft', d.aircraft)}${row('Estimate', d.estimate)}${row('Budget', d.budget)}${row('Pets', d.pets)}
${row('Message', lead.message)}${row('Page', lead.page)}
</table>
<p style="margin:28px 0 0"><a href="${SITE_URL}/admin/leads/${lead.id}" style="display:inline-block;background:#021932;color:#FFFFFF;text-decoration:none;padding:14px 22px;font-size:15px">Open in the dashboard</a></p>`;
  return send({ to: teamAddress(lead), from: isCharter(lead) ? SALES_FROM : EMAIL_FROM, subject: lead.source === 'quote' ? `Flight request · ${d.route || lead.name}` : `New lead · ${title}`, html: shell(inner), text: `${title}\n${lead.name} ${lead.email} ${lead.phone || ''}\n${SITE_URL}/admin/leads/${lead.id}`, replyTo: lead.email });
}

// To the client: a copy of their charter estimate.
export async function sendEstimateCopy(lead) {
  const d = lead.details || {};
  if (!lead.email) return { sent: false };
  const first = String(lead.name || '').split(' ')[0];
  const q = lead.source === 'quote';
  const inner = `<p style="margin:0;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#5E6A78">${q ? 'Your flight request' : 'Your charter estimate'}</p>
<h1 style="margin:10px 0 8px;font-size:26px;font-weight:400">${esc(d.route || 'Your flight')}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#2F3D4D">Dear ${esc(first || 'traveller')}, ${q ? 'thank you for your flight request. Our charter team will come back to you with options. Here is what you sent us.' : 'thank you for using the Pickajet estimator. Here is a copy of your indicative budget.'}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${row('Indicative budget', d.estimate)}${row('Aircraft category', d.aircraft)}${row('Date', d.date)}${row('Return', d.returnDate)}${row('Passengers', d.passengers)}${row('Flight time', d.flightTime)}${row('Pets', d.pets)}
</table>
<p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#5E6A78">This is an indication only, not a quote. Final pricing depends on availability, aircraft positioning, airport and handling fees and your exact timings. Charter flights are operated by licensed third-party operators.</p>
<p style="margin:24px 0 0;font-size:16px;line-height:1.6;color:#2F3D4D">We will be in touch shortly. If you are flying soon, message us on WhatsApp at <a href="https://wa.me/35679001629" style="color:#021932">+356 7900 1629</a>.</p>`;
  return send({ to: lead.email, subject: `${q ? 'Your Pickajet flight request' : 'Your Pickajet charter estimate'}: ${d.route || ''}`.trim(), html: shell(inner), text: `${q ? 'Your flight request' : 'Your charter estimate'}: ${d.route}\nIndicative budget: ${d.estimate}\nThis is an indication only, not a quote.`, from: SALES_FROM, replyTo: SALES_NOTIFY_TO });
}
