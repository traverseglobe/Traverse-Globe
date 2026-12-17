import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Compass,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import {
  CATEGORIES,
  getDomesticCategories,
  getInternationalCategories,
} from '@/data/categoryConfig';
import { companyInfo } from '@/data/companyInfo';
import { useLeadPopupTrigger } from '@/hooks/useLeadPopupTrigger';
import { submitLead } from '@/lib/submitLead';
import { cn } from '@/lib/utils';

const getDestinationValue = (cat) => (cat.slug === 'uae' ? 'Dubai & UAE' : cat.name);

function inferDestinationFromPath(pathname) {
  if (!pathname) return '';
  const lower = pathname.toLowerCase();
  if (lower === '/chardham' && CATEGORIES.chardhamyatra) {
    return getDestinationValue(CATEGORIES.chardhamyatra);
  }
  for (const cat of Object.values(CATEGORIES)) {
    const slug = cat.slug.toLowerCase();
    if (
      lower.includes(`/${slug}-packages`) ||
      lower.includes(`/destinations/international/${slug}`) ||
      lower.includes(`/destinations/domestic/${slug}`)
    ) {
      return getDestinationValue(cat);
    }
  }
  if (lower.includes('sri-lanka') && CATEGORIES.srilanka) {
    return getDestinationValue(CATEGORIES.srilanka);
  }
  return '';
}

const INITIAL_TOUCHED = {
  fullName: false,
  mobile: false,
  email: false,
  destination: false,
};

export default function LeadPopup() {
  const { open, sentinelRef, dismiss, markConverted, close } = useLeadPopupTrigger();
  const baseId = useId();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [destination, setDestination] = useState('');
  const [touched, setTouched] = useState(INITIAL_TOUCHED);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedMeta, setSubmittedMeta] = useState({ name: '', destination: '' });
  const [submitError, setSubmitError] = useState('');
  const autoCloseTimerRef = useRef(0);

  const internationalCategories = useMemo(() => getInternationalCategories(), []);
  const domesticCategories = useMemo(() => getDomesticCategories(), []);

  // Inline validation (matches BookingModal: touched-on-blur, submit disabled until valid).
  const nameValid = fullName.trim().length >= 2;
  const mobileValid = /^[0-9]{10}$/.test(mobile);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const destinationValid = destination.trim().length > 0;
  const formValid = nameValid && mobileValid && emailValid && destinationValid;

  const markTouched = (field) => setTouched((prev) => ({ ...prev, [field]: true }));
  const showError = (valid, field) => !valid && touched[field];

  useEffect(() => {
    if (!open) return undefined;
    setFullName('');
    setMobile('');
    setEmail('');
    setDestination(
      typeof window !== 'undefined' ? inferDestinationFromPath(window.location.pathname) : ''
    );
    setTouched(INITIAL_TOUCHED);
    setIsSubmitting(false);
    setSubmitted(false);
    setSubmitError('');

    return () => {
      if (autoCloseTimerRef.current) {
        window.clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = 0;
      }
    };
  }, [open]);

  const handleOpenChange = (next) => {
    if (next || isSubmitting) return;
    if (autoCloseTimerRef.current) {
      window.clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = 0;
    }
    if (submitted) {
      close();
    } else {
      dismiss();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formValid) {
      setTouched({ fullName: true, mobile: true, email: true, destination: true });
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    try {
      // Fold destination interest into the shared `package` key so it lands in the
      // existing Google Sheet column and feeds Meta CAPI content_category cleanly.
      const result = await submitLead('exit-popup', {
        name: trimmedName,
        phone: `+91${mobile}`,
        email: trimmedEmail,
        package: `Interested in: ${destination}`,
      });

      if (!result.ok) {
        throw new Error('Failed to submit enquiry');
      }

      markConverted();
      setSubmittedMeta({ name: trimmedName, destination });
      setSubmitted(true);

      autoCloseTimerRef.current = window.setTimeout(() => {
        autoCloseTimerRef.current = 0;
        close();
      }, 2500);
    } catch {
      setSubmitError('Unable to submit right now. Please try again or reach us on WhatsApp.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappNumber = String(
    import.meta.env.VITE_LEAD_WHATSAPP || companyInfo?.phone?.whatsapp || ''
  ).replace(/\D/g, '');

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        [
          'Hi Traverse Globe! Please share holiday options.',
          (submittedMeta.name || fullName.trim()) && `Name: ${submittedMeta.name || fullName.trim()}`,
          (submittedMeta.destination || destination) &&
            `Destination: ${submittedMeta.destination || destination}`,
        ]
          .filter(Boolean)
          .join('\n')
      )}`
    : '';

  return (
    <>
      {/* Passive 50%-scroll sentinel for mobile/touch devices (placed inside App's relative wrapper).
          Spans from 50% to the bottom so fast flicks past 50% still intersect [0, 50vh]. */}
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-1/2 bottom-0 w-px"
      />

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="w-[calc(100%-2rem)] max-w-md p-0 overflow-hidden max-h-[90vh] overflow-y-auto gap-0 border border-brand-hairline bg-surface"
          onEscapeKeyDown={(e) => {
            if (isSubmitting) e.preventDefault();
          }}
          onPointerDownOutside={(e) => {
            if (isSubmitting) e.preventDefault();
          }}
        >
          {/* Header */}
          <div className="px-5 pt-5 pb-4 pr-12 border-b border-brand-hairline bg-gradient-to-br from-brand-orange/10 via-surface to-surface">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange/10 px-2.5 py-1 text-[11px] font-poppins font-semibold uppercase tracking-wider text-brand-orange mb-2">
              <Compass className="w-3.5 h-3.5" />
              Free Trip Plan
            </span>
            <DialogTitle className="font-poppins text-lg md:text-xl font-bold text-brand-ink leading-snug">
              Wait — get a custom holiday quote
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-brand-muted-ink font-canva-sans leading-relaxed">
              Tell us where you want to travel and our experts will share curated options within 24 hours.
            </DialogDescription>
          </div>

          <div className="p-5">
            {submitted ? (
              <div className="py-4 text-center space-y-4">
                <div className="mx-auto w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-poppins font-bold text-lg text-brand-ink">
                    Thank you, {submittedMeta.name}!
                  </h3>
                  <p className="mt-1 text-sm text-brand-muted-ink font-canva-sans">
                    Our travel expert will reach out shortly with tailored{' '}
                    <span className="font-semibold text-brand-ink">{submittedMeta.destination}</span>{' '}
                    options.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noreferrer noopener"
                      onClick={close}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] px-4 py-2.5 text-sm font-poppins font-semibold text-white transition-colors"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      Chat on WhatsApp
                    </a>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={close}
                    className="flex-1 font-poppins"
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Full Name */}
                <div>
                  <label
                    htmlFor={`${baseId}-name`}
                    className="text-sm font-medium text-brand-ink font-canva-sans mb-1.5 block"
                  >
                    Full Name <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-ink/40 pointer-events-none">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <input
                      id={`${baseId}-name`}
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      onBlur={() => markTouched('fullName')}
                      aria-invalid={showError(nameValid, 'fullName')}
                      aria-describedby={
                        showError(nameValid, 'fullName') ? `${baseId}-name-err` : undefined
                      }
                      placeholder="Enter your full name"
                      className={cn(
                        'w-full border-2 rounded-lg pl-9 pr-3.5 py-2.5 text-sm bg-transparent text-brand-ink focus:outline-none focus:ring-2 transition-[border-color,box-shadow] font-canva-sans placeholder:text-brand-muted-ink',
                        showError(nameValid, 'fullName')
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10'
                          : 'border-brand-hairline focus:border-brand-orange focus:ring-brand-orange/10'
                      )}
                    />
                  </div>
                  {showError(nameValid, 'fullName') && (
                    <p
                      id={`${baseId}-name-err`}
                      className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400 font-canva-sans"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Please enter your full name.
                    </p>
                  )}
                </div>

                {/* Mobile Number (+91, 10-digit) */}
                <div>
                  <label
                    htmlFor={`${baseId}-phone`}
                    className="text-sm font-medium text-brand-ink font-canva-sans mb-1.5 block"
                  >
                    Mobile Number <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div
                    className={cn(
                      'flex items-stretch border-2 rounded-lg overflow-hidden focus-within:ring-2 transition-[border-color,box-shadow]',
                      showError(mobileValid, 'mobile')
                        ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-500/10'
                        : 'border-brand-hairline focus-within:border-brand-orange focus-within:ring-brand-orange/10'
                    )}
                  >
                    <span className="px-3.5 py-2.5 bg-brand-canvas border-r-2 border-brand-hairline font-semibold text-brand-ink font-canva-sans flex items-center text-sm gap-1 shrink-0">
                      <Phone className="w-3 h-3" />
                      +91
                    </span>
                    <input
                      id={`${baseId}-phone`}
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      required
                      pattern="[0-9]{10}"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      onBlur={() => markTouched('mobile')}
                      aria-invalid={showError(mobileValid, 'mobile')}
                      aria-describedby={
                        showError(mobileValid, 'mobile') ? `${baseId}-phone-err` : undefined
                      }
                      placeholder="10-digit mobile number"
                      className="flex-1 min-w-0 px-3.5 py-2.5 bg-transparent text-brand-ink outline-none font-canva-sans text-sm placeholder:text-brand-muted-ink"
                    />
                  </div>
                  {showError(mobileValid, 'mobile') && (
                    <p
                      id={`${baseId}-phone-err`}
                      className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400 font-canva-sans"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Enter a valid 10-digit mobile number.
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label
                    htmlFor={`${baseId}-email`}
                    className="text-sm font-medium text-brand-ink font-canva-sans mb-1.5 block"
                  >
                    Email Address <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-ink/40 pointer-events-none">
                      <Mail className="w-3.5 h-3.5" />
                    </div>
                    <input
                      id={`${baseId}-email`}
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => markTouched('email')}
                      aria-invalid={showError(emailValid, 'email')}
                      aria-describedby={
                        showError(emailValid, 'email') ? `${baseId}-email-err` : undefined
                      }
                      placeholder="your.email@example.com"
                      className={cn(
                        'w-full border-2 rounded-lg pl-9 pr-3.5 py-2.5 text-sm bg-transparent text-brand-ink focus:outline-none focus:ring-2 transition-[border-color,box-shadow] font-canva-sans placeholder:text-brand-muted-ink',
                        showError(emailValid, 'email')
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10'
                          : 'border-brand-hairline focus:border-brand-orange focus:ring-brand-orange/10'
                      )}
                    />
                  </div>
                  {showError(emailValid, 'email') && (
                    <p
                      id={`${baseId}-email-err`}
                      className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400 font-canva-sans"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Enter a valid email address.
                    </p>
                  )}
                </div>

                {/* Destination Interest */}
                <div>
                  <label
                    htmlFor={`${baseId}-destination`}
                    className="text-sm font-medium text-brand-ink font-canva-sans mb-1.5 block"
                  >
                    Destination Interest <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-ink/40 pointer-events-none">
                      <MapPin className="w-3.5 h-3.5" />
                    </div>
                    <select
                      id={`${baseId}-destination`}
                      required
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      onBlur={() => markTouched('destination')}
                      aria-invalid={showError(destinationValid, 'destination')}
                      aria-describedby={
                        showError(destinationValid, 'destination')
                          ? `${baseId}-destination-err`
                          : undefined
                      }
                      className={cn(
                        'w-full appearance-none border-2 rounded-lg pl-9 pr-9 py-2.5 text-sm bg-surface font-canva-sans focus:outline-none focus:ring-2 transition-[border-color,box-shadow]',
                        destination ? 'text-brand-ink' : 'text-brand-muted-ink',
                        showError(destinationValid, 'destination')
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10'
                          : 'border-brand-hairline focus:border-brand-orange focus:ring-brand-orange/10'
                      )}
                    >
                      <option value="">Select your destination</option>
                      <optgroup label="International">
                        {internationalCategories.map((cat) => {
                          const value = getDestinationValue(cat);
                          return (
                            <option key={cat.slug} value={value}>
                              {value}
                            </option>
                          );
                        })}
                      </optgroup>
                      <optgroup label="Domestic (India)">
                        {domesticCategories.map((cat) => {
                          const value = getDestinationValue(cat);
                          return (
                            <option key={cat.slug} value={value}>
                              {value}
                            </option>
                          );
                        })}
                      </optgroup>
                      <option value="Flexible / Need recommendations">
                        Not sure yet — suggest best option
                      </option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-brand-muted-ink absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  {showError(destinationValid, 'destination') && (
                    <p
                      id={`${baseId}-destination-err`}
                      className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400 font-canva-sans"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Please select a destination.
                    </p>
                  )}
                </div>

                {submitError && (
                  <div className="rounded-lg border border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 font-canva-sans space-y-2">
                    <p>{submitError}</p>
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 font-poppins font-semibold text-[#128C7E] dark:text-emerald-400 hover:underline"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5" />
                        Chat on WhatsApp instead
                      </a>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting || !formValid}
                  className="w-full h-12 text-base font-bold font-poppins gap-2 shadow-glow-orange"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending Request...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Get Free Quote
                    </>
                  )}
                </Button>

                <button
                  type="button"
                  onClick={dismiss}
                  disabled={isSubmitting}
                  className="mx-auto block text-xs font-poppins font-medium text-brand-muted-ink hover:text-brand-ink underline-offset-4 hover:underline disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  No thanks, continue browsing
                </button>

                <div className="flex items-start gap-2 p-2.5 bg-brand-canvas rounded-lg border border-brand-hairline">
                  <ShieldCheck className="w-4 h-4 text-green-600 dark:text-green-400 mt-0.5 shrink-0" />
                  <p className="text-[11px] text-brand-muted-ink font-canva-sans leading-relaxed">
                    <span className="font-semibold text-brand-ink">No spam:</span> Your details are only used to prepare your custom itinerary.
                  </p>
                </div>
              </form>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
