/**
 * submitLead — the single place every lead form on the site posts to.
 *
 * Why this exists: the six lead forms used to each inline their own `fetch`,
 * split across two endpoints and two payload shapes, and only half of them
 * recorded which page the lead came from. This helper gives them one endpoint,
 * one normalized payload, and an automatic page-source tag so every submission
 * lands as a tidy row in one Google Sheet.
 *
 * The endpoint is a Google Apps Script Web App bound to that Sheet (its `/exec`
 * URL). It is NOT secret: the browser must call it, so it already ships inside
 * the client bundle and is visible in every visitor's network tab. Hardcoding it
 * as the default means leads keep flowing regardless of how the production build
 * is configured; the env var can still override it (e.g. for a staging sheet).
 *
 * Fire-and-forget by design: for these forms the WhatsApp / call hand-off is the
 * real conversion, so a webhook hiccup must never block or fail the UI.
 */

// The production Google Apps Script Web App that appends each lead to the sheet.
const DEFAULT_SHEET_WEBHOOK =
  'https://script.google.com/macros/s/AKfycbxAnM5s4b1tPGxduVMBtp1uWEPyRLxx8gt3pBF3IUpeM8H-GcZLyO9GWhX6Kn0Dv3Fe/exec';

// Single source of truth for where leads go. An env var can override the default
// (handy to point dev/staging at a throwaway sheet) but is not required.
const ENDPOINT = (
  import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL || DEFAULT_SHEET_WEBHOOK
).trim();

// The invisible page-source field: which page (and its URL/title) the lead was
// captured on. Guarded for SSR/prerender, where there is no `window`.
function pageContext() {
  if (typeof window === 'undefined') {
    return { pagePath: '', pageUrl: '', pageTitle: '' };
  }
  return {
    pagePath: window.location.pathname,
    pageUrl: window.location.href,
    pageTitle: document.title,
  };
}

/**
 * Post a lead to the shared sheet.
 *
 * @param {string} formName  which form fired — e.g. 'booking-modal',
 *   'hotel-detail', 'destination-detail', 'contact-page', 'hero-search-bar',
 *   'brochure-banner'. Becomes the `formName` column.
 * @param {Record<string, unknown>} fields  already-normalized shared keys
 *   (name, phone, email, package, travelers, travelDate, budget, message).
 *   Omit whatever a given form does not collect.
 * @returns {Promise<{ ok: boolean, payload: object }>}
 */
export async function submitLead(formName, fields = {}) {
  const sameOrigin = ENDPOINT.startsWith('/');
  const payload = {
    submittedAt: new Date().toISOString(),
    formName,
    ...pageContext(),
    ...fields,
  };

  try {
    await fetch(ENDPOINT, {
      method: 'POST',
      // text/plain is CORS-safelisted, so there is no preflight; the Apps Script
      // reads the raw body via `e.postData.contents`. Same-origin (the dev proxy)
      // can take real JSON.
      headers: {
        'Content-Type': sameOrigin ? 'application/json' : 'text/plain;charset=UTF-8',
      },
      body: JSON.stringify(payload),
      // Cross-origin Apps Script responses are opaque; no-cors still delivers the
      // POST, we just cannot read the response (which we do not need to).
      mode: sameOrigin ? 'cors' : 'no-cors',
    });
    return { ok: true, payload };
  } catch {
    return { ok: false, payload };
  }
}

export default submitLead;
