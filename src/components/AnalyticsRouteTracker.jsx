import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from '../lib/analytics';

/**
 * Sends a page_view on every SPA route change.
 *
 * GA4 is configured with send_page_view:false (see index.html), so the FIRST view and
 * every subsequent route change are sent from here. The Meta pixel already fires its
 * initial PageView inline in index.html, so we only fire fbq PageView for navigations
 * AFTER the first render (guarded by the `first` ref) to avoid double-counting.
 *
 * Rendered inside <BrowserRouter> next to <ScrollToTop /> in App.jsx. trackPageView is
 * a no-op on the build server and in dev (see analytics.js). It DOES fire while the
 * pre-rendered homepage hydrates — that is the landing page_view for "/".
 */
export default function AnalyticsRouteTracker() {
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    trackPageView({
      path: pathname,
      title: typeof document !== 'undefined' ? document.title : undefined,
    });

    if (first.current) {
      first.current = false;
      return;
    }
    try {
      if (window.__tgAnalyticsOn && typeof window.fbq === 'function') {
        window.fbq('track', 'PageView');
      }
    } catch {
      // never break navigation
    }
  }, [pathname]);

  return null;
}
