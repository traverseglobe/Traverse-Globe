/**
 * Landing-page attribution for leads.
 *
 * GA4 attributes sessions on its own, but the lead SHEET (the real CRM) only sees what
 * we send it. A visitor lands on `/?utm_source=facebook&fbclid=…`, browses three pages
 * (the SPA drops the query string), then submits a form — without this module the row
 * would have no idea it came from a Meta ad. So we capture the landing parameters once
 * and attach them to every lead (see submitLead.js).
 *
 * Storage is sessionStorage: it survives SPA navigation and reloads within the tab,
 * and is gone when the tab closes — no persistent identifier, so it needs no consent
 * beyond what the visitor gives by submitting the form. The Meta click id (fbclid) is
 * also what the Conversions API needs to build `fbc` when the _fbc cookie is absent.
 *
 * Rule: a landing URL that carries campaign parameters always wins (latest paid/tagged
 * touch in the session). An untagged landing only fills an empty slot, so moving
 * between pages never wipes a campaign attribution.
 */

const KEY = 'tg_attribution';
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];

function readStored() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

/** Call once, as early as possible on the client (main.jsx), before any redirect. */
export function captureAttribution() {
  if (typeof window === 'undefined') return;
  try {
    const qs = new URLSearchParams(window.location.search);
    const tagged = {};
    PARAMS.forEach((p) => {
      const v = qs.get(p);
      if (v) tagged[p] = v.slice(0, 200);
    });
    const hasTags = Object.keys(tagged).length > 0;
    if (!hasTags && readStored()) return;

    let referrer = '';
    try {
      // Same-site referrers are internal navigation, not a traffic source.
      if (document.referrer && new URL(document.referrer).hostname !== window.location.hostname) {
        referrer = document.referrer.slice(0, 300);
      }
    } catch {
      // malformed referrer — ignore
    }

    sessionStorage.setItem(
      KEY,
      JSON.stringify({
        ...tagged,
        referrer,
        landingPage: (window.location.pathname + window.location.search).slice(0, 300),
        ts: Date.now(),
      }),
    );
  } catch {
    // Storage blocked (private mode) — attribution is best-effort.
  }
}

/**
 * Flat, sheet-friendly attribution fields for a lead row. Keys are camelCase to match
 * the rest of the lead payload. Empty values are omitted.
 */
export function getAttribution() {
  const a = readStored();
  if (!a) return {};
  const out = {
    utmSource: a.utm_source,
    utmMedium: a.utm_medium,
    utmCampaign: a.utm_campaign,
    utmContent: a.utm_content,
    utmTerm: a.utm_term,
    gclid: a.gclid,
    fbclid: a.fbclid,
    referrer: a.referrer,
    landingPage: a.landingPage,
  };
  Object.keys(out).forEach((k) => {
    if (!out[k]) delete out[k];
  });
  return out;
}

/** Raw stored record (used to build Meta's `fbc` from fbclid + its click time). */
export function getStoredAttribution() {
  return readStored();
}
