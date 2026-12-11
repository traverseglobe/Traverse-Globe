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

import { trackGenerateLead } from './analytics';
import { hasAdConsent } from './consent';
import { getAttribution, getStoredAttribution } from './attribution';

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

function readCookie(name) {
  try {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Context the Apps Script needs to send this lead to the Meta Conversions API, or
 * null when it must not be sent. Sent ONLY on a real deployment (never localhost) and
 * ONLY when the visitor granted advertising consent — the same gate as the browser
 * pixel, so CAPI never reports someone the pixel was told to ignore.
 *
 * No hashing here: the raw name/phone/email are already in the payload for the sheet,
 * and the Apps Script hashes them (SHA-256) before they leave Google for Meta.
 */
function metaContext(eventId) {
  if (typeof window === 'undefined' || !window.__tgAnalyticsOn || !hasAdConsent()) return null;
  let fbc = readCookie('_fbc');
  if (!fbc) {
    // No _fbc cookie yet (pixel still loading, or cookie blocked): Meta's documented
    // format built from the landing fbclid and the time of that click.
    const a = getStoredAttribution();
    if (a && a.fbclid) fbc = 'fb.1.' + (a.ts || Date.now()) + '.' + a.fbclid;
  }
  return {
    eventId,
    eventName: 'Lead',
    eventTime: Math.floor(Date.now() / 1000),
    eventSourceUrl: window.location.href,
    clientUserAgent: navigator.userAgent,
    fbp: readCookie('_fbp'),
    fbc,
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
  // One id per lead, shared by the browser pixel event and the server-side CAPI event
  // so Meta counts the lead once (deduplication on event_name + event_id).
  const eventId = 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
  const meta = metaContext(eventId);
  const payload = {
    submittedAt: new Date().toISOString(),
    formName,
    ...pageContext(),
    ...getAttribution(),
    ...fields,
    // Nested so it never becomes stray sheet columns; the Apps Script reads it for CAPI.
    ...(meta ? { meta } : {}),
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
    // Fire conversion events for EVERY lead form from this one place. No PII goes to
    // GA4 — only the form source. The Meta Lead event carries the same eventID the
    // Apps Script sends to the Conversions API, so Meta de-duplicates the pair.
    trackGenerateLead({ formName });
    try {
      if (
        typeof window !== 'undefined' &&
        window.__tgAnalyticsOn &&
        typeof window.fbq === 'function'
      ) {
        window.fbq('track', 'Lead', { content_name: formName }, { eventID: eventId });
      }
    } catch {
      // never block the lead flow on analytics
    }
    return { ok: true, payload };
  } catch {
    return { ok: false, payload };
  }
}

export default submitLead;
