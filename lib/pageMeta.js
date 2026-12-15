// Search and sharing details for each page: the title in the browser tab and Google results,
// the description under it, and the preview when a link is shared. Posts get theirs from the editor.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.pickajet.com').replace(/\/$/, '');
export const SITE_NAME = 'Pickajet';
// The picture shown when a page is shared (LinkedIn, WhatsApp, X): 1200 x 630, made for that shape, with the
// wordmark and the homepage headline on it. Posts use their own cover photo instead. To change it, replace
// public/pickajet-share.jpg, or save a new file under a new name and point to it here so previews refresh.
export const DEFAULT_IMAGE = '/pickajet-share.jpg';
export const SHARE_IMAGE = { url: DEFAULT_IMAGE, width: 1200, height: 630, type: 'image/jpeg', alt: 'Pickajet: buy-side aviation advice, grounded in how aircraft really operate.' };

const PAGES = {
  '/': {
    title: 'Pickajet | Independent Buy-Side Aviation Advisory, Malta',
    description: 'Independent, buy-side advice on owning, buying and running an aircraft, plus private charter. Based in Malta, advising clients internationally.',
  },
  '/advisory': {
    title: 'Aviation Advisory: Ownership, Acquisition, AOC | Pickajet',
    description: 'Independent advice on whether to own an aircraft and how to buy it, plus AOC certification project management in Malta. We do not sell aircraft.',
  },
  '/owner-oversight': {
    title: 'Owner Oversight: Independent Aircraft Review | Pickajet',
    description: 'An independent view of what your aircraft costs, how your operator is performing and how the aircraft is cared for and used.',
  },
  '/charter': {
    title: 'Private Jet Charter with an Instant Estimate | Pickajet',
    description: 'Get an instant private jet charter estimate for any route, then let Pickajet arrange the flight. Based in Malta, flying clients worldwide.',
  },
  '/insights': {
    title: 'Insights: Aviation Guides and Case Studies | Pickajet',
    description: 'Articles, guides and case studies on aircraft ownership, private charter, destinations and safety, written from operational experience.',
  },
  '/about': {
    title: 'About Pickajet | Independent Aviation Advisory in Malta',
    description: 'Pickajet is an independent, buy-side aviation advisory based in Malta. Meet the team, and how we work for the buyer.',
  },
  '/contact': {
    title: 'Contact Pickajet | Aviation Advice and Private Charter',
    description: 'Advice on an aircraft decision, or a private flight. Tell us a little and we reply within 24 hours. WhatsApp +356 7900 1629.',
  },
};

export function pageMeta(route, fallbackTitle) {
  let p = PAGES[route];
  const dest = route.match(/^\/charter\/destinations\/(.+)$/);
  if (!p && dest) {
    const name = (fallbackTitle.match(/Private jet to ([^—|]+)/) || [, dest[1]])[1].trim();
    // Titles are in title case and kept to 60 characters, which is about what Google shows: a long place name
    // drops the "| Pickajet" ending rather than being cut off mid-word.
    const base = `Private Jet Charter to ${name}: Instant Estimate`;
    p = {
      title: base.length + ' | Pickajet'.length <= 60 ? `${base} | Pickajet` : base,
      description: `Private jet charter to ${name}. Get an instant cost estimate for your route and dates, and let Pickajet arrange the flight.`,
    };
  }
  p = p || { title: fallbackTitle, description: '' };
  return {
    title: { absolute: p.title },
    description: p.description,
    alternates: { canonical: route },
    openGraph: { title: p.title, description: p.description, url: route, type: 'website', images: [SHARE_IMAGE] },
  };
}
