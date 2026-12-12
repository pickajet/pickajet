// The editing dashboard at /keystatic. Each post is a file in content/posts.
// With NEXT_PUBLIC_KEYSTATIC_STORAGE=github (set in Vercel, with the GitHub app keys) the dashboard saves
// to GitHub, which makes Vercel rebuild the site. Without it, the dashboard edits the files on this computer.
import { config, collection, fields } from '@keystatic/core';

export const CATEGORIES = [
  { label: 'Ownership & advisory', value: 'ownership-advisory' },
  { label: 'Charter guides', value: 'charter-guides' },
  { label: 'Destinations & travel', value: 'destinations' },
  { label: 'Safety & standards', value: 'safety-standards' },
  { label: 'News', value: 'news' },
];

export default config({
  storage: process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE === 'github'
    ? { kind: 'github', repo: { owner: 'pickajet', name: 'pickajet' } }
    : { kind: 'local' },
  ui: {
    brand: { name: 'Pickajet' },
    navigation: { Insights: ['posts'], Website: ['legal'] },
  },
  collections: {
    legal: collection({
      label: 'Legal pages',
      slugField: 'title',
      path: 'content/legal/*',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title', 'updated'],
      schema: {
        title: fields.slug({ name: { label: 'Title' }, slug: { label: 'Web address', description: 'pickajet.com/this-part. Changing it breaks existing links.' } }),
        updated: fields.text({ label: 'Last updated', description: 'Shown under the title, e.g. 15 January 2026.' }),
        summary: fields.text({ label: 'Summary for search results', multiline: true }),
        body: fields.markdoc({ label: 'Text' }),
      },
    }),
    posts: collection({
      label: 'Articles and case studies',
      slugField: 'title',
      path: 'content/posts/*',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title', 'status', 'date'],
      schema: {
        title: fields.slug({
          name: { label: 'Title' },
          slug: { label: 'Web address', description: 'The end of the page address, e.g. pickajet.com/insights/this-part' },
        }),
        status: fields.select({
          label: 'Status',
          description: 'Drafts are saved but not shown on the website.',
          options: [{ label: 'Published', value: 'published' }, { label: 'Draft', value: 'draft' }],
          defaultValue: 'draft',
        }),
        kind: fields.select({
          label: 'Type',
          options: [{ label: 'Article', value: 'article' }, { label: 'Case study', value: 'case-study' }],
          defaultValue: 'article',
        }),
        service: fields.select({
          label: 'Case study area',
          description: 'Only used for case studies.',
          options: [{ label: 'Advisory', value: 'advisory' }, { label: 'Owner Oversight', value: 'oversight' }, { label: 'Charter', value: 'charter' }],
          defaultValue: 'charter',
        }),
        category: fields.select({ label: 'Topic', options: CATEGORIES, defaultValue: 'charter-guides' }),
        date: fields.date({ label: 'Publish date', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        featured: fields.checkbox({ label: 'Feature at the top of the Insights page', defaultValue: false }),
        summary: fields.text({ label: 'Summary', description: 'One or two sentences shown on cards and in search results.', multiline: true, validation: { length: { min: 1, max: 320 } } }),
        cover: fields.image({ label: 'Cover photo', directory: 'public/images/insights', publicPath: '/images/insights/' }),
        coverAlt: fields.text({ label: 'Cover photo description', description: 'For screen readers, e.g. "Business jet on a snowy ramp".' }),
        body: fields.markdoc({
          label: 'Article',
          options: { image: { directory: 'public/images/insights', publicPath: '/images/insights/' } },
        }),
      },
    }),
  },
});
