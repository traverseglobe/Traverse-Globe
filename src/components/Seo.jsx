import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

/**
 * Seo — per-page <head> tags (title, description, canonical, Open Graph, Twitter,
 * robots). Drop one into any route component with a unique title/description.
 *
 * Why this exists: the app is a client-rendered SPA with a single static <title>
 * and <meta description> in index.html, so every URL used to look identical to
 * search engines (title cannibalisation). react-helmet-async lets each route
 * declare its own tags; Google reads them on its JS-render pass, and the homepage
 * also gets them baked into the raw HTML by scripts/prerender.mjs.
 *
 * Canonical defaults to the current path, which collapses tracking params and
 * duplicate URLs onto one address. Pass an explicit `canonical` to point a
 * duplicate route (e.g. /guides/:slug) at its primary page.
 */

export const SITE_URL = 'https://traverseglobe.com';
export const SITE_NAME = 'Traverse Globe';

const DEFAULT_DESCRIPTION =
  'Traverse Globe is your trusted travel partner for curated holiday packages, hotel bookings and unforgettable experiences across UAE, Thailand, Bali, Singapore and more.';
const DEFAULT_IMAGE = `${SITE_URL}/hero-desert-group.webp`;

function absoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return SITE_URL;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export default function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  canonical,
  image,
  type = 'website',
  noindex = false,
}) {
  const location = useLocation();
  const rawPath = canonical || location.pathname || '/';
  const cleanPath = typeof rawPath === 'string' ? rawPath.split('#')[0].split('?')[0] : '/';
  const canonicalUrl = absoluteUrl(cleanPath);

  const fullTitle = title
    ? (title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`)
    : `${SITE_NAME} — Your Travel Partner`;
  const img = image ? absoluteUrl(image) : DEFAULT_IMAGE;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      <meta name="robots" content={noindex ? 'noindex, follow' : 'index, follow'} />

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={img} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={img} />
    </Helmet>
  );
}
