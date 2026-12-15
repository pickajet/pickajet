// What happens to every new lead, whichever form or link it came from: it is stored, the team and the client are
// emailed, and folk is updated once the visitor has their answer.
import { after } from 'next/server';
import { saveLead, getLead, allowCopy, leadsConfigured } from './leads.js';
import { notifyTeam, sendEstimateCopy, sendEnquiryCopy } from './email.js';
import { sendToFolk } from './folk.js';

export async function fileLead(lead) {
  const source = lead.source;
  let stored = false;
  if (leadsConfigured()) { try { await saveLead(lead); stored = true; } catch (e) { console.error('[leads] save failed', e); } }
  else console.warn('[leads] inbox not set up; lead not stored', lead.id);
  // Emails first: the visitor's answer waits only for these.
  // The confirmation goes to an address nobody has verified, so each address gets a few a day at most.
  const copyOk = await allowCopy(lead.email).catch(() => true);
  const copy = !copyOk ? Promise.resolve({ sent: false, why: 'this address has already had three confirmation emails today, the daily limit' }) : (source === 'estimate' || source === 'quote') ? sendEstimateCopy(lead) : source === 'contact' ? sendEnquiryCopy(lead) : Promise.resolve({ sent: false });
  const results = await Promise.allSettled([notifyTeam(lead), copy]);
  const copySent = results[1].status === 'fulfilled' && results[1].value.sent;
  // Anything that was not sent is written on the lead, with the reason, so it shows in the dashboard.
  const problem = (r, what) => (r.status === 'rejected' ? `${what} not sent: ${String(r.reason && r.reason.message || r.reason).slice(0, 200)}` : r.value && !r.value.sent && r.value.why ? `${what} not sent: ${String(r.value.why).slice(0, 200)}` : '');
  const notes = [problem(results[0], 'The email to the team was'), problem(results[1], 'The confirmation email to the client was')].filter(Boolean);
  if (stored && notes.length) {
    try { const at = new Date().toISOString(); lead.history = lead.history || []; for (const text of notes) lead.history.push({ at, by: 'Email', text }); await saveLead(lead); }
    catch (e) { console.error('[leads] email note save failed', e); }
  }
  // folk is updated after the reply has gone, so a slow CRM can never make a form fail. What happened is then
  // written to the lead, for the dashboard.
  after(async () => {
    let fk;
    try { fk = await sendToFolk(lead); } catch (e) { fk = { status: 'error', message: 'Not added to folk: ' + String(e.message || e) }; }
    if (!stored || fk.status === 'off') return;
    try {
      const now = (await getLead(lead.id)) || lead; // the latest copy, in case it was edited meanwhile
      now.folk = { status: fk.status, personId: fk.personId || '', deal: fk.deal || '', dealId: fk.dealId || '', message: fk.message };
      now.history = now.history || []; now.history.push({ at: new Date().toISOString(), by: 'folk', text: fk.message });
      await saveLead(now);
    } catch (e) { console.error('[leads] folk note save failed', e); }
  });
  return { stored, copySent };
}
