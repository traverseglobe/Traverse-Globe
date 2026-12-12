/**
 * Conversion-funnel events, pushed to the GTM dataLayer (container GTM-WZWV7ZQ7,
 * loaded in index.html). No new vendor or dependency — route these to GA4 / PostHog /
 * anything else from inside GTM.
 *
 * Events fire ONLY in production builds (`import.meta.env.PROD`), so local `npm run dev`
 * sessions never pollute the funnel. `npm run preview` serves the prod build, so events
 * do fire there — handy for verifying the dataLayer pushes.
 *
 * Funnel: view_item → shortlist_add → quote_click.
 * `packageId` is the Sanity document `_id` when the caller has it (see BookingModal /
 * PackageDetail); it is simply omitted when unavailable, and events still match by name.
 */

import { isServer } from './hydration';

const enabled = import.meta.env.PROD;

// Blocks only the build-time server render. Hydration of the pre-rendered homepage must
// NOT block: AnalyticsRouteTracker's mount effect runs before Home clears
// hydration.active, so gating on renderingPrerender() silently dropped the landing
// page_view for every visitor who arrived on "/". Tracking only ever runs in effects
// and event handlers, never during render, so it cannot cause a hydration mismatch.
function canSend() {
  return enabled && !isServer;
}

export function trackEvent(event, props = {}) {
  if (!canSend()) return;
  // 1) GTM dataLayer (unchanged) — container GTM-WZWV7ZQ7.
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...props });
  } catch {
    // Analytics must never break the UI.
  }
  // 2) GA4 directly via gtag — so events land in GA4 without a GTM tag. GTM has no
  //    GA4 tag, so these two paths do not double-count. NEVER pass PII here.
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, props);
    }
  } catch {
    // ignore
  }
}

/** GA4 page_view for SPA route changes (gtag config uses send_page_view:false). */
export const trackPageView = ({ path, title } = {}) =>
  trackEvent('page_view', {
    page_path: path,
    page_location: typeof window !== 'undefined' ? window.location.href : undefined,
    page_title: title,
  });

/** Lead-form submission. `formName` is the non-PII form source; no name/email/phone. */
export const trackGenerateLead = ({ formName, value, currency } = {}) =>
  trackEvent('generate_lead', { form_name: formName, value, currency });

export const trackWhatsappClick = ({ source } = {}) =>
  trackEvent('whatsapp_click', { source });

export const trackPhoneClick = ({ source } = {}) =>
  trackEvent('phone_click', { source });

// Uses the GA4-reserved ecommerce name `view_item` so it populates the built-in
// ecommerce reports (view_item -> add_to_wishlist -> generate_lead funnel).
// Sends both the top-level params (keeps our custom dimensions working:
// Package name / Package category) and the standard GA4 `items` array so
// ecommerce reports render properly. Currency defaults to INR.
export const trackPackageView = ({ packageId, packageName, price, category } = {}) =>
  trackEvent('view_item', {
    packageId,
    packageName,
    price,
    category,
    currency: 'INR',
    value: typeof price === 'number' ? price : undefined,
    items: [
      {
        item_id: packageId,
        item_name: packageName,
        item_category: category,
        price: typeof price === 'number' ? price : undefined,
      },
    ],
  });

export const trackShortlistAdd = ({ packageId, packageName, type } = {}) =>
  trackEvent('shortlist_add', { packageId, packageName, type });

export const trackQuoteClick = ({ packageId, packageName, price, method } = {}) =>
  trackEvent('quote_click', { packageId, packageName, price, method });
