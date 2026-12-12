/**
 * Consent Mode v2 state for Traverse Globe.
 *
 * Model (chosen with the owner): "balanced" — analytics is GRANTED by default,
 * advertising is DENIED until the visitor clicks "Accept all". The default is also
 * set inline in index.html (before any tag loads) so Google tags start with the
 * right state; this module keeps the React side in sync and persists the choice.
 *
 * Stored under `tg_consent` as { analytics, ad, ts }. No choice yet === the default
 * (analytics granted, ads denied). "Only necessary" denies both.
 */

const STORAGE_KEY = 'tg_consent';

function read() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
}

/** Has the visitor actually made a choice (clicked a banner button)? */
export function hasDecision() {
  return read() !== null;
}

/** Effective consent, applying the default when no choice has been made. */
export function getConsentState() {
  const saved = read();
  return {
    // Default before the visitor chooses: analytics on, ads off.
    analytics: !saved || saved.analytics !== 'denied' ? 'granted' : 'denied',
    ad: saved && saved.ad === 'granted' ? 'granted' : 'denied',
  };
}

export const hasAnalyticsConsent = () => getConsentState().analytics === 'granted';
export const hasAdConsent = () => getConsentState().ad === 'granted';

const listeners = new Set();

/** Subscribe to consent changes (banner, Clarity boot, etc.). Returns an unsubscribe. */
export function onConsentChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Push the current state into Google Consent Mode and the Meta pixel. */
function applyConsent() {
  const s = getConsentState();
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        ad_storage: s.ad,
        ad_user_data: s.ad,
        ad_personalization: s.ad,
        analytics_storage: s.analytics,
      });
    }
  } catch {
    // Consent must never break the UI.
  }
  try {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      window.fbq('consent', s.ad === 'granted' ? 'grant' : 'revoke');
    }
  } catch {
    // ignore
  }
  listeners.forEach((fn) => {
    try {
      fn(s);
    } catch {
      // one bad listener must not stop the others
    }
  });
}

/**
 * Record the visitor's banner choice.
 * @param {'all'|'necessary'} choice
 */
export function setConsent(choice) {
  const value =
    choice === 'all'
      ? { analytics: 'granted', ad: 'granted' }
      : { analytics: 'denied', ad: 'denied' };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...value, ts: Date.now() }));
  } catch {
    // Private mode / storage full — still apply for this page view.
  }
  applyConsent();
}
