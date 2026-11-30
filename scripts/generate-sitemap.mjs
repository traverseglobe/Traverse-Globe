/**
 * Build-time sitemap generator. Runs after the prerender (see package.json) and
 * writes dist/sitemap.xml.
 *
 * It lists the real, indexable routes: static pages, each destination category,
 * and every active package / hotel detail page (slugs pulled from Sanity's public
 * read API). Thin or utility routes (search, wishlist, placeholder guide details)
 * are deliberately left out — those are noindex'd in the app.
 *
 * If Sanity is unreachable the build still succeeds: the sitemap is written with
 * the static + category routes and a warning is logged.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://traverseglobe.com';
const PROJECT_ID = process.env.VITE_SANITY_PROJECT_ID || 'xe1685rk';
const DATASET = process.env.VITE_SANITY_DATASET || 'production';
const API_VERSION = (process.env.VITE_SANITY_API_VERSION || '2024-01-01').replace(/^v/, '');

// Keep in sync with src/data/categoryConfig.js (CATEGORIES). slug -> type.
const CATEGORY_TYPE = {
  uae: 'international', thailand: 'international', bali: 'international',
  singapore: 'international', vietnam: 'international', srilanka: 'international',
  laos: 'international',
  kerala: 'domestic', kashmir: 'domestic', jaipur: 'domestic',
  andaman: 'domestic', chardhamyatra: 'domestic',
};

// Static, indexable routes.
const STATIC_ROUTES = [
  '/', '/destinations', '/destinations/international', '/destinations/domestic',
  '/packages', '/hotels', '/activities', '/guides', '/contact', '/trust', '/chardham',
];

async function groq(query) {
  const host = `${PROJECT_ID}.apicdn.sanity.io`;
  const url = `https://${host}/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Sanity ${res.status}`);
  const json = await res.json();
  return json.result || [];
}

function urlEntry(loc, { priority = '0.6', changefreq = 'weekly' } = {}) {
  return `  <url>\n    <loc>${SITE}${loc}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}

async function main() {
  const seen = new Set();
  const entries = [];
  const add = (loc, opts) => {
    if (!loc || seen.has(loc)) return;
    seen.add(loc);
    entries.push(urlEntry(loc, opts));
  };

  add('/', { priority: '1.0', changefreq: 'daily' });
  for (const r of STATIC_ROUTES) add(r, { priority: r === '/' ? '1.0' : '0.8', changefreq: 'weekly' });

  // Destination category landing pages.
  for (const [slug, type] of Object.entries(CATEGORY_TYPE)) {
    add(`/destinations/${type}/${slug}`, { priority: '0.8', changefreq: 'weekly' });
  }

  let pkgCount = 0;
  let hotelCount = 0;
  try {
    const packages = await groq('*[_type == "package" && active == true]{"slug": slug.current, category}');
    for (const p of packages) {
      const type = CATEGORY_TYPE[p?.category];
      if (!p?.slug || !type) continue;
      add(`/destinations/${type}/${p.category}/${p.slug}`, { priority: '0.7', changefreq: 'weekly' });
      pkgCount++;
    }
  } catch (err) {
    console.warn(`sitemap: could not fetch packages (${err.message}) — continuing without them`);
  }

  try {
    const hotels = await groq('*[_type == "hotel" && active == true]{"slug": slug.current, category}');
    for (const h of hotels) {
      if (!h?.slug || !h?.category) continue;
      add(`/hotels/${h.category}/${h.slug}`, { priority: '0.6', changefreq: 'weekly' });
      hotelCount++;
    }
  } catch (err) {
    console.warn(`sitemap: could not fetch hotels (${err.message}) — continuing without them`);
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entries.join('\n') +
    `\n</urlset>\n`;

  await writeFile(path.join(ROOT, 'dist', 'sitemap.xml'), xml, 'utf8');
  console.log(`sitemap: ${entries.length} URLs written to dist/sitemap.xml (${pkgCount} packages, ${hotelCount} hotels)`);
}

main().catch((err) => {
  console.error('sitemap generation failed:', err);
  process.exitCode = 1;
});
