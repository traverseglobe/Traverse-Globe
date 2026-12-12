/**
 * Microsoft Clarity loader — heatmaps + session recordings.
 *
 * Loaded ONLY when (a) we're on a real deployment (window.__tgAnalyticsOn, set in
 * index.html so dev/localhost never pollutes data) and (b) the visitor has analytics
 * consent. The tag download is deferred to idle through the shared
 * window.__loadThirdParty loader, so it never competes with first paint
 * (PageSpeed guardrails).
 *
 * Project ID is a public value (it ships in the tag URL on every page), so it is
 * hardcoded here rather than threaded through CI env. VITE_CLARITY_ID in .env
 * still overrides it for local testing against a different project.
 */

import { hasAnalyticsConsent } from './consent';

const CLARITY_PROJECT_ID = 'zrrfx1xrkn';

let loaded = false;

export function maybeLoadClarity() {
  if (loaded) return;
  if (typeof window === 'undefined') return;
  if (!window.__tgAnalyticsOn) return;
  if (!hasAnalyticsConsent()) return;

  const id = import.meta.env.VITE_CLARITY_ID || CLARITY_PROJECT_ID;
  if (!id) return;

  loaded = true;
  // Official Clarity queue stub, then defer the tag download to idle.
  window.clarity =
    window.clarity ||
    function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
  if (typeof window.__loadThirdParty === 'function') {
    window.__loadThirdParty('https://www.clarity.ms/tag/' + id);
  } else {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.clarity.ms/tag/' + id;
    document.head.appendChild(s);
  }
}
