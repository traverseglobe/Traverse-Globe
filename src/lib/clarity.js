/**
 * Microsoft Clarity loader — heatmaps + session recordings.
 *
 * Loaded ONLY when (a) we're on a real deployment (window.__tgAnalyticsOn, set in
 * index.html so dev/localhost never pollutes data), (b) the visitor has analytics
 * consent, and (c) a project id is configured via VITE_CLARITY_ID. The tag download
 * is deferred to idle through the shared window.__loadThirdParty loader, so it never
 * competes with first paint (PageSpeed guardrails).
 *
 * Until VITE_CLARITY_ID is set, this is a no-op — nothing to configure in a console.
 */

import { hasAnalyticsConsent } from './consent';

let loaded = false;

export function maybeLoadClarity() {
  if (loaded) return;
  if (typeof window === 'undefined') return;
  if (!window.__tgAnalyticsOn) return;
  if (!hasAnalyticsConsent()) return;

  const id = import.meta.env.VITE_CLARITY_ID;
  if (!id) return; // No Clarity project configured yet.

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
