import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { hasDecision, setConsent } from '../lib/consent';
import { maybeLoadClarity } from '../lib/clarity';

/**
 * Consent banner (Google Consent Mode v2, balanced model).
 *
 * Shows only until the visitor has made a choice. Default state (before any click) is
 * analytics ON / ads OFF — set inline in index.html — so this banner is informational
 * + lets them grant ads ("Accept all") or deny everything non-essential ("Only
 * necessary"). Links to /trust for the privacy & cookies details.
 *
 * Fixed + transform-animated so it never shifts page layout (PageSpeed/CLS guardrail).
 * Lazy-loaded from App.jsx, so it is never part of the pre-rendered/hydrated markup.
 */
export default function ConsentBanner() {
  const [show, setShow] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (hasDecision()) return;
    setShow(true);
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (!show) return null;

  const choose = (choice) => {
    setConsent(choice);
    if (choice === 'all') maybeLoadClarity();
    setEntered(false);
    setTimeout(() => setShow(false), 200);
  };

  return (
    <div
      role="dialog"
      aria-label="Privacy and cookies"
      className="fixed inset-x-0 bottom-0 z-[60] px-3 pb-3 sm:px-4 sm:pb-4"
      style={{ pointerEvents: 'none' }}
    >
      <div
        style={{
          pointerEvents: 'auto',
          transform: entered ? 'translate3d(0,0,0)' : 'translate3d(0,120%,0)',
          transition: 'transform 220ms ease-out',
        }}
        className="mx-auto max-w-3xl rounded-2xl border border-brand-hairline bg-surface shadow-xl p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <p className="text-sm text-brand-muted-ink font-canva-sans leading-relaxed flex-1">
            We use cookies for analytics to improve your experience. Advertising cookies
            stay off until you accept.{' '}
            <Link
              to="/trust"
              className="font-semibold text-brand-ink underline underline-offset-2 hover:text-brand-orange"
            >
              Privacy &amp; cookies
            </Link>
            .
          </p>
          <div className="flex gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => choose('necessary')}
              className="font-poppins"
            >
              Only necessary
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => choose('all')}
              className="font-poppins"
            >
              Accept all
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
