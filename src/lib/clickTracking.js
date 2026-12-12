/**
 * One delegated click listener for every WhatsApp and phone CTA on the site.
 *
 * There are ~25 WhatsApp links and ~12 tel: links scattered across the app. Rather
 * than edit each file, this attaches a single capture-phase listener that matches the
 * anchor's href and fires the right analytics event, tagging it with a `source` taken
 * from the nearest [data-track-source] / aria-label so reports can tell CTAs apart.
 *
 * Button-based CTAs that call window.open() directly (e.g. BookingModal) already fire
 * their own events, so they aren't the target here — this covers the plain <a href> CTAs.
 */

import { trackWhatsappClick, trackPhoneClick } from './analytics';

let installed = false;

function sourceFor(el) {
  const tagged = el.closest('[data-track-source]');
  if (tagged) return tagged.getAttribute('data-track-source') || undefined;
  const labelled = el.closest('[aria-label]');
  if (labelled) return labelled.getAttribute('aria-label') || undefined;
  return undefined;
}

function isWhatsApp(href) {
  return (
    href.indexOf('wa.me') !== -1 ||
    href.indexOf('api.whatsapp.com') !== -1 ||
    href.indexOf('web.whatsapp.com') !== -1
  );
}

function onClick(e) {
  const target = e.target;
  if (!target || typeof target.closest !== 'function') return;
  const a = target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href') || '';
  if (isWhatsApp(href)) {
    trackWhatsappClick({ source: sourceFor(a) });
  } else if (href.indexOf('tel:') === 0) {
    trackPhoneClick({ source: sourceFor(a) });
  }
}

export function initClickTracking() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('click', onClick, { capture: true, passive: true });
}
