import { useLocation } from 'react-router-dom';
import Seo from './Seo';
import { CATEGORIES, DESTINATION_TYPES } from '@/data/categoryConfig';

/**
 * RouteSeo — one place that gives most routes a unique <title>/<meta>/<canonical>,
 * matched from the path. Rendered once (in App) before <Routes>, so a page that
 * declares its own <Seo> (the data-driven detail pages) still wins — react-helmet
 * takes the last-rendered title.
 *
 * Covers: static pages, destination category landings (from categoryConfig), and
 * noindex for thin/utility and placeholder-duplicate routes. Detail pages
 * (package / destination / hotel) set their own data-driven <Seo> instead.
 */

const STATIC = {
  '/': {
    title: 'Traverse Globe — Curated Dubai & Holiday Packages',
    description:
      'Traverse Globe plans curated Dubai, UAE and international holidays for Indian and UAE families — handpicked hotels, transparent pricing and on-ground support. Offices in Dubai, Karnal and Noida.',
  },
  '/contact': {
    title: 'Contact Traverse Globe — Dubai, Karnal & Noida Offices',
    description:
      'Talk to a Traverse Globe travel expert. Offices in Dubai (JLT & Business Bay), Karnal and Noida. Call, WhatsApp or request a callback and we reply within 24 hours.',
  },
  '/packages': {
    title: 'Holiday Packages — Dubai, Thailand, Bali & More',
    description:
      'Browse curated holiday packages with day-wise itineraries, inclusions and honest per-person prices across UAE, Thailand, Bali, Singapore, Vietnam and India.',
  },
  '/destinations': {
    title: 'Destinations — International & Domestic Holidays',
    description:
      'Explore Traverse Globe destinations across international favourites like Dubai, Thailand and Bali, and Indian getaways including Kerala, Kashmir and Andaman.',
  },
  '/destinations/international': {
    title: 'International Holiday Destinations',
    description:
      'International holiday packages to Dubai & UAE, Thailand, Bali, Singapore, Vietnam, Sri Lanka and Laos — curated itineraries with transparent pricing.',
  },
  '/destinations/domestic': {
    title: 'Domestic India Holiday Destinations',
    description:
      'Discover India with curated trips to Kerala, Kashmir, Jaipur, Andaman and the Chardham Yatra — handpicked stays and clear, honest pricing.',
  },
  '/hotels': {
    title: 'Hotels & Resorts — Handpicked Stays',
    description:
      'Handpicked hotels and resorts with verified amenities and transparent rates, booked with on-ground support from Traverse Globe.',
  },
  '/activities': {
    title: 'Things to Do & Activities',
    description:
      'Desert safaris, city tours, cruises and theme-park experiences — add the best activities to your Traverse Globe holiday.',
  },
  '/guides': {
    title: 'Travel Guides & Tips',
    description:
      'Practical travel guides and planning tips for Dubai and beyond from the Traverse Globe team.',
  },
  // /blog renders the same listing as /guides — point it at the canonical page.
  '/blog': {
    title: 'Travel Guides & Tips',
    description:
      'Practical travel guides and planning tips for Dubai and beyond from the Traverse Globe team.',
    canonical: '/guides',
  },
  '/trust': {
    title: 'Why Travellers Trust Traverse Globe',
    description:
      'A registered Dubai travel company with offices in Dubai, Karnal and Noida, secure payments and real traveller reviews.',
  },
  '/chardham': {
    title: 'Chardham Yatra Packages',
    description:
      'Chardham Yatra packages covering Yamunotri, Gangotri, Kedarnath and Badrinath with comfortable stays and managed logistics.',
  },
  '/search': { title: 'Search', noindex: true },
  '/wishlist': { title: 'Your Shortlist', noindex: true },
};

export default function RouteSeo() {
  const { pathname } = useLocation();

  const exact = STATIC[pathname];
  if (exact) return <Seo {...exact} />;

  const seg = pathname.split('/').filter(Boolean);

  // /destinations/:type/:category — category landing page.
  if (seg[0] === 'destinations' && seg.length === 3 && DESTINATION_TYPES[seg[1]]) {
    const cat = CATEGORIES[seg[2]];
    if (cat) {
      return (
        <Seo
          title={cat.title || `${cat.name} Holiday Packages`}
          description={cat.metaDescription || cat.description}
        />
      );
    }
  }

  // /hotels/:category — hotel listing for a city/destination.
  if (seg[0] === 'hotels' && seg.length === 2 && seg[1] !== 'city') {
    const cat = CATEGORIES[seg[1]];
    const name = cat?.name || seg[1];
    return <Seo title={`${name} Hotels & Resorts`} description={`Handpicked hotels and resorts in ${name}, booked with on-ground support from Traverse Globe.`} />;
  }

  // /guides/:slug and /blog/:slug render the same listing (placeholder duplicates):
  // keep them out of the index and point them at the canonical guides page.
  if ((seg[0] === 'guides' || seg[0] === 'blog') && seg.length === 2) {
    return <Seo title="Travel Guide" canonical="/guides" noindex />;
  }

  // Everything else (detail pages, uncovered listings) provides its own <Seo>,
  // or falls back to the document default.
  return null;
}
