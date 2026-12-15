// Converts the canvas design files (design/*.dc.html) into data the Next.js site renders.
// Each design becomes: a JSON element tree, its page CSS, its logic class, and its page title.
// Run: npm run convert
import fs from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'htmlparser2';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DESIGN = path.join(ROOT, 'design');
const OUT = path.join(ROOT, 'generated');
const assets = JSON.parse(fs.readFileSync(path.join(DESIGN, 'assets.json'), 'utf8'));
// Smaller copies of photos, made by scripts/images.mjs (run it first).
const IMAGES = fs.existsSync(path.join(ROOT, 'generated', 'images.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'generated', 'images.json'), 'utf8')) : {};
let imgCount = 0;

// design file -> route
const ROUTES = {
  'Main.dc.html': '/',
  'Advisory.dc.html': '/advisory',
  'Oversight.dc.html': '/owner-oversight',
  'Charter.dc.html': '/charter',
  'Insights.dc.html': '/insights',
  'CaseStudy.dc.html': '/insights/[slug]',
  'About.dc.html': '/about',
  'Enquiry.dc.html': '/contact',
};
for (const f of fs.readdirSync(DESIGN)) {
  const m = f.match(/^Dest-(.+)\.dc\.html$/);
  if (m) ROUTES[f] = `/charter/destinations/${m[1]}`;
}

// Parts of a design that are filled from the posts in content/posts (edited in the dashboard at /admin).
// Everything from `start` up to (not including) `end` is replaced by a <pj-slot>, rendered by components/slots.
const SLOTS = {
  'Main.dc.html': [{ name: 'latest', start: '<!-- INSIGHTS -->', end: '<!-- CLOSING -->' }],
  'Insights.dc.html': [{ name: 'insights', start: '<section class="reveal" id="featured"', end: '<section id="contact"' }],
  'CaseStudy.dc.html': [{ name: 'article', start: '<section class="grain"', end: '<footer' }],
};
// Links from design pages to the case study go to its post page.
const LINK_OVERRIDES = { 'CaseStudy.dc.html': '/insights/aviation-concept-assessment-before-capital-commitment' };

const ATTR = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', autocomplete: 'autoComplete',
  novalidate: 'noValidate', readonly: 'readOnly', maxlength: 'maxLength', colspan: 'colSpan',
  rowspan: 'rowSpan', srcset: 'srcSet', crossorigin: 'crossOrigin', viewbox: 'viewBox',
  'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace', allowfullscreen: 'allowFullScreen',
};
const BOOL = new Set(['required', 'disabled', 'checked', 'selected', 'noValidate', 'readOnly', 'multiple', 'autoFocus', 'hidden', 'allowFullScreen']);
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

function rewriteRefs(s) {
  s = s.replace(/\/_blob\/([0-9a-f]{32})/g, (m, id) => {
    if (!assets[id]) throw new Error('missing asset ' + id);
    return assets[id];
  });
  // links between design pages -> site routes
  s = s.replace(/(href=")([A-Za-z-]+\.dc\.html)(#[^"]*)?"/g, (m, a, file, hash) => {
    const r = LINK_OVERRIDES[file] || ROUTES[file];
    if (!r) return m;
    return `${a}${r}${hash || ''}"`;
  });
  return s;
}

function attrName(n) {
  if (n.startsWith('aria-') || n.startsWith('data-')) return n;
  if (ATTR[n]) return ATTR[n];
  if (n.startsWith('on')) return n; // onClick etc. already camelCase in the designs
  if (n.includes('-') || n.includes(':')) return camel(n.replace(':', '-'));
  return n;
}

function convertNode(node) {
  if (node.type === 'text') {
    if (!node.data) return null;
    return node.data;
  }
  if (node.type === 'comment' || node.type === 'directive') return null;
  if (node.type !== 'tag' && node.type !== 'script' && node.type !== 'style') return null;
  const tag = node.name;
  const attrs = {};
  for (const [k, v] of Object.entries(node.attribs || {})) {
    if (k.startsWith('hint-')) continue;
    const name = attrName(k);
    attrs[name] = (v === '' && BOOL.has(name)) ? true : v;
  }
  if (tag === 'img') {
    // the first photo on a page loads straight away; the rest load as they come into view
    imgCount += 1;
    if (imgCount === 1) attrs.fetchPriority = 'high'; else attrs.loading = 'lazy';
    attrs.decoding = 'async';
    const im = IMAGES[attrs.src];
    if (im) {
      attrs.srcSet = im.srcSet;
      const cover = /position:\s*absolute/.test(attrs.style || '');
      attrs.sizes = cover ? '100vw' : '(max-width: 900px) 100vw, 50vw';
    }
  }
  const children = (node.children || []).map(convertNode).filter((c) => c !== null);
  return [tag, attrs, children];
}

fs.rmSync(path.join(OUT, 'pages'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'pages'), { recursive: true });
const manifest = [];

// Pages built from a design plus content files (one page per file), e.g. /privacy-policy from content/legal.
const PAGES = [
  ...Object.entries(ROUTES).map(([file, route]) => ({ file, route, slots: SLOTS[file] || [], source: route.includes('[slug]') ? 'posts' : null })),
  { file: 'CaseStudy.dc.html', route: '/[legal]', slots: [{ name: 'legal', start: '<section class="grain"', end: '<footer' }], source: 'legal' },
];

for (const { file, route, slots, source } of PAGES) {
  imgCount = 0;
  let html = rewriteRefs(fs.readFileSync(path.join(DESIGN, file), 'utf8'));
  if (source === 'legal') {
    // legal pages sit outside the main sections, so no menu item is marked as current
    html = html.replace(/(<header[\s\S]*?<\/header>)/, (h) => h.replace(/ aria-current="page"/g, '').replace(/; border-bottom: 1px solid #D4B668; padding-bottom: 3px/g, ''));
  }
  for (const sl of slots) {
    const i = html.indexOf(sl.start); const j = html.indexOf(sl.end, i + 1);
    if (i < 0 || j < 0) throw new Error(`slot ${sl.name}: markers not found in ${file}`);
    html = html.slice(0, i) + `<pj-slot name="${sl.name}"></pj-slot>\n` + html.slice(j);
  }
  // One <main id="main"> per page, between the header and the footer, for screen readers and the skip link.
  if (/<main[\s>]/.test(html)) html = html.replace(/<main(?=[\s>])/, '<main id="main"');
  else { const h = html.indexOf('</header>'); const f = html.lastIndexOf('<footer'); if (h > 0 && f > h) html = html.slice(0, h + 9) + '\n<main id="main">' + html.slice(h + 9, f) + '</main>\n' + html.slice(f); }
  const title = (html.match(/<title>([^<]*)<\/title>/) || [, 'Pickajet'])[1];
  const css = [...html.matchAll(/<helmet>\s*<style>([\s\S]*?)<\/style>\s*<\/helmet>/g)].map((m) => m[1]).join('\n');
  const scriptM = html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/);
  const logicSrc = scriptM ? scriptM[1].trim() : 'class Component extends DCLogic { renderVals() { return {}; } }';
  const body = html.match(/<x-dc>([\s\S]*)<\/x-dc>/)[1].replace(/<helmet>[\s\S]*?<\/helmet>/g, '');
  const doc = parseDocument(body, { lowerCaseAttributeNames: false, lowerCaseTags: false, recognizeSelfClosing: true, decodeEntities: true });
  const tree = doc.children.map(convertNode).filter((c) => c !== null && !(typeof c === 'string' && !c.trim()));
  const slug = route === '/' ? 'home' : route.slice(1).replace(/\//g, '__').replace(/[\[\]]/g, '');
  fs.writeFileSync(path.join(OUT, 'pages', `${slug}.json`), JSON.stringify(tree));
  fs.writeFileSync(path.join(OUT, 'pages', `${slug}.css.js`), `export default ${JSON.stringify(css)};\n`);
  fs.writeFileSync(path.join(OUT, 'pages', `${slug}.logic.js`),
    `import DCLogic from '../../runtime/DCLogic';\n${logicSrc.replace(/^class Component/, 'export default class Component')}\n`);
  manifest.push({ file, route, slug, title, slots: slots.map((x) => x.name), source });
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(`converted ${manifest.length} pages`);

// ---- generate one Next.js route per design page
const APP = path.join(ROOT, 'app');
for (const p of manifest) {
  const dir = p.route === '/' ? APP : path.join(APP, p.route.slice(1));
  fs.mkdirSync(dir, { recursive: true });
  const rel = path.relative(dir, ROOT).split(path.sep).join('/') || '.';
  fs.writeFileSync(path.join(dir, 'Client.js'),
`'use client';
// Generated by scripts/convert.mjs from design/${p.file}. Edit the design, then run npm run convert.
import Logic from '${rel}/generated/pages/${p.slug}.logic.js';
import tree from '${rel}/generated/pages/${p.slug}.json';
import { SlotData } from '${rel}/runtime/slots';

export default function Client({ slotData }) {
  return <SlotData.Provider value={slotData || {}}><Logic tree={tree} /></SlotData.Provider>;
}
`);
  const SOURCES = {
    posts: { mod: 'posts', param: 'slug', params: 'getPostParams', meta: 'getPostMeta', ld: 'getPostJsonLd', data: (pv) => `getSlotData(${JSON.stringify(p.slots)}, ${pv})` },
    legal: { mod: 'legal', param: 'legal', params: 'getLegalParams', meta: 'getLegalMeta', ld: null, data: (pv) => `getLegalSlotData(${pv})` },
  };
  const src = p.source ? SOURCES[p.source] : null;
  const dynamic = !!src;
  const pv = src ? `(await params).${src.param}` : '';
  let imports = '';
  if (src) imports += `import { ${[src.params, src.meta, src.ld, p.source === 'posts' ? 'getSlotData' : 'getLegalSlotData'].filter(Boolean).join(', ')} } from '${rel}/lib/${src.mod}';\n`;
  else {
    if (p.slots.length) imports += `import { getSlotData } from '${rel}/lib/posts';\n`;
    imports += `import { pageMeta } from '${rel}/lib/pageMeta';\n`;
  }
  const head = src
    ? `export const dynamicParams = false;\nexport async function generateStaticParams() { return ${src.params}(); }\nexport async function generateMetadata({ params }) { return ${src.meta}(${pv}); }\n`
    : `export const metadata = pageMeta(${JSON.stringify(p.route)}, ${JSON.stringify(p.title)});\n`;
  const data = (src ? `  const slotData = await ${src.data(pv)};\n` : (p.slots.length ? `  const slotData = await getSlotData(${JSON.stringify(p.slots)});\n` : ''))
    + (src && src.ld ? `  const jsonLd = await ${src.ld}(${pv});\n` : '');
  const withLd = !!(src && src.ld);
  fs.writeFileSync(path.join(dir, 'page.js'),
`// Generated by scripts/convert.mjs from design/${p.file}. Edit the design, then run npm run convert.
import Client from './Client';
import css from '${rel}/generated/pages/${p.slug}.css.js';
${imports}
${head}
export default async function Page(${dynamic ? '{ params }' : ''}) {
${data}  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />${withLd ? `\n      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\\\u003c') }} />` : ''}
      <Client${p.slots.length ? ' slotData={slotData}' : ''} />
    </>
  );
}
`);
}
console.log('routes written');

// When this version of the site was built: the scheduled-publishing check compares posts against it.
fs.writeFileSync(path.join(OUT, 'build.json'), JSON.stringify({ builtAt: new Date().toISOString() }));
