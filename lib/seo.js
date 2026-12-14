// Checks run on every post in the dashboard: search and sharing basics, and Andrea's content rules.
// Each check: { id, level: 'error' | 'warn' | 'ok', label, detail }.

export function wordCount(body) {
  return String(body || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ')
    .split(/\s+/).filter(Boolean).length;
}

const BRIEF = [
  { re: /\bfractional\b/i, label: 'Mentions fractional ownership', detail: 'Andrea’s brief: do not advertise fractional ownership or co-ownership.' },
  { re: /\bco-?ownership\b/i, label: 'Mentions co-ownership', detail: 'Andrea’s brief: do not advertise fractional ownership or co-ownership.' },
  { re: /\bCAMO\b|Part[- ]?145/i, label: 'Mentions CAMO or Part-145', detail: 'Andrea’s brief: do not mention CAMO or Part-145 advisory services.' },
  { re: /\bEASA auditor\b|\bcertified auditor\b/i, label: 'Overstates Andrea’s credentials', detail: 'Use: trained as an aviation internal auditor under the EASA framework.' },
  { re: /\bwe (?:sell|own|operate) (?:aircraft|jets)\b/i, label: 'Says Pickajet sells, owns or operates aircraft', detail: 'Pickajet does not sell, own or operate aircraft.' },
];

export function checkPost({ slug, data = {}, body = '' }) {
  const out = [];
  const add = (id, level, label, detail = '') => out.push({ id, level, label, detail });
  const title = (data.seoTitle || data.title || '').trim();
  const summary = (data.summary || '').trim();
  const words = wordCount(body);
  const caseStudy = data.kind === 'case-study';

  if (!data.title || !data.title.trim()) add('title', 'error', 'Add a title');
  else if (title.length > 65) add('title', 'warn', `Search title is ${title.length} characters`, 'Google shows about 60. Shorten the title or set a shorter search title.');
  else if (title.length < 20) add('title', 'warn', 'Title is very short', 'Aim for 20 to 60 characters so it describes the post in search results.');
  else add('title', 'ok', 'Title length is good');

  if (!summary) add('summary', 'error', 'Add a summary', 'It is shown on cards and as the description in Google.');
  else if (summary.length < 70) add('summary', 'warn', `Summary is ${summary.length} characters`, 'Aim for 70 to 160 characters.');
  else if (summary.length > 160) add('summary', 'warn', `Summary is ${summary.length} characters`, 'Google cuts it off at about 160.');
  else add('summary', 'ok', 'Summary length is good');

  if (!data.cover) add('cover', 'warn', 'No cover photo', 'A default photo will be used on cards and when shared.');
  else if (!(data.coverAlt || '').trim()) add('coverAlt', 'warn', 'Describe the cover photo', 'Helps people using screen readers, and search engines.');
  else add('cover', 'ok', 'Cover photo and description set');

  const min = caseStudy ? 120 : 300;
  if (words < min) add('length', 'warn', `${words} words`, `${caseStudy ? 'Case studies' : 'Articles'} usually need at least ${min} words to be useful and rank in search.`);
  else add('length', 'ok', `${words} words`);

  if (!caseStudy && words > 400 && !/^#{2,3} /m.test(body)) add('headings', 'warn', 'No subheadings', 'Break longer articles up with headings so they are easier to scan.');

  const noAlt = (body.match(/!\[\s*\]\(/g) || []).length;
  if (noAlt) add('imgAlt', 'warn', `${noAlt} photo${noAlt > 1 ? 's' : ''} in the text without a description`);

  if (slug && (slug.length > 75 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))) add('slug', 'warn', 'Web address is long or unusual', 'Use a few lowercase words joined by hyphens.');

  if (data.status === 'scheduled') {
    if (!data.publishAt) add('schedule', 'error', 'Choose a date and time to publish');
    else if (new Date(data.publishAt) <= new Date()) add('schedule', 'warn', 'The scheduled time has passed', 'It will go live at the next publishing check.');
    else add('schedule', 'ok', `Scheduled for ${new Date(data.publishAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`);
  }

  const text = `${data.title || ''}\n${summary}\n${body}`;
  for (const b of BRIEF) if (b.re.test(text)) add('brief', 'warn', b.label, b.detail);

  return out;
}

export function score(checks) {
  const relevant = checks.filter((c) => c.level !== 'ok' || true);
  const errors = checks.filter((c) => c.level === 'error').length;
  const warns = checks.filter((c) => c.level === 'warn').length;
  return { errors, warns, ok: relevant.length - errors - warns, total: relevant.length };
}
