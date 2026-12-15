// How likely a charter enquiry is to be a real lead rather than junk, judged only from what the form itself
// tells us (no outside lookups). Shown on the lead in the dashboard and written to folk as "Lead Quality".
const FREE_MAIL = new Set(['gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.fr', 'yahoo.it', 'hotmail.com', 'hotmail.co.uk', 'hotmail.it', 'hotmail.fr', 'outlook.com', 'live.com', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'gmx.de', 'gmx.net', 'web.de', 'mail.com', 'yandex.com', 'libero.it']);
const THROWAWAY = /(^|\.)(mailinator|guerrillamail|10minutemail|tempmail|temp-mail|yopmail|trashmail|sharklasers|getnada|dispostable|maildrop|fakeinbox|example|test|testing|asdf)\.[a-z.]{2,}$/i;

export function leadQuality(lead, now = Date.now()) {
  const d = lead.details || {}; let score = 0; const why = [];
  const add = (n, text) => { score += n; why.push(text); };
  const phone = String(lead.phone || '');
  if (/^\+?\d[\d\s().-]{6,}$/.test(phone) && phone.replace(/\D/g, '').length >= 8) add(2, 'gave a phone number'); else add(0, 'no phone number');
  const domain = String(lead.email || '').split('@')[1] || '';
  if (THROWAWAY.test(domain)) add(-3, 'throwaway or test email address');
  else if (FREE_MAIL.has(domain.toLowerCase())) add(0, 'personal email address');
  else if (domain) add(1, 'company email address');
  const name = String(lead.name || '').trim(); const words = name.split(/\s+/).filter(Boolean);
  if (/\b(test|testing|tester|asdf|qwerty|xxx)\b|\d/i.test(name) || words.some((w) => w.replace(/[^\p{L}]/gu, '').length < 2)) add(-2, 'name looks like a test');
  else if (words.length >= 2) add(1, 'full name');
  if (d.budget && !/not sure/i.test(d.budget)) add(1, 'chose a budget range');
  if (/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) {
    const days = Math.round((new Date(d.date + 'T12:00:00Z').getTime() - now) / 86400000);
    if (days >= 0 && days <= 90) add(1, days <= 1 ? 'flying within a day' : `flying in ${days} days`);
    else if (days > 365) add(-1, 'flight more than a year away');
  }
  const secs = Number(lead.fillSeconds);
  if (Number.isFinite(secs) && lead.fillSeconds != null) { if (secs >= 20) add(1, 'took time over the form'); else if (secs < 6) add(-1, 'form filled in within seconds'); }
  return { rank: score >= 5 ? 'High' : score >= 3 ? 'Medium' : 'Low', score, why };
}
