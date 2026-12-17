import { useCallback, useEffect, useRef, useState } from 'react';
import { isServer } from '@/lib/hydration';

const CONVERTED_KEY = 'tg_popup_converted';
const DISMISSED_UNTIL_KEY = 'tg_popup_dismissed_until';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DESKTOP_ARM_DELAY_MS = 2000;
const MOBILE_MIN_SCROLL_Y = 80;

// In-memory session guard: even if the component remounts across SPA routes or
// storage is blocked (private browsing), the popup triggers at most once per session.
let shownThisSession = false;

function safeGet(key) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore quota / private mode storage failures.
  }
}

function isSuppressed() {
  if (shownThisSession) return true;
  if (safeGet(CONVERTED_KEY) === '1') return true;
  const rawUntil = safeGet(DISMISSED_UNTIL_KEY);
  if (rawUntil) {
    const until = Number(rawUntil);
    if (Number.isFinite(until) && Date.now() < until) return true;
  }
  return false;
}

/**
 * Manages exit-intent (desktop) and 50%-scroll-depth (mobile) triggering plus
 * smart suppression for LeadPopup.
 *
 * - Always initializes `open` as `false` (SSR/prerender-safe) and arms in useEffect.
 * - Desktop: `mouseout` toward the top edge of the viewport after a brief dwell delay.
 * - Mobile: passive `IntersectionObserver` on a sentinel spanning `top: 50%` to `bottom: 0`
 *   of the page container with `rootMargin: '0px 0px -50% 0px'`, firing once scroll depth
 *   reaches or passes ~50% without any raw scroll listeners.
 */
export function useLeadPopupTrigger() {
  const [open, setOpen] = useState(false);
  const sentinelRef = useRef(null);

  const triggerOpen = useCallback(() => {
    if (isSuppressed()) return;
    // Never stack over an already-open Radix modal/sheet (e.g. BookingModal or SearchCommand).
    if (typeof document !== 'undefined' && document.body.hasAttribute('data-scroll-locked')) {
      return;
    }
    shownThisSession = true;
    setOpen(true);
  }, []);

  const dismiss = useCallback(() => {
    shownThisSession = true;
    safeSet(DISMISSED_UNTIL_KEY, String(Date.now() + DISMISS_TTL_MS));
    setOpen(false);
  }, []);

  const markConverted = useCallback(() => {
    shownThisSession = true;
    safeSet(CONVERTED_KEY, '1');
  }, []);

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (isServer || typeof window === 'undefined') return undefined;
    if (isSuppressed()) return undefined;

    const isDesktop =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (isDesktop) {
      let armed = false;
      const armTimer = window.setTimeout(() => {
        armed = true;
      }, DESKTOP_ARM_DELAY_MS);

      const handleMouseOut = (e) => {
        if (!armed || isSuppressed()) return;
        // Only trigger when cursor actually leaves the document toward the top browser chrome.
        if (e.relatedTarget || e.toElement) return;
        if (e.clientY > 10) return;
        if (e.target && e.target.tagName === 'SELECT') return;
        document.removeEventListener('mouseout', handleMouseOut);
        triggerOpen();
      };

      document.addEventListener('mouseout', handleMouseOut);
      return () => {
        window.clearTimeout(armTimer);
        document.removeEventListener('mouseout', handleMouseOut);
      };
    }

    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        if (isSuppressed()) {
          observer.disconnect();
          return;
        }
        // Guard against short non-scrollable pages where 50% sits in the initial fold.
        if (window.scrollY < MOBILE_MIN_SCROLL_Y) return;
        if (document.body.hasAttribute('data-scroll-locked')) return;
        observer.disconnect();
        triggerOpen();
      },
      { rootMargin: '0px 0px -50% 0px', threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [triggerOpen]);

  return {
    open,
    sentinelRef,
    dismiss,
    markConverted,
    close,
  };
}

export default useLeadPopupTrigger;
